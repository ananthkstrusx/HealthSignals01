export const realtimeTimer = (
  label: string
) => {
  const start = performance.now();

  return () => {
    const end = performance.now();

    console.log(
      `[REALTIME] ${label}: ${(end - start).toFixed(2)}ms`
    );
  };
};
