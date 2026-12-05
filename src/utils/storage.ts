import type {
  GuestProgress,
  LocalInventorySummary,
  MediaRecord,
  MediaSlotKey,
  PhotoRecord,
  StageNumber,
  StorageEstimateInfo,
  TextContent,
} from "../types/journey";
import { CLOUD_FREE_LIMITS } from "../config/cloudConfig";

const DB_NAME = "magical-birthday-journey-spect-suu-v1";
const DB_VERSION = 1;
const STORE_PHOTOS = "photos";
const STORE_MEDIA = "media";
const STORE_TEXT = "text";

const PROGRESS_KEY = "mbj_spect_suu_guest_progress_v1";
const TEXT_BACKUP_KEY = "mbj_spect_suu_text_v1";

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not supported in this browser."));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_PHOTOS)) {
        const photoStore = db.createObjectStore(STORE_PHOTOS, { keyPath: "id" });
        photoStore.createIndex("order", "order", { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_MEDIA)) {
        db.createObjectStore(STORE_MEDIA, { keyPath: "key" });
      }
      if (!db.objectStoreNames.contains(STORE_TEXT)) {
        db.createObjectStore(STORE_TEXT, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Failed to open local media storage."));
  });
}

function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const name = (err as { name?: string }).name ?? "";
  return (
    name === "QuotaExceededError" ||
    name === "NS_ERROR_DOM_QUOTA_REACHED" ||
    String(err).toLowerCase().includes("quota")
  );
}

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / Math.pow(1024, idx);
  return `${val >= 10 || idx === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[idx]}`;
}

export async function getStorageEstimate(): Promise<StorageEstimateInfo> {
  try {
    if (navigator?.storage?.estimate) {
      const est = await navigator.storage.estimate();
      return {
        usage: est.usage ?? 0,
        quota: est.quota ?? 0,
        supported: true,
      };
    }
  } catch {
    // ignore unsupported estimate
  }
  return { usage: 0, quota: 0, supported: false };
}

/* ---------- PHOTOS (Original quality, unlimited individual storage) ---------- */

export async function getAllPhotos(): Promise<PhotoRecord[]> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PHOTOS, "readonly");
      const store = tx.objectStore(STORE_PHOTOS);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = (req.result as PhotoRecord[]) ?? [];
        list.sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);
        resolve(list);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function addPhotos(files: File[]): Promise<PhotoRecord[]> {
  if (!files.length) return [];
  const db = await openDB();
  const existing = await getAllPhotos();
  let nextOrder =
    existing.length > 0 ? Math.max(...existing.map((p) => p.order)) + 1 : 0;

  const created: PhotoRecord[] = files.map((file, i) => ({
    id: `photo_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 8)}`,
    name: file.name,
    mimeType: file.type || "image/jpeg",
    size: file.size,
    blob: file,
    caption: "",
    createdAt: Date.now() + i,
    order: nextOrder++,
  }));

  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PHOTOS, "readwrite");
      const store = tx.objectStore(STORE_PHOTOS);
      for (const rec of created) {
        store.put(rec);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error("Storage write aborted."));
    });
    return created;
  } catch (err) {
    if (isQuotaError(err)) {
      throw new Error(
        "Browser free-plan storage limit reached while saving photographs. Try removing unused media or uploading slightly smaller image files."
      );
    }
    throw err;
  }
}

export async function replacePhoto(id: string, file: File): Promise<void> {
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PHOTOS, "readwrite");
      const store = tx.objectStore(STORE_PHOTOS);
      const getReq = store.get(id);
      getReq.onsuccess = () => {
        const old = getReq.result as PhotoRecord | undefined;
        if (!old) {
          reject(new Error("Photo not found."));
          return;
        }
        const updated: PhotoRecord = {
          ...old,
          name: file.name,
          mimeType: file.type || "image/jpeg",
          size: file.size,
          blob: file,
        };
        store.put(updated);
      };
      getReq.onerror = () => reject(getReq.error);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error("Storage write aborted."));
    });
  } catch (err) {
    if (isQuotaError(err)) {
      throw new Error(
        "Browser free-plan storage limit reached while replacing this photograph."
      );
    }
    throw err;
  }
}

export async function updatePhotoCaption(id: string, caption: string): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PHOTOS, "readwrite");
    const store = tx.objectStore(STORE_PHOTOS);
    const req = store.get(id);
    req.onsuccess = () => {
      const existing = req.result as PhotoRecord | undefined;
      if (existing) {
        store.put({ ...existing, caption });
      }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deletePhoto(id: string): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PHOTOS, "readwrite");
    tx.objectStore(STORE_PHOTOS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearAllPhotos(): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PHOTOS, "readwrite");
    tx.objectStore(STORE_PHOTOS).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/* ---------- MEDIA SLOTS (Original Voice, ONE Video, Optional BG Music) ---------- */

export async function getMediaSlot(key: MediaSlotKey): Promise<MediaRecord | null> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_MEDIA, "readonly");
      const req = tx.objectStore(STORE_MEDIA).get(key);
      req.onsuccess = () => resolve((req.result as MediaRecord | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function saveMediaSlot(
  key: MediaSlotKey,
  file: File
): Promise<MediaRecord> {
  // Check quota ahead of time for large videos where supported
  if (key === "video") {
    const est = await getStorageEstimate();
    if (est.supported && est.quota > 0) {
      const remaining = est.quota - est.usage;
      if (file.size > remaining * 0.92) {
        throw new Error(
          `This video (${formatBytes(file.size)}) exceeds the available free-plan browser storage (${formatBytes(remaining)} free). Please compress the MP4/WebM video or free up space — permanent large video hosting requires cloud storage.`
        );
      }
    }
  }

  const db = await openDB();
  const record: MediaRecord = {
    key,
    name: file.name,
    mimeType: file.type,
    size: file.size,
    blob: file,
    updatedAt: Date.now(),
  };

  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_MEDIA, "readwrite");
      tx.objectStore(STORE_MEDIA).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error("Storage write aborted."));
    });
    return record;
  } catch (err) {
    if (isQuotaError(err)) {
      throw new Error(
        `This ${key === "video" ? "video" : "audio"} file (${formatBytes(file.size)}) exceeds the free-plan browser storage quota. Try a smaller compressed file, or remove another large upload.`
      );
    }
    throw err;
  }
}

export async function deleteMediaSlot(key: MediaSlotKey): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, "readwrite");
    tx.objectStore(STORE_MEDIA).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/* ---------- EXACT TEXT CONTENT (Never rewritten, shortened, or corrected) ---------- */

const DEFAULT_TEXT: TextContent = {
  letter: "",
  secretMessage: "",
  updatedAt: 0,
};

export async function getTextContent(): Promise<TextContent> {
  try {
    const db = await openDB();
    const record = await new Promise<(TextContent & { id: string }) | undefined>(
      (resolve, reject) => {
        const tx = db.transaction(STORE_TEXT, "readonly");
        const req = tx.objectStore(STORE_TEXT).get("main");
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }
    );
    if (record) {
      return {
        letter: record.letter ?? "",
        secretMessage: record.secretMessage ?? "",
        updatedAt: record.updatedAt ?? 0,
      };
    }
  } catch {
    // fallback to localStorage below
  }

  try {
    const raw = localStorage.getItem(TEXT_BACKUP_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TextContent>;
      return {
        letter: typeof parsed.letter === "string" ? parsed.letter : "",
        secretMessage:
          typeof parsed.secretMessage === "string" ? parsed.secretMessage : "",
        updatedAt: parsed.updatedAt ?? 0,
      };
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_TEXT };
}

export async function saveTextContent(content: {
  letter: string;
  secretMessage: string;
}): Promise<TextContent> {
  // Preserve exact characters, whitespace, punctuation and line breaks.
  const payload: TextContent = {
    letter: content.letter,
    secretMessage: content.secretMessage,
    updatedAt: Date.now(),
  };

  try {
    localStorage.setItem(TEXT_BACKUP_KEY, JSON.stringify(payload));
  } catch {
    // ignore localStorage errors
  }

  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_TEXT, "readwrite");
      tx.objectStore(STORE_TEXT).put({ id: "main", ...payload });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // localStorage backup still succeeded where supported
  }

  return payload;
}

/* ---------- GUEST PROGRESS (Browser storage only) ---------- */

const DEFAULT_PROGRESS: GuestProgress = {
  currentStage: 1,
  highestCompletedStage: 0,
  completedAll: false,
  updatedAt: 0,
};

export function loadGuestProgress(): GuestProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<GuestProgress>;
    const stageNum = parsed.currentStage;
    const validStage: StageNumber =
      typeof stageNum === "number" &&
      stageNum >= 1 &&
      stageNum <= 8 &&
      Number.isInteger(stageNum)
        ? (stageNum as StageNumber)
        : 1;
    return {
      currentStage: validStage,
      highestCompletedStage:
        typeof parsed.highestCompletedStage === "number"
          ? Math.max(0, Math.min(8, parsed.highestCompletedStage))
          : 0,
      completedAll: Boolean(parsed.completedAll),
      updatedAt: parsed.updatedAt ?? 0,
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveGuestProgress(progress: GuestProgress): void {
  try {
    localStorage.setItem(
      PROGRESS_KEY,
      JSON.stringify({ ...progress, updatedAt: Date.now() })
    );
  } catch {
    // ignore quota / private mode restriction
  }
}

export function resetGuestProgress(): GuestProgress {
  const fresh: GuestProgress = { ...DEFAULT_PROGRESS, updatedAt: Date.now() };
  try {
    localStorage.removeItem(PROGRESS_KEY);
  } catch {
    // ignore
  }
  return fresh;
}

/* ---------- SAFE NON-DESTRUCTIVE INVENTORY & ORIGINAL FILE BACKUP ---------- */

export const LOCAL_STORAGE_LOCATIONS = {
  indexedDbName: DB_NAME,
  indexedDbVersion: DB_VERSION,
  photoStore: STORE_PHOTOS,
  mediaStore: STORE_MEDIA,
  textStore: STORE_TEXT,
  textBackupKey: TEXT_BACKUP_KEY,
  progressKey: PROGRESS_KEY,
} as const;

export async function getLocalInventory(): Promise<LocalInventorySummary> {
  const [photos, voice, video, bgMusic, text] = await Promise.all([
    getAllPhotos(),
    getMediaSlot("voice"),
    getMediaSlot("video"),
    getMediaSlot("bgMusic"),
    getTextContent(),
  ]);

  const photoItems = photos.map((p) => {
    const size = p.blob?.size ?? p.size ?? 0;
    return {
      id: p.id,
      name: p.name,
      mimeType: p.mimeType || p.blob?.type || "image/jpeg",
      size,
      caption: p.caption ?? "",
      order: p.order,
      createdAt: p.createdAt,
      exceedsFreeFileLimit: size > CLOUD_FREE_LIMITS.maxFileBytes,
    };
  });

  const voiceSize = voice ? voice.blob?.size ?? voice.size ?? 0 : 0;
  const videoSize = video ? video.blob?.size ?? video.size ?? 0 : 0;
  const bgMusicSize = bgMusic ? bgMusic.blob?.size ?? bgMusic.size ?? 0 : 0;

  const totalBytes =
    photoItems.reduce((sum, p) => sum + p.size, 0) +
    voiceSize +
    videoSize +
    bgMusicSize;

  return {
    photos: photoItems,
    voice: voice
      ? {
          name: voice.name,
          mimeType: voice.mimeType || voice.blob?.type || "audio/mpeg",
          size: voiceSize,
          exceedsFreeFileLimit: voiceSize > CLOUD_FREE_LIMITS.maxFileBytes,
        }
      : null,
    video: video
      ? {
          name: video.name,
          mimeType: video.mimeType || video.blob?.type || "video/mp4",
          size: videoSize,
          exceedsFreeFileLimit: videoSize > CLOUD_FREE_LIMITS.maxFileBytes,
        }
      : null,
    bgMusic: bgMusic
      ? {
          name: bgMusic.name,
          mimeType: bgMusic.mimeType || bgMusic.blob?.type || "audio/mpeg",
          size: bgMusicSize,
          exceedsFreeFileLimit: bgMusicSize > CLOUD_FREE_LIMITS.maxFileBytes,
        }
      : null,
    letterLength: text.letter.length,
    secretMessageLength: text.secretMessage.length,
    totalBytes,
    exceedsFreeTotalQuota: totalBytes > CLOUD_FREE_LIMITS.maxTotalStorageBytes,
  };
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename || "birthday-file";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function downloadLocalPhotoOriginal(id: string): Promise<boolean> {
  const photos = await getAllPhotos();
  const found = photos.find((p) => p.id === id);
  if (!found || !found.blob) return false;
  triggerBlobDownload(found.blob, found.name || `${found.id}.jpg`);
  return true;
}

export async function downloadLocalMediaOriginal(
  key: MediaSlotKey
): Promise<boolean> {
  const rec = await getMediaSlot(key);
  if (!rec || !rec.blob) return false;
  triggerBlobDownload(rec.blob, rec.name || `birthday-${key}`);
  return true;
}

export async function downloadLocalTextBackup(): Promise<void> {
  const [text, photos] = await Promise.all([getTextContent(), getAllPhotos()]);
  const content = [
    "=== THE MAGICAL BIRTHDAY JOURNEY — SAFE TEXT BACKUP ===",
    `Exported: ${new Date().toISOString()}`,
    "",
    "--- PERSONAL BIRTHDAY LETTER (Stage 6, exact original text) ---",
    text.letter || "(empty)",
    "",
    "--- HIDDEN HEART SECRET MESSAGE (Stage 7C, exact original text) ---",
    text.secretMessage || "(empty)",
    "",
    "--- PHOTOGRAPH CAPTIONS ---",
    ...(photos.length
      ? photos.map(
          (p, i) =>
            `${i + 1}. ${p.name} (${formatBytes(p.size)})${
              p.caption ? ` — "${p.caption}"` : ""
            }`
        )
      : ["(no local photos)"]),
    "",
  ].join("\n");

  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  triggerBlobDownload(blob, "spect-suu-birthday-letter-backup.txt");
}
