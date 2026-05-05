/**
 * VitalFusion AI - Global Country Profiles
 * 8 Primary Countries with exact proxy weights from playbook
 */

import type { CountryCode, CountryProfile, CountryProxyWeights } from '@/types/globalSyntheticData';

// Country proxy weights from the Global Synthetic Training Data Playbook
export const COUNTRY_PROXY_WEIGHTS: Record<CountryCode, CountryProxyWeights> = {
  IN: {
    vascular_stiffness: 0.35,
    microvascular_impairment: 0.30,
    low_hb_proxy: 0.25,
    obesity_motion: 0.20,
    frailty_signal_loss: 0.18,
    autonomic_imbalance: 0.15,
  },
  MY: {
    vascular_stiffness: 0.30,
    microvascular_impairment: 0.40,
    low_hb_proxy: 0.10,
    obesity_motion: 0.35,
    frailty_signal_loss: 0.12,
    autonomic_imbalance: 0.20,
  },
  SG: {
    vascular_stiffness: 0.38,
    microvascular_impairment: 0.28,
    low_hb_proxy: 0.05,
    obesity_motion: 0.15,
    frailty_signal_loss: 0.22,
    autonomic_imbalance: 0.30,
  },
  TH: {
    vascular_stiffness: 0.30,
    microvascular_impairment: 0.34,
    low_hb_proxy: 0.12,
    obesity_motion: 0.25,
    frailty_signal_loss: 0.15,
    autonomic_imbalance: 0.18,
  },
  VN: {
    vascular_stiffness: 0.22,
    microvascular_impairment: 0.28,
    low_hb_proxy: 0.15,
    obesity_motion: 0.15,
    frailty_signal_loss: 0.12,
    autonomic_imbalance: 0.18,
  },
  US: {
    vascular_stiffness: 0.40,
    microvascular_impairment: 0.38,
    low_hb_proxy: 0.08,
    obesity_motion: 0.45,
    frailty_signal_loss: 0.25,
    autonomic_imbalance: 0.30,
  },
  AE: {
    vascular_stiffness: 0.32,
    microvascular_impairment: 0.42,
    low_hb_proxy: 0.10,
    obesity_motion: 0.38,
    frailty_signal_loss: 0.15,
    autonomic_imbalance: 0.22,
  },
  SA: {
    vascular_stiffness: 0.40,
    microvascular_impairment: 0.48,
    low_hb_proxy: 0.08,
    obesity_motion: 0.45,
    frailty_signal_loss: 0.18,
    autonomic_imbalance: 0.25,
  },
};

// Complete country profiles with demographics, optical profiles, and regulatory tags
export const COUNTRY_PROFILES: Record<CountryCode, CountryProfile> = {
  IN: {
    code: 'IN',
    name: 'India',
    flag: '🇮🇳',
    region: 'asia',
    population: {
      ageBands: {
        '18-30': 0.30,
        '31-45': 0.28,
        '46-60': 0.22,
        '61-75': 0.15,
        '76+': 0.05,
      },
      gender: { male: 0.52, female: 0.48 },
      fitzpatrick: {
        'I': 0.01,
        'II': 0.03,
        'III': 0.15,
        'IV': 0.35,
        'V': 0.36,
        'VI': 0.10,
      },
      subRegions: {
        'North India': 0.30,
        'South India': 0.25,
        'West India': 0.20,
        'East India': 0.15,
        'Central India': 0.10,
      },
    },
    proxyWeights: COUNTRY_PROXY_WEIGHTS.IN,
    opticalProfile: {
      warmLightingBias: { r: 1.08, g: 1.02, b: 0.95 },
      cameraNoiseLevel: [0.02, 0.08],
      compressionArtifacts: 0.15,
      ambientLightVariance: 0.25,
    },
    notes: 'High anemia + diabetes + early CVD. Diverse skin tones across regions.',
    regulatoryTags: ['CDSCO', 'FDA De Novo', 'CE Mark'],
  },
  MY: {
    code: 'MY',
    name: 'Malaysia',
    flag: '🇲🇾',
    region: 'asia',
    population: {
      ageBands: {
        '18-30': 0.28,
        '31-45': 0.30,
        '46-60': 0.24,
        '61-75': 0.14,
        '76+': 0.04,
      },
      gender: { male: 0.51, female: 0.49 },
      fitzpatrick: {
        'I': 0.02,
        'II': 0.08,
        'III': 0.25,
        'IV': 0.35,
        'V': 0.25,
        'VI': 0.05,
      },
      subRegions: {
        'Peninsular Malaysia': 0.80,
        'East Malaysia': 0.20,
      },
    },
    proxyWeights: COUNTRY_PROXY_WEIGHTS.MY,
    opticalProfile: {
      warmLightingBias: { r: 1.05, g: 1.00, b: 0.98 },
      cameraNoiseLevel: [0.01, 0.05],
      compressionArtifacts: 0.10,
      ambientLightVariance: 0.18,
    },
    notes: 'Multiethnic population (Malay, Chinese, Indian). High diabetes prevalence.',
    regulatoryTags: ['MDA Malaysia', 'FDA 510(k)', 'CE Mark'],
  },
  SG: {
    code: 'SG',
    name: 'Singapore',
    flag: '🇸🇬',
    region: 'asia',
    population: {
      ageBands: {
        '18-30': 0.22,
        '31-45': 0.28,
        '46-60': 0.26,
        '61-75': 0.18,
        '76+': 0.06,
      },
      gender: { male: 0.49, female: 0.51 },
      fitzpatrick: {
        'I': 0.05,
        'II': 0.15,
        'III': 0.30,
        'IV': 0.30,
        'V': 0.15,
        'VI': 0.05,
      },
    },
    proxyWeights: COUNTRY_PROXY_WEIGHTS.SG,
    opticalProfile: {
      warmLightingBias: { r: 1.02, g: 1.00, b: 1.00 },
      cameraNoiseLevel: [0.01, 0.03],
      compressionArtifacts: 0.05,
      ambientLightVariance: 0.10,
    },
    notes: 'Aging population, high healthcare standards. Mixed ethnicity (Chinese, Malay, Indian).',
    regulatoryTags: ['HSA Singapore', 'FDA 510(k)', 'CE Mark', 'TGA'],
  },
  TH: {
    code: 'TH',
    name: 'Thailand',
    flag: '🇹🇭',
    region: 'asia',
    population: {
      ageBands: {
        '18-30': 0.25,
        '31-45': 0.28,
        '46-60': 0.25,
        '61-75': 0.16,
        '76+': 0.06,
      },
      gender: { male: 0.49, female: 0.51 },
      fitzpatrick: {
        'I': 0.02,
        'II': 0.08,
        'III': 0.30,
        'IV': 0.40,
        'V': 0.18,
        'VI': 0.02,
      },
      subRegions: {
        'Central Thailand': 0.35,
        'Northern Thailand': 0.20,
        'Northeastern Thailand': 0.30,
        'Southern Thailand': 0.15,
      },
    },
    proxyWeights: COUNTRY_PROXY_WEIGHTS.TH,
    opticalProfile: {
      warmLightingBias: { r: 1.06, g: 1.01, b: 0.96 },
      cameraNoiseLevel: [0.02, 0.06],
      compressionArtifacts: 0.12,
      ambientLightVariance: 0.20,
    },
    notes: 'Rural/urban health disparity. Moderate diabetes + CVD prevalence.',
    regulatoryTags: ['Thai FDA', 'FDA 510(k)', 'CE Mark'],
  },
  VN: {
    code: 'VN',
    name: 'Vietnam',
    flag: '🇻🇳',
    region: 'asia',
    population: {
      ageBands: {
        '18-30': 0.28,
        '31-45': 0.30,
        '46-60': 0.24,
        '61-75': 0.14,
        '76+': 0.04,
      },
      gender: { male: 0.50, female: 0.50 },
      fitzpatrick: {
        'I': 0.02,
        'II': 0.10,
        'III': 0.35,
        'IV': 0.38,
        'V': 0.13,
        'VI': 0.02,
      },
      subRegions: {
        'Northern Vietnam': 0.35,
        'Central Vietnam': 0.25,
        'Southern Vietnam': 0.40,
      },
    },
    proxyWeights: COUNTRY_PROXY_WEIGHTS.VN,
    opticalProfile: {
      warmLightingBias: { r: 1.04, g: 1.00, b: 0.97 },
      cameraNoiseLevel: [0.02, 0.07],
      compressionArtifacts: 0.14,
      ambientLightVariance: 0.22,
    },
    notes: 'Lower NCD burden compared to neighbors. Rapidly urbanizing.',
    regulatoryTags: ['Vietnam MOH', 'FDA 510(k)', 'CE Mark'],
  },
  US: {
    code: 'US',
    name: 'United States',
    flag: '🇺🇸',
    region: 'americas',
    population: {
      ageBands: {
        '18-30': 0.22,
        '31-45': 0.26,
        '46-60': 0.26,
        '61-75': 0.18,
        '76+': 0.08,
      },
      gender: { male: 0.49, female: 0.51 },
      fitzpatrick: {
        'I': 0.12,
        'II': 0.25,
        'III': 0.20,
        'IV': 0.18,
        'V': 0.15,
        'VI': 0.10,
      },
      subRegions: {
        'Northeast': 0.18,
        'Southeast': 0.24,
        'Midwest': 0.21,
        'Southwest': 0.18,
        'West': 0.19,
      },
    },
    proxyWeights: COUNTRY_PROXY_WEIGHTS.US,
    opticalProfile: {
      warmLightingBias: { r: 1.00, g: 1.00, b: 1.00 },
      cameraNoiseLevel: [0.01, 0.04],
      compressionArtifacts: 0.08,
      ambientLightVariance: 0.15,
    },
    notes: 'Most diverse skin tone distribution. High obesity + CVD. Strong regulatory requirements.',
    regulatoryTags: ['FDA 510(k)', 'FDA De Novo', 'HIPAA'],
  },
  AE: {
    code: 'AE',
    name: 'United Arab Emirates',
    flag: '🇦🇪',
    region: 'middle_east',
    population: {
      ageBands: {
        '18-30': 0.32,
        '31-45': 0.38,
        '46-60': 0.20,
        '61-75': 0.08,
        '76+': 0.02,
      },
      gender: { male: 0.69, female: 0.31 }, // Large expat male workforce
      fitzpatrick: {
        'I': 0.05,
        'II': 0.12,
        'III': 0.25,
        'IV': 0.30,
        'V': 0.22,
        'VI': 0.06,
      },
      subRegions: {
        'Dubai': 0.35,
        'Abu Dhabi': 0.30,
        'Sharjah': 0.15,
        'Other Emirates': 0.20,
      },
    },
    proxyWeights: COUNTRY_PROXY_WEIGHTS.AE,
    opticalProfile: {
      warmLightingBias: { r: 1.10, g: 1.03, b: 0.92 },
      cameraNoiseLevel: [0.01, 0.04],
      compressionArtifacts: 0.06,
      ambientLightVariance: 0.12,
    },
    notes: 'Large expat population from South Asia. High diabetes prevalence. Indoor/AC environments.',
    regulatoryTags: ['MOHAP UAE', 'FDA 510(k)', 'CE Mark', 'GCC DR'],
  },
  SA: {
    code: 'SA',
    name: 'Saudi Arabia',
    flag: '🇸🇦',
    region: 'middle_east',
    population: {
      ageBands: {
        '18-30': 0.30,
        '31-45': 0.32,
        '46-60': 0.22,
        '61-75': 0.12,
        '76+': 0.04,
      },
      gender: { male: 0.57, female: 0.43 },
      fitzpatrick: {
        'I': 0.03,
        'II': 0.10,
        'III': 0.22,
        'IV': 0.35,
        'V': 0.25,
        'VI': 0.05,
      },
      subRegions: {
        'Riyadh Region': 0.30,
        'Makkah Region': 0.25,
        'Eastern Province': 0.20,
        'Other Regions': 0.25,
      },
    },
    proxyWeights: COUNTRY_PROXY_WEIGHTS.SA,
    opticalProfile: {
      warmLightingBias: { r: 1.12, g: 1.04, b: 0.90 },
      cameraNoiseLevel: [0.01, 0.05],
      compressionArtifacts: 0.08,
      ambientLightVariance: 0.14,
    },
    notes: 'Highest diabetes burden globally. High obesity. Indoor/AC environments dominate.',
    regulatoryTags: ['SFDA', 'FDA 510(k)', 'CE Mark', 'GCC DR'],
  },
};

// Get all country codes
export const getAllCountryCodes = (): CountryCode[] => {
  return Object.keys(COUNTRY_PROFILES) as CountryCode[];
};

// Get country profile by code
export const getCountryProfile = (code: CountryCode): CountryProfile => {
  return COUNTRY_PROFILES[code];
};

// Get proxy weights for a country
export const getCountryProxyWeights = (code: CountryCode): CountryProxyWeights => {
  return COUNTRY_PROXY_WEIGHTS[code];
};

// Get countries by region
export const getCountriesByRegion = (region: CountryProfile['region']): CountryCode[] => {
  return Object.entries(COUNTRY_PROFILES)
    .filter(([_, profile]) => profile.region === region)
    .map(([code]) => code as CountryCode);
};

// Compare proxy weights between countries
export const compareProxyWeights = (
  country1: CountryCode,
  country2: CountryCode
): Record<string, { country1: number; country2: number; difference: number }> => {
  const weights1 = COUNTRY_PROXY_WEIGHTS[country1];
  const weights2 = COUNTRY_PROXY_WEIGHTS[country2];
  
  const comparison: Record<string, { country1: number; country2: number; difference: number }> = {};
  
  for (const key of Object.keys(weights1) as Array<keyof CountryProxyWeights>) {
    comparison[key] = {
      country1: weights1[key],
      country2: weights2[key],
      difference: Math.abs(weights1[key] - weights2[key]),
    };
  }
  
  return comparison;
};
