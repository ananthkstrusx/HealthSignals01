export const startupTimer = (
  label: string
) => {
  const start = performance.now();

  return () => {
    const end = performance.now();

    console.log(
      `[STARTUP] ${label}: ${(end - start).toFixed(2)}ms`
    );
  };
};
