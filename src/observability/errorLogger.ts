export const logError = (
  scope: string,
  error: unknown
) => {
  console.error(`[${scope}]`, error);
};
