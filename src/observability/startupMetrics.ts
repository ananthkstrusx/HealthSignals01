export const startupMetrics = (
  label: string
) => {
  const start = performance.now();

  return () => {
    const end = performance.now();

    console.log(
      `[METRIC] ${label}: ${(end - start).toFixed(2)}ms`
    );
  };
};
