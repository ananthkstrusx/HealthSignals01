
// Basic regional settings types

export type AppRegion = 
  | 'Asia'
  | 'Middle East'
  | 'North America'
  | 'South America'
  | 'Europe'
  | 'Africa'
  | 'Oceania';

export type TemperatureUnit = 'celsius' | 'fahrenheit';

export interface RegionalSettings {
  id: string;
  user_id: string;
  region: AppRegion;
  country?: string;
  state?: string;
  city?: string;
  currency: string;
  language: string;
  temperature_unit: TemperatureUnit;
  auto_detect_region: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CurrencyInfo {
  code: string;
  name: string;
  symbol: string;
}

export interface LanguageInfo {
  code: string;
  name: string;
  native_name: string;
}

export interface CountryInfo {
  code: string;
  name: string;
}

export interface StateInfo {
  code: string;
  name: string;
}

export interface CityInfo {
  code: string;
  name: string;
}
