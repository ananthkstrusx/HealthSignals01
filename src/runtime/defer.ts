export const defer = async (
  fn: () => Promise<void>,
  delay = 250
) => {
  setTimeout(async () => {
    await fn();
  }, delay);
};
