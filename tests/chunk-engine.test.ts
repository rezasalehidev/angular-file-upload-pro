import { describe, expect, it } from 'vitest';
import {
  buildChunkSlice,
  calculateChunkedUploadedBytes,
  clearResumeCheckpoint,
  computeTotalChunks,
  findNextPendingChunkIndex,
  loadResumeCheckpoint,
  saveResumeCheckpoint,
} from '../src/core/chunk-engine';

describe('chunk-engine utilities', () => {
  it('computes total chunks and exact slice byte ranges', async () => {
    const content = new Uint8Array([0, 1, 2, 3, 4, 5, 6]);
    const file = new File([content], 'data.bin', { type: 'application/octet-stream' });

    expect(computeTotalChunks(file.size, 3)).toBe(3);

    const first = buildChunkSlice(file, 0, 3);
    expect(first.start).toBe(0);
    expect(first.end).toBe(3);
    expect(await first.blob.arrayBuffer()).toEqual(new Uint8Array([0, 1, 2]).buffer);

    const last = buildChunkSlice(file, 2, 3);
    expect(last.start).toBe(6);
    expect(last.end).toBe(7);
    expect(last.blob.size).toBe(1);
  });

  it('finds next pending chunk and sums partial uploaded bytes cleanly', () => {
    expect(findNextPendingChunkIndex(4, [0, 1])).toBe(2);
    expect(findNextPendingChunkIndex(4, [0, 2])).toBe(1);
    expect(findNextPendingChunkIndex(3, [0, 1, 2])).toBeNull();

    // 2500 byte file with 1000-byte chunks: chunk 0 = 1000, chunk 2 = 500
    expect(calculateChunkedUploadedBytes(2500, 1000, [0, 2])).toBe(1500);
  });

  it('persists, reads, and clears resume checkpoints in storage', () => {
    const key = 'afu-resume::test-video.mp4';
    clearResumeCheckpoint(key);
    expect(loadResumeCheckpoint(key)).toBeNull();

    saveResumeCheckpoint(key, {
      uploadId: 'upl-123',
      chunkSize: 1024,
      totalChunks: 5,
      uploadedChunks: [0, 1, 2],
      updatedAt: 1700000000000,
    });

    const loaded = loadResumeCheckpoint(key);
    expect(loaded?.uploadId).toBe('upl-123');
    expect(loaded?.uploadedChunks).toEqual([0, 1, 2]);

    clearResumeCheckpoint(key);
    expect(loadResumeCheckpoint(key)).toBeNull();
  });
});
