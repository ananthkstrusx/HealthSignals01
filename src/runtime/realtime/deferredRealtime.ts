export const deferredRealtime = async (
  cb: () => Promise<void>,
  delay = 1200
) => {
  setTimeout(async () => {
    try {
      await cb();
    } catch (err) {
      console.error('Deferred realtime failure:', err);
    }
  }, delay);
};
