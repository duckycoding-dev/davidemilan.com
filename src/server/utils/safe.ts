export type Result<T, E = unknown> = { ok: true; data: T } | { ok: false; error: E };

/**
 * Opt-in error inspection helper for rare recovery sites (Pattern α escape hatch).
 * Callers must rethrow unexpected errors inside the `!result.ok` branch.
 */
export async function safe<T>(operation: () => Promise<T>): Promise<Result<T, unknown>> {
  try {
    return { ok: true, data: await operation() };
  } catch (error: unknown) {
    return { ok: false, error };
  }
}

export function safeSync<T>(operation: () => T): Result<T, unknown> {
  try {
    return { ok: true, data: operation() };
  } catch (error: unknown) {
    return { ok: false, error };
  }
}
