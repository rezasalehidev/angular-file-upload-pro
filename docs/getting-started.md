# Getting Started & Custom Transports

`angular-file-upload-pro` is a standalone, Signal-first Angular component (`NgxFileUploadComponent`) that works seamlessly in Zoneless apps and SSR without external dependencies.

## 1. Install

```bash
npm install angular-file-upload-pro
```

## 2. Basic HTTP Upload

```typescript
import { Component, signal } from '@angular/core';
import {
  NgxFileUploadComponent,
  type UploadQueueItem,
  type UploadStats,
} from 'angular-file-upload-pro';

@Component({
  selector: 'app-upload-demo',
  standalone: true,
  imports: [NgxFileUploadComponent],
  template: `
    <ngx-file-upload
      endpoint="https://api.example.com/v1/files"
      [headers]="{ Authorization: 'Bearer ' + token() }"
      [extraData]="{ folder: 'avatars' }"
      accept="image/*, .pdf"
      [maxFiles]="5"
      [maxFileSize]="10 * 1024 * 1024"
      (fileUploaded)="onDone($event)"
      (queueComplete)="onAllDone($event)"
    />
  `,
})
export class UploadDemoComponent {
  readonly token = signal('my-jwt-token');

  onDone(item: UploadQueueItem): void {
    console.log('Uploaded file:', item.name, item.response);
  }

  onAllDone(stats: UploadStats): void {
    console.log('Queue finished:', stats.completedCount, 'completed');
  }
}
```

## 3. Global Defaults (`provideFileUploadPro`)

Configure theme, layout, chunk defaults, or locale across your entire app once in `app.config.ts`:

```typescript
import { ApplicationConfig } from '@angular/core';
import { provideFileUploadPro } from 'angular-file-upload-pro';

export const appConfig: ApplicationConfig = {
  providers: [
    provideFileUploadPro({
      theme: 'auto',
      layout: 'vertical',
      accentColor: '#10b981',
      chunked: true,
      chunkSize: 2 * 1024 * 1024,
      maxConcurrent: 3,
      locale: 'en-US',
    }),
  ],
};
```

## 4. Using Custom Upload Backends (`uploadHandler`)

Need to upload to AWS S3 Presigned URLs, Supabase Storage, Firebase, or an existing SDK? Pass `[uploadHandler]` and wire `onProgress` and `signal`:

```typescript
import type { UploadRequestContext } from 'angular-file-upload-pro';

readonly s3Uploader = async (ctx: UploadRequestContext) => {
  const { uploadUrl, fileKey } = await fetch('/api/presign', {
    method: 'POST',
    body: JSON.stringify({ fileName: ctx.item.name, contentType: ctx.item.mimeType }),
    signal: ctx.signal,
  }).then((r) => r.json());

  await fetch(uploadUrl, {
    method: 'PUT',
    body: ctx.item.file,
    headers: { 'Content-Type': ctx.item.mimeType },
    signal: ctx.signal,
  });

  ctx.onProgress({ loaded: ctx.item.totalBytes, total: ctx.item.totalBytes });
  return { fileKey };
};
```

```html
<ngx-file-upload [uploadHandler]="s3Uploader" />
```
