export const safeAsync = async <T>(
  fn: () => Promise<T>,
  fallback?: T
): Promise<T | undefined> => {
  try {
    return await fn();
  } catch (err) {
    console.error('Async failure:', err);
    return fallback;
  }
};
