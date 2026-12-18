import { hc } from 'hono/client';

import type { ApiRoutes } from '@/server/types/api';
import { ApiErrorResponseSchema } from '@/shared/errors';

export const apiClient = hc<ApiRoutes>('/api', {
  fetch: (input: RequestInfo | URL, init?: RequestInit) =>
    fetch(input, { ...init, credentials: 'same-origin' }),
});

export async function readApiErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const raw: unknown = await response.json();
    const parsed = ApiErrorResponseSchema.safeParse(raw);
    if (parsed.success) {
      return parsed.data.error.message;
    }
  } catch {
    // Non-JSON response fallback
  }
  return fallback;
}
