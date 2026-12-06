export type UploadStatus = 'queued' | 'uploading' | 'paused' | 'completed' | 'error' | 'canceled';

export type UploadMethod = 'POST' | 'PUT' | 'PATCH';

export type ChunkMode = 'multipart' | 'binary';

export type UploadLayout = 'vertical' | 'compact' | 'grid';

export type UploadVariant = 'dashed' | 'solid' | 'minimal' | 'bordered';

export type UploadTheme = 'light' | 'dark' | 'auto';

export type UploadSize = 'sm' | 'md' | 'lg';

export type TextDirection = 'auto' | 'ltr' | 'rtl';

export type FileCategory =
  | 'image'
  | 'pdf'
  | 'video'
  | 'audio'
  | 'archive'
  | 'code'
  | 'document'
  | 'other';

export type UploadValidationCode =
  | 'accept'
  | 'maxFileSize'
  | 'minFileSize'
  | 'maxFiles'
  | 'maxTotalSize'
  | 'duplicate'
  | 'custom';

export interface UploadValidationError {
  readonly file: File;
  readonly fileName: string;
  readonly fileSize: number;
  readonly code: UploadValidationCode;
  readonly message: string;
}

export interface UploadQueueItem {
  readonly id: string;
  readonly file: File;
  readonly name: string;
  readonly size: number;
  readonly mimeType: string;
  readonly category: FileCategory;
  readonly status: UploadStatus;
  readonly progress: number;
  readonly uploadedBytes: number;
  readonly totalBytes: number;
  readonly speedBps: number;
  readonly etaSeconds: number | null;
  readonly previewUrl: string | null;
  readonly chunkIndex: number;
  readonly totalChunks: number;
  readonly uploadedChunks: ReadonlyArray<number>;
  readonly uploadId: string;
  readonly retryCount: number;
  readonly errorMessage: string | null;
  readonly response: unknown;
  readonly addedAt: number;
}

export interface UploadStats {
  readonly totalFiles: number;
  readonly queuedCount: number;
  readonly uploadingCount: number;
  readonly pausedCount: number;
  readonly completedCount: number;
  readonly errorCount: number;
  readonly canceledCount: number;
  readonly totalBytes: number;
  readonly uploadedBytes: number;
  readonly progress: number;
  readonly speedBps: number;
}

export interface ChunkSlice {
  readonly index: number;
  readonly start: number;
  readonly end: number;
  readonly totalChunks: number;
  readonly blob: Blob;
}

export interface ResumeCheckpoint {
  readonly uploadId: string;
  readonly chunkSize: number;
  readonly totalChunks: number;
  readonly uploadedChunks: ReadonlyArray<number>;
  readonly updatedAt: number;
}

export interface UploadProgressSnapshot {
  readonly loaded: number;
  readonly total: number;
}

export interface UploadTransportResult {
  readonly status: number;
  readonly body: unknown;
  readonly headers: Readonly<Record<string, string>>;
}

export interface UploadRequestContext {
  readonly item: UploadQueueItem;
  readonly endpoint: string;
  readonly method: UploadMethod;
  readonly headers: Readonly<Record<string, string>>;
  readonly fieldName: string;
  readonly extraData: Readonly<Record<string, string | Blob>>;
  readonly withCredentials: boolean;
  readonly signal: AbortSignal;
  readonly onProgress: (snapshot: UploadProgressSnapshot) => void;
}

export interface UploadChunkContext extends UploadRequestContext {
  readonly chunk: ChunkSlice;
  readonly chunkMode: ChunkMode;
}

export type FileValidatorFn = (
  file: File,
  currentQueue: ReadonlyArray<UploadQueueItem>,
) => string | null | Promise<string | null>;

export type UploadRequestHandler = (ctx: UploadRequestContext) => Promise<unknown>;

export type ChunkUploadHandler = (ctx: UploadChunkContext) => Promise<unknown>;

export type ResumeStatusHandler = (item: UploadQueueItem) => Promise<ReadonlyArray<number>>;

export interface FileUploadLabels {
  readonly dropTitle: string;
  readonly dropSubtitle: string;
  readonly browseButton: string;
  readonly uploadAll: string;
  readonly pauseAll: string;
  readonly retryFailed: string;
  readonly clearCompleted: string;
  readonly clearAll: string;
  readonly pause: string;
  readonly resume: string;
  readonly retry: string;
  readonly start: string;
  readonly remove: string;
  readonly emptyQueue: string;
  readonly statusQueued: string;
  readonly statusUploading: string;
  readonly statusPaused: string;
  readonly statusCompleted: string;
  readonly statusError: string;
  readonly statusCanceled: string;
}

export interface FileUploadConfig {
  readonly theme?: UploadTheme;
  readonly layout?: UploadLayout;
  readonly variant?: UploadVariant;
  readonly size?: UploadSize;
  readonly dir?: TextDirection;
  readonly locale?: string;
  readonly accentColor?: string | null;
  readonly method?: UploadMethod;
  readonly fieldName?: string;
  readonly withCredentials?: boolean;
  readonly multiple?: boolean;
  readonly autoUpload?: boolean;
  readonly maxConcurrent?: number;
  readonly chunked?: boolean;
  readonly chunkSize?: number;
  readonly chunkMode?: ChunkMode;
  readonly resumable?: boolean;
  readonly persistResumeState?: boolean;
  readonly storageKeyPrefix?: string;
  readonly maxRetries?: number;
  readonly retryDelayMs?: number;
  readonly allowDuplicates?: boolean;
  readonly pasteable?: boolean;
  readonly showDropzone?: boolean;
  readonly showQueue?: boolean;
  readonly showSummary?: boolean;
  readonly showPreview?: boolean;
  readonly showProgress?: boolean;
  readonly showFileSize?: boolean;
  readonly showSpeed?: boolean;
  readonly showPauseResume?: boolean;
  readonly showRetryButton?: boolean;
  readonly showRemoveButton?: boolean;
  readonly showClearCompleted?: boolean;
  readonly showValidationErrors?: boolean;
  readonly dropzoneHeight?: string | null;
  readonly labels?: Partial<FileUploadLabels>;
}
