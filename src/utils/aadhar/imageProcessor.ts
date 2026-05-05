/**
 * Image processing utilities for Aadhar card scanning
 * Handles preprocessing, enhancement, and card detection
 */

/**
 * Main function to process captured image for OCR
 * @param imageData - Raw image data from camera
 * @returns Processed image data optimized for OCR
 */
export const processAadharImage = async (imageData: ImageData): Promise<ImageData> => {
  // Create canvas for image processing
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  
  if (!ctx) {
    throw new Error('Could not get canvas context for image processing');
  }

  canvas.width = imageData.width;
  canvas.height = imageData.height;
  
  // Put original image data on canvas
  ctx.putImageData(imageData, 0, 0);
  
  // Step 1: Detect and crop Aadhar card (if possible)
  const croppedData = await detectAndCropCard(canvas, ctx);
  
  // Step 2: Convert to grayscale
  const grayscaleData = convertToGrayscale(croppedData);
  
  // Step 3: Apply noise reduction
  const denoisedData = applyDenoising(grayscaleData);
  
  // Step 4: Apply adaptive thresholding
  const thresholdedData = applyAdaptiveThreshold(denoisedData);
  
  // Step 5: Correct skew (basic rotation correction)
  const deskewedData = await correctSkew(thresholdedData);
  
  // Step 6: Enhance contrast and sharpness
  const enhancedData = enhanceForOCR(deskewedData);
  
  return enhancedData;
};

/**
 * Detect and crop Aadhar card from the image
 * Uses edge detection and contour finding
 */
const detectAndCropCard = async (canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D): Promise<ImageData> => {
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  
  // For now, return the original image
  // In a full implementation, you would:
  // 1. Apply edge detection (Canny edge detector)
  // 2. Find contours and filter for rectangular shapes
  // 3. Identify the largest rectangle (likely the card)
  // 4. Apply perspective correction if needed
  // 5. Crop to the card boundaries
  
  // Simple center crop as fallback (assuming card is centered)
  const cropMargin = Math.min(canvas.width, canvas.height) * 0.1;
  const cropX = Math.max(0, cropMargin);
  const cropY = Math.max(0, cropMargin);
  const cropWidth = Math.min(canvas.width - 2 * cropMargin, canvas.width);
  const cropHeight = Math.min(canvas.height - 2 * cropMargin, canvas.height);
  
  return ctx.getImageData(cropX, cropY, cropWidth, cropHeight);
};

/**
 * Convert image to grayscale for better OCR performance
 */
const convertToGrayscale = (imageData: ImageData): ImageData => {
  const data = new Uint8ClampedArray(imageData.data);
  
  for (let i = 0; i < data.length; i += 4) {
    // Calculate luminance using standard weights
    const gray = Math.round(
      0.299 * data[i] +     // Red
      0.587 * data[i + 1] + // Green
      0.114 * data[i + 2]   // Blue
    );
    
    data[i] = gray;     // Red
    data[i + 1] = gray; // Green
    data[i + 2] = gray; // Blue
    // Alpha channel (i + 3) remains unchanged
  }
  
  return new ImageData(data, imageData.width, imageData.height);
};

/**
 * Apply denoising filter to reduce image noise
 * Uses a simple median filter approach
 */
const applyDenoising = (imageData: ImageData): ImageData => {
  const { width, height, data } = imageData;
  const newData = new Uint8ClampedArray(data);
  
  // Simple 3x3 median filter for noise reduction
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = (y * width + x) * 4;
      
      // Collect neighboring pixel values
      const neighbors = [];
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const ni = ((y + dy) * width + (x + dx)) * 4;
          neighbors.push(data[ni]); // Red channel (grayscale)
        }
      }
      
      // Find median value
      neighbors.sort((a, b) => a - b);
      const median = neighbors[4]; // Middle value of 9 elements
      
      newData[i] = median;     // Red
      newData[i + 1] = median; // Green
      newData[i + 2] = median; // Blue
      // Alpha unchanged
    }
  }
  
  return new ImageData(newData, width, height);
};

/**
 * Apply adaptive thresholding for better text/background separation
 */
const applyAdaptiveThreshold = (imageData: ImageData): ImageData => {
  const { width, height, data } = imageData;
  const newData = new Uint8ClampedArray(data);
  const blockSize = 15; // Size of the area used to calculate threshold
  const C = 10; // Constant subtracted from the mean
  
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      
      // Calculate local mean in the neighborhood
      let sum = 0;
      let count = 0;
      
      const startY = Math.max(0, y - blockSize);
      const endY = Math.min(height - 1, y + blockSize);
      const startX = Math.max(0, x - blockSize);
      const endX = Math.min(width - 1, x + blockSize);
      
      for (let ny = startY; ny <= endY; ny++) {
        for (let nx = startX; nx <= endX; nx++) {
          const ni = (ny * width + nx) * 4;
          sum += data[ni];
          count++;
        }
      }
      
      const mean = sum / count;
      const threshold = mean - C;
      
      // Apply threshold
      const value = data[i] > threshold ? 255 : 0;
      
      newData[i] = value;     // Red
      newData[i + 1] = value; // Green
      newData[i + 2] = value; // Blue
      // Alpha unchanged
    }
  }
  
  return new ImageData(newData, width, height);
};

/**
 * Basic skew correction using Hough transform principles
 * Detects and corrects slight rotation in the image
 */
const correctSkew = async (imageData: ImageData): Promise<ImageData> => {
  // For now, return the image as-is
  // In a full implementation, you would:
  // 1. Use Hough line transform to detect dominant lines
  // 2. Calculate the average angle of text lines
  // 3. Rotate the image to correct the skew
  // 4. This requires more complex mathematical operations
  
  return imageData;
};

/**
 * Final enhancement for optimal OCR performance
 * Improves contrast and sharpness
 */
const enhanceForOCR = (imageData: ImageData): ImageData => {
  const { width, height, data } = imageData;
  const newData = new Uint8ClampedArray(data);
  
  // Apply contrast enhancement and sharpening
  for (let i = 0; i < data.length; i += 4) {
    let value = data[i]; // Using red channel (grayscale)
    
    // Contrast enhancement
    value = ((value - 128) * 1.2) + 128;
    
    // Clamp values
    value = Math.max(0, Math.min(255, value));
    
    newData[i] = value;     // Red
    newData[i + 1] = value; // Green
    newData[i + 2] = value; // Blue
    // Alpha unchanged
  }
  
  // Apply unsharp mask for text clarity
  return applyUnsharpMask(new ImageData(newData, width, height));
};

/**
 * Apply unsharp mask filter for text sharpening
 */
const applyUnsharpMask = (imageData: ImageData): ImageData => {
  const { width, height, data } = imageData;
  const newData = new Uint8ClampedArray(data);
  
  // Simple sharpening kernel
  const kernel = [
    0, -1, 0,
    -1, 5, -1,
    0, -1, 0
  ];
  
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = (y * width + x) * 4;
      
      let sum = 0;
      let ki = 0;
      
      for (let ky = -1; ky <= 1; ky++) {
        for (let kx = -1; kx <= 1; kx++) {
          const ni = ((y + ky) * width + (x + kx)) * 4;
          sum += data[ni] * kernel[ki];
          ki++;
        }
      }
      
      // Clamp the result
      sum = Math.max(0, Math.min(255, sum));
      
      newData[i] = sum;     // Red
      newData[i + 1] = sum; // Green
      newData[i + 2] = sum; // Blue
      // Alpha unchanged
    }
  }
  
  return new ImageData(newData, width, height);
};
