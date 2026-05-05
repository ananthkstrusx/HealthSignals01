export interface IdentifierType {
  code: string;
  name: string;
  country: string;
  format?: string;
  description?: string;
}

// Medical/National ID types by country
export const COUNTRY_IDENTIFIERS: Record<string, IdentifierType[]> = {
  'IN': [
    {
      code: 'AADHAR',
      name: 'Aadhar Number',
      country: 'IN',
      format: '#### #### ####',
      description: 'Unique 12-digit identity number issued by UIDAI'
    },
    {
      code: 'MEDICAL_ID_IN',
      name: 'Medical Registration ID',
      country: 'IN',
      format: 'Varies by state',
      description: 'Medical practitioner registration number'
    },
    {
      code: 'PAN',
      name: 'PAN Card',
      country: 'IN',
      format: 'ABCDE####F',
      description: 'Permanent Account Number for taxation'
    }
  ],
  'US': [
    {
      code: 'SSN',
      name: 'Social Security Number',
      country: 'US',
      format: '###-##-####',
      description: 'Social Security Number'
    },
    {
      code: 'MEDICAL_ID_US',
      name: 'Medical License Number',
      country: 'US',
      format: 'Varies by state',
      description: 'Medical practitioner license number'
    }
  ],
  'CA': [
    {
      code: 'SIN',
      name: 'Social Insurance Number',
      country: 'CA',
      format: '### ### ###',
      description: 'Canadian Social Insurance Number'
    },
    {
      code: 'HEALTH_CARD_CA',
      name: 'Health Card Number',
      country: 'CA',
      format: 'Varies by province',
      description: 'Provincial health card number'
    }
  ],
  'GB': [
    {
      code: 'NHS',
      name: 'NHS Number',
      country: 'GB',
      format: '### ### ####',
      description: 'National Health Service number'
    },
    {
      code: 'NI',
      name: 'National Insurance Number',
      country: 'GB',
      format: 'AB######A',
      description: 'National Insurance number'
    }
  ],
  'AU': [
    {
      code: 'MEDICARE_AU',
      name: 'Medicare Number',
      country: 'AU',
      format: '#### ##### #',
      description: 'Australian Medicare number'
    },
    {
      code: 'TFN',
      name: 'Tax File Number',
      country: 'AU',
      format: '### ### ###',
      description: 'Australian Tax File Number'
    }
  ]
};

// Get identifiers for a specific country
export const getIdentifiersByCountry = (countryCode: string): IdentifierType[] => {
  return COUNTRY_IDENTIFIERS[countryCode] || [
    {
      code: 'NATIONAL_ID',
      name: 'National ID',
      country: countryCode,
      description: 'National identification number'
    },
    {
      code: 'MEDICAL_ID',
      name: 'Medical ID',
      country: countryCode,
      description: 'Medical identification number'
    }
  ];
};

// Get all available identifiers
export const getAllIdentifiers = (): IdentifierType[] => {
  return Object.values(COUNTRY_IDENTIFIERS).flat();
};