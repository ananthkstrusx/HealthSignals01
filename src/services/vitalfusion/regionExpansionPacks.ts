/**
 * Forecura Vytalynx - Region Expansion Packs
 * Pre-configured profiles for Africa, LATAM, and Europe markets
 */

import type {
  ExpansionCountryCode,
  CountryProfile,
  CountryProxyWeights,
  RegionExpansionPack,
} from '@/types/globalSyntheticData';

// Africa Pack - Nigeria, Kenya, South Africa
const AFRICA_PROXY_WEIGHTS: Record<'NG' | 'KE' | 'ZA', CountryProxyWeights> = {
  NG: {
    vascular_stiffness: 0.28,
    microvascular_impairment: 0.32,
    low_hb_proxy: 0.35, // High anemia burden
    obesity_motion: 0.18,
    frailty_signal_loss: 0.12,
    autonomic_imbalance: 0.15,
  },
  KE: {
    vascular_stiffness: 0.25,
    microvascular_impairment: 0.28,
    low_hb_proxy: 0.30,
    obesity_motion: 0.15,
    frailty_signal_loss: 0.10,
    autonomic_imbalance: 0.18,
  },
  ZA: {
    vascular_stiffness: 0.35,
    microvascular_impairment: 0.38,
    low_hb_proxy: 0.22,
    obesity_motion: 0.32,
    frailty_signal_loss: 0.15,
    autonomic_imbalance: 0.25,
  },
};

const AFRICA_PROFILES: Record<'NG' | 'KE' | 'ZA', CountryProfile> = {
  NG: {
    code: 'NG',
    name: 'Nigeria',
    flag: '🇳🇬',
    region: 'africa',
    population: {
      ageBands: {
        '18-30': 0.40,
        '31-45': 0.30,
        '46-60': 0.18,
        '61-75': 0.09,
        '76+': 0.03,
      },
      gender: { male: 0.50, female: 0.50 },
      fitzpatrick: {
        'I': 0.00,
        'II': 0.01,
        'III': 0.05,
        'IV': 0.15,
        'V': 0.45,
        'VI': 0.34,
      },
      subRegions: {
        'Lagos': 0.25,
        'Northern Nigeria': 0.30,
        'Southern Nigeria': 0.25,
        'Eastern Nigeria': 0.20,
      },
    },
    proxyWeights: AFRICA_PROXY_WEIGHTS.NG,
    opticalProfile: {
      warmLightingBias: { r: 1.12, g: 1.04, b: 0.88 },
      cameraNoiseLevel: [0.03, 0.10],
      compressionArtifacts: 0.18,
      ambientLightVariance: 0.30,
    },
    notes: 'Young population, high anemia burden, diverse ethnicities. Focus on darker skin tones.',
    regulatoryTags: ['NAFDAC', 'FDA 510(k)', 'CE Mark'],
    isExpansionPack: true,
  },
  KE: {
    code: 'KE',
    name: 'Kenya',
    flag: '🇰🇪',
    region: 'africa',
    population: {
      ageBands: {
        '18-30': 0.38,
        '31-45': 0.32,
        '46-60': 0.18,
        '61-75': 0.09,
        '76+': 0.03,
      },
      gender: { male: 0.49, female: 0.51 },
      fitzpatrick: {
        'I': 0.00,
        'II': 0.01,
        'III': 0.08,
        'IV': 0.18,
        'V': 0.42,
        'VI': 0.31,
      },
      subRegions: {
        'Nairobi': 0.30,
        'Coastal Region': 0.20,
        'Central Highlands': 0.25,
        'Western Kenya': 0.25,
      },
    },
    proxyWeights: AFRICA_PROXY_WEIGHTS.KE,
    opticalProfile: {
      warmLightingBias: { r: 1.10, g: 1.03, b: 0.90 },
      cameraNoiseLevel: [0.02, 0.08],
      compressionArtifacts: 0.15,
      ambientLightVariance: 0.28,
    },
    notes: 'Tech-forward healthcare. Rural/urban disparity. High mobile phone penetration.',
    regulatoryTags: ['PPB Kenya', 'FDA 510(k)', 'CE Mark'],
    isExpansionPack: true,
  },
  ZA: {
    code: 'ZA',
    name: 'South Africa',
    flag: '🇿🇦',
    region: 'africa',
    population: {
      ageBands: {
        '18-30': 0.32,
        '31-45': 0.30,
        '46-60': 0.22,
        '61-75': 0.12,
        '76+': 0.04,
      },
      gender: { male: 0.48, female: 0.52 },
      fitzpatrick: {
        'I': 0.05,
        'II': 0.10,
        'III': 0.12,
        'IV': 0.18,
        'V': 0.30,
        'VI': 0.25,
      },
      subRegions: {
        'Gauteng': 0.35,
        'Western Cape': 0.20,
        'KwaZulu-Natal': 0.25,
        'Other Provinces': 0.20,
      },
    },
    proxyWeights: AFRICA_PROXY_WEIGHTS.ZA,
    opticalProfile: {
      warmLightingBias: { r: 1.05, g: 1.00, b: 0.95 },
      cameraNoiseLevel: [0.02, 0.06],
      compressionArtifacts: 0.10,
      ambientLightVariance: 0.20,
    },
    notes: 'Most diverse skin tones in Africa. High CVD + diabetes burden. Strong healthcare infrastructure.',
    regulatoryTags: ['SAHPRA', 'FDA 510(k)', 'CE Mark'],
    isExpansionPack: true,
  },
};

// LATAM Pack - Brazil, Mexico
const LATAM_PROXY_WEIGHTS: Record<'BR' | 'MX', CountryProxyWeights> = {
  BR: {
    vascular_stiffness: 0.38,
    microvascular_impairment: 0.35,
    low_hb_proxy: 0.15,
    obesity_motion: 0.40,
    frailty_signal_loss: 0.18,
    autonomic_imbalance: 0.28,
  },
  MX: {
    vascular_stiffness: 0.40,
    microvascular_impairment: 0.42,
    low_hb_proxy: 0.12,
    obesity_motion: 0.45,
    frailty_signal_loss: 0.16,
    autonomic_imbalance: 0.30,
  },
};

const LATAM_PROFILES: Record<'BR' | 'MX', CountryProfile> = {
  BR: {
    code: 'BR',
    name: 'Brazil',
    flag: '🇧🇷',
    region: 'americas',
    population: {
      ageBands: {
        '18-30': 0.26,
        '31-45': 0.28,
        '46-60': 0.24,
        '61-75': 0.16,
        '76+': 0.06,
      },
      gender: { male: 0.49, female: 0.51 },
      fitzpatrick: {
        'I': 0.08,
        'II': 0.18,
        'III': 0.25,
        'IV': 0.22,
        'V': 0.18,
        'VI': 0.09,
      },
      subRegions: {
        'Southeast': 0.42,
        'Northeast': 0.28,
        'South': 0.15,
        'North': 0.08,
        'Central-West': 0.07,
      },
    },
    proxyWeights: LATAM_PROXY_WEIGHTS.BR,
    opticalProfile: {
      warmLightingBias: { r: 1.06, g: 1.02, b: 0.94 },
      cameraNoiseLevel: [0.02, 0.06],
      compressionArtifacts: 0.12,
      ambientLightVariance: 0.22,
    },
    notes: 'Highly diverse population (European, African, Indigenous mix). High CVD + diabetes. Large market.',
    regulatoryTags: ['ANVISA', 'FDA 510(k)', 'CE Mark'],
    isExpansionPack: true,
  },
  MX: {
    code: 'MX',
    name: 'Mexico',
    flag: '🇲🇽',
    region: 'americas',
    population: {
      ageBands: {
        '18-30': 0.28,
        '31-45': 0.28,
        '46-60': 0.24,
        '61-75': 0.14,
        '76+': 0.06,
      },
      gender: { male: 0.49, female: 0.51 },
      fitzpatrick: {
        'I': 0.05,
        'II': 0.15,
        'III': 0.30,
        'IV': 0.32,
        'V': 0.14,
        'VI': 0.04,
      },
      subRegions: {
        'Mexico City': 0.25,
        'Northern Mexico': 0.22,
        'Central Mexico': 0.28,
        'Southern Mexico': 0.25,
      },
    },
    proxyWeights: LATAM_PROXY_WEIGHTS.MX,
    opticalProfile: {
      warmLightingBias: { r: 1.08, g: 1.03, b: 0.92 },
      cameraNoiseLevel: [0.02, 0.07],
      compressionArtifacts: 0.14,
      ambientLightVariance: 0.24,
    },
    notes: 'Highest diabetes prevalence in Americas. Mestizo majority. High obesity burden.',
    regulatoryTags: ['COFEPRIS', 'FDA 510(k)', 'CE Mark'],
    isExpansionPack: true,
  },
};

// Europe Pack - UK, Germany
const EUROPE_PROXY_WEIGHTS: Record<'GB' | 'DE', CountryProxyWeights> = {
  GB: {
    vascular_stiffness: 0.35,
    microvascular_impairment: 0.30,
    low_hb_proxy: 0.08,
    obesity_motion: 0.38,
    frailty_signal_loss: 0.25,
    autonomic_imbalance: 0.28,
  },
  DE: {
    vascular_stiffness: 0.32,
    microvascular_impairment: 0.28,
    low_hb_proxy: 0.06,
    obesity_motion: 0.35,
    frailty_signal_loss: 0.28,
    autonomic_imbalance: 0.25,
  },
};

const EUROPE_PROFILES: Record<'GB' | 'DE', CountryProfile> = {
  GB: {
    code: 'GB',
    name: 'United Kingdom',
    flag: '🇬🇧',
    region: 'europe',
    population: {
      ageBands: {
        '18-30': 0.20,
        '31-45': 0.24,
        '46-60': 0.26,
        '61-75': 0.20,
        '76+': 0.10,
      },
      gender: { male: 0.49, female: 0.51 },
      fitzpatrick: {
        'I': 0.18,
        'II': 0.32,
        'III': 0.22,
        'IV': 0.14,
        'V': 0.10,
        'VI': 0.04,
      },
      subRegions: {
        'England': 0.84,
        'Scotland': 0.08,
        'Wales': 0.05,
        'Northern Ireland': 0.03,
      },
    },
    proxyWeights: EUROPE_PROXY_WEIGHTS.GB,
    opticalProfile: {
      warmLightingBias: { r: 1.00, g: 1.00, b: 1.02 },
      cameraNoiseLevel: [0.01, 0.04],
      compressionArtifacts: 0.06,
      ambientLightVariance: 0.12,
    },
    notes: 'Aging population. NHS integration potential. High regulatory standards. Multiethnic cities.',
    regulatoryTags: ['MHRA', 'FDA 510(k)', 'CE Mark', 'UKCA'],
    isExpansionPack: true,
  },
  DE: {
    code: 'DE',
    name: 'Germany',
    flag: '🇩🇪',
    region: 'europe',
    population: {
      ageBands: {
        '18-30': 0.18,
        '31-45': 0.22,
        '46-60': 0.26,
        '61-75': 0.22,
        '76+': 0.12,
      },
      gender: { male: 0.49, female: 0.51 },
      fitzpatrick: {
        'I': 0.20,
        'II': 0.38,
        'III': 0.22,
        'IV': 0.12,
        'V': 0.06,
        'VI': 0.02,
      },
      subRegions: {
        'Bavaria': 0.16,
        'North Rhine-Westphalia': 0.22,
        'Baden-Württemberg': 0.14,
        'Other Länder': 0.48,
      },
    },
    proxyWeights: EUROPE_PROXY_WEIGHTS.DE,
    opticalProfile: {
      warmLightingBias: { r: 0.98, g: 1.00, b: 1.02 },
      cameraNoiseLevel: [0.01, 0.03],
      compressionArtifacts: 0.05,
      ambientLightVariance: 0.10,
    },
    notes: 'Oldest population in EU. Strong regulatory environment. High healthcare standards.',
    regulatoryTags: ['BfArM', 'FDA 510(k)', 'CE Mark', 'MDR EU'],
    isExpansionPack: true,
  },
};

// Combined expansion pack profiles
export const EXPANSION_PROFILES: Record<ExpansionCountryCode, CountryProfile> = {
  ...AFRICA_PROFILES,
  ...LATAM_PROFILES,
  ...EUROPE_PROFILES,
};

// Get expansion pack proxy weights
export const EXPANSION_PROXY_WEIGHTS: Record<ExpansionCountryCode, CountryProxyWeights> = {
  ...AFRICA_PROXY_WEIGHTS,
  ...LATAM_PROXY_WEIGHTS,
  ...EUROPE_PROXY_WEIGHTS,
};

// Region expansion packs
export const REGION_EXPANSION_PACKS: RegionExpansionPack[] = [
  {
    id: 'africa-pack',
    name: 'Africa Pack',
    region: 'africa',
    countries: ['NG', 'KE', 'ZA'],
    profiles: Object.values(AFRICA_PROFILES),
    status: 'available',
    description: 'Nigeria, Kenya, South Africa - Focus on Fitzpatrick V-VI skin tones, high anemia burden, diverse ethnic groups.',
  },
  {
    id: 'latam-pack',
    name: 'LATAM Pack',
    region: 'latam',
    countries: ['BR', 'MX'],
    profiles: Object.values(LATAM_PROFILES),
    status: 'available',
    description: 'Brazil, Mexico - Mixed skin tones, high CVD and diabetes burden, large populations.',
  },
  {
    id: 'europe-pack',
    name: 'Europe Pack',
    region: 'europe',
    countries: ['GB', 'DE'],
    profiles: Object.values(EUROPE_PROFILES),
    status: 'available',
    description: 'UK, Germany - Aging populations, fair skin tones, high regulatory standards.',
  },
];

// Get expansion pack by region
export function getExpansionPack(region: 'africa' | 'latam' | 'europe'): RegionExpansionPack | undefined {
  return REGION_EXPANSION_PACKS.find(pack => pack.region === region);
}

// Get profile from expansion pack
export function getExpansionProfile(code: ExpansionCountryCode): CountryProfile {
  return EXPANSION_PROFILES[code];
}

// Check if country is in expansion pack
export function isExpansionCountry(code: string): code is ExpansionCountryCode {
  return code in EXPANSION_PROFILES;
}

// Get all expansion country codes
export function getExpansionCountryCodes(): ExpansionCountryCode[] {
  return Object.keys(EXPANSION_PROFILES) as ExpansionCountryCode[];
}
