/**
 * Temperature conversion utilities for handling C/F unit preferences
 */

export type TemperatureUnit = 'celsius' | 'fahrenheit';

export function celsiusToFahrenheit(celsius: number): number {
  return (celsius * 9 / 5) + 32;
}

export function fahrenheitToCelsius(fahrenheit: number): number {
  return (fahrenheit - 32) * 5 / 9;
}

/**
 * Detect if a temperature value is likely Celsius or Fahrenheit
 * based on typical body temperature ranges
 */
export function detectTemperatureUnit(value: number): TemperatureUnit {
  // Normal body temperature ranges:
  // Celsius: ~34-42°C
  // Fahrenheit: ~93-108°F
  // If value is below 50, it's almost certainly Celsius
  if (value > 0 && value < 50) {
    return 'celsius';
  }
  return 'fahrenheit';
}

/**
 * Normalize a temperature value to the target unit
 * Automatically detects the source unit based on value range
 */
export function normalizeToUnit(value: number, targetUnit: TemperatureUnit): number {
  if (!value || value <= 0) return value;
  
  const sourceUnit = detectTemperatureUnit(value);
  
  if (sourceUnit === targetUnit) {
    return value;
  }
  
  if (sourceUnit === 'celsius' && targetUnit === 'fahrenheit') {
    return celsiusToFahrenheit(value);
  }
  
  if (sourceUnit === 'fahrenheit' && targetUnit === 'celsius') {
    return fahrenheitToCelsius(value);
  }
  
  return value;
}

/**
 * Format a temperature value with its unit symbol
 */
export function formatTemperature(value: number, unit: TemperatureUnit): string {
  const symbol = unit === 'celsius' ? '°C' : '°F';
  return `${value.toFixed(1)}${symbol}`;
}

/**
 * Get the unit symbol for a temperature unit
 */
export function getTemperatureSymbol(unit: TemperatureUnit): string {
  return unit === 'celsius' ? '°C' : '°F';
}
