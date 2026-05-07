export const dashboardTimer = (
  label: string
) => {
  const start = performance.now();

  return () => {
    const end = performance.now();

    console.log(
      `[DASHBOARD] ${label}: ${(end - start).toFixed(2)}ms`
    );
  };
};
