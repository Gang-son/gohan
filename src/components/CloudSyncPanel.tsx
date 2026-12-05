import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Cloud,
  CloudOff,
  CloudUpload,
  Copy,
  Database,
  Download,
  ExternalLink,
  HardDrive,
  Link2,
  Loader2,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type {
  CloudConfig,
  CloudConnectionStatus,
  LocalInventorySummary,
  MigrationLogEntry,
} from "../types/journey";
import {
  buildConfigFileSnippet,
  clearLocalCloudConfig,
  CLOUD_FREE_LIMITS,
  encodeShareableCloudToken,
  saveLocalCloudConfig,
  SUPABASE_SCHEMA_SQL,
} from "../config/cloudConfig";
import {
  downloadLocalMediaOriginal,
  downloadLocalPhotoOriginal,
  downloadLocalTextBackup,
  formatBytes,
  getLocalInventory,
  LOCAL_STORAGE_LOCATIONS,
} from "../utils/storage";
import {
  migrateLocalMediaToCloud,
  resetCloudClientCache,
  signInOwner,
  signOutOwner,
} from "../utils/cloudStorage";

interface CloudSyncPanelProps {
  cloudConfig: CloudConfig;
  cloudStatus: CloudConnectionStatus;
  cloudPhotoCount: number;
  cloudHasVoice: boolean;
  cloudHasVideo: boolean;
  cloudHasLetter: boolean;
  cloudHasSecret: boolean;
  cloudTotalBytes: number;
  onRefreshAll: () => Promise<void>;
  onNotice: (type: "ok" | "error", text: string) => void;
}

export const CloudSyncPanel: React.FC<CloudSyncPanelProps> = ({
  cloudConfig,
  cloudStatus,
  cloudPhotoCount,
  cloudHasVoice,
  cloudHasVideo,
  cloudHasLetter,
  cloudHasSecret,
  cloudTotalBytes,
  onRefreshAll,
  onNotice,
}) => {
  const [inventory, setInventory] = useState<LocalInventorySummary | null>(null);
  const [urlInput, setUrlInput] = useState(cloudConfig.url);
  const [keyInput, setKeyInput] = useState(cloudConfig.anonKey);
  const [bucketInput, setBucketInput] = useState(
    cloudConfig.bucket || CLOUD_FREE_LIMITS.defaultBucket
  );
  const [ownerEmail, setOwnerEmail] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("");

  const [showSql, setShowSql] = useState(false);
  const [showExportPhotos, setShowExportPhotos] = useState(false);
  const [overwriteSlots, setOverwriteSlots] = useState(false);

  const [working, setWorking] = useState(false);
  const [migrating, setMigrating] = useState(false);
  const [migrationLogs, setMigrationLogs] = useState<MigrationLogEntry[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const loadInventory = async () => {
    const inv = await getLocalInventory();
    setInventory(inv);
  };

  useEffect(() => {
    loadInventory();
  }, [cloudPhotoCount, cloudHasVoice, cloudHasVideo, cloudHasLetter]);

  useEffect(() => {
    if (cloudConfig.url) setUrlInput(cloudConfig.url);
    if (cloudConfig.anonKey) setKeyInput(cloudConfig.anonKey);
    if (cloudConfig.bucket) setBucketInput(cloudConfig.bucket);
  }, [cloudConfig.url, cloudConfig.anonKey, cloudConfig.bucket]);

  const copyText = async (id: string, value: string, successLabel: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(id);
      onNotice("ok", successLabel);
      window.setTimeout(() => setCopiedKey((c) => (c === id ? null : c)), 2500);
    } catch {
      onNotice("error", "Clipboard blocked by browser. Please select and copy manually.");
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setWorking(true);
    try {
      saveLocalCloudConfig({
        url: urlInput,
        anonKey: keyInput,
        bucket: bucketInput || CLOUD_FREE_LIMITS.defaultBucket,
      });
      resetCloudClientCache();
      await onRefreshAll();
      onNotice("ok", "Cloud project settings saved and connection tested.");
    } catch (err) {
      onNotice("error", err instanceof Error ? err.message : "Invalid cloud settings.");
    } finally {
      setWorking(false);
    }
  };

  const handleDisconnect = async () => {
    if (
      !window.confirm(
        "Disconnect cloud settings on this browser? Your cloud files AND your local phone files will BOTH remain untouched."
      )
    ) {
      return;
    }
    setWorking(true);
    try {
      await signOutOwner().catch(() => {});
      clearLocalCloudConfig();
      resetCloudClientCache();
      setUrlInput("");
      setKeyInput("");
      await onRefreshAll();
      onNotice("ok", "Disconnected locally. No cloud or local media was deleted.");
    } finally {
      setWorking(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerEmail.trim() || !ownerPassword) {
      onNotice("error", "Enter your Supabase owner email and password.");
      return;
    }
    setWorking(true);
    try {
      const signedEmail = await signInOwner(ownerEmail, ownerPassword);
      setOwnerPassword("");
      await onRefreshAll();
      onNotice(
        "ok",
        `Signed in as ${signedEmail}. You can now migrate, upload, replace, and save permanently to the cloud!`
      );
    } catch (err) {
      onNotice("error", err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setWorking(false);
    }
  };

  const handleSignOut = async () => {
    setWorking(true);
    try {
      await signOutOwner();
      await onRefreshAll();
      onNotice("ok", "Signed out of Owner write mode (public read-only stays active).");
    } finally {
      setWorking(false);
    }
  };

  const handleMigrate = async () => {
    if (!cloudStatus.schemaReady || !cloudStatus.bucketReady) {
      onNotice(
        "error",
        "Run the SQL setup script in Supabase first so the database tables and birthday-media bucket exist."
      );
      return;
    }
    if (!cloudStatus.canWrite) {
      onNotice(
        "error",
        "Sign in with your Supabase Owner account above before starting migration."
      );
      return;
    }

    setMigrating(true);
    setMigrationLogs([]);
    try {
      const result = await migrateLocalMediaToCloud(
        (logs) => setMigrationLogs(logs),
        { overwriteExistingSlots: overwriteSlots }
      );
      await onRefreshAll();
      await loadInventory();

      if (result.logs.length === 0) {
        onNotice("ok", "No local browser files found on this device to migrate.");
      } else if (result.errorCount === 0) {
        onNotice(
          "ok",
          `Migration complete! ${result.migratedCount} uploaded to cloud, ${result.skippedCount} already synced. All original local copies were preserved untouched.`
        );
      } else {
        onNotice(
          "error",
          `Migration finished with ${result.migratedCount} uploaded, ${result.skippedCount} skipped, and ${result.errorCount} item(s) needing attention. No local files were deleted.`
        );
      }
    } catch (err) {
      onNotice(
        "error",
        err instanceof Error ? err.message : "Migration stopped unexpectedly."
      );
    } finally {
      setMigrating(false);
    }
  };

  const localHasAny =
    inventory !== null &&
    (inventory.photos.length > 0 ||
      Boolean(inventory.voice) ||
      Boolean(inventory.video) ||
      Boolean(inventory.bgMusic) ||
      inventory.letterLength > 0 ||
      inventory.secretMessageLength > 0);

  const oversizedLocalFiles = inventory
    ? [
        ...inventory.photos
          .filter((p) => p.exceedsFreeFileLimit)
          .map((p) => `${p.name} (${formatBytes(p.size)})`),
        ...(inventory.voice?.exceedsFreeFileLimit
          ? [`Voice: ${inventory.voice.name} (${formatBytes(inventory.voice.size)})`]
          : []),
        ...(inventory.video?.exceedsFreeFileLimit
          ? [`Video: ${inventory.video.name} (${formatBytes(inventory.video.size)})`]
          : []),
        ...(inventory.bgMusic?.exceedsFreeFileLimit
          ? [`Music: ${inventory.bgMusic.name} (${formatBytes(inventory.bgMusic.size)})`]
          : []),
      ]
    : [];

  const shareableGuestUrl =
    typeof window !== "undefined" && cloudConfig.url && cloudConfig.anonKey
      ? `${window.location.origin}${window.location.pathname}?cloud=${encodeShareableCloudToken({
          url: cloudConfig.url,
          anonKey: cloudConfig.anonKey,
          bucket: cloudConfig.bucket,
        })}`
      : "";

  const configSnippet =
    cloudConfig.url && cloudConfig.anonKey
      ? buildConfigFileSnippet(cloudConfig)
      : "";

  const cloudUsagePct = Math.min(
    100,
    (cloudTotalBytes / CLOUD_FREE_LIMITS.maxTotalStorageBytes) * 100
  );

  return (
    <div className="space-y-5">
      {/* 1. LIVE CONNECTION STATUS BANNER */}
      <div
        className={`rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          cloudStatus.schemaReady && cloudStatus.bucketReady
            ? "bg-emerald-500/16 border-emerald-300/45"
            : cloudStatus.configured
            ? "bg-amber-400/16 border-amber-300/45"
            : "bg-rose-500/15 border-rose-300/40"
        }`}
      >
        <div className="flex items-start gap-3">
          {cloudStatus.schemaReady && cloudStatus.bucketReady ? (
            <Cloud className="w-5 h-5 mt-0.5 shrink-0 text-emerald-300" />
          ) : (
            <CloudOff className="w-5 h-5 mt-0.5 shrink-0 text-amber-200" />
          )}
          <div className="space-y-1 text-xs sm:text-sm">
            <p className="font-bold text-white">
              {cloudStatus.schemaReady && cloudStatus.bucketReady
                ? cloudStatus.canWrite
                  ? "Persistent Cloud Storage: Connected & Owner Signed In"
                  : "Persistent Cloud Storage: Active (Public Read-Only)"
                : cloudStatus.configured
                ? "Cloud Project Saved — Finish Setup Step Below"
                : "Why Media Is Missing on Other Phones"}
            </p>
            <p className="text-xs text-pink-50/90 leading-relaxed">
              {cloudStatus.configured
                ? cloudStatus.message
                : "This hosting platform serves a static frontend (dist/index.html) with no built-in server database. Files you uploaded previously are safely stored ONLY inside your original phone's browser IndexedDB. Connect a free Supabase project below on your original phone to migrate them permanently to cloud storage so every phone loads them automatically."}
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={working}
          onClick={async () => {
            setWorking(true);
            await onRefreshAll();
            await loadInventory();
            setWorking(false);
          }}
          className="self-start sm:self-center shrink-0 inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 px-3.5 py-2 text-xs font-bold text-white border border-white/25"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${working ? "animate-spin" : ""}`} />
          <span>Recheck</span>
        </button>
      </div>

      {/* 2. MEDIA LOCATION AUDIT: THIS DEVICE (LOCAL) vs CLOUD (ALL DEVICES) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Local Phone Browser Storage */}
        <div className="rounded-2xl bg-white/8 border border-white/18 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-sm text-white flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-pink-300" />
              This Device&apos;s Browser Storage
            </h4>
            <span className="rounded-full bg-amber-400/20 text-amber-100 border border-amber-200/35 px-2.5 py-0.5 text-[10px] font-bold">
              Only This Phone
            </span>
          </div>
          <p className="text-[11px] text-pink-100/70 font-mono break-all">
            IndexedDB: {LOCAL_STORAGE_LOCATIONS.indexedDbName}
          </p>
          {inventory ? (
            <ul className="text-xs space-y-1.5 text-pink-50/90 pt-1">
              <li className="flex justify-between">
                <span>Photographs ({LOCAL_STORAGE_LOCATIONS.photoStore})</span>
                <strong>{inventory.photos.length}</strong>
              </li>
              <li className="flex justify-between">
                <span>Voice Recording (voice)</span>
                <strong>
                  {inventory.voice ? formatBytes(inventory.voice.size) : "None"}
                </strong>
              </li>
              <li className="flex justify-between">
                <span>Personal Video (video)</span>
                <strong>
                  {inventory.video ? formatBytes(inventory.video.size) : "None"}
                </strong>
              </li>
              <li className="flex justify-between">
                <span>Birthday Letter (text/main)</span>
                <strong>
                  {inventory.letterLength > 0
                    ? `${inventory.letterLength} chars`
                    : "Empty"}
                </strong>
              </li>
              <li className="flex justify-between">
                <span>Secret Message (text/main)</span>
                <strong>
                  {inventory.secretMessageLength > 0
                    ? `${inventory.secretMessageLength} chars`
                    : "Empty"}
                </strong>
              </li>
              <li className="flex justify-between pt-1.5 border-t border-white/12 text-amber-100">
                <span>Total Local Media Size</span>
                <strong>{formatBytes(inventory.totalBytes)}</strong>
              </li>
            </ul>
          ) : (
            <p className="text-xs text-pink-100/60">Inspecting browser storage...</p>
          )}
        </div>

        {/* Persistent Cloud Storage */}
        <div className="rounded-2xl bg-white/8 border border-white/18 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-sm text-white flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-300" />
              Persistent Cloud Storage
            </h4>
            <span className="rounded-full bg-emerald-400/20 text-emerald-100 border border-emerald-200/35 px-2.5 py-0.5 text-[10px] font-bold">
              Every Phone &amp; Browser
            </span>
          </div>
          <p className="text-[11px] text-pink-100/70 font-mono truncate">
            {cloudConfig.url
              ? `${cloudConfig.url.replace("https://", "")} / ${cloudConfig.bucket}`
              : "Not connected yet (Supabase Free Plan)"}
          </p>
          <ul className="text-xs space-y-1.5 text-pink-50/90 pt-1">
            <li className="flex justify-between">
              <span>Photographs (mbj_photos)</span>
              <strong>{cloudPhotoCount}</strong>
            </li>
            <li className="flex justify-between">
              <span>Voice Recording (mbj_media)</span>
              <strong>{cloudHasVoice ? "Synced ✓" : "None"}</strong>
            </li>
            <li className="flex justify-between">
              <span>Personal Video (mbj_media)</span>
              <strong>{cloudHasVideo ? "Synced ✓" : "None"}</strong>
            </li>
            <li className="flex justify-between">
              <span>Birthday Letter (mbj_text)</span>
              <strong>{cloudHasLetter ? "Synced ✓" : "Empty"}</strong>
            </li>
            <li className="flex justify-between">
              <span>Secret Message (mbj_text)</span>
              <strong>{cloudHasSecret ? "Synced ✓" : "Empty"}</strong>
            </li>
            <li className="flex justify-between pt-1.5 border-t border-white/12 text-emerald-100">
              <span>Cloud Used / 1 GB Free Limit</span>
              <strong>
                {formatBytes(cloudTotalBytes)} ({cloudUsagePct.toFixed(1)}%)
              </strong>
            </li>
          </ul>
        </div>
      </div>

      {/* Free-plan limit warning if any local file exceeds 50 MB or total > 1 GB */}
      {(oversizedLocalFiles.length > 0 || inventory?.exceedsFreeTotalQuota) && (
        <div className="rounded-2xl bg-amber-500/20 border border-amber-300/50 p-4 text-xs text-amber-50 space-y-1.5">
          <p className="font-bold flex items-center gap-2 text-amber-100">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Free-Plan Storage Limit Check
          </p>
          {oversizedLocalFiles.length > 0 && (
            <p>
              Supabase Free Plan allows up to <strong>50 MB per single file</strong>. These
              local files exceed 50 MB and will be kept safely on this device (not deleted)
              until compressed under 50 MB:{" "}
              <strong>{oversizedLocalFiles.join(", ")}</strong>.
            </p>
          )}
          {inventory?.exceedsFreeTotalQuota && (
            <p>
              Your total local media ({formatBytes(inventory.totalBytes)}) exceeds the{" "}
              <strong>1 GB</strong> Supabase Free Plan storage cap.
            </p>
          )}
        </div>
      )}

      {/* 3. SAFE BACKUP / EXPORT ORIGINAL FILES FROM THIS PHONE */}
      {localHasAny && inventory && (
        <div className="rounded-2xl bg-white/8 border border-pink-200/30 p-4 space-y-3">
          <div>
            <h4 className="font-display text-xl font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-pink-300" />
              Step 0 (Optional Safety): Download Backup Copies
            </h4>
            <p className="text-xs text-pink-100/80">
              Your existing uploads on this phone are never deleted automatically. You can
              save original copies to your phone&apos;s Downloads folder anytime before
              migrating.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(inventory.letterLength > 0 || inventory.secretMessageLength > 0) && (
              <button
                type="button"
                onClick={() => downloadLocalTextBackup()}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 px-3.5 py-2 text-xs font-bold text-white border border-white/25"
              >
                <Download className="w-3.5 h-3.5" />
                Export Letter &amp; Captions (.txt)
              </button>
            )}
            {inventory.voice && (
              <button
                type="button"
                onClick={() => downloadLocalMediaOriginal("voice")}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 px-3.5 py-2 text-xs font-bold text-white border border-white/25"
              >
                <Download className="w-3.5 h-3.5" />
                Download Voice ({formatBytes(inventory.voice.size)})
              </button>
            )}
            {inventory.video && (
              <button
                type="button"
                onClick={() => downloadLocalMediaOriginal("video")}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 px-3.5 py-2 text-xs font-bold text-white border border-white/25"
              >
                <Download className="w-3.5 h-3.5" />
                Download Video ({formatBytes(inventory.video.size)})
              </button>
            )}
            {inventory.photos.length > 0 && (
              <button
                type="button"
                onClick={() => setShowExportPhotos((s) => !s)}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 px-3.5 py-2 text-xs font-bold text-white border border-white/25"
              >
                <Download className="w-3.5 h-3.5" />
                {showExportPhotos
                  ? "Hide Individual Photos"
                  : `Download Photos (${inventory.photos.length})`}
              </button>
            )}
          </div>

          {showExportPhotos && inventory.photos.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-white/12 max-h-48 overflow-y-auto dream-scroll">
              {inventory.photos.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => downloadLocalPhotoOriginal(p.id)}
                  className="flex items-center justify-between gap-2 rounded-xl bg-black/25 hover:bg-black/40 px-3 py-2 text-left text-xs text-pink-50 border border-white/12"
                >
                  <span className="truncate">
                    #{i + 1} {p.name} ({formatBytes(p.size)})
                  </span>
                  <Download className="w-3.5 h-3.5 shrink-0 text-pink-200" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. STEP 1: FREE SUPABASE SQL SETUP */}
      <div className="rounded-2xl bg-white/8 border border-white/18 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-display text-xl font-bold text-white">
              Step 1: Free-Plan Cloud Setup (Supabase — $0/mo)
            </h4>
            <p className="text-xs text-pink-100/75">
              1 GB file storage • 50 MB max per file • 500 MB PostgreSQL DB • Note: free
              projects pause after 7 days of inactivity (open once before Dec 7).
            </p>
          </div>
          <a
            href="https://supabase.com/dashboard"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 px-3.5 py-1.5 text-xs font-bold text-white border border-white/25"
          >
            <span>Open Supabase</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <ol className="list-decimal list-inside text-xs text-pink-50/90 space-y-1 leading-relaxed">
          <li>Create a free project on Supabase, open <strong>SQL Editor → New Query</strong>, paste the SQL below, and click <strong>Run</strong>.</li>
          <li>Go to <strong>Authentication → Users → Add User</strong> and create your owner email &amp; password (check <em>Auto Confirm</em>).</li>
          <li>In <strong>Authentication → Sign In / Providers</strong>, turn OFF <em>Allow new users to sign up</em> so only you can edit media.</li>
          <li>Copy your <strong>Project URL</strong> and <strong>Publishable / Anon Key</strong> from <em>Project Settings → API</em> into Step 2.</li>
        </ol>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              copyText(
                "sql",
                SUPABASE_SCHEMA_SQL,
                "Copied supabase/schema.sql! Paste it into Supabase SQL Editor and click Run."
              )
            }
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/25 hover:bg-emerald-500/38 px-4 py-2 text-xs font-bold text-emerald-50 border border-emerald-300/40"
          >
            {copiedKey === "sql" ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copiedKey === "sql" ? "SQL Copied!" : "Copy SQL Setup Script"}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowSql((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/12 hover:bg-white/22 px-3.5 py-2 text-xs font-bold text-white border border-white/20"
          >
            {showSql ? "Hide SQL" : "Preview SQL"}
          </button>
        </div>

        {showSql && (
          <pre className="dream-scroll max-h-56 overflow-auto rounded-xl bg-black/50 p-3 text-[11px] text-emerald-100/90 border border-white/15 whitespace-pre">
            {SUPABASE_SCHEMA_SQL}
          </pre>
        )}
      </div>

      {/* 5. STEP 2: CONNECT PROJECT CREDENTIALS (PUBLIC ANON KEY ONLY) */}
      <form
        onSubmit={handleSaveConfig}
        className="rounded-2xl bg-white/8 border border-white/18 p-4 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-display text-xl font-bold text-white">
            Step 2: Connect Your Supabase Project
          </h4>
          {cloudConfig.configSource !== "none" && (
            <span className="text-[11px] rounded-full bg-white/12 px-2.5 py-0.5 text-pink-100 border border-white/20">
              Source: {cloudConfig.configSource}
            </span>
          )}
        </div>

        {cloudConfig.configSource === "build" || cloudConfig.configSource === "env" ? (
          <p className="text-xs text-emerald-100">
            This published website already has your permanent cloud project built in! Every
            guest phone loads your media automatically.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-pink-100">
                  Supabase Project URL
                </span>
                <input
                  type="url"
                  required
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://your-project-ref.supabase.co"
                  className="w-full rounded-xl bg-black/30 border border-white/25 px-3 py-2 text-xs text-white placeholder:text-pink-100/40 focus:outline-none focus:border-pink-300"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-pink-100">
                  Storage Bucket Name
                </span>
                <input
                  type="text"
                  value={bucketInput}
                  onChange={(e) => setBucketInput(e.target.value)}
                  placeholder="birthday-media"
                  className="w-full rounded-xl bg-black/30 border border-white/25 px-3 py-2 text-xs text-white placeholder:text-pink-100/40 focus:outline-none focus:border-pink-300"
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-pink-100">
                Public Publishable / Anon Key{" "}
                <span className="text-pink-200/70 font-normal">
                  (safe public read key — NEVER paste secret service_role key)
                </span>
              </span>
              <input
                type="text"
                required
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
                className="w-full rounded-xl bg-black/30 border border-white/25 px-3 py-2 text-xs text-white font-mono placeholder:text-pink-100/40 focus:outline-none focus:border-pink-300"
              />
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={working}
                className="btn-magic inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold text-white border border-white/50 disabled:opacity-60"
              >
                {working ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Cloud className="w-3.5 h-3.5" />
                )}
                <span>Save &amp; Test Connection</span>
              </button>
              {cloudConfig.configSource === "local" && (
                <button
                  type="button"
                  disabled={working}
                  onClick={handleDisconnect}
                  className="rounded-full bg-white/12 hover:bg-white/22 px-4 py-2 text-xs font-bold text-pink-100 border border-white/20"
                >
                  Disconnect
                </button>
              )}
            </div>
          </>
        )}
      </form>

      {/* 6. STEP 3: SECURE OWNER SIGN-IN (Zero hardcoded passwords) */}
      {cloudStatus.configured && (
        <div className="rounded-2xl bg-white/8 border border-white/18 p-4 space-y-3">
          <h4 className="font-display text-xl font-bold text-white flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-200" />
            Step 3: Owner Sign-In (Unlocks Uploads &amp; Migration)
          </h4>
          {cloudStatus.ownerEmail ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emerald-500/15 border border-emerald-300/35 px-4 py-3 text-xs">
              <span className="text-emerald-50">
                Signed in as <strong>{cloudStatus.ownerEmail}</strong>. All uploads,
                replacements, deletions, and letter saves now sync permanently to cloud
                storage!
              </span>
              <button
                type="button"
                disabled={working}
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 px-3.5 py-1.5 font-bold text-white border border-white/25"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleSignIn} className="space-y-3">
              <p className="text-xs text-pink-100/75">
                Guests never see a login screen — they view all cloud media automatically.
                Sign in with your Supabase user account only when adding, replacing, or
                migrating files.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="email"
                  required
                  value={ownerEmail}
                  onChange={(e) => setOwnerEmail(e.target.value)}
                  placeholder="Owner email address"
                  autoComplete="username"
                  className="w-full rounded-xl bg-black/30 border border-white/25 px-3 py-2 text-xs text-white placeholder:text-pink-100/45 focus:outline-none focus:border-pink-300"
                />
                <input
                  type="password"
                  required
                  value={ownerPassword}
                  onChange={(e) => setOwnerPassword(e.target.value)}
                  placeholder="Owner password"
                  autoComplete="current-password"
                  className="w-full rounded-xl bg-black/30 border border-white/25 px-3 py-2 text-xs text-white placeholder:text-pink-100/45 focus:outline-none focus:border-pink-300"
                />
              </div>
              <button
                type="submit"
                disabled={working}
                className="btn-magic inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold text-white border border-white/50 disabled:opacity-60"
              >
                {working ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Lock className="w-3.5 h-3.5" />
                )}
                <span>Sign In as Owner</span>
              </button>
            </form>
          )}
        </div>
      )}

      {/* 7. STEP 4: ONE-TAP NON-DESTRUCTIVE LOCAL → CLOUD MIGRATION */}
      {cloudStatus.schemaReady && cloudStatus.bucketReady && (
        <div className="rounded-2xl bg-gradient-to-br from-pink-500/18 via-purple-500/18 to-sky-500/18 border border-pink-200/45 p-4 space-y-3">
          <div>
            <h4 className="font-display text-xl font-bold text-white flex items-center gap-2">
              <CloudUpload className="w-5 h-5 text-pink-200" />
              Step 4: Migrate Existing Phone Files to Cloud
            </h4>
            <p className="text-xs text-pink-50/85 leading-relaxed">
              Open this page on your <strong>original phone</strong> (where your photos,
              letter, voice recording, and video already appear) and tap below. Every file
              is copied in original quality, automatically deduplicated, and{" "}
              <strong>no local file is ever deleted</strong>.
            </p>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-pink-100 cursor-pointer">
            <input
              type="checkbox"
              checked={overwriteSlots}
              onChange={(e) => setOverwriteSlots(e.target.checked)}
              className="rounded border-white/40 bg-black/30"
            />
            <span>
              Overwrite existing cloud voice / video / letter if already present (photos
              are always deduplicated safely)
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={migrating || !cloudStatus.canWrite || !localHasAny}
              onClick={handleMigrate}
              className="btn-magic inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs sm:text-sm font-bold text-white border border-white/55 disabled:opacity-50"
            >
              {migrating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CloudUpload className="w-4 h-4" />
              )}
              <span>
                {migrating
                  ? "Migrating Files Safely..."
                  : localHasAny
                  ? "Migrate Existing Local Files to Cloud"
                  : "No Local Files Found on This Device"}
              </span>
            </button>
            {!cloudStatus.canWrite && (
              <span className="text-[11px] text-amber-200">
                Sign in as Owner in Step 3 first
              </span>
            )}
          </div>

          {migrationLogs.length > 0 && (
            <div className="dream-scroll max-h-56 overflow-y-auto rounded-xl bg-black/35 border border-white/15 p-3 space-y-2">
              {migrationLogs.map((item) => (
                <div
                  key={item.key}
                  className="flex items-start gap-2.5 text-xs leading-snug"
                >
                  {item.status === "uploading" && (
                    <Loader2 className="w-4 h-4 mt-0.5 shrink-0 animate-spin text-sky-300" />
                  )}
                  {item.status === "migrated" && (
                    <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-300" />
                  )}
                  {item.status === "skipped" && (
                    <Check className="w-4 h-4 mt-0.5 shrink-0 text-amber-200" />
                  )}
                  {item.status === "error" && (
                    <XCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-300" />
                  )}
                  {item.status === "pending" && (
                    <span className="w-4 h-4 mt-0.5 shrink-0 text-center text-white/40">
                      •
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-white truncate">{item.label}</p>
                    <p
                      className={`text-[11px] ${
                        item.status === "error"
                          ? "text-rose-200"
                          : item.status === "migrated"
                          ? "text-emerald-200"
                          : "text-pink-100/70"
                      }`}
                    >
                      {item.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 8. STEP 5: SHARE ACROSS ALL PHONES AUTOMATICALLY */}
      {cloudConfig.url && cloudConfig.anonKey && (
        <div className="rounded-2xl bg-white/8 border border-white/18 p-4 space-y-3">
          <h4 className="font-display text-xl font-bold text-white flex items-center gap-2">
            <Link2 className="w-4 h-4 text-sky-300" />
            Step 5: Load Automatically on Every Phone
          </h4>

          {cloudConfig.configSource === "build" || cloudConfig.configSource === "env" ? (
            <p className="text-xs text-emerald-100">
              All set! Because your public Supabase config is built into the published site,
              simply share your normal website URL — every device opens with all your cloud
              media loaded automatically.
            </p>
          ) : (
            <div className="space-y-3 text-xs text-pink-50/90">
              <div className="rounded-xl bg-black/25 border border-white/15 p-3 space-y-2">
                <p className="font-bold text-white">
                  Option A — Works Immediately (No Republish Needed)
                </p>
                <p className="text-pink-100/75">
                  Send this link to any phone or browser. It connects automatically in
                  read-only guest mode (no login, no upload prompts) and remembers the
                  connection after refreshes:
                </p>
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      "link",
                      shareableGuestUrl,
                      "Copied shareable cross-device birthday link!"
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/28 hover:bg-sky-500/40 px-4 py-2 text-xs font-bold text-sky-50 border border-sky-300/45"
                >
                  {copiedKey === "link" ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {copiedKey === "link"
                      ? "Guest Link Copied!"
                      : "Copy Shareable Cross-Device Link"}
                  </span>
                </button>
              </div>

              <div className="rounded-xl bg-black/25 border border-white/15 p-3 space-y-2">
                <p className="font-bold text-white">
                  Option B — Permanent Bare URL (Paste into{" "}
                  <code>src/config/cloudConfig.ts</code> &amp; Republish)
                </p>
                <pre className="overflow-x-auto rounded-lg bg-black/45 p-2.5 text-[11px] text-amber-100 border border-white/12">
                  {configSnippet}
                </pre>
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      "snippet",
                      configSnippet,
                      "Copied config snippet for src/config/cloudConfig.ts!"
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 px-3.5 py-1.5 text-xs font-bold text-white border border-white/25"
                >
                  {copiedKey === "snippet" ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {copiedKey === "snippet" ? "Snippet Copied!" : "Copy Config Snippet"}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
