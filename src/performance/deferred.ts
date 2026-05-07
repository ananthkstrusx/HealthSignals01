export const defer = async (
  cb: () => Promise<void>,
  timeout = 250
) => {
  setTimeout(async () => {
    await cb();
  }, timeout);
};
