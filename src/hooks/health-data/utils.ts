
import { healthRanges } from './constants';

// Check if a value is out of range
export const isOutOfRange = (value: string, field: keyof typeof healthRanges): boolean => {
  if (!value || value === '') return false;
  
  const numValue = parseFloat(value);
  const range = healthRanges[field];
  
  if (!range) return false;
  
  return numValue < range.min || numValue > range.max;
};

// Calculate BMI
export const calculateBMI = (weight: string, height: string): string => {
  const weightNum = parseFloat(weight);
  const heightNum = parseFloat(height);
  
  if (weightNum && heightNum) {
    // BMI formula: weight (kg) / (height (m) * height (m))
    const heightInMeters = heightNum / 100;
    const bmi = weightNum / (heightInMeters * heightInMeters);
    return bmi.toFixed(1);
  }
  
  return '';
};
