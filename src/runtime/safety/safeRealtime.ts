export const safeRealtime = async (
  cb: () => Promise<void>
) => {
  try {
    await cb();
  } catch (err) {
    console.error('Realtime failure:', err);
  }
};
