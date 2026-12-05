import type { CloudConfig } from "../types/journey";
import schemaSql from "../../supabase/schema.sql?raw";

/**
 * Verified Supabase Free Plan limits ($0/month):
 * - 1 GB persistent file storage total
 * - 50 MB maximum single file upload size
 * - 500 MB PostgreSQL database
 * - 5 GB uncached + 5 GB cached monthly egress
 * - Free projects pause after 7 days of inactivity
 */
export const CLOUD_FREE_LIMITS = {
  maxFileBytes: 50 * 1024 * 1024, // 50 MB
  maxTotalStorageBytes: 1024 * 1024 * 1024, // 1 GB
  maxDatabaseBytes: 500 * 1024 * 1024, // 500 MB
  defaultBucket: "birthday-media",
} as const;

export const SUPABASE_SCHEMA_SQL = schemaSql;

/**
 * PUBLISHED CROSS-DEVICE CONFIG (Safe public client values ONLY — NEVER paste service_role key!)
 *
 * Once you create your free Supabase project and run supabase/schema.sql:
 *   1. Paste your Project URL and Publishable/Anon Key below
 *   2. Republish the website
 *   3. Every phone and browser opening the published URL will automatically load
 *      your exact photos, birthday letter, voice recording, video, and secret message.
 */
export const PUBLISHED_CLOUD_CONFIG = {
  url: "", // e.g. "https://your-project-ref.supabase.co"
  anonKey: "", // e.g. "eyJhbGciOi..." (public anon / publishable key ONLY)
  bucket: CLOUD_FREE_LIMITS.defaultBucket,
};

const LOCAL_CLOUD_CONFIG_KEY = "mbj_spect_suu_cloud_config_v1";

function normalizeUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, "");
}

function isValidSupabaseUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.hostname === "localhost";
  } catch {
    return false;
  }
}

export function encodeShareableCloudToken(cfg: {
  url: string;
  anonKey: string;
  bucket?: string;
}): string {
  const payload = JSON.stringify({
    u: normalizeUrl(cfg.url),
    k: cfg.anonKey.trim(),
    b: (cfg.bucket || CLOUD_FREE_LIMITS.defaultBucket).trim(),
  });
  const base64 = btoa(unescape(encodeURIComponent(payload)));
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeShareableCloudToken(
  token: string
): { url: string; anonKey: string; bucket: string } | null {
  try {
    const padded = token.replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(escape(atob(padded)));
    const parsed = JSON.parse(json) as { u?: string; k?: string; b?: string };
    if (
      typeof parsed.u === "string" &&
      typeof parsed.k === "string" &&
      isValidSupabaseUrl(parsed.u) &&
      parsed.k.trim().length > 16
    ) {
      return {
        url: normalizeUrl(parsed.u),
        anonKey: parsed.k.trim(),
        bucket:
          typeof parsed.b === "string" && parsed.b.trim()
            ? parsed.b.trim()
            : CLOUD_FREE_LIMITS.defaultBucket,
      };
    }
  } catch {
    // ignore malformed share token
  }
  return null;
}

export function loadSavedLocalCloudConfig(): {
  url: string;
  anonKey: string;
  bucket: string;
} | null {
  try {
    const raw = localStorage.getItem(LOCAL_CLOUD_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      url?: string;
      anonKey?: string;
      bucket?: string;
    };
    if (
      typeof parsed.url === "string" &&
      typeof parsed.anonKey === "string" &&
      isValidSupabaseUrl(parsed.url) &&
      parsed.anonKey.trim().length > 16
    ) {
      return {
        url: normalizeUrl(parsed.url),
        anonKey: parsed.anonKey.trim(),
        bucket:
          typeof parsed.bucket === "string" && parsed.bucket.trim()
            ? parsed.bucket.trim()
            : CLOUD_FREE_LIMITS.defaultBucket,
      };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function saveLocalCloudConfig(cfg: {
  url: string;
  anonKey: string;
  bucket?: string;
}): CloudConfig {
  const cleanUrl = normalizeUrl(cfg.url);
  const cleanKey = cfg.anonKey.trim();
  const cleanBucket = (cfg.bucket || CLOUD_FREE_LIMITS.defaultBucket).trim();
  if (!isValidSupabaseUrl(cleanUrl)) {
    throw new Error(
      "Please enter a valid HTTPS Supabase Project URL (for example, https://abcxyz.supabase.co)."
    );
  }
  if (cleanKey.length < 20) {
    throw new Error("Please enter your Supabase public Publishable / Anon Key.");
  }
  // Guard against accidental paste of dangerous service_role JWT
  try {
    const parts = cleanKey.split(".");
    if (parts.length === 3) {
      const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
      if (payload?.role === "service_role") {
        throw new Error(
          "Security Warning: Do NOT use the secret service_role key in a browser website. Please use the public anon / publishable key instead."
        );
      }
    }
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("Security Warning:")) {
      throw err;
    }
  }

  localStorage.setItem(
    LOCAL_CLOUD_CONFIG_KEY,
    JSON.stringify({ url: cleanUrl, anonKey: cleanKey, bucket: cleanBucket })
  );
  return {
    url: cleanUrl,
    anonKey: cleanKey,
    bucket: cleanBucket,
    configSource: "local",
  };
}

export function clearLocalCloudConfig(): void {
  try {
    localStorage.removeItem(LOCAL_CLOUD_CONFIG_KEY);
  } catch {
    // ignore
  }
}

export function resolveCloudConfig(): CloudConfig {
  // 1. Build-time Vite environment variables
  const envUrl =
    typeof import.meta !== "undefined" && import.meta.env?.VITE_SUPABASE_URL
      ? normalizeUrl(String(import.meta.env.VITE_SUPABASE_URL))
      : "";
  const envKey =
    typeof import.meta !== "undefined" && import.meta.env?.VITE_SUPABASE_ANON_KEY
      ? String(import.meta.env.VITE_SUPABASE_ANON_KEY).trim()
      : "";
  const envBucket =
    typeof import.meta !== "undefined" && import.meta.env?.VITE_SUPABASE_BUCKET
      ? String(import.meta.env.VITE_SUPABASE_BUCKET).trim()
      : CLOUD_FREE_LIMITS.defaultBucket;

  if (envUrl && envKey && isValidSupabaseUrl(envUrl)) {
    return { url: envUrl, anonKey: envKey, bucket: envBucket, configSource: "env" };
  }

  // 2. Hardcoded public config in src/config/cloudConfig.ts (recommended for published URL)
  const pubUrl = normalizeUrl(PUBLISHED_CLOUD_CONFIG.url);
  const pubKey = PUBLISHED_CLOUD_CONFIG.anonKey.trim();
  if (pubUrl && pubKey && isValidSupabaseUrl(pubUrl)) {
    return {
      url: pubUrl,
      anonKey: pubKey,
      bucket: PUBLISHED_CLOUD_CONFIG.bucket || CLOUD_FREE_LIMITS.defaultBucket,
      configSource: "build",
    };
  }

  // 3. Shareable guest link parameter (?cloud=...) — persists automatically for refreshes!
  if (typeof window !== "undefined") {
    try {
      const params = new URLSearchParams(window.location.search);
      const token = params.get("cloud");
      if (token) {
        const decoded = decodeShareableCloudToken(token);
        if (decoded) {
          try {
            localStorage.setItem(LOCAL_CLOUD_CONFIG_KEY, JSON.stringify(decoded));
          } catch {
            // ignore private browsing restriction
          }
          return { ...decoded, configSource: "url" };
        }
      }
    } catch {
      // ignore URL parsing issue
    }
  }

  // 4. Owner-configured browser settings
  const local = loadSavedLocalCloudConfig();
  if (local) {
    return { ...local, configSource: "local" };
  }

  return {
    url: "",
    anonKey: "",
    bucket: CLOUD_FREE_LIMITS.defaultBucket,
    configSource: "none",
  };
}

export function buildConfigFileSnippet(cfg: {
  url: string;
  anonKey: string;
  bucket?: string;
}): string {
  return `export const PUBLISHED_CLOUD_CONFIG = {\n  url: "${normalizeUrl(cfg.url)}",\n  anonKey: "${cfg.anonKey.trim()}",\n  bucket: "${(cfg.bucket || CLOUD_FREE_LIMITS.defaultBucket).trim()}",\n};`;
}
