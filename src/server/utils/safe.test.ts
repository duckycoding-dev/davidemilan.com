import { describe, expect, it } from 'vitest';

import { safe, safeSync } from './safe';

describe('safe', () => {
  it('returns ok with resolved value on success', async () => {
    const result = await safe(async () => 42);
    expect(result).toEqual({ ok: true, data: 42 });
  });

  it('returns error result when promise rejects', async () => {
    const boom = new Error('boom');
    const result = await safe(async () => {
      throw boom;
    });
    expect(result).toEqual({ ok: false, error: boom });
  });
});

describe('safeSync', () => {
  it('returns ok with returned value on success', () => {
    const result = safeSync(() => 'hello');
    expect(result).toEqual({ ok: true, data: 'hello' });
  });

  it('returns error result when function throws', () => {
    const boom = new Error('sync boom');
    const result = safeSync(() => {
      throw boom;
    });
    expect(result).toEqual({ ok: false, error: boom });
  });
});
