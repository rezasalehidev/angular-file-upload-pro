# Chunked & Resumable Uploads

![Desktop Drag & Drop, Validation and Chunked Queue](./screenshots/upload-desktop-queue.jpg)

Large video, archive, or dataset uploads are unreliable over a single HTTP request. Enabling `[chunked]="true"` slices each file cleanly into fixed byte ranges and persists completed chunk checkpoints so paused or interrupted uploads resume right where they left off.

## 1. Enable Chunked & Resumable Upload

```html
<ngx-file-upload
  endpoint="/api/uploads/chunk"
  [chunked]="true"
  [chunkSize]="2 * 1024 * 1024"
  chunkMode="multipart"
  [resumable]="true"
  [persistResumeState]="true"
  [maxRetries]="3"
  [retryDelayMs]="1500"
/>
```

## 2. Multipart vs Binary Chunk Modes

### `chunkMode="multipart"` (Default)
Each chunk sends a `FormData` payload with:
- `file` (configurable via `[fieldName]`): the chunk `Blob`
- `uploadId`: stable per-file upload ID (persisted across pauses/reloads)
- `chunkIndex`: zero-based chunk index (`0`, `1`, ...)
- `totalChunks`: total number of chunks
- `fileName` & `fileSize`

### `chunkMode="binary"`
Sends the raw chunk `Blob` in the request body with standard HTTP headers:
- `Content-Range: bytes <start>-<end>/<totalBytes>`
- `X-Upload-Id`: unique upload session ID
- `X-Chunk-Index`: zero-based chunk index
- `X-Total-Chunks`: total chunk count
- `X-File-Name`: URL-encoded file name

## 3. Syncing Resume Progress with Your Backend (`resumeStatusHandler`)

When `persistResumeState` is enabled, chunk progress is saved in `localStorage`. If users switch devices or clear storage, you can also ask your backend which chunks it already stored before resuming:

```typescript
readonly checkServerChunks = async (item: UploadQueueItem): Promise<number[]> => {
  const res = await fetch(`/api/uploads/status?name=${encodeURIComponent(item.name)}&size=${item.size}`);
  const data = (await res.json()) as { uploadedChunks: number[] };
  return data.uploadedChunks;
};
```

```html
<ngx-file-upload
  endpoint="/api/uploads/chunk"
  [chunked]="true"
  [resumable]="true"
  [resumeStatusHandler]="checkServerChunks"
/>
```

## 4. Custom Chunk Handler (`chunkHandler`)

Combine chunking with any multipart upload API (e.g., S3 Multipart Upload `UploadPart`) by providing `[chunkHandler]`:

```typescript
readonly handleChunk = async (ctx: UploadChunkContext) => {
  console.log(`Uploading chunk ${ctx.chunk.index + 1}/${ctx.chunk.totalChunks}`);
  const res = await fetch(`/api/s3/part?uploadId=${ctx.item.uploadId}&part=${ctx.chunk.index + 1}`, {
    method: 'PUT',
    body: ctx.chunk.blob,
    signal: ctx.signal,
  });
  ctx.onProgress({ loaded: ctx.chunk.blob.size, total: ctx.chunk.blob.size });
  return res.json();
};
```
