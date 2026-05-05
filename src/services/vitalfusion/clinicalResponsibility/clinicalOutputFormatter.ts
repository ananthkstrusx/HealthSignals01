/**
 * Principle #9: Output & UI Behavior
 * 
 * For every estimate:
 * - Show confidence band or reliability state
 * - Use labels: Low / Moderate / High / Stable / Uncertain / Unreliable
 * - Include caveat: "Not a diagnostic result. Medical consultation recommended."
 * 
 * Avoid lab-equivalent language.
 */

import type {
  ClinicalOutputBehavior,
  ConfidenceBand,
  ConfidenceLevel,
  ReliabilityState
} from '@/types/clinicalResponsibility';

import { MANDATORY_DISCLAIMER, FORBIDDEN_PHRASES } from '@/types/clinicalResponsibility';

/**
 * Determine confidence level from numeric confidence
 */
function determineConfidenceLevel(confidence: number): ConfidenceLevel {
  if (confidence >= 0.8) return 'high';
  if (confidence >= 0.5) return 'moderate';
  return 'low';
}

/**
 * Determine reliability state from multiple factors
 */
function determineReliabilityState(
  confidence: number,
  isConsistent: boolean,
  sqiPassed: boolean
): ReliabilityState {
  if (!sqiPassed) return 'unreliable';
  if (!isConsistent && confidence < 0.6) return 'unreliable';
  if (!isConsistent || confidence < 0.5) return 'uncertain';
  return 'stable';
}

/**
 * Generate confidence band from point estimate and confidence
 */
function generateConfidenceBand(
  estimate: number,
  confidence: number,
  parameterName: string
): ConfidenceBand {
  // Width of confidence band inversely proportional to confidence
  const widthFactor = 1 - confidence;
  
  // Parameter-specific scaling
  const scaleFactors: Record<string, number> = {
    heartRate: 15,
    systolicBP: 15,
    diastolicBP: 10,
    spo2: 3,
    respiratoryRate: 4,
    bloodGlucose: 30,
    hemoglobin: 2,
    hba1c: 0.5,
    cholesterol: 20,
    temperature: 0.5
  };
  
  const scale = scaleFactors[parameterName] || estimate * 0.15;
  const halfWidth = scale * widthFactor;
  
  return {
    lower: Math.max(0, estimate - halfWidth),
    estimate,
    upper: estimate + halfWidth,
    level: determineConfidenceLevel(confidence)
  };
}

/**
 * Generate display label based on reliability state
 */
function generateDisplayLabel(state: ReliabilityState, level: ConfidenceLevel): string {
  const stateLabels: Record<ReliabilityState, string> = {
    stable: 'Stable Reading',
    uncertain: 'Uncertain Reading',
    unreliable: 'Unreliable Reading'
  };
  
  const levelLabels: Record<ConfidenceLevel, string> = {
    high: 'High Confidence',
    moderate: 'Moderate Confidence',
    low: 'Low Confidence'
  };
  
  return `${stateLabels[state]} • ${levelLabels[level]}`;
}

/**
 * Check for forbidden phrases in text
 */
function detectForbiddenPhrases(text: string): string[] {
  const lowerText = text.toLowerCase();
  return FORBIDDEN_PHRASES.filter(phrase => lowerText.includes(phrase.toLowerCase()));
}

/**
 * Format the output value with unit
 */
function formatValueWithUnit(value: number, parameterName: string): string {
  const units: Record<string, string> = {
    heartRate: 'BPM',
    systolicBP: 'mmHg',
    diastolicBP: 'mmHg',
    spo2: '%',
    respiratoryRate: 'breaths/min',
    bloodGlucose: 'mg/dL',
    hemoglobin: 'g/dL',
    hba1c: '%',
    cholesterol: 'mg/dL',
    temperature: '°C'
  };
  
  const unit = units[parameterName] || '';
  return `${value.toFixed(1)} ${unit}`.trim();
}

/**
 * Generate complete formatted output string
 */
function generateFormattedOutput(
  band: ConfidenceBand,
  state: ReliabilityState,
  parameterName: string
): string {
  const estimateFormatted = formatValueWithUnit(band.estimate, parameterName);
  const rangeFormatted = `${band.lower.toFixed(1)} - ${band.upper.toFixed(1)}`;
  
  if (state === 'unreliable') {
    return `Estimated range: ${rangeFormatted} (low reliability - consider rescanning)`;
  }
  
  if (state === 'uncertain') {
    return `${estimateFormatted} (range: ${rangeFormatted}, moderate reliability)`;
  }
  
  return `${estimateFormatted} (range: ${rangeFormatted})`;
}

interface OutputFormatterInput {
  estimate: number;
  confidence: number;
  parameterName: string;
  isConsistent: boolean;
  sqiPassed: boolean;
  customLabel?: string;
}

/**
 * Main clinical output formatter
 */
export function formatClinicalOutput(input: OutputFormatterInput): ClinicalOutputBehavior {
  const auditLog: string[] = [];
  const timestamp = new Date().toISOString();
  
  auditLog.push(`[${timestamp}] Clinical output formatting started for: ${input.parameterName}`);
  auditLog.push(`[${timestamp}] Input: estimate=${input.estimate}, confidence=${input.confidence}`);
  
  // Generate confidence band
  const confidenceBand = generateConfidenceBand(
    input.estimate,
    input.confidence,
    input.parameterName
  );
  auditLog.push(`[${timestamp}] Confidence band: [${confidenceBand.lower.toFixed(1)}, ${confidenceBand.upper.toFixed(1)}]`);
  
  // Determine reliability state
  const reliabilityState = determineReliabilityState(
    input.confidence,
    input.isConsistent,
    input.sqiPassed
  );
  auditLog.push(`[${timestamp}] Reliability state: ${reliabilityState}`);
  
  // Generate display label
  const displayLabel = input.customLabel || generateDisplayLabel(reliabilityState, confidenceBand.level);
  auditLog.push(`[${timestamp}] Display label: ${displayLabel}`);
  
  // Check for forbidden phrases (should never find any, but validate)
  const forbiddenPhrasesDetected = detectForbiddenPhrases(displayLabel);
  if (forbiddenPhrasesDetected.length > 0) {
    auditLog.push(`[${timestamp}] WARNING: Forbidden phrases detected: ${forbiddenPhrasesDetected.join(', ')}`);
  }
  
  // Generate formatted output
  const formattedOutput = generateFormattedOutput(
    confidenceBand,
    reliabilityState,
    input.parameterName
  );
  auditLog.push(`[${timestamp}] Formatted output: ${formattedOutput}`);
  
  auditLog.push(`[${timestamp}] Clinical output formatting completed`);
  
  return {
    confidenceBand,
    reliabilityState,
    displayLabel,
    disclaimer: MANDATORY_DISCLAIMER,
    forbiddenPhrasesDetected,
    isLabEquivalent: false, // ALWAYS false - we never claim lab equivalence
    formattedOutput,
    auditLog
  };
}

/**
 * Get color coding for reliability state
 */
export function getReliabilityColor(state: ReliabilityState): string {
  switch (state) {
    case 'stable': return 'text-green-600';
    case 'uncertain': return 'text-yellow-600';
    case 'unreliable': return 'text-red-600';
    default: return 'text-muted-foreground';
  }
}

/**
 * Get icon name for reliability state
 */
export function getReliabilityIcon(state: ReliabilityState): string {
  switch (state) {
    case 'stable': return 'CheckCircle';
    case 'uncertain': return 'AlertCircle';
    case 'unreliable': return 'XCircle';
    default: return 'Circle';
  }
}

/**
 * Generate a brief summary for the output
 */
export function generateBriefSummary(output: ClinicalOutputBehavior): string {
  const levelText = output.confidenceBand.level === 'high' ? 'reliable' :
                    output.confidenceBand.level === 'moderate' ? 'moderately reliable' :
                    'less reliable';
  
  return `Estimate is ${levelText}. ${output.disclaimer}`;
}

/**
 * Check if output should be flagged for clinical review
 */
export function shouldFlagForReview(output: ClinicalOutputBehavior): boolean {
  return output.reliabilityState === 'unreliable' ||
         output.confidenceBand.level === 'low' ||
         output.forbiddenPhrasesDetected.length > 0;
}

/**
 * Get the uncertainty qualifier for the output
 */
export function getUncertaintyQualifier(output: ClinicalOutputBehavior): string {
  if (output.reliabilityState === 'unreliable') {
    return 'This reading may not be reliable. Consider rescanning in better conditions.';
  }
  if (output.reliabilityState === 'uncertain') {
    return 'This reading has some uncertainty. A follow-up measurement is recommended.';
  }
  return 'This reading appears stable within the measurement capabilities.';
}
