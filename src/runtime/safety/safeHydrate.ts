export const safeHydrate = async (
  cb: () => Promise<void>
) => {
  try {
    await cb();
  } catch (err) {
    console.error('Hydration failure:', err);
  }
};
