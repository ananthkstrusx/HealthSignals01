
// Medical knowledge base for emergency detection
export const EMERGENCY_SYMPTOMS = [
  'chest pain', 'difficulty breathing', 'shortness of breath', 'severe headache',
  'sudden weakness', 'stroke symptoms', 'severe abdominal pain', 'loss of consciousness',
  'severe bleeding', 'heart attack symptoms', 'severe allergic reaction', 'seizure'
];

export const URGENT_SYMPTOMS = [
  'high fever', 'persistent vomiting', 'severe pain', 'vision changes',
  'severe dizziness', 'rapid heart rate', 'difficulty swallowing'
];

// ICD-10 code mappings for common conditions
export const ICD_CODE_MAPPINGS: Record<string, string> = {
  'tension headache': 'G44.2',
  'migraine': 'G43.9',
  'common cold': 'J00',
  'bronchitis': 'J20.9',
  'gastroenteritis': 'K59.1',
  'anxiety': 'F41.9',
  'depression': 'F32.9',
  'hypertension': 'I10',
  'diabetes': 'E11.9',
  'asthma': 'J45.9',
};
