# File Validation & Upload Queue Control

## 1. Built-in Validation Rules

Every dropped, browsed, or pasted file is validated before entering the queue:

```html
<ngx-file-upload
  endpoint="/api/docs"
  accept="image/png, image/jpeg, .pdf"
  [minFileSize]="1024"
  [maxFileSize]="15 * 1024 * 1024"
  [maxFiles]="8"
  [maxTotalSize]="60 * 1024 * 1024"
  [allowDuplicates]="false"
  (validationRejected)="onRejected($event)"
/>
```

## 2. Async & Business-Logic Custom Validator (`[validator]`)

Run async filename, image dimension, or quota checks returning an error message string (or `null` when valid):

```typescript
readonly validateImageRules: FileValidatorFn = async (file, currentQueue) => {
  if (file.name.includes('draft')) {
    return `"${file.name}" cannot contain "draft" in the filename.`;
  }
  if (currentQueue.some((i) => i.size === file.size && i.name === file.name)) {
    return 'Duplicate file already queued.';
  }
  return null;
};
```

## 3. Manual vs Auto Upload Queue & Programmatic Control

Set `[autoUpload]="false"` to let users inspect previews and organize files before clicking **Start Upload**, or drive every queue method programmatically via `#uploader="ngxFileUpload"`:

```html
<ngx-file-upload
  #uploader="ngxFileUpload"
  endpoint="/api/media"
  [autoUpload]="false"
  [(queue)]="queueItems"
  [maxConcurrent]="2"
/>

<div class="external-controls">
  <button (click)="uploader.openFilePicker()">Pick Files</button>
  <button (click)="uploader.startAll()">Upload All</button>
  <button (click)="uploader.pauseAll()">Pause Running</button>
  <button (click)="uploader.retryFailed()">Retry Errors</button>
  <button (click)="uploader.clearCompleted()">Clear Done</button>
</div>
```

Available programmatic methods on `NgxFileUploadComponent`:
- `openFilePicker()` / `addFiles(files)`
- `startAll()` / `pauseAll()` / `retryFailed()` / `clearCompleted()` / `clearAll()`
- `startFile(id)` / `pauseFile(id)` / `resumeFile(id)` / `retryFile(id)` / `removeFile(id)`
- `dismissValidationErrors()`
