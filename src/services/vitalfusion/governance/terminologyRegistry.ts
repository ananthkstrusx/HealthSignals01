/**
 * VitalFusion Terminology Registry
 * 
 * Enforces consistent use of terminology across all modules:
 * - rPPG: remote photoplethysmography
 * - VPQ: Video-Photoplethysmography Quality
 * - LQI: Lighting Quality Index
 * - SNR: Signal-to-Noise Ratio
 * - CQI: Composite Quality Index
 * 
 * Undefined or inconsistent terms are NOT permitted per governance spec.
 */

import { secureLog } from '@/utils/secureLogger';

/** Official terminology definitions */
export interface TermDefinition {
  term: string;
  abbreviation: string;
  fullName: string;
  description: string;
  aliases: string[];           // Acceptable alternative terms
  forbiddenAliases: string[];  // Terms that must NOT be used
  category: 'signal' | 'quality' | 'biomarker' | 'calibration' | 'process';
  brandName?: string;          // SpectraSense brand naming if applicable
}

/** Official terminology registry */
export const TERMINOLOGY_REGISTRY: Record<string, TermDefinition> = {
  rppg: {
    term: 'rPPG',
    abbreviation: 'rPPG',
    fullName: 'Remote Photoplethysmography',
    description: 'Non-contact method of detecting blood volume changes through video analysis of skin color variations',
    aliases: ['remote PPG', 'video PPG', 'camera PPG'],
    forbiddenAliases: ['PPG', 'contact PPG', 'pulse ox'],
    category: 'signal',
    brandName: 'SpectraSense rPPG'
  },
  vpq: {
    term: 'VPQ',
    abbreviation: 'VPQ',
    fullName: 'Video-Photoplethysmography Quality',
    description: 'Quality metric assessing the fidelity of rPPG signal extraction from video frames',
    aliases: ['video quality', 'signal quality'],
    forbiddenAliases: ['PPG quality', 'pulse quality'],
    category: 'quality',
    brandName: 'SpectraSense VPQ'
  },
  lqi: {
    term: 'LQI',
    abbreviation: 'LQI',
    fullName: 'Lighting Quality Index',
    description: 'Quality metric measuring illumination conditions including RGB channel balance',
    aliases: ['lighting score', 'illumination quality'],
    forbiddenAliases: ['brightness', 'light level'],
    category: 'quality',
    brandName: 'SpectraSense LQI'
  },
  snr: {
    term: 'SNR',
    abbreviation: 'SNR',
    fullName: 'Signal-to-Noise Ratio',
    description: 'Ratio of signal power to noise power in the extracted physiological signal',
    aliases: ['signal noise ratio', 'S/N ratio'],
    forbiddenAliases: ['noise level', 'signal strength'],
    category: 'signal',
    brandName: 'SpectraSense SNR'
  },
  cqi: {
    term: 'CQI',
    abbreviation: 'CQI',
    fullName: 'Composite Quality Index',
    description: 'Unified quality metric combining VPQ, LQI, and SNR: CQI = f(VPQ, LQI, SNR)',
    aliases: ['quality index', 'overall quality'],
    forbiddenAliases: ['quality score', 'scan quality'],
    category: 'quality',
    brandName: 'SpectraSense CQI'
  },
  roi: {
    term: 'ROI',
    abbreviation: 'ROI',
    fullName: 'Region of Interest',
    description: 'Designated facial areas for signal extraction (forehead, cheeks)',
    aliases: ['detection region', 'face region'],
    forbiddenAliases: ['face area', 'skin area'],
    category: 'process'
  },
  ppg: {
    term: 'PPG',
    abbreviation: 'PPG',
    fullName: 'Photoplethysmography',
    description: 'Optical technique for detecting blood volume changes (contact-based variant)',
    aliases: ['contact PPG', 'pulse oximetry signal'],
    forbiddenAliases: ['rPPG'],  // Do not confuse with remote version
    category: 'signal'
  },
  hrv: {
    term: 'HRV',
    abbreviation: 'HRV',
    fullName: 'Heart Rate Variability',
    description: 'Variation in time intervals between consecutive heartbeats',
    aliases: ['heart rate variation', 'RR variability'],
    forbiddenAliases: ['heart rate', 'pulse variability'],
    category: 'biomarker',
    brandName: 'SpectraSense HRV'
  },
  ema: {
    term: 'EMA',
    abbreviation: 'EMA',
    fullName: 'Exponential Moving Average',
    description: 'Smoothing technique for longitudinal personalization',
    aliases: ['exponential average', 'weighted moving average'],
    forbiddenAliases: ['simple average', 'rolling average'],
    category: 'calibration'
  },
  mad: {
    term: 'MAD',
    abbreviation: 'MAD',
    fullName: 'Median Absolute Deviation',
    description: 'Robust measure of variability used for baseline calculation',
    aliases: ['median deviation'],
    forbiddenAliases: ['standard deviation', 'variance'],
    category: 'calibration'
  }
};

/** Brand naming mapping for SpectraSense */
export const BRAND_NAMING: Record<string, string> = {
  'VitalFusion': 'SpectraSense',
  'rPPG': 'SpectraSense rPPG™',
  'CQI': 'SpectraSense Quality Index™',
  'VPQ': 'SpectraSense VPQ™',
  'biomarker': 'SpectraSense Biomarker'
};

/** Validation result */
export interface TermValidationResult {
  isValid: boolean;
  term: string;
  suggestedReplacement?: string;
  definition?: TermDefinition;
  violationType?: 'forbidden' | 'unknown' | 'inconsistent';
  message: string;
}

/**
 * Validate a term against the registry
 */
export function validateTerm(term: string): TermValidationResult {
  const normalizedTerm = term.toLowerCase().replace(/[^a-z0-9]/g, '');
  
  // Check for direct match
  if (TERMINOLOGY_REGISTRY[normalizedTerm]) {
    return {
      isValid: true,
      term,
      definition: TERMINOLOGY_REGISTRY[normalizedTerm],
      message: `"${term}" is a valid registered term`
    };
  }
  
  // Check for alias match
  for (const [key, def] of Object.entries(TERMINOLOGY_REGISTRY)) {
    // Check acceptable aliases
    for (const alias of def.aliases) {
      if (alias.toLowerCase().replace(/[^a-z0-9]/g, '') === normalizedTerm) {
        return {
          isValid: true,
          term,
          suggestedReplacement: def.term,
          definition: def,
          message: `"${term}" is acceptable but "${def.term}" is preferred`
        };
      }
    }
    
    // Check forbidden aliases
    for (const forbidden of def.forbiddenAliases) {
      if (forbidden.toLowerCase().replace(/[^a-z0-9]/g, '') === normalizedTerm) {
        return {
          isValid: false,
          term,
          suggestedReplacement: def.term,
          definition: def,
          violationType: 'forbidden',
          message: `"${term}" is forbidden - use "${def.term}" instead`
        };
      }
    }
  }
  
  // Unknown term
  return {
    isValid: false,
    term,
    violationType: 'unknown',
    message: `"${term}" is not a registered term - verify or add to registry`
  };
}

/**
 * Validate multiple terms in a text/label
 */
export function validateTermsInText(text: string): {
  isValid: boolean;
  violations: TermValidationResult[];
  suggestions: string[];
} {
  const words = text.split(/\s+/);
  const violations: TermValidationResult[] = [];
  const suggestions: string[] = [];
  
  for (const word of words) {
    // Only check words that look like technical terms (uppercase or known patterns)
    if (word.length < 2) continue;
    if (!/^[A-Z]/.test(word) && !/ppg|rppg|snr|vpq|lqi|cqi|hrv|roi|ema|mad/i.test(word)) continue;
    
    const result = validateTerm(word);
    if (!result.isValid) {
      violations.push(result);
      if (result.suggestedReplacement) {
        suggestions.push(`Replace "${word}" with "${result.suggestedReplacement}"`);
      }
    }
  }
  
  return {
    isValid: violations.length === 0,
    violations,
    suggestions
  };
}

/**
 * Get term definition
 */
export function getTermDefinition(term: string): TermDefinition | null {
  const normalizedTerm = term.toLowerCase().replace(/[^a-z0-9]/g, '');
  return TERMINOLOGY_REGISTRY[normalizedTerm] || null;
}

/**
 * Get official abbreviation for a term
 */
export function getOfficialAbbreviation(term: string): string | null {
  const def = getTermDefinition(term);
  return def?.abbreviation || null;
}

/**
 * Get brand name for a term
 */
export function getBrandName(term: string): string | null {
  const def = getTermDefinition(term);
  return def?.brandName || BRAND_NAMING[term] || null;
}

/**
 * Get all terms in a category
 */
export function getTermsByCategory(category: string): TermDefinition[] {
  return Object.values(TERMINOLOGY_REGISTRY)
    .filter(def => def.category === category);
}

/**
 * Format output label according to registry
 */
export function formatOutputLabel(label: string): string {
  let formatted = label;
  
  // Replace known terms with official versions
  for (const def of Object.values(TERMINOLOGY_REGISTRY)) {
    // Case-insensitive replacement with proper casing
    const regex = new RegExp(`\\b${def.abbreviation}\\b`, 'gi');
    formatted = formatted.replace(regex, def.abbreviation);
    
    // Also handle full names
    const fullNameRegex = new RegExp(def.fullName, 'gi');
    formatted = formatted.replace(fullNameRegex, def.fullName);
  }
  
  return formatted;
}

/**
 * Create glossary for documentation
 */
export function createGlossary(): {
  category: string;
  terms: { term: string; fullName: string; description: string }[];
}[] {
  const categories = ['signal', 'quality', 'biomarker', 'calibration', 'process'];
  
  return categories.map(category => ({
    category,
    terms: getTermsByCategory(category).map(def => ({
      term: def.term,
      fullName: def.fullName,
      description: def.description
    }))
  }));
}

/**
 * Log terminology usage (for compliance tracking)
 */
export function logTerminologyUsage(
  module: string,
  termsUsed: string[]
): void {
  const violations: string[] = [];
  
  for (const term of termsUsed) {
    const result = validateTerm(term);
    if (!result.isValid) {
      violations.push(`${term}: ${result.message}`);
    }
  }
  
  if (violations.length > 0) {
    secureLog.log('⚠️ VitalFusion Terminology: Violations detected', {
      module,
      violations
    });
  }
}

/**
 * Get terminology compliance report
 */
export function getTerminologyComplianceReport(): {
  totalTerms: number;
  categoryCounts: Record<string, number>;
  brandedTerms: number;
  glossary: ReturnType<typeof createGlossary>;
} {
  const terms = Object.values(TERMINOLOGY_REGISTRY);
  
  const categoryCounts: Record<string, number> = {};
  let brandedTerms = 0;
  
  for (const term of terms) {
    categoryCounts[term.category] = (categoryCounts[term.category] || 0) + 1;
    if (term.brandName) brandedTerms++;
  }
  
  return {
    totalTerms: terms.length,
    categoryCounts,
    brandedTerms,
    glossary: createGlossary()
  };
}
