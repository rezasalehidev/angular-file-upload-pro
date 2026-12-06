import type {
  ChunkSlice,
  ResumeCheckpoint,
  UploadQueueItem,
  UploadStats,
} from './types';

export const DEFAULT_CHUNK_SIZE = 1024 * 1024;
export const DEFAULT_RESUME_PREFIX = 'afu-resume::';

export function computeTotalChunks(fileSize: number, chunkSize: number): number {
  const safeChunkSize = Math.max(1, Math.floor(chunkSize));
  if (fileSize <= 0) return 1;
  return Math.max(1, Math.ceil(fileSize / safeChunkSize));
}

export function buildChunkSlice(file: Blob, chunkIndex: number, chunkSize: number): ChunkSlice {
  const safeChunkSize = Math.max(1, Math.floor(chunkSize));
  const totalChunks = computeTotalChunks(file.size, safeChunkSize);
  const boundedIndex = Math.min(Math.max(0, chunkIndex), totalChunks - 1);
  const start = boundedIndex * safeChunkSize;
  const end = Math.min(file.size, start + safeChunkSize);
  const blob = file.size === 0 ? file : file.slice(start, end);
  return {
    index: boundedIndex,
    start,
    end,
    totalChunks,
    blob,
  };
}

export function buildFileFingerprint(
  file: Pick<File, 'name' | 'size' | 'lastModified'>,
): string {
  return `${file.name}:${file.size}:${file.lastModified ?? 0}`;
}

export function buildResumeStorageKey(prefix: string, fingerprint: string): string {
  return `${prefix || DEFAULT_RESUME_PREFIX}${fingerprint}`;
}

export function findNextPendingChunkIndex(
  totalChunks: number,
  uploadedChunks: ReadonlyArray<number>,
): number | null {
  const done = new Set(uploadedChunks);
  for (let i = 0; i < totalChunks; i += 1) {
    if (!done.has(i)) return i;
  }
  return null;
}

export function calculateChunkedUploadedBytes(
  fileSize: number,
  chunkSize: number,
  uploadedChunks: ReadonlyArray<number>,
): number {
  if (fileSize <= 0) return 0;
  const safeChunk = Math.max(1, Math.floor(chunkSize));
  let total = 0;
  for (const idx of new Set(uploadedChunks)) {
    const start = idx * safeChunk;
    if (start < fileSize) {
      total += Math.min(safeChunk, fileSize - start);
    }
  }
  return Math.min(fileSize, total);
}

function resolveStorage(): Storage | null {
  if (typeof globalThis.localStorage === 'undefined') return null;
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

export function loadResumeCheckpoint(key: string): ResumeCheckpoint | null {
  const storage = resolveStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ResumeCheckpoint>;
    if (!parsed.uploadId || !Array.isArray(parsed.uploadedChunks)) return null;
    return {
      uploadId: parsed.uploadId,
      chunkSize: Number(parsed.chunkSize) || DEFAULT_CHUNK_SIZE,
      totalChunks: Number(parsed.totalChunks) || 1,
      uploadedChunks: parsed.uploadedChunks.filter((n) => typeof n === 'number'),
      updatedAt: Number(parsed.updatedAt) || Date.now(),
    };
  } catch {
    return null;
  }
}

export function saveResumeCheckpoint(key: string, checkpoint: ResumeCheckpoint): void {
  const storage = resolveStorage();
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(checkpoint));
  } catch {
    // Quota or private-browsing storage limits should never abort uploads.
  }
}

export function clearResumeCheckpoint(key: string): void {
  const storage = resolveStorage();
  if (!storage) return;
  try {
    storage.removeItem(key);
  } catch {
    // Ignore storage removal restrictions.
  }
}

export function computeQueueStats(items: ReadonlyArray<UploadQueueItem>): UploadStats {
  let queuedCount = 0;
  let uploadingCount = 0;
  let pausedCount = 0;
  let completedCount = 0;
  let errorCount = 0;
  let canceledCount = 0;
  let totalBytes = 0;
  let uploadedBytes = 0;
  let speedBps = 0;

  for (const item of items) {
    totalBytes += item.totalBytes;
    uploadedBytes += item.status === 'completed' ? item.totalBytes : item.uploadedBytes;
    if (item.status === 'uploading') {
      speedBps += item.speedBps;
    }

    switch (item.status) {
      case 'queued':
        queuedCount += 1;
        break;
      case 'uploading':
        uploadingCount += 1;
        break;
      case 'paused':
        pausedCount += 1;
        break;
      case 'completed':
        completedCount += 1;
        break;
      case 'error':
        errorCount += 1;
        break;
      case 'canceled':
        canceledCount += 1;
        break;
    }
  }

  const progress =
    totalBytes > 0
      ? Math.min(100, Math.round((uploadedBytes / totalBytes) * 100))
      : items.length > 0 && completedCount === items.length
        ? 100
        : 0;

  return {
    totalFiles: items.length,
    queuedCount,
    uploadingCount,
    pausedCount,
    completedCount,
    errorCount,
    canceledCount,
    totalBytes,
    uploadedBytes,
    progress,
    speedBps,
  };
}
