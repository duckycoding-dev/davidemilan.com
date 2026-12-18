import { describe, expect, it } from 'vitest';

import { computeResizedDimensions, formatBytes } from './image-optimizer';

describe('computeResizedDimensions', () => {
  it('keeps dimensions unchanged when image is within maxEdge', () => {
    expect(computeResizedDimensions(1200, 800, 1600)).toEqual({ width: 1200, height: 800 });
  });

  it('scales landscape images down proportionally to maxEdge', () => {
    expect(computeResizedDimensions(4000, 3000, 1600)).toEqual({ width: 1600, height: 1200 });
  });

  it('scales portrait images down proportionally to maxEdge', () => {
    expect(computeResizedDimensions(2000, 4000, 1600)).toEqual({ width: 800, height: 1600 });
  });

  it('throws on non-positive dimensions', () => {
    expect(() => computeResizedDimensions(0, 100)).toThrow();
  });
});

describe('formatBytes', () => {
  it('formats bytes, kilobytes, and megabytes readably', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(2 * 1024 * 1024)).toBe('2.00 MB');
  });
});
