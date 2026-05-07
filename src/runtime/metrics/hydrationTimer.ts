export const hydrationTimer = (
  label: string
) => {
  const start = performance.now();

  return () => {
    const end = performance.now();

    console.log(
      `[HYDRATION] ${label}: ${(end - start).toFixed(2)}ms`
    );
  };
};
