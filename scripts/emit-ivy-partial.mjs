import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

const UPLOAD_INPUTS = [
  'endpoint',
  'method',
  'headers',
  'fieldName',
  'extraData',
  'withCredentials',
  'uploadHandler',
  'chunkHandler',
  'resumeStatusHandler',
  'disabled',
  'queue',
  'multiple',
  'autoUpload',
  'maxConcurrent',
  'chunked',
  'chunkSize',
  'chunkMode',
  'resumable',
  'persistResumeState',
  'storageKeyPrefix',
  'maxRetries',
  'retryDelayMs',
  'accept',
  'maxFileSize',
  'minFileSize',
  'maxFiles',
  'maxTotalSize',
  'allowDuplicates',
  'validator',
  'pasteable',
  'showDropzone',
  'showQueue',
  'showSummary',
  'showPreview',
  'showProgress',
  'showFileSize',
  'showSpeed',
  'showPauseResume',
  'showRetryButton',
  'showRemoveButton',
  'showClearCompleted',
  'showValidationErrors',
  'theme',
  'layout',
  'variant',
  'size',
  'dir',
  'locale',
  'accentColor',
  'dropzoneHeight',
  'labels',
];

const UPLOAD_OUTPUTS = {
  queueChange: 'queueChange',
  filesAdded: 'filesAdded',
  validationRejected: 'validationRejected',
  fileUploaded: 'fileUploaded',
  fileError: 'fileError',
  queueComplete: 'queueComplete',
};

const SLOT_DIRECTIVES = [
  { name: 'AfuDropzoneSlotDirective', selector: 'ng-template[afuDropzone]', prop: 'dropzoneSlot' },
  { name: 'AfuFileItemSlotDirective', selector: 'ng-template[afuFileItem]', prop: 'fileItemSlot' },
  { name: 'AfuSummarySlotDirective', selector: 'ng-template[afuSummary]', prop: 'summarySlot' },
  { name: 'AfuEmptySlotDirective', selector: 'ng-template[afuEmpty]', prop: 'emptySlot' },
];

function buildInputsObject(names) {
  return `{\n${names
    .map(
      (n) =>
        `    ${n}: { classPropertyName: "${n}", publicName: "${n}", isSignal: true, isRequired: false, transformFunction: null }`,
    )
    .join(',\n')}\n  }`;
}

function buildIvyDeclarations(isEsm) {
  const header = isEsm
    ? `import * as __ngCore from '@angular/core';\nimport { NgTemplateOutlet as __NgTemplateOutlet } from '@angular/common';`
    : `const __ngCore = require('@angular/core');\nconst __ngCommon = require('@angular/common');`;
  const outletRef = isEsm ? '__NgTemplateOutlet' : '__ngCommon.NgTemplateOutlet';
  const refPrefix = isEsm ? '' : 'exports.';

  const slotBlocks = SLOT_DIRECTIVES.map(({ name, selector }) => {
    const ref = `${refPrefix}${name}`;
    return `${ref}.ɵfac = __ngCore.ɵɵngDeclareFactory({
  minVersion: "12.0.0",
  version: "19.2.25",
  ngImport: __ngCore,
  type: ${ref},
  deps: [],
  target: __ngCore.ɵɵFactoryTarget.Directive
});
${ref}.ɵdir = __ngCore.ɵɵngDeclareDirective({
  minVersion: "17.2.0",
  version: "19.2.25",
  type: ${ref},
  isStandalone: true,
  selector: "${selector}",
  ngImport: __ngCore
});`;
  });

  const cmpRef = `${refPrefix}NgxFileUploadComponent`;
  const queriesArray = SLOT_DIRECTIVES.map(
    ({ name, prop }) =>
      `    { propertyName: "${prop}", first: true, predicate: ${refPrefix}${name}, descendants: true, isSignal: true }`,
  ).join(',\n');

  const cmpBlock = `${header}
${cmpRef}.ɵfac = __ngCore.ɵɵngDeclareFactory({
  minVersion: "12.0.0",
  version: "19.2.25",
  ngImport: __ngCore,
  type: ${cmpRef},
  deps: [],
  target: __ngCore.ɵɵFactoryTarget.Component
});
${cmpRef}.ɵcmp = __ngCore.ɵɵngDeclareComponent({
  minVersion: "17.2.0",
  version: "19.2.25",
  type: ${cmpRef},
  isStandalone: true,
  selector: "ngx-file-upload",
  inputs: ${buildInputsObject(UPLOAD_INPUTS)},
  outputs: ${JSON.stringify(UPLOAD_OUTPUTS)},
  host: {
    properties: {
      "attr.data-theme": "resolvedTheme()",
      "attr.data-layout": "resolvedLayout()",
      "attr.data-variant": "resolvedVariant()",
      "attr.data-size": "resolvedSize()",
      "attr.dir": "resolvedDir()",
      "style.--afu-accent": "resolvedAccentColor()"
    },
    classAttribute: "afu-host"
  },
  queries: [
${queriesArray}
  ],
  viewQueries: [
    { propertyName: "fileInputRef", first: true, predicate: ["fileInput"], descendants: true, isSignal: true }
  ],
  exportAs: ["ngxFileUpload"],
  ngImport: __ngCore,
  template: NGX_FILE_UPLOAD_TEMPLATE,
  styles: [NGX_FILE_UPLOAD_STYLES],
  dependencies: [
    { kind: "directive", type: ${outletRef}, selector: "[ngTemplateOutlet]", inputs: ["ngTemplateOutletContext", "ngTemplateOutlet", "ngTemplateOutletInjector"] }
  ],
  changeDetection: __ngCore.ChangeDetectionStrategy.OnPush,
  encapsulation: __ngCore.ViewEncapsulation.None
});`;

  return { slotBlocks, cmpBlock };
}

function patchBundle(filePath, isEsm) {
  if (!fs.existsSync(filePath)) return;
  let source = fs.readFileSync(filePath, 'utf8');
  const { slotBlocks, cmpBlock } = buildIvyDeclarations(isEsm);

  SLOT_DIRECTIVES.forEach(({ name }, idx) => {
    const pat = new RegExp(
      `(?:exports\\.)?${name}\\s*=\\s*__decorateClass\\(\\[[\\s\\S]*?\\],\\s*(?:exports\\.)?${name}\\);`,
    );
    if (!pat.test(source)) {
      throw new Error(`Could not locate decorate block for ${name} in ${filePath}`);
    }
    source = source.replace(pat, slotBlocks[idx]);
  });

  const cmpPat =
    /(?:exports\.)?NgxFileUploadComponent\s*=\s*__decorateClass\(\[[\s\S]*?\],\s*(?:exports\.)?NgxFileUploadComponent\);/;
  if (!cmpPat.test(source)) {
    throw new Error(`Could not locate NgxFileUploadComponent decorate block in ${filePath}`);
  }
  source = source.replace(cmpPat, cmpBlock);
  fs.writeFileSync(filePath, source);
}

function patchDts(filePath) {
  if (!fs.existsSync(filePath)) return;
  let dts = fs.readFileSync(filePath, 'utf8');

  for (const { name, selector } of SLOT_DIRECTIVES) {
    const dirDecl = new RegExp(`declare class ${name}(?:<[^\\n]+>)?\\s*\\{`);
    if (dirDecl.test(dts) && !dts.includes(`${selector}"`)) {
      dts = dts.replace(
        dirDecl,
        (m) => `${m}
    static ɵfac: _angular_core.ɵɵFactoryDeclaration<${name}, never>;
    static ɵdir: _angular_core.ɵɵDirectiveDeclaration<${name}, "${selector}", never, {}, {}, never, never, true, never>;`,
      );
    }
  }

  const cmpDecl = /declare class NgxFileUploadComponent(?:\s*<[^\n]+>)?\s*\{/;
  if (cmpDecl.test(dts) && !dts.includes('static ɵcmp:')) {
    const inputsType = UPLOAD_INPUTS.map(
      (n) => `"${n}": { readonly alias: "${n}"; readonly required: false; }`,
    ).join('; ');
    const outputsType = Object.keys(UPLOAD_OUTPUTS)
      .map((n) => `"${n}": "${n}"`)
      .join('; ');
    const queriesList = SLOT_DIRECTIVES.map((d) => `"${d.prop}"`).join(', ');

    dts = dts.replace(
      cmpDecl,
      (m) => `${m}
    static ɵfac: _angular_core.ɵɵFactoryDeclaration<NgxFileUploadComponent, never>;
    static ɵcmp: _angular_core.ɵɵComponentDeclaration<NgxFileUploadComponent, "ngx-file-upload", ["ngxFileUpload"], { ${inputsType} }, { ${outputsType} }, [${queriesList}], never, true, never>;`,
    );
  }

  fs.writeFileSync(filePath, dts);
}

patchBundle(path.join(distDir, 'index.js'), true);
patchBundle(path.join(distDir, 'index.cjs'), false);
patchDts(path.join(distDir, 'index.d.ts'));
patchDts(path.join(distDir, 'index.d.cts'));
console.log('Emitted Angular Ivy partial declarations into dist/.');
