import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import '@angular/compiler';
import { NGX_FILE_UPLOAD_STYLES } from '../src/components/ngx-file-upload.styles.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'docs', 'screenshots');
const tmpHtmlDir = path.join(rootDir, '.tmp-screenshots');

const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(tmpHtmlDir, { recursive: true });

function makeSvgDataUri(bg1, bg2, accent, shape = 'mountain') {
  const art =
    shape === 'mountain'
      ? `<circle cx="48" cy="36" r="14" fill="${accent}" opacity="0.9"/><path d="M0 110 L44 58 L78 90 L108 50 L160 110 Z" fill="rgba(255,255,255,0.28)"/><path d="M0 120 L62 72 L112 104 L160 66 L160 120 Z" fill="rgba(15,23,42,0.25)"/>`
      : shape === 'waves'
        ? `<circle cx="114" cy="34" r="16" fill="rgba(255,255,255,0.32)"/><path d="M0 78 Q40 52 80 78 T160 78 L160 120 L0 120 Z" fill="rgba(255,255,255,0.22)"/><path d="M0 94 Q45 72 95 94 T160 90 L160 120 L0 120 Z" fill="rgba(15,23,42,0.24)"/>`
        : `<rect x="26" y="24" width="108" height="72" rx="14" fill="rgba(255,255,255,0.22)"/><circle cx="62" cy="54" r="14" fill="${accent}"/><path d="M40 84 L74 58 L104 78 L122 64 L122 84 Z" fill="rgba(255,255,255,0.55)"/>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs><rect width="160" height="120" fill="url(#g)"/>${art}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const IMG_HERO = makeSvgDataUri('#4f46e5', '#0ea5e9', '#fde047', 'mountain');
const IMG_PRODUCT = makeSvgDataUri('#ec4899', '#8b5cf6', '#fef08a', 'card');
const IMG_WAVES = makeSvgDataUri('#059669', '#0284c7', '#a7f3d0', 'waves');

function wrapPage(badge, title, subtitle, bodyHtml, darkBg = false) {
  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 28px 34px;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: ${
        darkBg
          ? 'radial-gradient(circle at 12% 10%, #064e3b 0%, #090d1a 55%, #020617 100%)'
          : 'radial-gradient(circle at 12% 0%, #eef2ff 0%, #f8fafc 55%, #f1f5f9 100%)'
      };
      color: ${darkBg ? '#f8fafc' : '#0f172a'};
      min-height: 100vh;
    }
    .hero {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      margin-bottom: 18px;
      padding-bottom: 14px;
      border-bottom: 1px solid ${darkBg ? 'rgba(148,163,184,0.16)' : 'rgba(15,23,42,0.08)'};
    }
    .badge {
      display: inline-block;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      padding: 4px 10px;
      border-radius: 999px;
      background: ${darkBg ? 'rgba(16, 185, 129, 0.2)' : 'rgba(79, 70, 229, 0.12)'};
      color: ${darkBg ? '#34d399' : '#4338ca'};
      margin-bottom: 7px;
    }
    h1 {
      margin: 0 0 4px;
      font-size: 22px;
      font-weight: 800;
      letter-spacing: -0.025em;
    }
    .sub {
      margin: 0;
      font-size: 13px;
      color: ${darkBg ? '#94a3b8' : '#475569'};
    }
    .meta {
      font-size: 11.5px;
      font-weight: 600;
      color: ${darkBg ? '#cbd5e1' : '#64748b'};
      background: ${darkBg ? 'rgba(30,41,59,0.8)' : '#ffffff'};
      border: 1px solid ${darkBg ? '#334155' : '#e2e8f0'};
      padding: 6px 12px;
      border-radius: 999px;
      white-space: nowrap;
    }
    .cols-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 22px;
      align-items: start;
    }
    .stack {
      display: flex;
      flex-direction: column;
      gap: 18px;
    }
    .section-tag {
      font-size: 11.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: ${darkBg ? '#94a3b8' : '#64748b'};
      margin: 0 0 8px;
    }
    ${NGX_FILE_UPLOAD_STYLES}
  </style>
</head>
<body>
  <div class="hero">
    <div>
      <div class="badge">${badge}</div>
      <h1>${title}</h1>
      <p class="sub">${subtitle}</p>
    </div>
    <div class="meta">Chunked · Resumable · Signal-First · Custom UI</div>
  </div>
  ${bodyHtml}
</body>
</html>`;
}

function captureHtml(name, html, width, height) {
  const htmlFile = path.join(tmpHtmlDir, `${name}.html`);
  const pngFile = path.join(tmpHtmlDir, `${name}.png`);
  const jpgFile = path.join(outDir, `${name}.jpg`);

  fs.writeFileSync(htmlFile, html);

  execFileSync(
    CHROME_PATH,
    [
      '--headless',
      '--disable-gpu',
      '--no-sandbox',
      '--hide-scrollbars',
      `--window-size=${width},${height}`,
      `--screenshot=${pngFile}`,
      `file://${htmlFile}`,
    ],
    { stdio: 'pipe' },
  );

  execFileSync(
    'sips',
    ['-s', 'format', 'jpeg', '-s', 'formatOptions', '92', pngFile, '--out', jpgFile],
    { stdio: 'pipe' },
  );

  const kb = Math.round(fs.statSync(jpgFile).size / 1024);
  console.log(`Captured ${path.relative(rootDir, jpgFile)} (${kb} KB)`);
}

// 1. Desktop Light: Drag & Drop + Validation + Chunked Resume Queue
const desktopQueueHtml = `
<div class="afu-host" data-theme="light" data-layout="vertical" data-variant="dashed" data-size="md" dir="ltr">
  <div class="afu-shell">
    <div class="afu-dropzone afu-dropzone--dragging">
      <div class="afu-drop-icon">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 16V4m0 0-4 4m4-4 4 4" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" stroke-linecap="round" />
        </svg>
      </div>
      <div class="afu-drop-copy">
        <span class="afu-drop-title">Drag & drop files here</span>
        <span class="afu-drop-sub">Supports chunked resumable uploads, instant previews & queue control</span>
        <div class="afu-drop-hints">
          <span class="afu-hint-pill">image/*, .pdf, .zip</span>
          <span class="afu-hint-pill">Max 25.0 MB</span>
          <span class="afu-hint-pill">Max 10 files</span>
          <span class="afu-hint-pill">Chunked 1.0 MB</span>
        </div>
      </div>
      <button type="button" class="afu-btn afu-btn--primary">Browse Files</button>
    </div>

    <div class="afu-errors" role="alert">
      <div class="afu-errors-head">
        <span>Validation Errors (1)</span>
        <button type="button" class="afu-btn afu-btn--ghost">✕</button>
      </div>
      <div class="afu-error-item">
        <span>"raw-4k-export.mov" exceeds max size of 25.0 MB.</span>
      </div>
    </div>

    <div class="afu-summary">
      <div class="afu-summary-top">
        <div class="afu-summary-stats">
          <span class="afu-stat-chip"><strong>1/5</strong> <span>files</span></span>
          <span class="afu-stat-chip"><strong>9.2 MB</strong> <span>/ 16.5 MB (56%)</span></span>
          <span class="afu-stat-chip"><strong>3.4 MB/s</strong></span>
        </div>
        <div class="afu-summary-actions">
          <button type="button" class="afu-btn afu-btn--primary">Start Upload</button>
          <button type="button" class="afu-btn">Pause All</button>
          <button type="button" class="afu-btn">Retry Failed</button>
          <button type="button" class="afu-btn">Clear Done</button>
        </div>
      </div>
      <div class="afu-progress-track">
        <div class="afu-progress-fill" style="width: 56%"></div>
      </div>
    </div>

    <div class="afu-queue">
      <div class="afu-item">
        <div class="afu-thumb"><img src="${IMG_HERO}" alt="hero-banner.png" /></div>
        <div class="afu-item-body">
          <div class="afu-item-row">
            <span class="afu-item-name">hero-banner.png</span>
            <span class="afu-status-badge" data-status="completed">Completed</span>
          </div>
          <div class="afu-item-meta"><span>2.4 MB / 2.4 MB</span><span>Chunks 3/3</span></div>
          <div class="afu-progress-track"><div class="afu-progress-fill afu-progress-fill--completed" style="width: 100%"></div></div>
        </div>
        <div class="afu-item-actions"><button type="button" class="afu-btn afu-btn--icon">✕</button></div>
      </div>

      <div class="afu-item">
        <div class="afu-thumb"><img src="${IMG_PRODUCT}" alt="product-showcase.jpg" /></div>
        <div class="afu-item-body">
          <div class="afu-item-row">
            <span class="afu-item-name">product-showcase.jpg</span>
            <span class="afu-status-badge" data-status="uploading">Uploading</span>
          </div>
          <div class="afu-item-meta"><span>4.8 MB / 6.0 MB</span><span>Chunks 4/6</span><span>3.4 MB/s</span><span>• 1s</span></div>
          <div class="afu-progress-track"><div class="afu-progress-fill" style="width: 80%"></div></div>
        </div>
        <div class="afu-item-actions">
          <button type="button" class="afu-btn afu-btn--icon">⏸</button>
          <button type="button" class="afu-btn afu-btn--icon">✕</button>
        </div>
      </div>

      <div class="afu-item">
        <div class="afu-thumb">PDF</div>
        <div class="afu-item-body">
          <div class="afu-item-row">
            <span class="afu-item-name">q4-architecture-report.pdf</span>
            <span class="afu-status-badge" data-status="paused">Paused</span>
          </div>
          <div class="afu-item-meta"><span>2.0 MB / 5.0 MB</span><span>Chunks 2/5 (Checkpoint saved)</span></div>
          <div class="afu-progress-track"><div class="afu-progress-fill afu-progress-fill--paused" style="width: 40%"></div></div>
        </div>
        <div class="afu-item-actions">
          <button type="button" class="afu-btn afu-btn--icon">▶</button>
          <button type="button" class="afu-btn afu-btn--icon">✕</button>
        </div>
      </div>

      <div class="afu-item">
        <div class="afu-thumb">DOC</div>
        <div class="afu-item-body">
          <div class="afu-item-row">
            <span class="afu-item-name">partner-contract-signed.docx</span>
            <span class="afu-status-badge" data-status="error">Failed</span>
          </div>
          <div class="afu-item-meta"><span>0 B / 1.8 MB</span></div>
          <div class="afu-item-error">Upload failed with HTTP 503: Service Temporarily Unavailable</div>
        </div>
        <div class="afu-item-actions">
          <button type="button" class="afu-btn afu-btn--icon">↻</button>
          <button type="button" class="afu-btn afu-btn--icon">✕</button>
        </div>
      </div>

      <div class="afu-item">
        <div class="afu-thumb">ZIP</div>
        <div class="afu-item-body">
          <div class="afu-item-row">
            <span class="afu-item-name">design-tokens-export.zip</span>
            <span class="afu-status-badge" data-status="queued">Queued</span>
          </div>
          <div class="afu-item-meta"><span>0 B / 1.3 MB</span><span>Chunks 0/2</span></div>
        </div>
        <div class="afu-item-actions">
          <button type="button" class="afu-btn afu-btn--icon">▶</button>
          <button type="button" class="afu-btn afu-btn--icon">✕</button>
        </div>
      </div>
    </div>
  </div>
</div>`;

captureHtml(
  'upload-desktop-queue',
  wrapPage(
    'ANGULAR-FILE-UPLOAD-PRO · DESKTOP OVERVIEW',
    'Drag & Drop, Validation & Resumable Chunked Queue',
    'Instant image previews, byte-level upload speed & ETA, pause/resume checkpoints, and strict batch validation.',
    desktopQueueHtml,
    false,
  ),
  1120,
  940,
);

// 2. Dark Emerald Theme + Grid Gallery Layout & Compact Toolbar Variant
const darkGridHtml = `
<div class="stack">
  <div>
    <div class="section-tag">Gallery Grid Layout + Dark Emerald Theme ([layout]="'grid'" [theme]="'dark'" accentColor="#10b981")</div>
    <div class="afu-host" data-theme="dark" data-layout="grid" data-variant="solid" data-size="md" dir="ltr" style="--afu-accent:#10b981">
      <div class="afu-shell">
        <div class="afu-summary">
          <div class="afu-summary-top">
            <div class="afu-summary-stats">
              <span class="afu-stat-chip"><strong>2/4</strong> <span>files</span></span>
              <span class="afu-stat-chip"><strong>7.8 MB</strong> <span>/ 9.6 MB (81%)</span></span>
              <span class="afu-stat-chip"><strong>5.1 MB/s</strong></span>
            </div>
            <div class="afu-summary-actions">
              <button type="button" class="afu-btn afu-btn--primary">Start Upload</button>
              <button type="button" class="afu-btn">Clear Done</button>
            </div>
          </div>
          <div class="afu-progress-track">
            <div class="afu-progress-fill" style="width: 81%"></div>
          </div>
        </div>

        <div class="afu-queue">
          <div class="afu-item">
            <div class="afu-thumb"><img src="${IMG_WAVES}" alt="coastal-dawn.webp" /></div>
            <div class="afu-item-body">
              <div class="afu-item-row"><span class="afu-item-name">coastal-dawn.webp</span><span class="afu-status-badge" data-status="completed">Completed</span></div>
              <div class="afu-item-meta"><span>3.1 MB / 3.1 MB</span></div>
              <div class="afu-progress-track"><div class="afu-progress-fill afu-progress-fill--completed" style="width: 100%"></div></div>
            </div>
            <div class="afu-item-actions"><button type="button" class="afu-btn afu-btn--icon">✕</button></div>
          </div>

          <div class="afu-item">
            <div class="afu-thumb"><img src="${IMG_HERO}" alt="alpine-sunset.png" /></div>
            <div class="afu-item-body">
              <div class="afu-item-row"><span class="afu-item-name">alpine-sunset.png</span><span class="afu-status-badge" data-status="completed">Completed</span></div>
              <div class="afu-item-meta"><span>2.2 MB / 2.2 MB</span></div>
              <div class="afu-progress-track"><div class="afu-progress-fill afu-progress-fill--completed" style="width: 100%"></div></div>
            </div>
            <div class="afu-item-actions"><button type="button" class="afu-btn afu-btn--icon">✕</button></div>
          </div>

          <div class="afu-item">
            <div class="afu-thumb"><img src="${IMG_PRODUCT}" alt="studio-render.jpg" /></div>
            <div class="afu-item-body">
              <div class="afu-item-row"><span class="afu-item-name">studio-render.jpg</span><span class="afu-status-badge" data-status="uploading">Uploading</span></div>
              <div class="afu-item-meta"><span>2.5 MB / 3.0 MB</span><span>5.1 MB/s</span></div>
              <div class="afu-progress-track"><div class="afu-progress-fill" style="width: 83%"></div></div>
            </div>
            <div class="afu-item-actions">
              <button type="button" class="afu-btn afu-btn--icon">⏸</button>
              <button type="button" class="afu-btn afu-btn--icon">✕</button>
            </div>
          </div>

          <div class="afu-item">
            <div class="afu-thumb">VID</div>
            <div class="afu-item-body">
              <div class="afu-item-row"><span class="afu-item-name">reel-teaser.mp4</span><span class="afu-status-badge" data-status="paused">Paused</span></div>
              <div class="afu-item-meta"><span>0.4 MB / 1.3 MB</span><span>Chunks 1/3</span></div>
              <div class="afu-progress-track"><div class="afu-progress-fill afu-progress-fill--paused" style="width: 31%"></div></div>
            </div>
            <div class="afu-item-actions">
              <button type="button" class="afu-btn afu-btn--icon">▶</button>
              <button type="button" class="afu-btn afu-btn--icon">✕</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <div>
    <div class="section-tag">Compact Horizontal Mode ([layout]="'compact'" [variant]="'bordered'")</div>
    <div class="afu-host" data-theme="dark" data-layout="compact" data-variant="bordered" data-size="sm" dir="ltr" style="--afu-accent:#10b981">
      <div class="afu-shell">
        <div class="afu-dropzone">
          <div class="afu-drop-icon" style="width:38px;height:38px;">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 16V4m0 0-4 4m4-4 4 4" stroke-linecap="round" stroke-linejoin="round" />
              <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" stroke-linecap="round" />
            </svg>
          </div>
          <div class="afu-drop-copy">
            <span class="afu-drop-title">Drop attachments or paste from clipboard (Ctrl+V)</span>
            <span class="afu-drop-sub">Compact toolbar mode for tight sidebars, modals & forms</span>
          </div>
          <button type="button" class="afu-btn afu-btn--primary">Attach Files</button>
        </div>
      </div>
    </div>
  </div>
</div>`;

captureHtml(
  'upload-grid-dark-custom',
  wrapPage(
    'GALLERY GRID & COMPACT VARIANTS',
    'Dark Theme Gallery Grid & Compact Form Bar',
    'Switch between vertical queue, media grid, and compact bar layouts with one input prop.',
    darkGridHtml,
    true,
  ),
  1120,
  740,
);

// 3. UI Customization via Custom Template Slots & Persian RTL Mode
const customUiHtml = `
<div class="cols-2">
  <div>
    <div class="section-tag">Custom Slot UI (ng-template[afuDropzone] & afuFileItem + --afu-accent)</div>
    <div class="afu-host" data-theme="light" dir="ltr" style="--afu-accent:#db2777;">
      <div class="afu-shell" style="border: 2px solid #fbcfe8; background: linear-gradient(180deg, #fff1f2 0%, #ffffff 35%);">
        <div style="border-radius: 14px; padding: 20px; background: linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%); color: #fff; display: flex; align-items: center; justify-content: space-between; gap: 14px;">
          <div>
            <div style="font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; opacity: 0.85;">Custom Template Slot</div>
            <div style="font-size: 17px; font-weight: 800; margin: 3px 0;">Upload Brand Assets</div>
            <div style="font-size: 12px; opacity: 0.9;">Built with &lt;ng-template afuDropzone&gt;</div>
          </div>
          <button type="button" style="background: #ffffff; color: #be185d; border: 0; border-radius: 10px; padding: 9px 14px; font-weight: 700; font-size: 12.5px;">Choose Artworks</button>
        </div>

        <div class="afu-queue">
          <div style="display:flex; align-items:center; justify-content:space-between; padding:10px 12px; border-radius:12px; background:#fdf2f8; border:1px solid #fbcfe8;">
            <div style="display:flex; align-items:center; gap:10px;">
              <img src="${IMG_PRODUCT}" style="width:40px;height:40px;border-radius:9px;object-fit:cover;" />
              <div>
                <div style="font-size:13px;font-weight:700;color:#831843;">brand-palette-v3.png</div>
                <div style="font-size:11.5px;color:#be185d;">1.9 MB · 100% synced to S3</div>
              </div>
            </div>
            <span style="font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;background:#ffffff;color:#059669;border:1px solid #a7f3d0;">Ready ✓</span>
          </div>

          <div style="display:flex; align-items:center; justify-content:space-between; padding:10px 12px; border-radius:12px; background:#ffffff; border:1px solid #e2e8f0;">
            <div style="display:flex; align-items:center; gap:10px; flex:1; margin-right:12px;">
              <div style="width:40px;height:40px;border-radius:9px;background:#f3e8ff;color:#7e22ce;display:grid;place-items:center;font-weight:800;font-size:11px;">SVG</div>
              <div style="flex:1;">
                <div style="font-size:13px;font-weight:700;">icon-system.svg (64%)</div>
                <div class="afu-progress-track" style="margin-top:5px;"><div class="afu-progress-fill" style="width:64%;background:#db2777;"></div></div>
              </div>
            </div>
            <button type="button" class="afu-btn afu-btn--icon">⏸</button>
          </div>
        </div>
      </div>
    </div>
  </div>

  <div>
    <div class="section-tag">Native Persian RTL & Custom Accent ([locale]="'fa-IR'" accentColor="#0284c7")</div>
    <div class="afu-host" data-theme="light" data-layout="vertical" data-variant="dashed" data-size="md" dir="rtl" style="--afu-accent:#0284c7;">
      <div class="afu-shell">
        <div class="afu-dropzone" style="min-height:132px; padding:18px;">
          <div class="afu-drop-icon">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 16V4m0 0-4 4m4-4 4 4" stroke-linecap="round" stroke-linejoin="round" />
              <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" stroke-linecap="round" />
            </svg>
          </div>
          <div class="afu-drop-copy">
            <span class="afu-drop-title">فایل‌ها را اینجا بکشید و رها کنید</span>
            <span class="afu-drop-sub">آپلود تکه‌ای، ادامه آپلود متوقف‌شده و پیش‌نمایش تصویر</span>
          </div>
          <button type="button" class="afu-btn afu-btn--primary">انتخاب فایل</button>
        </div>

        <div class="afu-queue">
          <div class="afu-item">
            <div class="afu-thumb"><img src="${IMG_WAVES}" alt="banner.jpg" /></div>
            <div class="afu-item-body">
              <div class="afu-item-row">
                <span class="afu-item-name">تصویر-اصلی-محصول.png</span>
                <span class="afu-status-badge" data-status="uploading">در حال آپلود</span>
              </div>
              <div class="afu-item-meta"><span>3.2 MB / 4.0 MB</span><span>تکه 4/5</span><span>• ۲ ثانیه</span></div>
              <div class="afu-progress-track"><div class="afu-progress-fill" style="width: 80%"></div></div>
            </div>
            <div class="afu-item-actions"><button type="button" class="afu-btn afu-btn--icon">⏸</button></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>`;

captureHtml(
  'upload-custom-ui-slots',
  wrapPage(
    'FULLY CUSTOMIZABLE UI · SLOTS & RTL',
    'Replace Any UI Part via ng-template Slots, CSS Tokens & RTL',
    'Override dropzone, file row, summary & empty slots cleanly — or customize everything via props and --afu-* CSS tokens.',
    customUiHtml,
    false,
  ),
  1120,
  540,
);

fs.rmSync(tmpHtmlDir, { recursive: true, force: true });
