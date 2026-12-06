import { NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type ElementRef,
  PLATFORM_ID,
  ViewEncapsulation,
  computed,
  contentChild,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  DEFAULT_FILE_UPLOAD_CONFIG,
  DEFAULT_LABELS_EN,
  DEFAULT_LABELS_FA,
  NGX_FILE_UPLOAD_CONFIG,
} from '../config/upload-config';
import {
  buildChunkSlice,
  buildFileFingerprint,
  buildResumeStorageKey,
  calculateChunkedUploadedBytes,
  clearResumeCheckpoint,
  computeQueueStats,
  computeTotalChunks,
  findNextPendingChunkIndex,
  loadResumeCheckpoint,
  saveResumeCheckpoint,
} from '../core/chunk-engine';
import type {
  ChunkMode,
  ChunkSlice,
  ChunkUploadHandler,
  FileCategory,
  FileUploadLabels,
  FileValidatorFn,
  ResumeStatusHandler,
  TextDirection,
  UploadLayout,
  UploadMethod,
  UploadProgressSnapshot,
  UploadQueueItem,
  UploadRequestHandler,
  UploadSize,
  UploadStats,
  UploadStatus,
  UploadTheme,
  UploadValidationError,
  UploadVariant,
} from '../core/types';
import { sendXhrUpload } from '../core/upload-transport';
import {
  classifyFileCategory,
  formatBytes,
  formatEta,
  validateFilesBatch,
} from '../core/validation';
import {
  AfuDropzoneSlotDirective,
  AfuEmptySlotDirective,
  AfuFileItemSlotDirective,
  AfuSummarySlotDirective,
} from '../directives/afu-slots.directive';
import { NGX_FILE_UPLOAD_STYLES } from './ngx-file-upload.styles';
import { NGX_FILE_UPLOAD_TEMPLATE } from './ngx-file-upload.template';

const PROGRESS_THROTTLE_MIN_DELTA_BYTES = 1024;

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

function generateClientId(prefix: string): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return `${prefix}-${globalThis.crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function delayMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, Math.max(0, ms)));
}

@Component({
  selector: 'ngx-file-upload',
  exportAs: 'ngxFileUpload',
  standalone: true,
  imports: [NgTemplateOutlet],
  template: NGX_FILE_UPLOAD_TEMPLATE,
  styles: [NGX_FILE_UPLOAD_STYLES],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'afu-host',
    '[attr.data-theme]': 'resolvedTheme()',
    '[attr.data-layout]': 'resolvedLayout()',
    '[attr.data-variant]': 'resolvedVariant()',
    '[attr.data-size]': 'resolvedSize()',
    '[attr.dir]': 'resolvedDir()',
    '[style.--afu-accent]': 'resolvedAccentColor()',
  },
})
export class NgxFileUploadComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly injectedConfig = inject(NGX_FILE_UPLOAD_CONFIG, { optional: true });
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  private readonly fileInputRef = viewChild<ElementRef<HTMLInputElement>>('fileInput');
  readonly dropzoneSlot = contentChild(AfuDropzoneSlotDirective);
  readonly fileItemSlot = contentChild(AfuFileItemSlotDirective);
  readonly summarySlot = contentChild(AfuSummarySlotDirective);
  readonly emptySlot = contentChild(AfuEmptySlotDirective);

  // Upload endpoint & custom handlers
  readonly endpoint = input<string>('');
  readonly method = input<UploadMethod | undefined>(undefined);
  readonly headers = input<Readonly<Record<string, string>>>({});
  readonly fieldName = input<string | undefined>(undefined);
  readonly extraData = input<Readonly<Record<string, string | Blob>>>({});
  readonly withCredentials = input<boolean | undefined>(undefined);
  readonly uploadHandler = input<UploadRequestHandler | undefined>(undefined);
  readonly chunkHandler = input<ChunkUploadHandler | undefined>(undefined);
  readonly resumeStatusHandler = input<ResumeStatusHandler | undefined>(undefined);
  readonly disabled = input<boolean>(false);

  // Queue, Chunking & Resume controls
  readonly queue = model<ReadonlyArray<UploadQueueItem>>([]);
  readonly multiple = input<boolean | undefined>(undefined);
  readonly autoUpload = input<boolean | undefined>(undefined);
  readonly maxConcurrent = input<number | undefined>(undefined);
  readonly chunked = input<boolean | undefined>(undefined);
  readonly chunkSize = input<number | undefined>(undefined);
  readonly chunkMode = input<ChunkMode | undefined>(undefined);
  readonly resumable = input<boolean | undefined>(undefined);
  readonly persistResumeState = input<boolean | undefined>(undefined);
  readonly storageKeyPrefix = input<string | undefined>(undefined);
  readonly maxRetries = input<number | undefined>(undefined);
  readonly retryDelayMs = input<number | undefined>(undefined);

  // Validation controls
  readonly accept = input<string>('');
  readonly maxFileSize = input<number | null>(null);
  readonly minFileSize = input<number | null>(null);
  readonly maxFiles = input<number | null>(null);
  readonly maxTotalSize = input<number | null>(null);
  readonly allowDuplicates = input<boolean | undefined>(undefined);
  readonly validator = input<FileValidatorFn | undefined>(undefined);
  readonly pasteable = input<boolean | undefined>(undefined);

  // Feature visibility controls
  readonly showDropzone = input<boolean | undefined>(undefined);
  readonly showQueue = input<boolean | undefined>(undefined);
  readonly showSummary = input<boolean | undefined>(undefined);
  readonly showPreview = input<boolean | undefined>(undefined);
  readonly showProgress = input<boolean | undefined>(undefined);
  readonly showFileSize = input<boolean | undefined>(undefined);
  readonly showSpeed = input<boolean | undefined>(undefined);
  readonly showPauseResume = input<boolean | undefined>(undefined);
  readonly showRetryButton = input<boolean | undefined>(undefined);
  readonly showRemoveButton = input<boolean | undefined>(undefined);
  readonly showClearCompleted = input<boolean | undefined>(undefined);
  readonly showValidationErrors = input<boolean | undefined>(undefined);

  // Appearance & UI customization controls
  readonly theme = input<UploadTheme | undefined>(undefined);
  readonly layout = input<UploadLayout | undefined>(undefined);
  readonly variant = input<UploadVariant | undefined>(undefined);
  readonly size = input<UploadSize | undefined>(undefined);
  readonly dir = input<TextDirection | undefined>(undefined);
  readonly locale = input<string | undefined>(undefined);
  readonly accentColor = input<string | null | undefined>(undefined);
  readonly dropzoneHeight = input<string | null | undefined>(undefined);
  readonly labels = input<Partial<FileUploadLabels>>({});

  // Events
  readonly filesAdded = output<ReadonlyArray<UploadQueueItem>>();
  readonly validationRejected = output<ReadonlyArray<UploadValidationError>>();
  readonly fileUploaded = output<UploadQueueItem>();
  readonly fileError = output<{ readonly item: UploadQueueItem; readonly error: Error }>();
  readonly queueComplete = output<UploadStats>();

  // Internal reactive state
  readonly isDragging = signal<boolean>(false);
  readonly validationErrors = signal<ReadonlyArray<UploadValidationError>>([]);
  private dragDepth = 0;
  private readonly activeControllers = new Map<string, AbortController>();
  private readonly itemActionCache = new Map<string, Record<string, () => void>>();

  // Resolved config computeds
  readonly resolvedTheme = computed<UploadTheme>(
    () => this.theme() ?? this.injectedConfig?.theme ?? DEFAULT_FILE_UPLOAD_CONFIG.theme,
  );
  readonly resolvedLayout = computed<UploadLayout>(
    () => this.layout() ?? this.injectedConfig?.layout ?? DEFAULT_FILE_UPLOAD_CONFIG.layout,
  );
  readonly resolvedVariant = computed<UploadVariant>(
    () => this.variant() ?? this.injectedConfig?.variant ?? DEFAULT_FILE_UPLOAD_CONFIG.variant,
  );
  readonly resolvedSize = computed<UploadSize>(
    () => this.size() ?? this.injectedConfig?.size ?? DEFAULT_FILE_UPLOAD_CONFIG.size,
  );
  readonly resolvedLocale = computed<string>(
    () => this.locale() ?? this.injectedConfig?.locale ?? DEFAULT_FILE_UPLOAD_CONFIG.locale,
  );
  readonly isPersianUi = computed<boolean>(() =>
    this.resolvedLocale().toLowerCase().startsWith('fa'),
  );
  readonly resolvedDir = computed<'ltr' | 'rtl'>(() => {
    const cfg = this.dir() ?? this.injectedConfig?.dir ?? DEFAULT_FILE_UPLOAD_CONFIG.dir;
    if (cfg === 'ltr' || cfg === 'rtl') return cfg;
    const loc = this.resolvedLocale().toLowerCase();
    return loc.startsWith('fa') || loc.startsWith('ar') || loc.startsWith('he') ? 'rtl' : 'ltr';
  });
  readonly resolvedAccentColor = computed<string | null>(
    () =>
      this.accentColor() ??
      this.injectedConfig?.accentColor ??
      DEFAULT_FILE_UPLOAD_CONFIG.accentColor,
  );
  readonly resolvedDropzoneHeight = computed<string | null>(
    () =>
      this.dropzoneHeight() ??
      this.injectedConfig?.dropzoneHeight ??
      DEFAULT_FILE_UPLOAD_CONFIG.dropzoneHeight,
  );
  readonly resolvedMethod = computed<UploadMethod>(
    () => this.method() ?? this.injectedConfig?.method ?? DEFAULT_FILE_UPLOAD_CONFIG.method,
  );
  readonly resolvedFieldName = computed<string>(
    () =>
      this.fieldName() ?? this.injectedConfig?.fieldName ?? DEFAULT_FILE_UPLOAD_CONFIG.fieldName,
  );
  readonly resolvedWithCredentials = computed<boolean>(
    () =>
      this.withCredentials() ??
      this.injectedConfig?.withCredentials ??
      DEFAULT_FILE_UPLOAD_CONFIG.withCredentials,
  );
  readonly resolvedMultiple = computed<boolean>(
    () => this.multiple() ?? this.injectedConfig?.multiple ?? DEFAULT_FILE_UPLOAD_CONFIG.multiple,
  );
  readonly resolvedAutoUpload = computed<boolean>(
    () =>
      this.autoUpload() ??
      this.injectedConfig?.autoUpload ??
      DEFAULT_FILE_UPLOAD_CONFIG.autoUpload,
  );
  readonly resolvedMaxConcurrent = computed<number>(() =>
    Math.max(
      1,
      this.maxConcurrent() ??
        this.injectedConfig?.maxConcurrent ??
        DEFAULT_FILE_UPLOAD_CONFIG.maxConcurrent,
    ),
  );
  readonly resolvedChunked = computed<boolean>(
    () => this.chunked() ?? this.injectedConfig?.chunked ?? DEFAULT_FILE_UPLOAD_CONFIG.chunked,
  );
  readonly resolvedChunkSize = computed<number>(() =>
    Math.max(
      1,
      this.chunkSize() ?? this.injectedConfig?.chunkSize ?? DEFAULT_FILE_UPLOAD_CONFIG.chunkSize,
    ),
  );
  readonly resolvedChunkMode = computed<ChunkMode>(
    () =>
      this.chunkMode() ?? this.injectedConfig?.chunkMode ?? DEFAULT_FILE_UPLOAD_CONFIG.chunkMode,
  );
  readonly resolvedResumable = computed<boolean>(
    () =>
      this.resumable() ?? this.injectedConfig?.resumable ?? DEFAULT_FILE_UPLOAD_CONFIG.resumable,
  );
  readonly resolvedPersistResumeState = computed<boolean>(
    () =>
      this.persistResumeState() ??
      this.injectedConfig?.persistResumeState ??
      DEFAULT_FILE_UPLOAD_CONFIG.persistResumeState,
  );
  readonly resolvedStorageKeyPrefix = computed<string>(
    () =>
      this.storageKeyPrefix() ??
      this.injectedConfig?.storageKeyPrefix ??
      DEFAULT_FILE_UPLOAD_CONFIG.storageKeyPrefix,
  );
  readonly resolvedMaxRetries = computed<number>(() =>
    Math.max(
      0,
      this.maxRetries() ?? this.injectedConfig?.maxRetries ?? DEFAULT_FILE_UPLOAD_CONFIG.maxRetries,
    ),
  );
  readonly resolvedRetryDelayMs = computed<number>(() =>
    Math.max(
      0,
      this.retryDelayMs() ??
        this.injectedConfig?.retryDelayMs ??
        DEFAULT_FILE_UPLOAD_CONFIG.retryDelayMs,
    ),
  );
  readonly resolvedAllowDuplicates = computed<boolean>(
    () =>
      this.allowDuplicates() ??
      this.injectedConfig?.allowDuplicates ??
      DEFAULT_FILE_UPLOAD_CONFIG.allowDuplicates,
  );
  readonly resolvedPasteable = computed<boolean>(
    () =>
      this.pasteable() ?? this.injectedConfig?.pasteable ?? DEFAULT_FILE_UPLOAD_CONFIG.pasteable,
  );
  readonly resolvedShowDropzone = computed<boolean>(
    () =>
      this.showDropzone() ??
      this.injectedConfig?.showDropzone ??
      DEFAULT_FILE_UPLOAD_CONFIG.showDropzone,
  );
  readonly resolvedShowQueue = computed<boolean>(
    () =>
      this.showQueue() ?? this.injectedConfig?.showQueue ?? DEFAULT_FILE_UPLOAD_CONFIG.showQueue,
  );
  readonly resolvedShowSummary = computed<boolean>(
    () =>
      this.showSummary() ??
      this.injectedConfig?.showSummary ??
      DEFAULT_FILE_UPLOAD_CONFIG.showSummary,
  );
  readonly resolvedShowPreview = computed<boolean>(
    () =>
      this.showPreview() ??
      this.injectedConfig?.showPreview ??
      DEFAULT_FILE_UPLOAD_CONFIG.showPreview,
  );
  readonly resolvedShowProgress = computed<boolean>(
    () =>
      this.showProgress() ??
      this.injectedConfig?.showProgress ??
      DEFAULT_FILE_UPLOAD_CONFIG.showProgress,
  );
  readonly resolvedShowFileSize = computed<boolean>(
    () =>
      this.showFileSize() ??
      this.injectedConfig?.showFileSize ??
      DEFAULT_FILE_UPLOAD_CONFIG.showFileSize,
  );
  readonly resolvedShowSpeed = computed<boolean>(
    () =>
      this.showSpeed() ?? this.injectedConfig?.showSpeed ?? DEFAULT_FILE_UPLOAD_CONFIG.showSpeed,
  );
  readonly resolvedShowPauseResume = computed<boolean>(
    () =>
      this.showPauseResume() ??
      this.injectedConfig?.showPauseResume ??
      DEFAULT_FILE_UPLOAD_CONFIG.showPauseResume,
  );
  readonly resolvedShowRetryButton = computed<boolean>(
    () =>
      this.showRetryButton() ??
      this.injectedConfig?.showRetryButton ??
      DEFAULT_FILE_UPLOAD_CONFIG.showRetryButton,
  );
  readonly resolvedShowRemoveButton = computed<boolean>(
    () =>
      this.showRemoveButton() ??
      this.injectedConfig?.showRemoveButton ??
      DEFAULT_FILE_UPLOAD_CONFIG.showRemoveButton,
  );
  readonly resolvedShowClearCompleted = computed<boolean>(
    () =>
      this.showClearCompleted() ??
      this.injectedConfig?.showClearCompleted ??
      DEFAULT_FILE_UPLOAD_CONFIG.showClearCompleted,
  );
  readonly resolvedShowValidationErrors = computed<boolean>(
    () =>
      this.showValidationErrors() ??
      this.injectedConfig?.showValidationErrors ??
      DEFAULT_FILE_UPLOAD_CONFIG.showValidationErrors,
  );

  readonly resolvedLabels = computed<FileUploadLabels>(() => {
    const base = this.isPersianUi() ? DEFAULT_LABELS_FA : DEFAULT_LABELS_EN;
    return {
      ...base,
      ...(this.injectedConfig?.labels ?? {}),
      ...this.labels(),
    };
  });

  readonly stats = computed<UploadStats>(() => computeQueueStats(this.queue()));

  readonly hintBadges = computed<ReadonlyArray<string>>(() => {
    const hints: string[] = [];
    if (this.accept()) hints.push(this.accept());
    const maxSize = this.maxFileSize();
    if (maxSize != null) hints.push(`Max ${formatBytes(maxSize)}`);
    const maxCount = this.maxFiles();
    if (maxCount != null) hints.push(`Max ${maxCount} files`);
    if (this.resolvedChunked()) hints.push(`Chunked ${formatBytes(this.resolvedChunkSize())}`);
    return hints;
  });

  // Bound template callbacks for custom slots
  readonly openPickerBound = (): void => this.openFilePicker();
  readonly startAllBound = (): void => this.startAll();
  readonly pauseAllBound = (): void => this.pauseAll();
  readonly retryFailedBound = (): void => this.retryFailed();
  readonly clearCompletedBound = (): void => this.clearCompleted();
  readonly clearAllBound = (): void => this.clearAll();

  constructor() {
    this.destroyRef.onDestroy(() => {
      for (const controller of this.activeControllers.values()) {
        controller.abort();
      }
      this.activeControllers.clear();
      for (const item of this.queue()) {
        this.revokeItemPreview(item);
      }
    });
  }

  makeItemAction(id: string, action: 'start' | 'pause' | 'resume' | 'retry' | 'remove'): () => void {
    let map = this.itemActionCache.get(id);
    if (!map) {
      map = {
        start: () => this.startFile(id),
        pause: () => this.pauseFile(id),
        resume: () => this.resumeFile(id),
        retry: () => this.retryFile(id),
        remove: () => this.removeFile(id),
      };
      this.itemActionCache.set(id, map);
    }
    return map[action]!;
  }

  formatSize(bytes: number): string {
    return formatBytes(bytes);
  }

  formatEtaLabel(seconds: number | null): string {
    return formatEta(seconds, this.isPersianUi());
  }

  getCategoryBadge(category: FileCategory): string {
    const labels: Record<FileCategory, string> = {
      image: 'IMG',
      pdf: 'PDF',
      video: 'VID',
      audio: 'AUD',
      archive: 'ZIP',
      code: 'CODE',
      document: 'DOC',
      other: 'FILE',
    };
    return labels[category];
  }

  getStatusLabel(status: UploadStatus): string {
    const labels = this.resolvedLabels();
    const statusMap: Record<UploadStatus, string> = {
      queued: labels.statusQueued,
      uploading: labels.statusUploading,
      paused: labels.statusPaused,
      completed: labels.statusCompleted,
      error: labels.statusError,
      canceled: labels.statusCanceled,
    };
    return statusMap[status];
  }

  openFilePicker(): void {
    if (this.disabled()) return;
    const inputEl = this.fileInputRef()?.nativeElement;
    if (inputEl) {
      inputEl.value = '';
      inputEl.click();
    }
  }

  onFileInputChange(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const files = inputEl.files ? Array.from(inputEl.files) : [];
    if (files.length > 0) {
      void this.addFiles(files);
    }
    inputEl.value = '';
  }

  onDragEnter(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    if (this.disabled()) return;
    this.dragDepth += 1;
    this.isDragging.set(true);
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = this.disabled() ? 'none' : 'copy';
    }
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.dragDepth = Math.max(0, this.dragDepth - 1);
    if (this.dragDepth === 0) {
      this.isDragging.set(false);
    }
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.dragDepth = 0;
    this.isDragging.set(false);
    if (this.disabled()) return;
    const files = event.dataTransfer?.files ? Array.from(event.dataTransfer.files) : [];
    if (files.length > 0) {
      void this.addFiles(files);
    }
  }

  onHostPaste(event: ClipboardEvent): void {
    if (this.disabled() || !this.resolvedPasteable()) return;
    const files = event.clipboardData?.files ? Array.from(event.clipboardData.files) : [];
    if (files.length > 0) {
      event.preventDefault();
      void this.addFiles(files);
    }
  }

  dismissValidationErrors(): void {
    this.validationErrors.set([]);
  }

  async addFiles(rawFiles: ReadonlyArray<File>): Promise<ReadonlyArray<UploadQueueItem>> {
    const candidates = this.resolvedMultiple() ? rawFiles : rawFiles.slice(0, 1);
    const { accepted, errors } = validateFilesBatch(candidates, {
      accept: this.accept(),
      minFileSize: this.minFileSize(),
      maxFileSize: this.maxFileSize(),
      maxFiles: this.maxFiles(),
      maxTotalSize: this.maxTotalSize(),
      allowDuplicates: this.resolvedAllowDuplicates(),
      currentQueue: this.queue(),
    });

    const allErrors: UploadValidationError[] = [...errors];
    const customFn = this.validator();
    const verifiedFiles: File[] = [];

    for (const file of accepted) {
      if (!customFn) {
        verifiedFiles.push(file);
        continue;
      }
      const message = await customFn(file, this.queue());
      if (message) {
        allErrors.push({
          file,
          fileName: file.name,
          fileSize: file.size,
          code: 'custom',
          message,
        });
      } else {
        verifiedFiles.push(file);
      }
    }

    if (allErrors.length > 0) {
      this.validationErrors.set(allErrors);
      this.validationRejected.emit(allErrors);
    }

    if (verifiedFiles.length === 0) return [];

    const newItems = verifiedFiles.map((file) => this.createQueueItem(file));
    this.queue.update((prev) =>
      this.resolvedMultiple() ? [...prev, ...newItems] : [...newItems],
    );
    this.filesAdded.emit(newItems);

    if (this.resolvedAutoUpload()) {
      this.pumpQueue();
    }
    return newItems;
  }

  startAll(): void {
    this.queue.update((list) =>
      list.map((item) =>
        item.status === 'paused' || item.status === 'error'
          ? { ...item, status: 'queued', errorMessage: null }
          : item,
      ),
    );
    this.pumpQueue();
  }

  pauseAll(): void {
    const activeIds: string[] = [];
    this.queue.update((list) =>
      list.map((item) => {
        if (item.status === 'uploading') {
          activeIds.push(item.id);
          return { ...item, status: 'paused', speedBps: 0, etaSeconds: null };
        }
        return item;
      }),
    );
    for (const id of activeIds) {
      this.abortActiveItem(id);
    }
  }

  retryFailed(): void {
    this.queue.update((list) =>
      list.map((item) =>
        item.status === 'error'
          ? { ...item, status: 'queued', retryCount: 0, errorMessage: null }
          : item,
      ),
    );
    this.pumpQueue();
  }

  clearCompleted(): void {
    const remaining: UploadQueueItem[] = [];
    for (const item of this.queue()) {
      if (item.status === 'completed') {
        this.cleanupRemovedItem(item);
      } else {
        remaining.push(item);
      }
    }
    this.queue.set(remaining);
  }

  clearAll(): void {
    for (const item of this.queue()) {
      this.abortActiveItem(item.id);
      this.cleanupRemovedItem(item);
    }
    this.queue.set([]);
  }

  startFile(id: string): void {
    const item = this.findItem(id);
    if (!item || item.status === 'completed' || item.status === 'uploading') return;
    this.updateItem(id, { status: 'queued', errorMessage: null });
    this.pumpQueue();
  }

  pauseFile(id: string): void {
    if (!this.resolvedResumable()) return;
    const item = this.findItem(id);
    if (!item || item.status !== 'uploading') return;
    this.updateItem(id, { status: 'paused', speedBps: 0, etaSeconds: null });
    this.abortActiveItem(id);
  }

  resumeFile(id: string): void {
    if (!this.resolvedResumable()) return;
    const item = this.findItem(id);
    if (!item || item.status !== 'paused') return;
    this.updateItem(id, { status: 'queued', errorMessage: null });
    this.pumpQueue();
  }

  retryFile(id: string): void {
    const item = this.findItem(id);
    if (!item || (item.status !== 'error' && item.status !== 'canceled')) return;
    this.updateItem(id, { status: 'queued', retryCount: 0, errorMessage: null });
    this.pumpQueue();
  }

  removeFile(id: string): void {
    const target = this.findItem(id);
    if (!target) return;
    this.abortActiveItem(id);
    this.cleanupRemovedItem(target);
    this.queue.update((list) => list.filter((item) => item.id !== id));
    this.pumpQueue();
  }

  private createQueueItem(file: File): UploadQueueItem {
    const chunkSize = this.resolvedChunkSize();
    const isChunked = this.resolvedChunked();
    const totalChunks = isChunked ? computeTotalChunks(file.size, chunkSize) : 1;
    const fingerprint = buildFileFingerprint(file);
    const storageKey = buildResumeStorageKey(this.resolvedStorageKeyPrefix(), fingerprint);

    let uploadId = generateClientId('upl');
    let uploadedChunks: ReadonlyArray<number> = [];
    let uploadedBytes = 0;

    if (isChunked && this.resolvedResumable() && this.resolvedPersistResumeState()) {
      const saved = loadResumeCheckpoint(storageKey);
      if (saved && saved.chunkSize === chunkSize && saved.totalChunks === totalChunks) {
        uploadId = saved.uploadId;
        uploadedChunks = saved.uploadedChunks;
        uploadedBytes = calculateChunkedUploadedBytes(file.size, chunkSize, uploadedChunks);
      }
    }

    const progress =
      file.size > 0 ? Math.min(99, Math.round((uploadedBytes / file.size) * 100)) : 0;

    return {
      id: generateClientId('item'),
      file,
      name: file.name,
      size: file.size,
      mimeType: file.type,
      category: classifyFileCategory(file),
      status: 'queued',
      progress,
      uploadedBytes,
      totalBytes: file.size,
      speedBps: 0,
      etaSeconds: null,
      previewUrl: this.createImagePreviewUrl(file),
      chunkIndex: uploadedChunks.length,
      totalChunks,
      uploadedChunks,
      uploadId,
      retryCount: 0,
      errorMessage: null,
      response: null,
      addedAt: Date.now(),
    };
  }

  private createImagePreviewUrl(file: File): string | null {
    if (!this.isBrowser || !this.resolvedShowPreview()) return null;
    if (classifyFileCategory(file) !== 'image') return null;
    if (typeof globalThis.URL?.createObjectURL !== 'function') return null;
    try {
      return globalThis.URL.createObjectURL(file);
    } catch {
      return null;
    }
  }

  private revokeItemPreview(item: UploadQueueItem): void {
    if (!this.isBrowser || !item.previewUrl) return;
    if (typeof globalThis.URL?.revokeObjectURL !== 'function') return;
    try {
      globalThis.URL.revokeObjectURL(item.previewUrl);
    } catch {
      // Ignore already-revoked object URLs.
    }
  }

  private cleanupRemovedItem(item: UploadQueueItem): void {
    this.revokeItemPreview(item);
    this.itemActionCache.delete(item.id);
    if (this.resolvedPersistResumeState()) {
      const key = buildResumeStorageKey(
        this.resolvedStorageKeyPrefix(),
        buildFileFingerprint(item.file),
      );
      clearResumeCheckpoint(key);
    }
  }

  private abortActiveItem(id: string): void {
    const controller = this.activeControllers.get(id);
    if (controller) {
      controller.abort();
      this.activeControllers.delete(id);
    }
  }

  private pumpQueue(): void {
    const limit = this.resolvedMaxConcurrent();
    const list = this.queue();
    const activeCount = list.filter((i) => i.status === 'uploading').length;
    const slotsAvailable = Math.max(0, limit - activeCount);
    if (slotsAvailable === 0) return;

    const candidates = list.filter((i) => i.status === 'queued').slice(0, slotsAvailable);
    for (const nextItem of candidates) {
      void this.executeUpload(nextItem.id);
    }
  }

  private async executeUpload(id: string): Promise<void> {
    const initial = this.findItem(id);
    if (!initial || initial.status !== 'queued') return;

    const controller = new AbortController();
    this.activeControllers.set(id, controller);
    this.updateItem(id, { status: 'uploading', errorMessage: null });

    try {
      const response = this.resolvedChunked()
        ? await this.uploadInChunks(id, controller.signal)
        : await this.uploadSingleRequest(id, controller.signal);

      const finished = this.findItem(id);
      if (!finished || finished.status !== 'uploading') return;

      this.clearSavedCheckpoint(finished);
      this.updateItem(id, {
        status: 'completed',
        progress: 100,
        uploadedBytes: finished.totalBytes,
        speedBps: 0,
        etaSeconds: 0,
        response,
      });

      const updated = this.findItem(id);
      if (updated) this.fileUploaded.emit(updated);
      this.emitCompleteIfQueueSettled();
    } catch (error) {
      if (isAbortError(error) || controller.signal.aborted) {
        return;
      }
      await this.handleUploadFailure(id, error);
    } finally {
      this.activeControllers.delete(id);
      this.pumpQueue();
    }
  }

  private async uploadSingleRequest(id: string, signal: AbortSignal): Promise<unknown> {
    const item = this.findItem(id);
    if (!item) throw new Error('Queue item no longer exists.');

    const startedAt = Date.now();
    const onProgress = this.createProgressUpdater(id, 0, item.totalBytes, startedAt);
    const customHandler = this.uploadHandler();

    if (customHandler) {
      return customHandler({
        item,
        endpoint: this.endpoint(),
        method: this.resolvedMethod(),
        headers: this.headers(),
        fieldName: this.resolvedFieldName(),
        extraData: this.extraData(),
        withCredentials: this.resolvedWithCredentials(),
        signal,
        onProgress,
      });
    }

    const endpointUrl = this.endpoint();
    if (!endpointUrl) {
      throw new Error('Either [endpoint] or [uploadHandler] must be provided.');
    }

    const form = new FormData();
    form.append(this.resolvedFieldName(), item.file, item.name);
    for (const [k, v] of Object.entries(this.extraData())) {
      form.append(k, v);
    }

    const result = await sendXhrUpload({
      url: endpointUrl,
      method: this.resolvedMethod(),
      body: form,
      headers: this.headers(),
      withCredentials: this.resolvedWithCredentials(),
      signal,
      onProgress,
    });
    return result.body;
  }

  private async uploadInChunks(id: string, signal: AbortSignal): Promise<unknown> {
    let item = this.findItem(id);
    if (!item) throw new Error('Queue item no longer exists.');

    const chunkSize = this.resolvedChunkSize();
    const totalChunks = computeTotalChunks(item.totalBytes, chunkSize);

    const statusHandler = this.resumeStatusHandler();
    if (statusHandler && this.resolvedResumable()) {
      const serverDone = await statusHandler(item);
      const merged = Array.from(new Set([...item.uploadedChunks, ...serverDone]));
      this.updateItem(id, {
        uploadedChunks: merged,
        uploadedBytes: calculateChunkedUploadedBytes(item.totalBytes, chunkSize, merged),
      });
      item = this.findItem(id) ?? item;
    }

    let lastResponse: unknown = item.response;
    const startedAt = Date.now();
    const initialDoneBytes = calculateChunkedUploadedBytes(
      item.totalBytes,
      chunkSize,
      item.uploadedChunks,
    );

    while (true) {
      const current = this.findItem(id);
      if (!current || current.status !== 'uploading' || signal.aborted) {
        throw new DOMException('Upload paused or removed', 'AbortError');
      }

      const nextIdx = findNextPendingChunkIndex(totalChunks, current.uploadedChunks);
      if (nextIdx === null) break;

      const slice = buildChunkSlice(current.file, nextIdx, chunkSize);
      const baseBytes = calculateChunkedUploadedBytes(
        current.totalBytes,
        chunkSize,
        current.uploadedChunks,
      );
      const onChunkProgress = this.createProgressUpdater(
        id,
        baseBytes,
        current.totalBytes,
        startedAt,
        initialDoneBytes,
      );

      lastResponse = await this.sendSingleChunk(current, slice, signal, onChunkProgress);

      const afterSend = this.findItem(id);
      if (!afterSend || afterSend.status !== 'uploading') {
        throw new DOMException('Upload paused during chunk', 'AbortError');
      }

      const nextUploaded = [...afterSend.uploadedChunks, slice.index];
      const nextBytes = calculateChunkedUploadedBytes(afterSend.totalBytes, chunkSize, nextUploaded);
      const nextProgress =
        afterSend.totalBytes > 0 ? Math.min(99, Math.round((nextBytes / afterSend.totalBytes) * 100)) : 99;

      this.updateItem(id, {
        chunkIndex: nextUploaded.length,
        totalChunks,
        uploadedChunks: nextUploaded,
        uploadedBytes: nextBytes,
        progress: nextUploaded.length >= totalChunks ? 100 : nextProgress,
      });

      if (this.resolvedResumable() && this.resolvedPersistResumeState()) {
        const key = buildResumeStorageKey(
          this.resolvedStorageKeyPrefix(),
          buildFileFingerprint(afterSend.file),
        );
        saveResumeCheckpoint(key, {
          uploadId: afterSend.uploadId,
          chunkSize,
          totalChunks,
          uploadedChunks: nextUploaded,
          updatedAt: Date.now(),
        });
      }
    }

    return lastResponse;
  }

  private async sendSingleChunk(
    item: UploadQueueItem,
    chunk: ChunkSlice,
    signal: AbortSignal,
    onProgress: (snapshot: UploadProgressSnapshot) => void,
  ): Promise<unknown> {
    const customChunk = this.chunkHandler();
    if (customChunk) {
      return customChunk({
        item,
        chunk,
        chunkMode: this.resolvedChunkMode(),
        endpoint: this.endpoint(),
        method: this.resolvedMethod(),
        headers: this.headers(),
        fieldName: this.resolvedFieldName(),
        extraData: this.extraData(),
        withCredentials: this.resolvedWithCredentials(),
        signal,
        onProgress,
      });
    }

    const endpointUrl = this.endpoint();
    if (!endpointUrl) {
      throw new Error('Either [endpoint] or [chunkHandler] must be provided.');
    }

    const mode = this.resolvedChunkMode();
    if (mode === 'binary') {
      const rangeHeader =
        item.totalBytes > 0
          ? `bytes ${chunk.start}-${Math.max(chunk.start, chunk.end - 1)}/${item.totalBytes}`
          : 'bytes 0-0/0';
      const result = await sendXhrUpload({
        url: endpointUrl,
        method: this.resolvedMethod(),
        body: chunk.blob,
        headers: {
          ...this.headers(),
          'Content-Range': rangeHeader,
          'X-Upload-Id': item.uploadId,
          'X-Chunk-Index': String(chunk.index),
          'X-Total-Chunks': String(chunk.totalChunks),
          'X-File-Name': encodeURIComponent(item.name),
        },
        withCredentials: this.resolvedWithCredentials(),
        signal,
        onProgress,
      });
      return result.body;
    }

    const form = new FormData();
    form.append(this.resolvedFieldName(), chunk.blob, item.name);
    form.append('uploadId', item.uploadId);
    form.append('chunkIndex', String(chunk.index));
    form.append('totalChunks', String(chunk.totalChunks));
    form.append('fileName', item.name);
    form.append('fileSize', String(item.totalBytes));
    for (const [k, v] of Object.entries(this.extraData())) {
      form.append(k, v);
    }

    const result = await sendXhrUpload({
      url: endpointUrl,
      method: this.resolvedMethod(),
      body: form,
      headers: this.headers(),
      withCredentials: this.resolvedWithCredentials(),
      signal,
      onProgress,
    });
    return result.body;
  }

  private createProgressUpdater(
    id: string,
    baseBytes: number,
    totalBytes: number,
    startedAt: number,
    baselineLoadedBytes = 0,
  ): (snapshot: UploadProgressSnapshot) => void {
    let lastReportedBytes = baseBytes;

    return (snapshot: UploadProgressSnapshot) => {
      const current = this.findItem(id);
      if (!current || current.status !== 'uploading') return;

      const uploadedBytes = Math.min(totalBytes, baseBytes + snapshot.loaded);
      if (
        uploadedBytes < totalBytes &&
        uploadedBytes - lastReportedBytes < PROGRESS_THROTTLE_MIN_DELTA_BYTES
      ) {
        return;
      }
      lastReportedBytes = uploadedBytes;

      const elapsedSec = Math.max(0.1, (Date.now() - startedAt) / 1000);
      const sessionBytes = Math.max(0, uploadedBytes - baselineLoadedBytes);
      const speedBps = Math.round(sessionBytes / elapsedSec);
      const remainingBytes = Math.max(0, totalBytes - uploadedBytes);
      const etaSeconds = speedBps > 0 ? remainingBytes / speedBps : null;
      const progress = totalBytes > 0 ? Math.min(99, Math.round((uploadedBytes / totalBytes) * 100)) : 0;

      this.updateItem(id, { uploadedBytes, progress, speedBps, etaSeconds });
    };
  }

  private async handleUploadFailure(id: string, err: unknown): Promise<void> {
    const current = this.findItem(id);
    if (!current || current.status !== 'uploading') return;

    const maxRetries = this.resolvedMaxRetries();
    if (current.retryCount < maxRetries) {
      this.updateItem(id, {
        status: 'queued',
        retryCount: current.retryCount + 1,
        speedBps: 0,
        etaSeconds: null,
      });
      await delayMs(this.resolvedRetryDelayMs());
      return;
    }

    const errorObj = err instanceof Error ? err : new Error(String(err));
    this.updateItem(id, {
      status: 'error',
      speedBps: 0,
      etaSeconds: null,
      errorMessage: errorObj.message,
    });
    const failed = this.findItem(id);
    if (failed) {
      this.fileError.emit({ item: failed, error: errorObj });
    }
    this.emitCompleteIfQueueSettled();
  }

  private clearSavedCheckpoint(item: UploadQueueItem): void {
    if (!this.resolvedPersistResumeState()) return;
    const key = buildResumeStorageKey(
      this.resolvedStorageKeyPrefix(),
      buildFileFingerprint(item.file),
    );
    clearResumeCheckpoint(key);
  }

  private emitCompleteIfQueueSettled(): void {
    const list = this.queue();
    const stillRunning = list.some((i) => i.status === 'queued' || i.status === 'uploading');
    if (!stillRunning && list.length > 0) {
      this.queueComplete.emit(computeQueueStats(list));
    }
  }

  private findItem(id: string): UploadQueueItem | undefined {
    return this.queue().find((i) => i.id === id);
  }

  private updateItem(id: string, patch: Partial<UploadQueueItem>): void {
    this.queue.update((list) =>
      list.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  }
}
