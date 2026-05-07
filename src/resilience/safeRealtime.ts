export const safeRealtime = async (
  fn: () => Promise<void>
) => {
  try {
    await fn();
  } catch (err) {
    console.error('Realtime failure:', err);
  }
};
