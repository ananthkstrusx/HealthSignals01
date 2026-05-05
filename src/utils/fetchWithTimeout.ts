/**
 * Generic timeout wrapper for async operations (especially Supabase calls).
 * Resolves with fallbackValue if the promise doesn't settle within `ms`.
 */
export async function fetchWithTimeout<T>(
  promise: Promise<T>,
  ms: number,
  fallbackValue: T
): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<T>((resolve) => {
    timer = setTimeout(() => {
      console.warn(`⏰ fetchWithTimeout: operation timed out after ${ms}ms, using fallback`);
      resolve(fallbackValue);
    }, ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer!);
  }
}
