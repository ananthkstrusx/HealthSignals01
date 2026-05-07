export const trackError = (
  scope: string,
  error: unknown
) => {
  console.error(`[ERROR] ${scope}`, error);
};
