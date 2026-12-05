import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { CLOUD_FREE_LIMITS, resolveCloudConfig } from "../config/cloudConfig";
import type {
  CloudConfig,
  CloudConnectionStatus,
  MediaSlotKey,
  MediaViewItem,
  MigrationLogEntry,
  PhotoViewItem,
  TextContent,
} from "../types/journey";
import {
  formatBytes,
  getAllPhotos,
  getMediaSlot,
  getTextContent,
} from "./storage";

interface DbPhotoRow {
  id: string;
  client_id: string | null;
  name: string;
  mime_type: string;
  size_bytes: number;
  storage_path: string;
  public_url: string;
  caption: string;
  sort_order: number;
  created_at_ms: number;
}

interface DbMediaRow {
  slot_key: MediaSlotKey;
  name: string;
  mime_type: string;
  size_bytes: number;
  storage_path: string;
  public_url: string;
  updated_at_ms: number;
}

interface DbTextRow {
  id: string;
  letter: string;
  secret_message: string;
  updated_at_ms: number;
}

let cachedClient: SupabaseClient | null = null;
let cachedKey = "";

export function getActiveCloudConfig(): CloudConfig {
  return resolveCloudConfig();
}

export function isCloudConfigured(cfg?: CloudConfig): boolean {
  const c = cfg ?? resolveCloudConfig();
  return Boolean(c.url && c.anonKey && c.configSource !== "none");
}

export function resetCloudClientCache(): void {
  cachedClient = null;
  cachedKey = "";
}

function getClient(explicitCfg?: CloudConfig): {
  client: SupabaseClient;
  cfg: CloudConfig;
} {
  const cfg = explicitCfg ?? resolveCloudConfig();
  if (!cfg.url || !cfg.anonKey) {
    throw new Error("Persistent cloud storage is not configured yet.");
  }
  const cacheSig = `${cfg.url}::${cfg.anonKey}`;
  if (!cachedClient || cachedKey !== cacheSig) {
    cachedClient = createClient(cfg.url, cfg.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        storageKey: "mbj_spect_suu_supabase_auth_v1",
      },
    });
    cachedKey = cacheSig;
  }
  return { client: cachedClient, cfg };
}

function sanitizeFilename(name: string, fallbackExt = "bin"): string {
  const trimmed = (name || `file.${fallbackExt}`).trim();
  const safe = trimmed
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 96);
  if (!safe) return `file.${fallbackExt}`;
  return safe;
}

function mapSupabaseError(err: unknown, context: string): Error {
  const raw =
    err && typeof err === "object" && "message" in err
      ? String((err as { message: unknown }).message)
      : String(err ?? "Unknown error");
  const lower = raw.toLowerCase();

  if (lower.includes("row-level security") || lower.includes("permission denied") || lower.includes("not authorized") || lower.includes("jwt")) {
    return new Error(
      `${context}: Owner sign-in required. Open Owner Dashboard → Cloud Sync and sign in with your Supabase owner email & password.`
    );
  }
  if (lower.includes("payload too large") || lower.includes("maximum allowed size") || lower.includes("413")) {
    return new Error(
      `${context}: File exceeds Supabase Free Plan's 50 MB single-file upload limit. Please compress the file under 50 MB (or upgrade storage plan).`
    );
  }
  if (lower.includes("bucket not found")) {
    return new Error(
      `${context}: Storage bucket not found. Run supabase/schema.sql inside your Supabase SQL Editor first.`
    );
  }
  if (lower.includes("relation") && lower.includes("does not exist")) {
    return new Error(
      `${context}: Database tables not found yet. Run supabase/schema.sql inside your Supabase SQL Editor.`
    );
  }
  if (lower.includes("failed to fetch") || lower.includes("networkerror")) {
    return new Error(
      `${context}: Could not reach cloud server. Check your internet connection and verify your Supabase project is active (free projects pause after 7 days of inactivity).`
    );
  }
  return new Error(`${context}: ${raw}`);
}

function assertWithinFreeFileLimit(size: number, label: string): void {
  if (size > CLOUD_FREE_LIMITS.maxFileBytes) {
    throw new Error(
      `${label} is ${formatBytes(size)}, which exceeds Supabase Free Plan's ${formatBytes(
        CLOUD_FREE_LIMITS.maxFileBytes
      )} single-file upload limit. Your original local copy was NOT deleted. Please compress this file under 50 MB (e.g. 720p MP4) before uploading to the free tier.`
    );
  }
}

/* ==================== OWNER AUTHENTICATION (No hardcoded credentials) ==================== */

export async function getOwnerSessionEmail(): Promise<string | null> {
  if (!isCloudConfigured()) return null;
  try {
    const { client } = getClient();
    const { data } = await client.auth.getSession();
    return data.session?.user?.email ?? null;
  } catch {
    return null;
  }
}

export async function signInOwner(email: string, password: string): Promise<string> {
  const { client } = getClient();
  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) {
    throw mapSupabaseError(error, "Owner sign-in failed");
  }
  return data.user?.email ?? email.trim();
}

export async function signOutOwner(): Promise<void> {
  if (!isCloudConfigured()) return;
  const { client } = getClient();
  await client.auth.signOut();
}

/* ==================== CONNECTION DIAGNOSTICS ==================== */

export async function checkCloudConnection(): Promise<CloudConnectionStatus> {
  const cfg = resolveCloudConfig();
  if (!isCloudConfigured(cfg)) {
    return {
      configured: false,
      reachable: false,
      schemaReady: false,
      bucketReady: false,
      ownerEmail: null,
      canWrite: false,
      writeMode: "unknown",
      message:
        "No persistent cloud backend connected yet. Uploads are currently stored only in this phone's local browser storage.",
    };
  }

  try {
    const { client } = getClient(cfg);
    const { data: sessionData } = await client.auth.getSession();
    const ownerEmail = sessionData.session?.user?.email ?? null;

    // Verify all 3 database tables are readable
    const [photosProbe, mediaProbe, textProbe] = await Promise.all([
      client.from("mbj_photos").select("id", { head: true, count: "exact" }),
      client.from("mbj_media").select("slot_key", { head: true, count: "exact" }),
      client.from("mbj_text").select("id", { head: true, count: "exact" }),
    ]);

    const firstDbErr = photosProbe.error || mediaProbe.error || textProbe.error;
    if (firstDbErr) {
      const msg = firstDbErr.message || "";
      const missingTable =
        msg.toLowerCase().includes("does not exist") ||
        firstDbErr.code === "42P01" ||
        msg.toLowerCase().includes("schema cache");
      return {
        configured: true,
        reachable: true,
        schemaReady: false,
        bucketReady: false,
        ownerEmail,
        canWrite: false,
        writeMode: "unknown",
        message: missingTable
          ? "Connected to Supabase! Next step: run supabase/schema.sql in your Supabase SQL Editor to create the tables and birthday-media bucket."
          : `Database check returned: ${msg}`,
      };
    }

    // Verify storage bucket is accessible (listing empty prefix is allowed by public read policy)
    const bucketProbe = await client.storage.from(cfg.bucket).list("", { limit: 1 });
    const bucketMissing =
      bucketProbe.error &&
      bucketProbe.error.message.toLowerCase().includes("not found");

    if (bucketMissing) {
      return {
        configured: true,
        reachable: true,
        schemaReady: true,
        bucketReady: false,
        ownerEmail,
        canWrite: false,
        writeMode: "unknown",
        message: `Tables are ready, but storage bucket "${cfg.bucket}" was not found. Re-run supabase/schema.sql to create it.`,
      };
    }

    const canWrite = Boolean(ownerEmail);
    return {
      configured: true,
      reachable: true,
      schemaReady: true,
      bucketReady: true,
      ownerEmail,
      canWrite,
      writeMode: canWrite ? "authenticated" : "readonly",
      message: canWrite
        ? `Connected & signed in as ${ownerEmail}. Uploads sync permanently across all phones and browsers.`
        : "Connected in public Read-Only mode (guests load all cloud media automatically). Sign in as Owner below to upload, replace, delete, or migrate files.",
    };
  } catch (err) {
    return {
      configured: true,
      reachable: false,
      schemaReady: false,
      bucketReady: false,
      ownerEmail: null,
      canWrite: false,
      writeMode: "unknown",
      message: mapSupabaseError(err, "Cloud check").message,
    };
  }
}

/* ==================== PUBLIC READ (Runs automatically for every guest) ==================== */

export interface CloudBundleData {
  photos: PhotoViewItem[];
  voice: MediaViewItem | null;
  video: MediaViewItem | null;
  bgMusic: MediaViewItem | null;
  text: TextContent;
  totalBytes: number;
}

export async function fetchAllCloudMedia(): Promise<CloudBundleData> {
  const { client } = getClient();

  const [photosRes, mediaRes, textRes] = await Promise.all([
    client
      .from("mbj_photos")
      .select(
        "id,client_id,name,mime_type,size_bytes,storage_path,public_url,caption,sort_order,created_at_ms"
      )
      .order("sort_order", { ascending: true })
      .order("created_at_ms", { ascending: true }),
    client
      .from("mbj_media")
      .select("slot_key,name,mime_type,size_bytes,storage_path,public_url,updated_at_ms"),
    client
      .from("mbj_text")
      .select("id,letter,secret_message,updated_at_ms")
      .eq("id", "main")
      .maybeSingle(),
  ]);

  if (photosRes.error) throw mapSupabaseError(photosRes.error, "Loading photos");
  if (mediaRes.error) throw mapSupabaseError(mediaRes.error, "Loading media");
  if (textRes.error) throw mapSupabaseError(textRes.error, "Loading letter");

  const photoRows = (photosRes.data ?? []) as DbPhotoRow[];
  const photos: PhotoViewItem[] = photoRows.map((row) => ({
    id: row.id,
    clientId: row.client_id ?? undefined,
    name: row.name,
    mimeType: row.mime_type || "image/jpeg",
    size: Number(row.size_bytes) || 0,
    url: row.public_url,
    caption: row.caption ?? "",
    createdAt: Number(row.created_at_ms) || 0,
    order: Number(row.sort_order) || 0,
    source: "cloud",
    storagePath: row.storage_path,
  }));

  const mediaRows = (mediaRes.data ?? []) as DbMediaRow[];
  const toMediaView = (key: MediaSlotKey): MediaViewItem | null => {
    const r = mediaRows.find((m) => m.slot_key === key);
    if (!r) return null;
    const sep = r.public_url.includes("?") ? "&" : "?";
    return {
      key: r.slot_key,
      name: r.name,
      mimeType: r.mime_type || "",
      size: Number(r.size_bytes) || 0,
      url: `${r.public_url}${sep}v=${Number(r.updated_at_ms) || 1}`,
      updatedAt: Number(r.updated_at_ms) || 0,
      source: "cloud",
      storagePath: r.storage_path,
    };
  };

  const voice = toMediaView("voice");
  const video = toMediaView("video");
  const bgMusic = toMediaView("bgMusic");

  const tRow = textRes.data as DbTextRow | null;
  const text: TextContent = {
    letter: typeof tRow?.letter === "string" ? tRow.letter : "",
    secretMessage:
      typeof tRow?.secret_message === "string" ? tRow.secret_message : "",
    updatedAt: Number(tRow?.updated_at_ms) || 0,
    source: "cloud",
  };

  const totalBytes =
    photos.reduce((sum, p) => sum + p.size, 0) +
    (voice?.size ?? 0) +
    (video?.size ?? 0) +
    (bgMusic?.size ?? 0);

  return { photos, voice, video, bgMusic, text, totalBytes };
}

/* ==================== OWNER CLOUD WRITES (Original quality, safe order) ==================== */

export async function cloudUploadPhotos(files: File[]): Promise<void> {
  if (!files.length) return;
  for (const file of files) {
    assertWithinFreeFileLimit(file.size, `Photo "${file.name}"`);
  }

  const { client, cfg } = getClient();

  // Determine next sort order safely
  const { data: maxRow, error: orderErr } = await client
    .from("mbj_photos")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (orderErr) throw mapSupabaseError(orderErr, "Reading photo order");
  let nextOrder =
    maxRow && typeof maxRow.sort_order === "number" ? maxRow.sort_order + 1 : 0;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const now = Date.now() + i;
    const clientId = `photo_${now}_${Math.random().toString(36).slice(2, 8)}`;
    const safeName = sanitizeFilename(file.name, "jpg");
    const storagePath = `photos/${now}_${Math.random().toString(36).slice(2, 6)}_${safeName}`;

    const up = await client.storage.from(cfg.bucket).upload(storagePath, file, {
      contentType: file.type || "image/jpeg",
      cacheControl: "31536000",
      upsert: false,
    });
    if (up.error) {
      throw mapSupabaseError(up.error, `Uploading "${file.name}"`);
    }

    const { data: urlData } = client.storage.from(cfg.bucket).getPublicUrl(storagePath);

    const ins = await client.from("mbj_photos").insert({
      client_id: clientId,
      name: file.name,
      mime_type: file.type || "image/jpeg",
      size_bytes: file.size,
      storage_path: storagePath,
      public_url: urlData.publicUrl,
      caption: "",
      sort_order: nextOrder++,
      created_at_ms: now,
    });

    if (ins.error) {
      // Roll back orphan storage file if DB insert failed
      await client.storage.from(cfg.bucket).remove([storagePath]).catch(() => {});
      throw mapSupabaseError(ins.error, `Saving "${file.name}" record`);
    }
  }
}

export async function cloudReplacePhoto(
  id: string,
  oldStoragePath: string | undefined,
  file: File
): Promise<void> {
  assertWithinFreeFileLimit(file.size, `Photo "${file.name}"`);
  const { client, cfg } = getClient();

  const now = Date.now();
  const safeName = sanitizeFilename(file.name, "jpg");
  const newPath = `photos/${now}_${Math.random().toString(36).slice(2, 6)}_${safeName}`;

  // 1. Upload new original file FIRST so existing photo is never lost if upload fails
  const up = await client.storage.from(cfg.bucket).upload(newPath, file, {
    contentType: file.type || "image/jpeg",
    cacheControl: "31536000",
    upsert: false,
  });
  if (up.error) throw mapSupabaseError(up.error, "Replacing photograph");

  const { data: urlData } = client.storage.from(cfg.bucket).getPublicUrl(newPath);

  // 2. Atomically point DB row to the new file
  const upd = await client
    .from("mbj_photos")
    .update({
      name: file.name,
      mime_type: file.type || "image/jpeg",
      size_bytes: file.size,
      storage_path: newPath,
      public_url: urlData.publicUrl,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (upd.error) {
    await client.storage.from(cfg.bucket).remove([newPath]).catch(() => {});
    throw mapSupabaseError(upd.error, "Updating photograph record");
  }

  // 3. Remove previous blob only after DB update succeeded
  if (oldStoragePath && oldStoragePath !== newPath) {
    await client.storage.from(cfg.bucket).remove([oldStoragePath]).catch(() => {});
  }
}

export async function cloudUpdatePhotoCaption(
  id: string,
  caption: string
): Promise<void> {
  const { client } = getClient();
  const upd = await client
    .from("mbj_photos")
    .update({ caption, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (upd.error) throw mapSupabaseError(upd.error, "Updating caption");
}

export async function cloudDeletePhoto(
  id: string,
  storagePath?: string
): Promise<void> {
  const { client, cfg } = getClient();
  const del = await client.from("mbj_photos").delete().eq("id", id);
  if (del.error) throw mapSupabaseError(del.error, "Deleting photograph");

  if (storagePath) {
    await client.storage.from(cfg.bucket).remove([storagePath]).catch(() => {});
  }
}

export async function cloudClearAllPhotos(): Promise<void> {
  const { client, cfg } = getClient();
  const { data: rows, error: listErr } = await client
    .from("mbj_photos")
    .select("id,storage_path");
  if (listErr) throw mapSupabaseError(listErr, "Listing photographs");

  const paths = (rows ?? [])
    .map((r: { storage_path: string }) => r.storage_path)
    .filter(Boolean);

  const del = await client
    .from("mbj_photos")
    .delete()
    .not("id", "is", null);
  if (del.error) throw mapSupabaseError(del.error, "Clearing photographs");

  if (paths.length > 0) {
    await client.storage.from(cfg.bucket).remove(paths).catch(() => {});
  }
}

export async function cloudSaveMediaSlot(
  key: MediaSlotKey,
  file: Blob & { name?: string },
  filename: string,
  mimeType: string,
  existingStoragePath?: string
): Promise<void> {
  const label =
    key === "voice"
      ? "Voice recording"
      : key === "video"
      ? "Personal video"
      : "Background music";
  assertWithinFreeFileLimit(file.size, `${label} "${filename}"`);

  const { client, cfg } = getClient();
  const now = Date.now();
  const fallbackExt = key === "video" ? "mp4" : "mp3";
  const safeName = sanitizeFilename(filename, fallbackExt);
  const newPath = `media/${key}/${now}_${safeName}`;

  // 1. Upload new file first (preserves original quality untouched)
  const up = await client.storage.from(cfg.bucket).upload(newPath, file, {
    contentType: mimeType || file.type || (key === "video" ? "video/mp4" : "audio/mpeg"),
    cacheControl: "31536000",
    upsert: false,
  });
  if (up.error) throw mapSupabaseError(up.error, `Uploading ${label.toLowerCase()}`);

  const { data: urlData } = client.storage.from(cfg.bucket).getPublicUrl(newPath);

  // 2. Upsert persistent DB reference
  const ups = await client.from("mbj_media").upsert(
    {
      slot_key: key,
      name: filename,
      mime_type: mimeType || file.type || "",
      size_bytes: file.size,
      storage_path: newPath,
      public_url: urlData.publicUrl,
      updated_at_ms: now,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "slot_key" }
  );

  if (ups.error) {
    await client.storage.from(cfg.bucket).remove([newPath]).catch(() => {});
    throw mapSupabaseError(ups.error, `Saving ${label.toLowerCase()} reference`);
  }

  // 3. Remove previous file safely after DB reference updated
  if (existingStoragePath && existingStoragePath !== newPath) {
    await client.storage.from(cfg.bucket).remove([existingStoragePath]).catch(() => {});
  }
}

export async function cloudDeleteMediaSlot(
  key: MediaSlotKey,
  storagePath?: string
): Promise<void> {
  const { client, cfg } = getClient();
  const del = await client.from("mbj_media").delete().eq("slot_key", key);
  if (del.error) throw mapSupabaseError(del.error, `Deleting ${key}`);
  if (storagePath) {
    await client.storage.from(cfg.bucket).remove([storagePath]).catch(() => {});
  }
}

export async function cloudSaveTextContent(content: {
  letter: string;
  secretMessage: string;
}): Promise<TextContent> {
  const { client } = getClient();
  const now = Date.now();
  // Exact verbatim persistence — never rewritten, trimmed, shortened, or corrected
  const ups = await client.from("mbj_text").upsert(
    {
      id: "main",
      letter: content.letter,
      secret_message: content.secretMessage,
      updated_at_ms: now,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" }
  );
  if (ups.error) throw mapSupabaseError(ups.error, "Saving letter & secret message");

  return {
    letter: content.letter,
    secretMessage: content.secretMessage,
    updatedAt: now,
    source: "cloud",
  };
}

/* ==================== NON-DESTRUCTIVE LOCAL → CLOUD MIGRATION ==================== */

export interface MigrationResult {
  migratedCount: number;
  skippedCount: number;
  errorCount: number;
  logs: MigrationLogEntry[];
}

/**
 * Safely copies all existing files from this phone's local IndexedDB into
 * persistent Supabase Storage + PostgreSQL.
 *
 * GUARANTEES:
 * - NEVER deletes or alters any local IndexedDB file.
 * - NEVER duplicates photos already uploaded (deduplicated by client_id & name+size).
 * - Preserves original media blobs untouched (full quality).
 * - Preserves birthday letter & secret message character-for-character.
 * - Checks Supabase Free Plan 50 MB single-file limit before every upload.
 */
export async function migrateLocalMediaToCloud(
  onProgress: (logs: MigrationLogEntry[]) => void,
  options?: { overwriteExistingSlots?: boolean }
): Promise<MigrationResult> {
  const overwriteSlots = Boolean(options?.overwriteExistingSlots);
  const { client, cfg } = getClient();

  const [localPhotos, localVoice, localVideo, localBgMusic, localText, existingCloud] =
    await Promise.all([
      getAllPhotos(),
      getMediaSlot("voice"),
      getMediaSlot("video"),
      getMediaSlot("bgMusic"),
      getTextContent(),
      fetchAllCloudMedia(),
    ]);

  const logs: MigrationLogEntry[] = [];
  const update = (entry: MigrationLogEntry) => {
    const idx = logs.findIndex((l) => l.key === entry.key);
    if (idx >= 0) logs[idx] = entry;
    else logs.push(entry);
    onProgress([...logs]);
  };

  let migratedCount = 0;
  let skippedCount = 0;
  let errorCount = 0;

  // Build deduplication sets from existing cloud photos
  const cloudClientIds = new Set(
    existingCloud.photos.map((p) => p.clientId).filter(Boolean)
  );
  const cloudFingerprints = new Set(
    existingCloud.photos.map((p) => `${p.name}::${p.size}`)
  );

  // 1. Pre-populate pending plan
  for (let i = 0; i < localPhotos.length; i++) {
    const p = localPhotos[i];
    logs.push({
      key: `photo:${p.id}`,
      label: `Photo #${i + 1}: ${p.name} (${formatBytes(p.blob?.size ?? p.size)})`,
      status: "pending",
      detail: "Queued for upload",
    });
  }
  const slotPairs: Array<{
    slot: MediaSlotKey;
    title: string;
    rec: Awaited<ReturnType<typeof getMediaSlot>>;
    cloudExisting: MediaViewItem | null;
  }> = [
    {
      slot: "voice",
      title: "Original Voice Recording",
      rec: localVoice,
      cloudExisting: existingCloud.voice,
    },
    {
      slot: "video",
      title: "Personal Video Surprise",
      rec: localVideo,
      cloudExisting: existingCloud.video,
    },
    {
      slot: "bgMusic",
      title: "Custom Background Music",
      rec: localBgMusic,
      cloudExisting: existingCloud.bgMusic,
    },
  ];
  for (const s of slotPairs) {
    if (s.rec) {
      logs.push({
        key: `media:${s.slot}`,
        label: `${s.title}: ${s.rec.name} (${formatBytes(s.rec.blob?.size ?? s.rec.size)})`,
        status: "pending",
        detail: "Queued for upload",
      });
    }
  }
  if (localText.letter.length > 0 || localText.secretMessage.length > 0) {
    logs.push({
      key: "text:main",
      label: "Birthday Letter & Secret Message",
      status: "pending",
      detail: "Queued for sync",
    });
  }

  onProgress([...logs]);

  if (logs.length === 0) {
    return { migratedCount: 0, skippedCount: 0, errorCount: 0, logs };
  }

  // 2. Migrate photos sequentially (friendly to Android memory & mobile data!)
  let runningTotalBytes = existingCloud.totalBytes;

  for (let i = 0; i < localPhotos.length; i++) {
    const p = localPhotos[i];
    const logKey = `photo:${p.id}`;
    const size = p.blob?.size ?? p.size ?? 0;
    const label = `Photo #${i + 1}: ${p.name} (${formatBytes(size)})`;
    const fingerprint = `${p.name}::${size}`;

    if (cloudClientIds.has(p.id) || cloudFingerprints.has(fingerprint)) {
      skippedCount++;
      update({
        key: logKey,
        label,
        status: "skipped",
        detail: "Already safely stored in cloud (no duplicate created).",
      });
      continue;
    }

    if (size > CLOUD_FREE_LIMITS.maxFileBytes) {
      errorCount++;
      update({
        key: logKey,
        label,
        status: "error",
        detail: `Exceeds 50 MB free-plan single-file limit (${formatBytes(
          size
        )}). Local copy preserved — export and resize under 50 MB.`,
      });
      continue;
    }

    if (runningTotalBytes + size > CLOUD_FREE_LIMITS.maxTotalStorageBytes) {
      errorCount++;
      update({
        key: logKey,
        label,
        status: "error",
        detail:
          "Would exceed 1 GB Supabase free-plan storage total. Local copy preserved.",
      });
      continue;
    }

    update({ key: logKey, label, status: "uploading", detail: "Uploading original quality..." });

    try {
      const safeName = sanitizeFilename(p.name, "jpg");
      const storagePath = `photos/${p.createdAt || Date.now()}_${Math.random()
        .toString(36)
        .slice(2, 6)}_${safeName}`;

      const up = await client.storage.from(cfg.bucket).upload(storagePath, p.blob, {
        contentType: p.mimeType || p.blob.type || "image/jpeg",
        cacheControl: "31536000",
        upsert: false,
      });
      if (up.error) throw mapSupabaseError(up.error, `Uploading "${p.name}"`);

      const { data: urlData } = client.storage.from(cfg.bucket).getPublicUrl(storagePath);

      const ins = await client.from("mbj_photos").insert({
        client_id: p.id,
        name: p.name,
        mime_type: p.mimeType || p.blob.type || "image/jpeg",
        size_bytes: size,
        storage_path: storagePath,
        public_url: urlData.publicUrl,
        caption: p.caption ?? "",
        sort_order: p.order,
        created_at_ms: p.createdAt || Date.now(),
      });
      if (ins.error) {
        await client.storage.from(cfg.bucket).remove([storagePath]).catch(() => {});
        throw mapSupabaseError(ins.error, `Saving "${p.name}"`);
      }

      cloudClientIds.add(p.id);
      cloudFingerprints.add(fingerprint);
      runningTotalBytes += size;
      migratedCount++;
      update({
        key: logKey,
        label,
        status: "migrated",
        detail: "Uploaded to cloud (original local copy preserved).",
      });
    } catch (err) {
      errorCount++;
      update({
        key: logKey,
        label,
        status: "error",
        detail: err instanceof Error ? err.message : "Upload failed.",
      });
    }
  }

  // 3. Migrate voice, video, and optional background music
  for (const s of slotPairs) {
    if (!s.rec) continue;
    const logKey = `media:${s.slot}`;
    const size = s.rec.blob?.size ?? s.rec.size ?? 0;
    const label = `${s.title}: ${s.rec.name} (${formatBytes(size)})`;

    const isIdentical =
      s.cloudExisting &&
      s.cloudExisting.name === s.rec.name &&
      s.cloudExisting.size === size;

    if (isIdentical || (s.cloudExisting && !overwriteSlots)) {
      skippedCount++;
      update({
        key: logKey,
        label,
        status: "skipped",
        detail: isIdentical
          ? "Identical file already stored in cloud."
          : `Cloud already has "${s.cloudExisting?.name}". Enable overwrite to replace.`,
      });
      continue;
    }

    if (size > CLOUD_FREE_LIMITS.maxFileBytes) {
      errorCount++;
      update({
        key: logKey,
        label,
        status: "error",
        detail: `File is ${formatBytes(
          size
        )} (Supabase Free Plan max is 50 MB per file). Your original copy is safe locally — tap Export below, compress under 50 MB, then upload.`,
      });
      continue;
    }

    if (runningTotalBytes + size > CLOUD_FREE_LIMITS.maxTotalStorageBytes) {
      errorCount++;
      update({
        key: logKey,
        label,
        status: "error",
        detail:
          "Would exceed 1 GB Supabase free-plan storage total. Local copy preserved.",
      });
      continue;
    }

    update({ key: logKey, label, status: "uploading", detail: "Uploading original file..." });
    try {
      await cloudSaveMediaSlot(
        s.slot,
        s.rec.blob,
        s.rec.name,
        s.rec.mimeType || s.rec.blob.type || "",
        s.cloudExisting?.storagePath
      );
      runningTotalBytes += size;
      migratedCount++;
      update({
        key: logKey,
        label,
        status: "migrated",
        detail: "Uploaded to cloud (original local copy preserved).",
      });
    } catch (err) {
      errorCount++;
      update({
        key: logKey,
        label,
        status: "error",
        detail: err instanceof Error ? err.message : "Upload failed.",
      });
    }
  }

  // 4. Migrate exact birthday letter & secret message verbatim
  if (localText.letter.length > 0 || localText.secretMessage.length > 0) {
    const logKey = "text:main";
    const label = "Birthday Letter & Secret Message";
    const nextLetter =
      overwriteSlots || existingCloud.text.letter.length === 0
        ? localText.letter || existingCloud.text.letter
        : existingCloud.text.letter;
    const nextSecret =
      overwriteSlots || existingCloud.text.secretMessage.length === 0
        ? localText.secretMessage || existingCloud.text.secretMessage
        : existingCloud.text.secretMessage;

    if (
      nextLetter === existingCloud.text.letter &&
      nextSecret === existingCloud.text.secretMessage
    ) {
      skippedCount++;
      update({
        key: logKey,
        label,
        status: "skipped",
        detail: "Exact text already safely synced in cloud database.",
      });
    } else {
      update({ key: logKey, label, status: "uploading", detail: "Saving exact text..." });
      try {
        await cloudSaveTextContent({ letter: nextLetter, secretMessage: nextSecret });
        migratedCount++;
        update({
          key: logKey,
          label,
          status: "migrated",
          detail: "Saved verbatim to cloud database.",
        });
      } catch (err) {
        errorCount++;
        update({
          key: logKey,
          label,
          status: "error",
          detail: err instanceof Error ? err.message : "Text sync failed.",
        });
      }
    }
  }

  return { migratedCount, skippedCount, errorCount, logs };
}
