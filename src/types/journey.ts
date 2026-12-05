export type StageNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type MediaSource = "cloud" | "local";

export interface PhotoRecord {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  blob: Blob;
  caption?: string;
  createdAt: number;
  order: number;
}

export interface PhotoViewItem {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  url: string;
  caption?: string;
  createdAt: number;
  order: number;
  source: MediaSource;
  storagePath?: string;
  clientId?: string;
  hasLocalCopy?: boolean;
}

export type MediaSlotKey = "voice" | "video" | "bgMusic";

export interface MediaRecord {
  key: MediaSlotKey;
  name: string;
  mimeType: string;
  size: number;
  blob: Blob;
  updatedAt: number;
}

export interface MediaViewItem {
  key: MediaSlotKey;
  name: string;
  mimeType: string;
  size: number;
  url: string;
  updatedAt: number;
  source: MediaSource;
  storagePath?: string;
  hasLocalCopy?: boolean;
}

export interface TextContent {
  letter: string;
  secretMessage: string;
  updatedAt: number;
  source?: MediaSource;
}

export interface GuestProgress {
  currentStage: StageNumber;
  highestCompletedStage: number; // 0..8
  completedAll: boolean;
  updatedAt: number;
}

export interface StorageEstimateInfo {
  usage: number;
  quota: number;
  supported: boolean;
}

export interface CloudConfig {
  url: string;
  anonKey: string;
  bucket: string;
  configSource: "build" | "env" | "url" | "local" | "none";
}

export interface CloudConnectionStatus {
  configured: boolean;
  reachable: boolean;
  schemaReady: boolean;
  bucketReady: boolean;
  ownerEmail: string | null;
  canWrite: boolean;
  writeMode: "authenticated" | "public" | "readonly" | "unknown";
  message: string;
}

export interface LocalInventorySummary {
  photos: Array<{
    id: string;
    name: string;
    mimeType: string;
    size: number;
    caption: string;
    order: number;
    createdAt: number;
    exceedsFreeFileLimit: boolean;
  }>;
  voice: { name: string; mimeType: string; size: number; exceedsFreeFileLimit: boolean } | null;
  video: { name: string; mimeType: string; size: number; exceedsFreeFileLimit: boolean } | null;
  bgMusic: { name: string; mimeType: string; size: number; exceedsFreeFileLimit: boolean } | null;
  letterLength: number;
  secretMessageLength: number;
  totalBytes: number;
  exceedsFreeTotalQuota: boolean;
}

export interface MigrationLogEntry {
  key: string;
  label: string;
  status: "pending" | "uploading" | "migrated" | "skipped" | "error";
  detail: string;
}
