export const NGX_FILE_UPLOAD_TEMPLATE = `
<div
  class="afu-shell"
  [attr.tabindex]="resolvedPasteable() && !disabled() ? 0 : null"
  (paste)="onHostPaste($event)"
>
  <input
    #fileInput
    type="file"
    class="afu-file-input"
    [attr.accept]="accept() || null"
    [attr.multiple]="resolvedMultiple() ? '' : null"
    [disabled]="disabled()"
    (change)="onFileInputChange($event)"
  />

  @if (resolvedShowDropzone()) {
    @if (dropzoneSlot(); as customDropzone) {
      <div
        (dragenter)="onDragEnter($event)"
        (dragover)="onDragOver($event)"
        (dragleave)="onDragLeave($event)"
        (drop)="onDrop($event)"
      >
        <ng-container
          [ngTemplateOutlet]="customDropzone.template"
          [ngTemplateOutletContext]="{
            open: openPickerBound,
            isDragging: isDragging(),
            disabled: disabled(),
            stats: stats()
          }"
        />
      </div>
    } @else {
      <div
        class="afu-dropzone"
        role="button"
        [attr.tabindex]="disabled() ? -1 : 0"
        [attr.aria-disabled]="disabled()"
        [class.afu-dropzone--dragging]="isDragging()"
        [class.afu-dropzone--disabled]="disabled()"
        [style.minHeight]="resolvedDropzoneHeight()"
        (click)="openFilePicker()"
        (keydown.enter)="openFilePicker()"
        (keydown.space)="openFilePicker(); $event.preventDefault()"
        (dragenter)="onDragEnter($event)"
        (dragover)="onDragOver($event)"
        (dragleave)="onDragLeave($event)"
        (drop)="onDrop($event)"
      >
        <div class="afu-drop-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 16V4m0 0-4 4m4-4 4 4" stroke-linecap="round" stroke-linejoin="round" />
            <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" stroke-linecap="round" />
          </svg>
        </div>

        <div class="afu-drop-copy">
          <span class="afu-drop-title">{{ resolvedLabels().dropTitle }}</span>
          <span class="afu-drop-sub">{{ resolvedLabels().dropSubtitle }}</span>
          @if (hintBadges().length > 0) {
            <div class="afu-drop-hints">
              @for (hint of hintBadges(); track hint) {
                <span class="afu-hint-pill">{{ hint }}</span>
              }
            </div>
          }
        </div>

        <button
          type="button"
          class="afu-btn afu-btn--primary"
          [disabled]="disabled()"
          (click)="openFilePicker(); $event.stopPropagation()"
        >
          {{ resolvedLabels().browseButton }}
        </button>
      </div>
    }
  }

  @if (resolvedShowValidationErrors() && validationErrors().length > 0) {
    <div class="afu-errors" role="alert">
      <div class="afu-errors-head">
        <span>
          {{ isPersianUi() ? 'فایل‌های نامعتبر' : 'Validation Errors' }} ({{ validationErrors().length }})
        </span>
        <button type="button" class="afu-btn afu-btn--ghost" (click)="dismissValidationErrors()">
          ✕
        </button>
      </div>
      @for (err of validationErrors(); track err.fileName + err.code + $index) {
        <div class="afu-error-item">
          <span>{{ err.message }}</span>
        </div>
      }
    </div>
  }

  @if (resolvedShowSummary() && queue().length > 0) {
    @if (summarySlot(); as customSummary) {
      <ng-container
        [ngTemplateOutlet]="customSummary.template"
        [ngTemplateOutletContext]="{
          $implicit: stats(),
          stats: stats(),
          startAll: startAllBound,
          pauseAll: pauseAllBound,
          retryFailed: retryFailedBound,
          clearCompleted: clearCompletedBound,
          clearAll: clearAllBound
        }"
      />
    } @else {
      <div class="afu-summary">
        <div class="afu-summary-top">
          <div class="afu-summary-stats">
            <span class="afu-stat-chip">
              <strong>{{ stats().completedCount }}/{{ stats().totalFiles }}</strong>
              <span>{{ isPersianUi() ? 'فایل' : 'files' }}</span>
            </span>
            <span class="afu-stat-chip">
              <strong>{{ formatSize(stats().uploadedBytes) }}</strong>
              <span>/ {{ formatSize(stats().totalBytes) }} ({{ stats().progress }}%)</span>
            </span>
            @if (resolvedShowSpeed() && stats().speedBps > 0) {
              <span class="afu-stat-chip">
                <strong>{{ formatSize(stats().speedBps) }}/s</strong>
              </span>
            }
          </div>

          <div class="afu-summary-actions">
            @if (stats().queuedCount > 0 || stats().pausedCount > 0) {
              <button type="button" class="afu-btn afu-btn--primary" (click)="startAll()">
                {{ resolvedLabels().uploadAll }}
              </button>
            }
            @if (resolvedShowPauseResume() && stats().uploadingCount > 0) {
              <button type="button" class="afu-btn" (click)="pauseAll()">
                {{ resolvedLabels().pauseAll }}
              </button>
            }
            @if (resolvedShowRetryButton() && stats().errorCount > 0) {
              <button type="button" class="afu-btn" (click)="retryFailed()">
                {{ resolvedLabels().retryFailed }}
              </button>
            }
            @if (resolvedShowClearCompleted() && stats().completedCount > 0) {
              <button type="button" class="afu-btn" (click)="clearCompleted()">
                {{ resolvedLabels().clearCompleted }}
              </button>
            }
          </div>
        </div>

        @if (resolvedShowProgress()) {
          <div class="afu-progress-track">
            <div
              class="afu-progress-fill"
              [class.afu-progress-fill--completed]="stats().completedCount === stats().totalFiles && stats().totalFiles > 0"
              [style.width.%]="stats().progress"
            ></div>
          </div>
        }
      </div>
    }
  }

  @if (resolvedShowQueue()) {
    @if (queue().length > 0) {
      <div class="afu-queue">
        @for (item of queue(); track item.id; let idx = $index) {
          @if (fileItemSlot(); as customItem) {
            <ng-container
              [ngTemplateOutlet]="customItem.template"
              [ngTemplateOutletContext]="{
                $implicit: item,
                item: item,
                index: idx,
                start: makeItemAction(item.id, 'start'),
                pause: makeItemAction(item.id, 'pause'),
                resume: makeItemAction(item.id, 'resume'),
                retry: makeItemAction(item.id, 'retry'),
                remove: makeItemAction(item.id, 'remove')
              }"
            />
          } @else {
            <div class="afu-item">
              @if (resolvedShowPreview()) {
                <div class="afu-thumb">
                  @if (item.previewUrl) {
                    <img [src]="item.previewUrl" [alt]="item.name" />
                  } @else {
                    <span>{{ getCategoryBadge(item.category) }}</span>
                  }
                </div>
              }

              <div class="afu-item-body">
                <div class="afu-item-row">
                  <span class="afu-item-name" [title]="item.name">{{ item.name }}</span>
                  <span class="afu-status-badge" [attr.data-status]="item.status">
                    {{ getStatusLabel(item.status) }}
                  </span>
                </div>

                <div class="afu-item-meta">
                  @if (resolvedShowFileSize()) {
                    <span>{{ formatSize(item.uploadedBytes) }} / {{ formatSize(item.size) }}</span>
                  }
                  @if (resolvedChunked() && item.totalChunks > 1) {
                    <span>
                      {{ isPersianUi() ? 'تکه' : 'Chunks' }} {{ item.uploadedChunks.length }}/{{ item.totalChunks }}
                    </span>
                  }
                  @if (resolvedShowSpeed() && item.status === 'uploading' && item.speedBps > 0) {
                    <span>{{ formatSize(item.speedBps) }}/s</span>
                    @if (item.etaSeconds !== null) {
                      <span>• {{ formatEtaLabel(item.etaSeconds) }}</span>
                    }
                  }
                </div>

                @if (resolvedShowProgress() && (item.status !== 'queued' || item.progress > 0)) {
                  <div class="afu-progress-track">
                    <div
                      class="afu-progress-fill"
                      [class.afu-progress-fill--completed]="item.status === 'completed'"
                      [class.afu-progress-fill--paused]="item.status === 'paused'"
                      [class.afu-progress-fill--error]="item.status === 'error'"
                      [style.width.%]="item.progress"
                    ></div>
                  </div>
                }

                @if (item.errorMessage) {
                  <div class="afu-item-error">{{ item.errorMessage }}</div>
                }
              </div>

              <div class="afu-item-actions">
                @if (item.status === 'queued') {
                  <button
                    type="button"
                    class="afu-btn afu-btn--icon"
                    [attr.title]="resolvedLabels().start"
                    [attr.aria-label]="resolvedLabels().start"
                    (click)="startFile(item.id)"
                  >▶</button>
                }
                @if (resolvedShowPauseResume() && resolvedResumable() && item.status === 'uploading') {
                  <button
                    type="button"
                    class="afu-btn afu-btn--icon"
                    [attr.title]="resolvedLabels().pause"
                    [attr.aria-label]="resolvedLabels().pause"
                    (click)="pauseFile(item.id)"
                  >⏸</button>
                }
                @if (resolvedShowPauseResume() && resolvedResumable() && item.status === 'paused') {
                  <button
                    type="button"
                    class="afu-btn afu-btn--icon"
                    [attr.title]="resolvedLabels().resume"
                    [attr.aria-label]="resolvedLabels().resume"
                    (click)="resumeFile(item.id)"
                  >▶</button>
                }
                @if (resolvedShowRetryButton() && item.status === 'error') {
                  <button
                    type="button"
                    class="afu-btn afu-btn--icon"
                    [attr.title]="resolvedLabels().retry"
                    [attr.aria-label]="resolvedLabels().retry"
                    (click)="retryFile(item.id)"
                  >↻</button>
                }
                @if (resolvedShowRemoveButton()) {
                  <button
                    type="button"
                    class="afu-btn afu-btn--icon"
                    [attr.title]="resolvedLabels().remove"
                    [attr.aria-label]="resolvedLabels().remove"
                    (click)="removeFile(item.id)"
                  >✕</button>
                }
              </div>
            </div>
          }
        }
      </div>
    } @else {
      @if (emptySlot(); as customEmpty) {
        <ng-container [ngTemplateOutlet]="customEmpty.template" />
      } @else if (!resolvedShowDropzone()) {
        <div class="afu-empty">{{ resolvedLabels().emptyQueue }}</div>
      }
    }
  }
</div>
`;
