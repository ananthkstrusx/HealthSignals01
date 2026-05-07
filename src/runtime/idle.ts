export const runIdle = (fn: () => void) => {
  if ('requestIdleCallback' in window) {
    requestIdleCallback(fn);
  } else {
    setTimeout(fn, 1);
  }
};
