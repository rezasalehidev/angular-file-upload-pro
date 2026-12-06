# Custom UI, Template Slots & Theming

![Fully Customizable UI via ng-template Slots, CSS Tokens and Persian RTL](./docs/screenshots/upload-custom-ui-slots.jpg)

`angular-file-upload-pro` makes UI changes effortless at **three levels** — choose the simplest level that fits your design system.

---

## Level 1: Toggle Features & Layouts with Props

Every visual block can be enabled, hidden, resized, or rearranged directly via component props:

```html
<ngx-file-upload
  endpoint="/api/gallery"
  layout="grid"
  variant="solid"
  theme="dark"
  size="sm"
  accentColor="#10b981"
  dropzoneHeight="180px"
  [showPreview]="true"
  [showSummary]="true"
  [showSpeed]="false"
  [showPauseResume]="true"
  [showClearCompleted]="false"
  [labels]="{
    dropTitle: 'Add gallery photos',
    browseButton: 'Select Media'
  }"
/>
```

- `layout`: `'vertical'` (default list), `'grid'` (image gallery cards), `'compact'` (slim single-row bar)
- `variant`: `'dashed'`, `'solid'`, `'bordered'`, `'minimal'`
- `theme`: `'light'`, `'dark'`, `'auto'`

---

## Level 2: Replace Any UI Section with `ng-template` Slots

Need complete control over HTML & Tailwind classes without losing Drag & Drop, Validation, Chunking, or Pause/Resume? Use the four typed slot directives:

```typescript
import {
  AfuDropzoneSlotDirective,
  AfuEmptySlotDirective,
  AfuFileItemSlotDirective,
  AfuSummarySlotDirective,
  NgxFileUploadComponent,
} from 'angular-file-upload-pro';
```

```html
<ngx-file-upload endpoint="/api/files" [chunked]="true">
  <!-- 1. Custom Dropzone -->
  <ng-template afuDropzone let-open="open" let-isDragging="isDragging" let-stats="stats">
    <div
      class="rounded-2xl border-2 p-8 text-center transition"
      [class.border-pink-500]="isDragging"
      (click)="open()"
    >
      <p class="font-bold">Drop assets here or click to browse ({{ stats.totalFiles }} queued)</p>
    </div>
  </ng-template>

  <!-- 2. Custom Summary Toolbar -->
  <ng-template afuSummary let-stats let-startAll="startAll" let-pauseAll="pauseAll">
    <div class="flex items-center justify-between py-2">
      <span>{{ stats.completedCount }} / {{ stats.totalFiles }} done ({{ stats.progress }}%)</span>
      <button (click)="startAll()">Go</button>
      <button (click)="pauseAll()">Pause</button>
    </div>
  </ng-template>

  <!-- 3. Custom Queue Row -->
  <ng-template
    afuFileItem
    let-item
    let-pause="pause"
    let-resume="resume"
    let-retry="retry"
    let-remove="remove"
  >
    <div class="custom-card">
      <span>{{ item.name }} ({{ item.progress }}%)</span>
      @if (item.status === 'uploading') { <button (click)="pause()">Pause</button> }
      @if (item.status === 'paused') { <button (click)="resume()">Resume</button> }
      @if (item.status === 'error') { <button (click)="retry()">Retry</button> }
      <button (click)="remove()">Delete</button>
    </div>
  </ng-template>

  <!-- 4. Custom Empty State -->
  <ng-template afuEmpty>
    <p class="text-muted">No files attached yet.</p>
  </ng-template>
</ngx-file-upload>
```

---

## Level 3: CSS Design Tokens (`--afu-*`) & Persian RTL

Style every surface, border, radius, font, and status color globally or per instance:

```css
ngx-file-upload.brand-uploader {
  --afu-bg: #ffffff;
  --afu-surface: #fdf4ff;
  --afu-surface-hover: #fae8ff;
  --afu-border: #d946ef;
  --afu-border-subtle: #f5d0fe;
  --afu-text: #1e1b4b;
  --afu-text-muted: #6b7280;
  --afu-accent: #c026d3;
  --afu-success: #059669;
  --afu-warning: #d97706;
  --afu-danger: #dc2626;
  --afu-radius: 18px;
  --afu-radius-sm: 12px;
}
```

### Persian (`fa-IR`) & RTL Mode

```html
<ngx-file-upload
  endpoint="/api/upload"
  locale="fa-IR"
  dir="rtl"
  accentColor="#0284c7"
/>
```
