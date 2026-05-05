
export interface VaccineOption {
  name: string;
  icdCode: string;
}

export const VACCINE_LIST: VaccineOption[] = [
  { name: 'Influenza (Flu) Vaccines', icdCode: 'Z23' },
  { name: 'COVID-19 Vaccines', icdCode: 'Z23' },
  { name: 'Pneumococcal Vaccines', icdCode: 'Z23' },
  { name: 'Tetanus, Diphtheria, Pertussis Vaccines (Td, Tdap)', icdCode: 'Z23' },
  { name: 'Measles, Mumps, Rubella (MMR) Vaccine', icdCode: 'Z23' },
  { name: 'Varicella (Chickenpox) Vaccine', icdCode: 'Z23' },
  { name: 'Hepatitis A Vaccines', icdCode: 'Z23' },
  { name: 'Hepatitis B Vaccines', icdCode: 'Z23' },
  { name: 'Human Papillomavirus (HPV) Vaccines', icdCode: 'Z23' },
  { name: 'Meningococcal Vaccines', icdCode: 'Z23' },
  { name: 'Rotavirus Vaccines', icdCode: 'Z23' },
  { name: 'Haemophilus influenzae Type b (Hib) Vaccines', icdCode: 'Z23' },
  { name: 'Polio Vaccines', icdCode: 'Z23' },
  { name: 'Shingles (Herpes Zoster) Vaccines', icdCode: 'Z23' },
  { name: 'Tuberculosis (BCG) Vaccine', icdCode: 'Z23' },
  { name: 'Yellow Fever Vaccine', icdCode: 'Z23' },
  { name: 'Rabies Vaccine', icdCode: 'Z23' },
  { name: 'Typhoid Vaccine', icdCode: 'Z23' },
  { name: 'Japanese Encephalitis Vaccine', icdCode: 'Z23' },
  { name: 'Cholera Vaccine', icdCode: 'Z23' },
  { name: 'Smallpox Vaccine', icdCode: 'Z23' },
  { name: 'Anthrax Vaccine', icdCode: 'Z23' },
  { name: 'Dengue Vaccine', icdCode: 'Z23' },
  { name: 'Tick-Borne Encephalitis Vaccine', icdCode: 'Z23' },
  { name: 'Meningococcal B Vaccine', icdCode: 'Z23' },
  { name: 'Combination Vaccines (e.g., Pentacel, Pediarix)', icdCode: 'Z23' },
  { name: 'Diphtheria & Tetanus (DT) Vaccine', icdCode: 'Z23' }
];

export const REACTION_OPTIONS = [
  'No reaction',
  'Mild pain at injection site',
  'Swelling at injection site',
  'Redness at injection site',
  'Fever',
  'Headache',
  'Fatigue',
  'Muscle pain',
  'Joint pain',
  'Nausea',
  'Allergic reaction',
  'Anaphylaxis',
  'Other'
];

export const MANUFACTURER_OPTIONS = [
  'Pfizer',
  'Moderna',
  'Johnson & Johnson',
  'AstraZeneca',
  'Sanofi Pasteur',
  'GlaxoSmithKline',
  'Merck',
  'Serum Institute of India',
  'Bharat Biotech',
  'Sinovac',
  'Other'
];
