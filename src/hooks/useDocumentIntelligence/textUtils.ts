
// Medical terms commonly found in healthcare documents
const MEDICAL_TERMS = [
  // Vital signs and measurements
  'blood pressure', 'heart rate', 'temperature', 'weight', 'height', 'bmi',
  'respiration', 'pulse', 'oxygen saturation', 'glucose', 'cholesterol',
  
  // Lab values and tests
  'hemoglobin', 'hematocrit', 'white blood cell', 'platelet', 'creatinine',
  'bun', 'sodium', 'potassium', 'chloride', 'co2', 'anion gap',
  'ast', 'alt', 'alkaline phosphatase', 'bilirubin', 'albumin',
  'thyroid', 'tsh', 'vitamin d', 'iron', 'ferritin',
  
  // Medical conditions
  'diabetes', 'hypertension', 'hyperlipidemia', 'asthma', 'copd',
  'depression', 'anxiety', 'arthritis', 'osteoporosis', 'anemia',
  
  // Body systems
  'cardiovascular', 'respiratory', 'gastrointestinal', 'neurological',
  'musculoskeletal', 'dermatological', 'psychiatric', 'endocrine',
  
  // Medications
  'lisinopril', 'metformin', 'atorvastatin', 'aspirin', 'ibuprofen',
  'acetaminophen', 'insulin', 'prednisone', 'antibiotics', 'vaccine'
];

export const extractDates = (text: string): Array<{date: string, context: string}> => {
  const datePatterns = [
    /\b(\d{1,2}\/\d{1,2}\/\d{4})\b/g,  // MM/DD/YYYY
    /\b(\d{1,2}-\d{1,2}-\d{4})\b/g,    // MM-DD-YYYY
    /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{1,2},?\s+\d{4}\b/gi,
    /\b\d{1,2}\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{4}\b/gi
  ];
  
  const dates: Array<{date: string, context: string}> = [];
  
  datePatterns.forEach(pattern => {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      const dateStr = match[0];
      const startIndex = Math.max(0, match.index - 50);
      const endIndex = Math.min(text.length, match.index + dateStr.length + 50);
      const context = text.substring(startIndex, endIndex).trim();
      
      dates.push({
        date: dateStr,
        context: context
      });
    }
  });
  
  return dates.slice(0, 10); // Limit to first 10 dates found
};

export const extractMeasurements = (text: string): Array<{value: string, unit: string, context: string}> => {
  const measurementPatterns = [
    /(\d+\.?\d*)\s*(mg\/dL|mmol\/L|g\/dL|µg\/dL|ng\/mL|mIU\/L|%)/gi,
    /(\d+\.?\d*)\s*(mmHg|bpm|°F|°C|kg|lbs|cm|inches)/gi,
    /(\d+\.?\d*)\s*(\/µL|million\/µL|thousand\/µL)/gi
  ];
  
  const measurements: Array<{value: string, unit: string, context: string}> = [];
  
  measurementPatterns.forEach(pattern => {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      const value = match[1];
      const unit = match[2];
      const startIndex = Math.max(0, match.index - 30);
      const endIndex = Math.min(text.length, match.index + match[0].length + 30);
      const context = text.substring(startIndex, endIndex).trim();
      
      measurements.push({
        value: value,
        unit: unit,
        context: context
      });
    }
  });
  
  return measurements.slice(0, 20); // Limit to first 20 measurements
};

export const extractNames = (text: string): Array<{name: string, type: string}> => {
  const namePatterns = [
    /Dr\.\s+([A-Z][a-z]+\s+[A-Z][a-z]+)/g,
    /Patient:\s*([A-Z][a-z]+\s+[A-Z][a-z]+)/g,
    /([A-Z][a-z]+),?\s*([A-Z][a-z]+),?\s*M\.?D\.?/g
  ];
  
  const names: Array<{name: string, type: string}> = [];
  
  namePatterns.forEach((pattern, index) => {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      const name = index === 2 ? `${match[1]} ${match[2]}` : match[1];
      const type = index === 0 ? 'physician' : index === 1 ? 'patient' : 'physician';
      
      names.push({
        name: name,
        type: type
      });
    }
  });
  
  return names.slice(0, 5); // Limit to first 5 names
};

export const extractClinicalTerms = (text: string): Array<{term: string, confidence: number, context: string}> => {
  const lowerText = text.toLowerCase();
  const clinicalTerms: Array<{term: string, confidence: number, context: string}> = [];
  
  MEDICAL_TERMS.forEach(term => {
    const regex = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
    let match;
    
    while ((match = regex.exec(text)) !== null) {
      const startIndex = Math.max(0, match.index - 40);
      const endIndex = Math.min(text.length, match.index + term.length + 40);
      const context = text.substring(startIndex, endIndex).trim();
      
      // Calculate confidence based on context
      let confidence = 0.7; // Base confidence
      
      // Higher confidence if surrounded by medical context
      if (context.includes('mg/dL') || context.includes('normal') || context.includes('range')) {
        confidence += 0.2;
      }
      if (context.includes('patient') || context.includes('test') || context.includes('result')) {
        confidence += 0.1;
      }
      
      clinicalTerms.push({
        term: term,
        confidence: Math.min(confidence, 1.0),
        context: context
      });
    }
  });
  
  // Remove duplicates and sort by confidence
  return clinicalTerms
    .filter((term, index, self) => 
      index === self.findIndex(t => t.term === term.term)
    )
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 15); // Limit to top 15 clinical terms
};
