import type {
  FileCategory,
  UploadQueueItem,
  UploadValidationError,
} from './types';

const BYTE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB'] as const;
const BYTES_PER_KB = 1024;
const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;

const ARCHIVE_EXTS = new Set(['zip', 'rar', '7z', 'tar', 'gz', 'bz2']);
const CODE_EXTS = new Set([
  'ts',
  'tsx',
  'js',
  'jsx',
  'json',
  'html',
  'css',
  'scss',
  'py',
  'go',
  'rs',
  'md',
]);
const DOC_EXTS = new Set(['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv', 'rtf']);
const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'avif', 'bmp']);

export interface BatchValidationOptions {
  readonly accept?: string;
  readonly minFileSize?: number | null;
  readonly maxFileSize?: number | null;
  readonly maxFiles?: number | null;
  readonly maxTotalSize?: number | null;
  readonly allowDuplicates?: boolean;
  readonly currentQueue?: ReadonlyArray<UploadQueueItem>;
}

export interface BatchValidationResult {
  readonly accepted: ReadonlyArray<File>;
  readonly errors: ReadonlyArray<UploadValidationError>;
}

export function extractFileExtension(fileName: string): string {
  const dot = fileName.lastIndexOf('.');
  if (dot <= 0 || dot === fileName.length - 1) return '';
  return fileName.slice(dot + 1).toLowerCase();
}

export function classifyFileCategory(file: Pick<File, 'name' | 'type'>): FileCategory {
  const mime = (file.type || '').toLowerCase();
  const ext = extractFileExtension(file.name);
  if (mime.startsWith('image/') || IMAGE_EXTS.has(ext)) return 'image';
  if (mime === 'application/pdf' || ext === 'pdf') return 'pdf';
  if (mime.startsWith('video/')) return 'video';
  if (mime.startsWith('audio/')) return 'audio';
  if (ARCHIVE_EXTS.has(ext)) return 'archive';
  if (CODE_EXTS.has(ext)) return 'code';
  if (DOC_EXTS.has(ext)) return 'document';
  return 'other';
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const exp = Math.min(
    BYTE_UNITS.length - 1,
    Math.floor(Math.log(bytes) / Math.log(BYTES_PER_KB)),
  );
  const value = bytes / BYTES_PER_KB ** exp;
  const formatted = exp === 0 ? `${Math.round(value)}` : value.toFixed(value >= 100 ? 0 : 1);
  return `${formatted} ${BYTE_UNITS[exp]}`;
}

export function formatEta(seconds: number | null, persian = false): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return '';
  const rounded = Math.ceil(seconds);
  if (rounded < SECONDS_PER_MINUTE) {
    return persian ? `${rounded} ثانیه` : `${rounded}s`;
  }
  if (rounded < SECONDS_PER_HOUR) {
    const mins = Math.floor(rounded / SECONDS_PER_MINUTE);
    const secs = rounded % SECONDS_PER_MINUTE;
    return persian ? `${mins}د ${secs}ث` : `${mins}m ${secs}s`;
  }
  const hrs = Math.floor(rounded / SECONDS_PER_HOUR);
  const mins = Math.floor((rounded % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  return persian ? `${hrs}س ${mins}د` : `${hrs}h ${mins}m`;
}

export function parseAcceptRules(accept: string | undefined): readonly string[] {
  if (!accept || !accept.trim()) return [];
  return accept
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter((token) => token.length > 0);
}

export function matchesAccept(file: Pick<File, 'name' | 'type'>, rules: readonly string[]): boolean {
  if (rules.length === 0) return true;
  const mime = (file.type || '').toLowerCase();
  const ext = extractFileExtension(file.name);

  return rules.some((rule) => {
    if (rule === '*' || rule === '*/*') return true;
    if (rule.startsWith('.')) return ext === rule.slice(1);
    if (rule.endsWith('/*')) {
      const prefix = rule.slice(0, -1);
      return mime.startsWith(prefix);
    }
    return mime === rule;
  });
}

function buildError(
  file: File,
  code: UploadValidationError['code'],
  message: string,
): UploadValidationError {
  return { file, fileName: file.name, fileSize: file.size, code, message };
}

function fileIdentityKey(file: Pick<File, 'name' | 'size' | 'lastModified'>): string {
  return `${file.name}::${file.size}::${file.lastModified ?? 0}`;
}

/**
 * Validates a candidate batch of dropped or browsed files against queue and size rules.
 */
export function validateFilesBatch(
  files: ReadonlyArray<File>,
  options: BatchValidationOptions = {},
): BatchValidationResult {
  const accepted: File[] = [];
  const errors: UploadValidationError[] = [];
  const rules = parseAcceptRules(options.accept);
  const existing = options.currentQueue ?? [];
  const seenKeys = new Set(existing.map((item) => fileIdentityKey(item.file)));
  let totalBytes = existing.reduce((sum, item) => sum + item.size, 0);

  for (const file of files) {
    if (options.maxFiles != null && existing.length + accepted.length >= options.maxFiles) {
      errors.push(buildError(file, 'maxFiles', `Maximum ${options.maxFiles} files allowed.`));
      continue;
    }

    const key = fileIdentityKey(file);
    if (!options.allowDuplicates && seenKeys.has(key)) {
      errors.push(buildError(file, 'duplicate', `"${file.name}" is already in the queue.`));
      continue;
    }

    if (!matchesAccept(file, rules)) {
      errors.push(buildError(file, 'accept', `"${file.name}" does not match allowed file types.`));
      continue;
    }

    if (options.minFileSize != null && file.size < options.minFileSize) {
      errors.push(
        buildError(
          file,
          'minFileSize',
          `"${file.name}" is smaller than ${formatBytes(options.minFileSize)}.`,
        ),
      );
      continue;
    }

    if (options.maxFileSize != null && file.size > options.maxFileSize) {
      errors.push(
        buildError(
          file,
          'maxFileSize',
          `"${file.name}" exceeds max size of ${formatBytes(options.maxFileSize)}.`,
        ),
      );
      continue;
    }

    if (options.maxTotalSize != null && totalBytes + file.size > options.maxTotalSize) {
      errors.push(
        buildError(
          file,
          'maxTotalSize',
          `Adding "${file.name}" exceeds total limit of ${formatBytes(options.maxTotalSize)}.`,
        ),
      );
      continue;
    }

    seenKeys.add(key);
    totalBytes += file.size;
    accepted.push(file);
  }

  return { accepted, errors };
}
