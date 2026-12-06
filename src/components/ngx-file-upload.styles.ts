export const NGX_FILE_UPLOAD_STYLES = `
.afu-host {
  --afu-bg: #ffffff;
  --afu-surface: #f8fafc;
  --afu-surface-hover: #f1f5f9;
  --afu-border: #cbd5e1;
  --afu-border-subtle: #e2e8f0;
  --afu-text: #0f172a;
  --afu-text-muted: #64748b;
  --afu-accent: #4f46e5;
  --afu-accent-soft: color-mix(in srgb, var(--afu-accent) 12%, transparent);
  --afu-success: #10b981;
  --afu-warning: #f59e0b;
  --afu-danger: #ef4444;
  --afu-radius: 14px;
  --afu-radius-sm: 10px;
  --afu-shadow: 0 8px 28px rgba(15, 23, 42, 0.06);
  --afu-font: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;

  display: block;
  font-family: var(--afu-font);
  color: var(--afu-text);
  width: 100%;
  box-sizing: border-box;
}

.afu-host[data-theme='dark'] {
  --afu-bg: #0f172a;
  --afu-surface: #1e293b;
  --afu-surface-hover: #263449;
  --afu-border: #334155;
  --afu-border-subtle: #1e293b;
  --afu-text: #f8fafc;
  --afu-text-muted: #94a3b8;
  --afu-shadow: 0 12px 32px rgba(2, 6, 23, 0.45);
}

@media (prefers-color-scheme: dark) {
  .afu-host[data-theme='auto'] {
    --afu-bg: #0f172a;
    --afu-surface: #1e293b;
    --afu-surface-hover: #263449;
    --afu-border: #334155;
    --afu-border-subtle: #1e293b;
    --afu-text: #f8fafc;
    --afu-text-muted: #94a3b8;
    --afu-shadow: 0 12px 32px rgba(2, 6, 23, 0.45);
  }
}

.afu-host *,
.afu-host *::before,
.afu-host *::after {
  box-sizing: border-box;
}

.afu-shell {
  display: flex;
  flex-direction: column;
  gap: 14px;
  background: var(--afu-bg);
  border: 1px solid var(--afu-border-subtle);
  border-radius: var(--afu-radius);
  padding: 16px;
  box-shadow: var(--afu-shadow);
  outline: none;
}

.afu-host[data-size='sm'] .afu-shell {
  padding: 12px;
  gap: 10px;
}

.afu-host[data-size='lg'] .afu-shell {
  padding: 22px;
  gap: 18px;
}

.afu-file-input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}

/* Dropzone */
.afu-dropzone {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 10px;
  min-height: 156px;
  padding: 24px 20px;
  border-radius: var(--afu-radius);
  background: var(--afu-surface);
  border: 2px dashed var(--afu-border);
  cursor: pointer;
  transition: border-color 180ms ease, background 180ms ease, transform 180ms ease, box-shadow 180ms ease;
}

.afu-host[data-variant='solid'] .afu-dropzone {
  border-style: solid;
  border-width: 1.5px;
}

.afu-host[data-variant='bordered'] .afu-dropzone {
  background: var(--afu-bg);
  border: 1.5px solid var(--afu-border);
}

.afu-host[data-variant='minimal'] .afu-dropzone {
  min-height: 82px;
  padding: 14px 16px;
  border: 1px solid var(--afu-border-subtle);
  background: transparent;
}

.afu-host[data-layout='compact'] .afu-dropzone {
  min-height: auto;
  flex-direction: row;
  justify-content: space-between;
  text-align: start;
  padding: 12px 16px;
}

.afu-host[data-layout='compact'] .afu-drop-copy {
  flex: 1;
}

.afu-dropzone:hover:not(.afu-dropzone--disabled),
.afu-dropzone--dragging {
  border-color: var(--afu-accent);
  background: var(--afu-accent-soft);
}

.afu-dropzone--dragging {
  transform: scale(1.005);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--afu-accent) 18%, transparent);
}

.afu-dropzone--disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.afu-drop-icon {
  width: 46px;
  height: 46px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  background: var(--afu-accent-soft);
  color: var(--afu-accent);
  flex-shrink: 0;
}

.afu-drop-copy {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.afu-drop-title {
  font-size: 14.5px;
  font-weight: 700;
  color: var(--afu-text);
}

.afu-drop-sub {
  font-size: 12.5px;
  color: var(--afu-text-muted);
}

.afu-drop-hints {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
  margin-top: 2px;
}

.afu-hint-pill {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--afu-bg);
  border: 1px solid var(--afu-border-subtle);
  color: var(--afu-text-muted);
}

/* Validation errors */
.afu-errors {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 12px;
  border-radius: var(--afu-radius-sm);
  background: color-mix(in srgb, var(--afu-danger) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--afu-danger) 30%, transparent);
}

.afu-errors-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  font-weight: 700;
  color: var(--afu-danger);
}

.afu-error-item {
  font-size: 12px;
  color: var(--afu-text);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

/* Summary Toolbar */
.afu-summary {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 14px;
  border-radius: var(--afu-radius-sm);
  background: var(--afu-surface);
  border: 1px solid var(--afu-border-subtle);
}

.afu-summary-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.afu-summary-stats {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  font-weight: 600;
}

.afu-stat-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 999px;
  background: var(--afu-bg);
  border: 1px solid var(--afu-border-subtle);
  color: var(--afu-text-muted);
  font-size: 11.5px;
}

.afu-stat-chip strong {
  color: var(--afu-text);
}

.afu-summary-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

/* Buttons */
.afu-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 32px;
  padding: 0 12px;
  border-radius: 9px;
  border: 1px solid var(--afu-border-subtle);
  background: var(--afu-bg);
  color: var(--afu-text);
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background 140ms ease, border-color 140ms ease, opacity 140ms ease;
}

.afu-btn:hover:not(:disabled) {
  background: var(--afu-surface-hover);
  border-color: var(--afu-border);
}

.afu-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.afu-btn--primary {
  background: var(--afu-accent);
  border-color: var(--afu-accent);
  color: #ffffff;
}

.afu-btn--primary:hover:not(:disabled) {
  filter: brightness(1.06);
  background: var(--afu-accent);
}

.afu-btn--ghost {
  background: transparent;
  border-color: transparent;
  padding: 0 8px;
  height: 26px;
  color: var(--afu-text-muted);
}

.afu-btn--icon {
  width: 28px;
  height: 28px;
  padding: 0;
  justify-content: center;
  border-radius: 8px;
}

/* Progress Bar */
.afu-progress-track {
  position: relative;
  width: 100%;
  height: 6px;
  border-radius: 999px;
  background: var(--afu-border-subtle);
  overflow: hidden;
}

.afu-progress-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--afu-accent);
  transition: width 180ms ease;
}

.afu-progress-fill--completed {
  background: var(--afu-success);
}

.afu-progress-fill--paused {
  background: var(--afu-warning);
}

.afu-progress-fill--error {
  background: var(--afu-danger);
}

/* Queue List & Grid */
.afu-queue {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.afu-host[data-layout='grid'] .afu-queue {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 12px;
}

.afu-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: var(--afu-radius-sm);
  background: var(--afu-bg);
  border: 1px solid var(--afu-border-subtle);
  transition: border-color 140ms ease, background 140ms ease;
}

.afu-host[data-layout='grid'] .afu-item {
  flex-direction: column;
  align-items: stretch;
  padding: 10px;
}

.afu-item:hover {
  border-color: var(--afu-border);
}

.afu-thumb {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  overflow: hidden;
  display: grid;
  place-items: center;
  background: var(--afu-surface);
  border: 1px solid var(--afu-border-subtle);
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 800;
  color: var(--afu-accent);
}

.afu-host[data-layout='grid'] .afu-thumb {
  width: 100%;
  height: 128px;
}

.afu-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.afu-item-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.afu-item-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.afu-item-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--afu-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.afu-status-badge {
  font-size: 10.5px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  white-space: nowrap;
  flex-shrink: 0;
}

.afu-status-badge[data-status='queued'] {
  background: var(--afu-surface);
  color: var(--afu-text-muted);
}

.afu-status-badge[data-status='uploading'] {
  background: var(--afu-accent-soft);
  color: var(--afu-accent);
}

.afu-status-badge[data-status='paused'] {
  background: color-mix(in srgb, var(--afu-warning) 15%, transparent);
  color: #b45309;
}

.afu-host[data-theme='dark'] .afu-status-badge[data-status='paused'] {
  color: #fbbf24;
}

.afu-status-badge[data-status='completed'] {
  background: color-mix(in srgb, var(--afu-success) 15%, transparent);
  color: #047857;
}

.afu-host[data-theme='dark'] .afu-status-badge[data-status='completed'] {
  color: #34d399;
}

.afu-status-badge[data-status='error'],
.afu-status-badge[data-status='canceled'] {
  background: color-mix(in srgb, var(--afu-danger) 14%, transparent);
  color: var(--afu-danger);
}

.afu-item-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 11.5px;
  color: var(--afu-text-muted);
}

.afu-item-error {
  font-size: 11.5px;
  color: var(--afu-danger);
  font-weight: 500;
}

.afu-item-actions {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
}

.afu-host[data-layout='grid'] .afu-item-actions {
  justify-content: flex-end;
  padding-top: 4px;
  border-top: 1px solid var(--afu-border-subtle);
}

.afu-empty {
  text-align: center;
  padding: 18px 12px;
  font-size: 12.5px;
  color: var(--afu-text-muted);
  border-radius: var(--afu-radius-sm);
  background: var(--afu-surface);
}
`;
