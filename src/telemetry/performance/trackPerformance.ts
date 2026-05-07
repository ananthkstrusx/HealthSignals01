export const trackPerformance = (
  label: string
) => {
  const start = performance.now();

  return () => {
    const end = performance.now();

    console.info(
      `[PERF] ${label}: ${(end - start).toFixed(2)}ms`
    );
  };
};
