import { DestroyRef, PLATFORM_ID, provideExperimentalZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NgxFileUploadComponent } from '../src/components/ngx-file-upload.component';
import { provideFileUploadPro } from '../src/config/upload-config';
import { buildFileFingerprint, buildResumeStorageKey, clearResumeCheckpoint } from '../src/core/chunk-engine';
import type { UploadChunkContext, UploadQueueItem, UploadRequestContext } from '../src/core/types';

const MOCK_SIGNALS = new WeakSet<object>();

function setInputSignal<T>(target: object, key: string, value: T): void {
  const existing = (target as Record<string, unknown>)[key];
  if (typeof existing === 'function' && MOCK_SIGNALS.has(existing)) {
    (existing as ReturnType<typeof signal<T>>).set(value);
    return;
  }
  const s = signal(value);
  MOCK_SIGNALS.add(s);
  Object.defineProperty(target, key, { value: s, configurable: true });
}

function makeFile(name: string, size: number, type = 'image/png', lastModified = 1700000000000): File {
  return new File([new Uint8Array(size)], name, { type, lastModified });
}

describe('NgxFileUploadComponent (Queue, Chunked Upload, Pause/Resume, Validation, UI Props)', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  function createUploader(
    options: {
      readonly providers?: unknown[];
      readonly autoUpload?: boolean;
      readonly chunked?: boolean;
      readonly chunkSize?: number;
      readonly maxConcurrent?: number;
      readonly accept?: string;
      readonly maxFileSize?: number;
      readonly maxRetries?: number;
      readonly retryDelayMs?: number;
      readonly uploadHandler?: (ctx: UploadRequestContext) => Promise<unknown>;
      readonly chunkHandler?: (ctx: UploadChunkContext) => Promise<unknown>;
    } = {},
  ): NgxFileUploadComponent {
    TestBed.configureTestingModule({
      providers: [
        provideExperimentalZonelessChangeDetection(),
        { provide: DestroyRef, useValue: { onDestroy: () => () => {} } },
        { provide: PLATFORM_ID, useValue: 'server' },
        ...((options.providers ?? []) as never[]),
      ],
    });
    const uploader = TestBed.runInInjectionContext(() => new NgxFileUploadComponent());
    if (options.autoUpload !== undefined) setInputSignal(uploader, 'autoUpload', options.autoUpload);
    if (options.chunked !== undefined) setInputSignal(uploader, 'chunked', options.chunked);
    if (options.chunkSize !== undefined) setInputSignal(uploader, 'chunkSize', options.chunkSize);
    if (options.maxConcurrent !== undefined)
      setInputSignal(uploader, 'maxConcurrent', options.maxConcurrent);
    if (options.accept !== undefined) setInputSignal(uploader, 'accept', options.accept);
    if (options.maxFileSize !== undefined)
      setInputSignal(uploader, 'maxFileSize', options.maxFileSize);
    if (options.maxRetries !== undefined) setInputSignal(uploader, 'maxRetries', options.maxRetries);
    if (options.retryDelayMs !== undefined)
      setInputSignal(uploader, 'retryDelayMs', options.retryDelayMs);
    if (options.uploadHandler !== undefined)
      setInputSignal(uploader, 'uploadHandler', options.uploadHandler);
    if (options.chunkHandler !== undefined)
      setInputSignal(uploader, 'chunkHandler', options.chunkHandler);
    return uploader;
  }

  it('applies global config and UI customization props cleanly', () => {
    const uploader = createUploader({
      providers: [
        provideFileUploadPro({
          theme: 'dark',
          layout: 'grid',
          variant: 'solid',
          locale: 'fa-IR',
          accentColor: '#10b981',
          showPreview: false,
          showSpeed: false,
        }),
      ],
    });

    expect(uploader.resolvedTheme()).toBe('dark');
    expect(uploader.resolvedLayout()).toBe('grid');
    expect(uploader.resolvedVariant()).toBe('solid');
    expect(uploader.resolvedDir()).toBe('rtl');
    expect(uploader.resolvedAccentColor()).toBe('#10b981');
    expect(uploader.resolvedShowPreview()).toBe(false);
    expect(uploader.resolvedShowSpeed()).toBe(false);
    expect(uploader.resolvedLabels().browseButton).toBe('انتخاب فایل');
  });

  it('validates files (sync + async custom validator) and emits rejection errors', async () => {
    const rejectedNames: string[] = [];
    const uploader = createUploader({
      autoUpload: false,
      accept: 'image/*',
      maxFileSize: 500,
    });
    setInputSignal(uploader, 'validator', async (file: File) =>
      file.name.includes('blocked') ? 'Blocked filename detected.' : null,
    );
    const sub = uploader.validationRejected.subscribe((errs) => {
      rejectedNames.push(...errs.map((e) => e.fileName));
    });

    const added = await uploader.addFiles([
      makeFile('ok.png', 200, 'image/png'),
      makeFile('blocked.png', 200, 'image/png'),
      makeFile('huge.png', 900, 'image/png'),
      makeFile('notes.txt', 100, 'text/plain'),
    ]);

    expect(added).toHaveLength(1);
    expect(added[0]?.name).toBe('ok.png');
    expect(rejectedNames).toEqual(['huge.png', 'notes.txt', 'blocked.png']);
    sub.unsubscribe();
  });

  it('uploads in chunks, pauses mid-stream, and resumes from the remaining chunks', async () => {
    const file = makeFile('archive.bin', 300, 'application/octet-stream', 1700000001234);
    clearResumeCheckpoint(buildResumeStorageKey('afu-resume::', buildFileFingerprint(file)));

    const uploadedIndices: number[] = [];
    let shouldPauseAfterFirst = true;
    let uploader!: NgxFileUploadComponent;

    uploader = createUploader({
      autoUpload: false,
      chunked: true,
      chunkSize: 100,
      maxRetries: 0,
      chunkHandler: async (ctx) => {
        uploadedIndices.push(ctx.chunk.index);
        if (shouldPauseAfterFirst && ctx.chunk.index === 1) {
          shouldPauseAfterFirst = false;
          uploader.pauseFile(ctx.item.id);
          return new Promise<never>((_, reject) => {
            ctx.signal.addEventListener('abort', () =>
              reject(new DOMException('Paused', 'AbortError')),
            );
          });
        }
        return { ok: true, chunk: ctx.chunk.index };
      },
    });

    const added = await uploader.addFiles([file]);
    const itemId = added[0]!.id;
    uploader.startFile(itemId);

    await vi.waitFor(() => {
      expect(uploader.queue()[0]?.status).toBe('paused');
    });
    expect(uploader.queue()[0]?.uploadedChunks).toEqual([0]);

    // Resume should skip chunk 0 and upload chunks 1 and 2
    uploader.resumeFile(itemId);
    await vi.waitFor(() => {
      expect(uploader.queue()[0]?.status).toBe('completed');
    });

    expect(uploadedIndices).toEqual([0, 1, 1, 2]);
    expect(uploader.queue()[0]?.progress).toBe(100);
  });

  it('respects maxConcurrent and retries failed uploads automatically', async () => {
    let attempts = 0;
    const completed: UploadQueueItem[] = [];

    const uploader = createUploader({
      autoUpload: true,
      maxConcurrent: 1,
      maxRetries: 1,
      retryDelayMs: 5,
      uploadHandler: async (ctx) => {
        attempts += 1;
        if (ctx.item.name === 'flaky.png' && attempts === 1) {
          throw new Error('Temporary 503');
        }
        ctx.onProgress({ loaded: ctx.item.totalBytes, total: ctx.item.totalBytes });
        return { url: `/cdn/${ctx.item.name}` };
      },
    });

    const sub = uploader.fileUploaded.subscribe((item) => completed.push(item));
    await uploader.addFiles([
      makeFile('flaky.png', 150),
      makeFile('stable.png', 180),
    ]);

    await vi.waitFor(() => {
      expect(completed).toHaveLength(2);
    });

    expect(uploader.stats().completedCount).toBe(2);
    expect(uploader.stats().progress).toBe(100);
    sub.unsubscribe();
  });

  it('compiles component template cleanly via Angular compiler without errors', async () => {
    const { parseTemplate } = await import('@angular/compiler');
    const { NGX_FILE_UPLOAD_TEMPLATE } = await import('../src/components/ngx-file-upload.template');
    const parsed = parseTemplate(NGX_FILE_UPLOAD_TEMPLATE, 'ngx-file-upload.component.html');
    expect(parsed.errors ?? []).toEqual([]);
    expect(parsed.nodes.length).toBeGreaterThan(0);
  });
});
