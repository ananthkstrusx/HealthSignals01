export const startupProfiler = (
  label: string
) => {
  const start = performance.now();

  return () => {
    const end = performance.now();

    console.log(
      `[PROFILE] ${label}: ${(end - start).toFixed(2)}ms`
    );
  };
};
