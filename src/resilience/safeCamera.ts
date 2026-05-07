export const safeCamera = async (
  fn: () => Promise<void>
) => {
  try {
    await fn();
  } catch (err) {
    console.error('Camera failure:', err);
  }
};
