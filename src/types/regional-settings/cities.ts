
import { CityInfo } from './baseTypes';

// Map of states to cities (sample for a few states)
export const STATE_CITIES: Record<string, CityInfo[]> = {
  // US - California
  'CA': [
    { code: 'LA', name: 'Los Angeles' },
    { code: 'SF', name: 'San Francisco' },
    { code: 'SD', name: 'San Diego' },
    { code: 'SJ', name: 'San Jose' }
  ],
  // Malaysia - Selangor
  'SGR': [
    { code: 'SJ', name: 'Subang Jaya' },
    { code: 'PJ', name: 'Petaling Jaya' },
    { code: 'SA', name: 'Shah Alam' },
    { code: 'KL', name: 'Klang' }
  ],
  // Indonesia - Jakarta
  'JK': [
    { code: 'JKP', name: 'Jakarta Pusat' },
    { code: 'JKU', name: 'Jakarta Utara' },
    { code: 'JKB', name: 'Jakarta Barat' },
    { code: 'JKS', name: 'Jakarta Selatan' },
    { code: 'JKT', name: 'Jakarta Timur' }
  ]
  // Add more states and cities as needed
};
