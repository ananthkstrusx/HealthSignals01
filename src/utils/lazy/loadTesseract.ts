export const loadTesseract = async () => {
  const Tesseract = await import('tesseract.js');
  return Tesseract;
};
