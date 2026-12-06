import { InjectionToken, type EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import { DEFAULT_CHUNK_SIZE, DEFAULT_RESUME_PREFIX } from '../core/chunk-engine';
import type { FileUploadConfig, FileUploadLabels } from '../core/types';

export const DEFAULT_LABELS_EN: FileUploadLabels = {
  dropTitle: 'Drag & drop files here',
  dropSubtitle: 'Supports chunked resumable uploads, instant previews & queue control',
  browseButton: 'Browse Files',
  uploadAll: 'Start Upload',
  pauseAll: 'Pause All',
  retryFailed: 'Retry Failed',
  clearCompleted: 'Clear Done',
  clearAll: 'Clear All',
  pause: 'Pause',
  resume: 'Resume',
  retry: 'Retry',
  start: 'Upload',
  remove: 'Remove',
  emptyQueue: 'Your upload queue is empty. Drop files above to begin.',
  statusQueued: 'Queued',
  statusUploading: 'Uploading',
  statusPaused: 'Paused',
  statusCompleted: 'Completed',
  statusError: 'Failed',
  statusCanceled: 'Canceled',
};

export const DEFAULT_LABELS_FA: FileUploadLabels = {
  dropTitle: 'فایل‌ها را اینجا بکشید و رها کنید',
  dropSubtitle: 'پشتیبانی از آپلود تکه‌ای، ادامه آپلود متوقف‌شده، پیش‌نمایش تصویر و صف هوشمند',
  browseButton: 'انتخاب فایل',
  uploadAll: 'شروع آپلود',
  pauseAll: 'توقف همه',
  retryFailed: 'تلاش مجدد',
  clearCompleted: 'پاک‌کردن تکمیل‌شده‌ها',
  clearAll: 'حذف همه',
  pause: 'توقف',
  resume: 'ادامه',
  retry: 'تلاش مجدد',
  start: 'آپلود',
  remove: 'حذف',
  emptyQueue: 'صف آپلود خالی است. فایل‌ها را رها کنید یا انتخاب نمایید.',
  statusQueued: 'در صف',
  statusUploading: 'در حال آپلود',
  statusPaused: 'متوقف‌شده',
  statusCompleted: 'تکمیل شد',
  statusError: 'خطا',
  statusCanceled: 'لغو شد',
};

export const DEFAULT_FILE_UPLOAD_CONFIG: Required<Omit<FileUploadConfig, 'labels'>> = {
  theme: 'light',
  layout: 'vertical',
  variant: 'dashed',
  size: 'md',
  dir: 'auto',
  locale: 'en-US',
  accentColor: null,
  method: 'POST',
  fieldName: 'file',
  withCredentials: false,
  multiple: true,
  autoUpload: true,
  maxConcurrent: 3,
  chunked: false,
  chunkSize: DEFAULT_CHUNK_SIZE,
  chunkMode: 'multipart',
  resumable: true,
  persistResumeState: true,
  storageKeyPrefix: DEFAULT_RESUME_PREFIX,
  maxRetries: 2,
  retryDelayMs: 1200,
  allowDuplicates: false,
  pasteable: true,
  showDropzone: true,
  showQueue: true,
  showSummary: true,
  showPreview: true,
  showProgress: true,
  showFileSize: true,
  showSpeed: true,
  showPauseResume: true,
  showRetryButton: true,
  showRemoveButton: true,
  showClearCompleted: true,
  showValidationErrors: true,
  dropzoneHeight: null,
};

export const NGX_FILE_UPLOAD_CONFIG = new InjectionToken<FileUploadConfig>(
  'NGX_FILE_UPLOAD_CONFIG',
);

/**
 * Registers global defaults and custom theme/behavior for all `<ngx-file-upload>` instances.
 */
export function provideFileUploadPro(config: FileUploadConfig): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: NGX_FILE_UPLOAD_CONFIG,
      useValue: config,
    },
  ]);
}
