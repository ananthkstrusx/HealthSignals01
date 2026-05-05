/**
 * Language Safety Filter
 * Scans and sanitizes text to block forbidden diagnostic/prescriptive terms
 * before rendering in the governed insights view.
 */

const FORBIDDEN_TERMS = [
  'diagnose', 'diagnosed', 'diagnosis', 'diagnostic',
  'detect', 'detected', 'detection',
  'disease', 'diseases',
  'risk', 'risks', 'at-risk', 'at risk',
  'predict', 'predicted', 'prediction', 'predictive',
  'condition', 'conditions', 'medical condition',
  'clinical', 'clinically',
  'normal', 'abnormal',
  'symptom', 'symptoms',
  'treatment', 'treat',
  'prescribe', 'prescription',
  'pathology', 'pathological',
  'prognosis',
  'mortality', 'morbidity',
  'chronic', 'acute',
];

/**
 * Sanitize text by replacing forbidden terms with safe alternatives.
 */
export function sanitizeGovernedText(text: string): string {
  let sanitized = text;
  for (const term of FORBIDDEN_TERMS) {
    const regex = new RegExp(`\\b${term}\\b`, 'gi');
    sanitized = sanitized.replace(regex, '[term removed]');
  }
  return sanitized;
}

/**
 * Check if text contains any forbidden terms.
 */
export function containsForbiddenTerms(text: string): boolean {
  for (const term of FORBIDDEN_TERMS) {
    const regex = new RegExp(`\\b${term}\\b`, 'i');
    if (regex.test(text)) return true;
  }
  return false;
}
