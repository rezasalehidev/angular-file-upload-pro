<div align="center">

# angular-file-upload-pro

**Zero-dependency, Signal-first, Zoneless & SSR-safe Angular File Upload Pro**

Drag & Drop · Multiple Upload · Live Progress & Speed/ETA · Chunked Upload · Pause & Resume Checkpoints · Image Preview · File Validation · Queue Control · 100% Customizable UI

[![npm version](https://img.shields.io/badge/npm-angular--file--upload--pro-4f46e5?style=flat-square)](https://www.npmjs.com/package/angular-file-upload-pro)
[![Angular](https://img.shields.io/badge/Angular-17.2%2B%20%7C%2018%20%7C%2019-dd0031?style=flat-square)](https://angular.dev)
[![Zoneless Ready](https://img.shields.io/badge/Zoneless%20%26%20SSR-Safe-10b981?style=flat-square)](#-features)
[![License: MIT](https://img.shields.io/badge/License-MIT-slate?style=flat-square)](./LICENSE)

</div>

---

## Visual Preview

![Desktop Drag & Drop, Validation, Image Previews and Chunked Resumable Queue](./docs/screenshots/upload-desktop-queue.jpg)

![Dark Emerald Gallery Grid and Compact Mode](./docs/screenshots/upload-grid-dark-custom.jpg)

![Fully Customizable UI via ng-template Slots, CSS Tokens and Persian RTL](./docs/screenshots/upload-custom-ui-slots.jpg)

---

## Features

| Feature | Highlight |
| :--- | :--- |
| **Drag & Drop + Paste** | Accessible dropzone, folder-safe multi-file drop, keyboard Enter/Space, clipboard Ctrl+V image paste (`[pasteable]`) |
| **Multiple Upload & Queue** | Concurrent scheduler (`[maxConcurrent]`), `startAll()`, `pauseAll()`, `retryFailed()`, `clearCompleted()`, `[(queue)]` model |
| **Live Progress, Speed & ETA** | Smooth byte-level XHR progress bars, transfer speed (`MB/s`), ETA countdown, plus aggregate queue summary bar |
| **Chunked Upload** | Automatic fixed-size slicing (`[chunked]="true"`, `[chunkSize]`), `'multipart'` FormData or `'binary'` `Content-Range` headers |
| **Pause & Resume Upload** | Mid-stream `AbortController` pause, `localStorage` checkpoint persistence (`[persistResumeState]`), and server `resumeStatusHandler` |
| **Image Preview & Badges** | Instant `URL.createObjectURL` thumbnails (auto-revoked on destroy/remove) + clean badges for PDF, Video, Audio, ZIP, Code |
| **File Validation** | `[accept]`, `[minFileSize]`, `[maxFileSize]`, `[maxFiles]`, `[maxTotalSize]`, `[allowDuplicates]`, plus async `[validator]` hook |
| **Easy UI Customization** | Toggle any UI element via boolean props, switch `layout` (`vertical` / `compact` / `grid`), tune `--afu-*` CSS tokens, or replace markup with `ng-template` slots |

---

## Installation

```bash
npm install angular-file-upload-pro
```

---

## Quick Start (3 Lines in Template)

```typescript
import { Component } from '@angular/core';
import { NgxFileUploadComponent, type UploadQueueItem } from 'angular-file-upload-pro';

@Component({
  selector: 'app-media-page',
  standalone: true,
  imports: [NgxFileUploadComponent],
  template: `
    <ngx-file-upload
      endpoint="/api/uploads"
      accept="image/*, .pdf"
      [maxFileSize]="10 * 1024 * 1024"
      (fileUploaded)="onUploaded($event)"
    />
  `,
})
export class MediaPageComponent {
  onUploaded(item: UploadQueueItem): void {
    console.log('Uploaded:', item.name, item.response);
  }
}
```

---

## Chunked & Resumable Upload

Enable automatic 2 MB chunks with mid-transfer pause/resume checkpoints in a few props:

```html
<ngx-file-upload
  endpoint="/api/uploads/chunks"
  [chunked]="true"
  [chunkSize]="2 * 1024 * 1024"
  chunkMode="binary"
  [resumable]="true"
  [persistResumeState]="true"
  [maxRetries]="3"
/>
```

Using Firebase, Supabase, TUS, or AWS S3 Presigned URLs? Pass `[uploadHandler]` or `[chunkHandler]` instead of an HTTP endpoint! See the [Chunked & Resume Guide](./docs/chunked-and-resume.md).

---

## Effortless UI Customization

You can reshape every part of `<ngx-file-upload>` at three levels:

### 1. Component Props (Fastest)
```html
<ngx-file-upload
  endpoint="/api/media"
  layout="grid"
  variant="solid"
  theme="dark"
  size="lg"
  accentColor="#10b981"
  [showSummary]="true"
  [showSpeed]="false"
  [labels]="{ dropTitle: 'Drop product photos here', browseButton: 'Select Photos' }"
/>
```

### 2. Angular `ng-template` Slots (100% Custom Markup)
Replace the dropzone, file row, summary bar, or empty state cleanly while keeping drag/drop, chunking, validation, and queue actions intact:

```html
<ngx-file-upload endpoint="/api/files">
  <ng-template afuDropzone let-open="open" let-isDragging="isDragging">
    <div class="my-custom-dropzone" [class.active]="isDragging" (click)="open()">
      <h3>Upload Your Documents</h3>
    </div>
  </ng-template>

  <ng-template afuFileItem let-item let-pause="pause" let-resume="resume" let-remove="remove">
    <div class="my-file-row">
      <strong>{{ item.name }}</strong> — {{ item.progress }}%
      @if (item.status === 'uploading') { <button (click)="pause()">Pause</button> }
      @if (item.status === 'paused') { <button (click)="resume()">Resume</button> }
      <button (click)="remove()">Delete</button>
    </div>
  </ng-template>
</ngx-file-upload>
```

### 3. Global App Defaults & `--afu-*` CSS Tokens
Read the full [Custom UI & Theming Guide](./docs/custom-ui-and-theming.md).

---

## Documentation Guides

- [**Getting Started & Custom Transports**](./docs/getting-started.md) — Setup, `provideFileUploadPro`, custom `uploadHandler` (S3 / Supabase / HttpClient)
- [**Chunked & Resumable Uploads**](./docs/chunked-and-resume.md) — Byte-range headers, checkpoints, `resumeStatusHandler`, Node/Express backend example
- [**File Validation & Upload Queue**](./docs/validation-and-queue.md) — Size/MIME/duplicate rules, async custom validators, `#uploader="ngxFileUpload"` API
- [**Custom UI, Slots & Theming**](./docs/custom-ui-and-theming.md) — Layouts (`vertical` / `compact` / `grid`), CSS tokens, Persian RTL & `ng-template` slots

---

## Complete API Reference

### Props (`Inputs & Two-Way Models`)

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `endpoint` | `string` | `''` | Upload HTTP URL (optional if `uploadHandler` / `chunkHandler` is provided) |
| `method` | `'POST' \| 'PUT' \| 'PATCH'` | `'POST'` | HTTP verb for upload requests |
| `headers` | `Record<string, string>` | `{}` | Extra HTTP headers (e.g. `Authorization`) |
| `fieldName` | `string` | `'file'` | Multipart form field name |
| `extraData` | `Record<string, string \| Blob>` | `{}` | Additional multipart form fields |
| `withCredentials` | `boolean` | `false` | Include cookies on cross-site XHR requests |
| `uploadHandler` | `UploadRequestHandler` | `undefined` | Custom async upload function (single-request mode) |
| `chunkHandler` | `ChunkUploadHandler` | `undefined` | Custom async per-chunk upload function |
| `resumeStatusHandler` | `ResumeStatusHandler` | `undefined` | Fetch completed chunk indices from server before resuming |
| `disabled` | `boolean` | `false` | Disable file picking, drop, paste, and actions |
| `queue` (model) | `UploadQueueItem[]` | `[]` | Two-way queue signal (`[(queue)]`) |
| `multiple` | `boolean` | `true` | Allow multiple files in queue |
| `autoUpload` | `boolean` | `true` | Start uploading immediately when files are added |
| `maxConcurrent` | `number` | `3` | Maximum parallel uploads |
| `chunked` | `boolean` | `false` | Split files into chunks |
| `chunkSize` | `number` | `1048576` (1 MB) | Chunk size in bytes |
| `chunkMode` | `'multipart' \| 'binary'` | `'multipart'` | Send FormData chunk metadata or raw Blob + `Content-Range` |
| `resumable` | `boolean` | `true` | Enable Pause / Resume controls & checkpoint skip |
| `persistResumeState` | `boolean` | `true` | Persist uploaded chunk indices in `localStorage` |
| `maxRetries` / `retryDelayMs` | `number` / `number` | `2` / `1200` | Auto-retry attempts and delay on transient failures |
| `accept` | `string` | `''` | Allowed extensions or MIME types (e.g. `'image/*, .pdf'`) |
| `minFileSize` / `maxFileSize` | `number \| null` | `null` | Per-file byte limits |
| `maxFiles` / `maxTotalSize` | `number \| null` | `null` | Queue count and total byte limits |
| `allowDuplicates` | `boolean` | `false` | Allow re-adding the exact same file |
| `validator` | `FileValidatorFn` | `undefined` | Sync/async custom file validator returning error string or `null` |
| `pasteable` | `boolean` | `true` | Support pasting files from clipboard when focused |
| `showDropzone` / `showQueue` | `boolean` | `true` / `true` | Toggle dropzone or queue visibility |
| `showSummary` / `showPreview` | `boolean` | `true` / `true` | Toggle summary toolbar or image/type thumbnails |
| `showProgress` / `showSpeed` | `boolean` | `true` / `true` | Toggle progress bars or speed & ETA display |
| `showFileSize` / `showValidationErrors` | `boolean` | `true` / `true` | Toggle size label or validation alert box |
| `showPauseResume` / `showRetryButton` | `boolean` | `true` / `true` | Toggle pause/resume or retry action buttons |
| `showRemoveButton` / `showClearCompleted` | `boolean` | `true` / `true` | Toggle item delete or clear-done buttons |
| `layout` | `'vertical' \| 'compact' \| 'grid'` | `'vertical'` | Switch visual layout mode |
| `variant` | `'dashed' \| 'solid' \| 'minimal' \| 'bordered'` | `'dashed'` | Dropzone container style |
| `theme` | `'light' \| 'dark' \| 'auto'` | `'light'` | Light, dark, or OS-matched color scheme |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Component spacing scale |
| `accentColor` | `string \| null` | `null` | Override brand primary color |
| `dropzoneHeight` | `string \| null` | `null` | Custom dropzone min-height (e.g. `'220px'`) |
| `locale` / `dir` | `string` / `'auto' \| 'ltr' \| 'rtl'` | `'en-US'` / `'auto'` | Built-in `'en-US'` & Persian `'fa-IR'` + RTL support |
| `labels` | `Partial<FileUploadLabels>` | `{}` | Override any UI string cleanly |

### Outputs

| Output | Payload | Description |
| :--- | :--- | :--- |
| `queueChange` | `UploadQueueItem[]` | Fires whenever items or progress/status update |
| `filesAdded` | `UploadQueueItem[]` | Fires when valid files enter the queue |
| `validationRejected` | `UploadValidationError[]` | Fires when files fail validation rules |
| `fileUploaded` | `UploadQueueItem` | Fires when an individual file reaches `completed` |
| `fileError` | `{ item, error }` | Fires when a file fails after retries |
| `queueComplete` | `UploadStats` | Fires when all queued uploads finish |

---

## Development

```bash
pnpm install
pnpm run typecheck
pnpm test
pnpm run build
```

## License

MIT © [Reza Salehi](./LICENSE)
