export interface EthnicityInfo {
  code: string;
  name: string;
  region?: string;
}

// Standard ethnicity list including Asian, American, Middle Eastern, and Latin American ethnicities
export const STANDARD_ETHNICITIES: EthnicityInfo[] = [
  // Asian Ethnicities
  { code: 'ASIAN_EAST', name: 'East Asian', region: 'Asia' },
  { code: 'ASIAN_SOUTH', name: 'South Asian', region: 'Asia' },
  { code: 'ASIAN_SOUTHEAST', name: 'Southeast Asian', region: 'Asia' },
  { code: 'ASIAN_CENTRAL', name: 'Central Asian', region: 'Asia' },
  { code: 'ASIAN_WEST', name: 'West Asian', region: 'Asia' },
  
  // American Ethnicities
  { code: 'AMERICAN_NATIVE', name: 'Native American', region: 'North America' },
  { code: 'AMERICAN_AFRICAN', name: 'African American', region: 'North America' },
  { code: 'AMERICAN_EUROPEAN', name: 'European American', region: 'North America' },
  { code: 'AMERICAN_MIXED', name: 'Mixed American', region: 'North America' },
  
  // Middle Eastern Ethnicities
  { code: 'MIDDLE_EASTERN_ARAB', name: 'Arab', region: 'Middle East' },
  { code: 'MIDDLE_EASTERN_PERSIAN', name: 'Persian', region: 'Middle East' },
  { code: 'MIDDLE_EASTERN_TURKISH', name: 'Turkish', region: 'Middle East' },
  { code: 'MIDDLE_EASTERN_KURDISH', name: 'Kurdish', region: 'Middle East' },
  { code: 'MIDDLE_EASTERN_JEWISH', name: 'Jewish (Middle Eastern)', region: 'Middle East' },
  
  // Latin American Ethnicities
  { code: 'LATIN_MESTIZO', name: 'Mestizo', region: 'South America' },
  { code: 'LATIN_INDIGENOUS', name: 'Indigenous Latin American', region: 'South America' },
  { code: 'LATIN_AFRO', name: 'Afro-Latin American', region: 'South America' },
  { code: 'LATIN_EUROPEAN', name: 'European Latin American', region: 'South America' },
  { code: 'LATIN_MIXED', name: 'Mixed Latin American', region: 'South America' },
  
  // European Ethnicities
  { code: 'EUROPEAN_CAUCASIAN', name: 'Caucasian', region: 'Europe' },
  { code: 'EUROPEAN_NORDIC', name: 'Nordic', region: 'Europe' },
  { code: 'EUROPEAN_MEDITERRANEAN', name: 'Mediterranean', region: 'Europe' },
  { code: 'EUROPEAN_SLAVIC', name: 'Slavic', region: 'Europe' },
  { code: 'EUROPEAN_CELTIC', name: 'Celtic', region: 'Europe' },
  
  // African Ethnicities
  { code: 'AFRICAN_SUB_SAHARAN', name: 'Sub-Saharan African', region: 'Africa' },
  { code: 'AFRICAN_NORTH', name: 'North African', region: 'Africa' },
  { code: 'AFRICAN_MIXED', name: 'Mixed African', region: 'Africa' },
  
  // Oceanian Ethnicities
  { code: 'OCEANIAN_ABORIGINAL', name: 'Aboriginal Australian', region: 'Oceania' },
  { code: 'OCEANIAN_MAORI', name: 'Māori', region: 'Oceania' },
  { code: 'OCEANIAN_PACIFIC', name: 'Pacific Islander', region: 'Oceania' },
  
  // Multi-ethnic/Other
  { code: 'MIXED_RACE', name: 'Mixed Race', region: 'Global' },
  { code: 'OTHER', name: 'Other', region: 'Global' },
  { code: 'PREFER_NOT_TO_SAY', name: 'Prefer not to say', region: 'Global' }
];

// Get ethnicities by region
export const getEthnicitiesByRegion = (region: string): EthnicityInfo[] => {
  return STANDARD_ETHNICITIES.filter(ethnicity => 
    ethnicity.region === region || ethnicity.region === 'Global'
  );
};

// Get all ethnicities
export const getAllEthnicities = (): EthnicityInfo[] => {
  return STANDARD_ETHNICITIES;
};