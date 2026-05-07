export const hydrateWhenVisible = (
  element: Element,
  cb: () => void
) => {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        cb();
        observer.disconnect();
      }
    });
  });

  observer.observe(element);
};
