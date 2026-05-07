export const runWhenIdle = (cb: () => void) => {
  if ('requestIdleCallback' in window) {
    requestIdleCallback(cb);
  } else {
    setTimeout(cb, 1);
  }
};
