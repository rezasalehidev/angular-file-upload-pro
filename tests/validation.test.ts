import { describe, expect, it } from 'vitest';
import {
  classifyFileCategory,
  formatBytes,
  formatEta,
  matchesAccept,
  parseAcceptRules,
  validateFilesBatch,
} from '../src/core/validation';

function makeFile(name: string, size: number, type = 'application/octet-stream'): File {
  return new File([new Uint8Array(size)], name, { type, lastModified: 1700000000000 });
}

describe('validation utilities', () => {
  it('formats bytes and ETA durations accurately', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(2 * 1024 * 1024)).toBe('2.0 MB');

    expect(formatEta(18)).toBe('18s');
    expect(formatEta(75)).toBe('1m 15s');
    expect(formatEta(45, true)).toBe('45 ثانیه');
  });

  it('classifies common file categories by MIME type and extension', () => {
    expect(classifyFileCategory(makeFile('avatar.png', 100, 'image/png'))).toBe('image');
    expect(classifyFileCategory(makeFile('invoice.pdf', 100, 'application/pdf'))).toBe('pdf');
    expect(classifyFileCategory(makeFile('demo.mp4', 100, 'video/mp4'))).toBe('video');
    expect(classifyFileCategory(makeFile('backup.zip', 100))).toBe('archive');
    expect(classifyFileCategory(makeFile('app.ts', 100))).toBe('code');
  });

  it('matches wildcard MIME, exact MIME, and file extension accept rules', () => {
    const rules = parseAcceptRules('image/*, .pdf, application/json');
    expect(matchesAccept(makeFile('photo.jpg', 10, 'image/jpeg'), rules)).toBe(true);
    expect(matchesAccept(makeFile('report.PDF', 10, ''), rules)).toBe(true);
    expect(matchesAccept(makeFile('config.json', 10, 'application/json'), rules)).toBe(true);
    expect(matchesAccept(makeFile('malware.exe', 10, 'application/x-msdownload'), rules)).toBe(
      false,
    );
  });

  it('validates accept, size boundaries, maxFiles, maxTotalSize, and duplicates', () => {
    const imgSmall = makeFile('thumb.png', 50, 'image/png');
    const imgOk = makeFile('hero.png', 400, 'image/png');
    const imgTooBig = makeFile('huge.png', 1200, 'image/png');
    const pdfRejected = makeFile('doc.pdf', 300, 'application/pdf');
    const imgSecond = makeFile('second.png', 500, 'image/png');

    const result = validateFilesBatch(
      [imgSmall, imgOk, imgOk, imgTooBig, pdfRejected, imgSecond],
      {
        accept: 'image/*',
        minFileSize: 100,
        maxFileSize: 1000,
        maxFiles: 2,
        maxTotalSize: 800,
        allowDuplicates: false,
      },
    );

    expect(result.accepted.map((f) => f.name)).toEqual(['hero.png']);
    expect(result.errors.map((e) => e.code)).toEqual([
      'minFileSize',
      'duplicate',
      'maxFileSize',
      'accept',
      'maxTotalSize',
    ]);
  });
});
