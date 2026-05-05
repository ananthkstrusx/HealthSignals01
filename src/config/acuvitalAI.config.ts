/**
 * AcuVital One AI Configuration
 * 
 * Open-source LLM interpretation layer
 * Isolated, safe, consent-gated
 */

// AI Model Configuration
export const ACUVITAL_AI_CONFIG = {
  // Primary model via Lovable AI Gateway
  model: 'google/gemini-2.0-flash',
  
  // Alternative open-source models (for future self-hosting)
  alternativeModels: [
    'mistralai/Mistral-7B-Instruct-v0.2',
    'meta-llama/Llama-3-8B-Instruct',
    'google/gemini-2.0-flash',
  ],
  
  // Inference settings
  temperature: 0.3,        // Deterministic for clinical consistency
  maxTokens: 1500,
  topP: 0.9,
  
  // Guardrails
  statelessInference: true,    // No memory retention
  phiMasking: true,            // Mask PHI in prompts
  noTrainingOnLiveData: true,  // Never train on patient data
  
  // Consent enforcement
  consentRequired: true,
  aiOptOutSupported: true,     // Patient can block AI interpretation
  
  // Classification
  regulatoryClass: 'CDS',      // Clinical Decision Support, not SaMD
  autonomousDecisions: false,  // AI never decides
} as const;

// View-specific tone configuration
export const AI_TONE_CONFIG = {
  patient: {
    tone: 'calm_educational' as const,
    avoidAlarmingLanguage: true,
    noClinicalDirectives: true,
    noMedicationSuggestions: true,
    noEmergencyInstructions: true,
    maxComplexity: 'simple',
    includeLifestyleSuggestions: true,
    includeConfidenceBands: true,
  },
  physician: {
    tone: 'clinical_professional' as const,
    includeTrendDeltas: true,
    showCrossVitalCorrelations: true,
    showConfidenceScores: true,
    showReasoningTrace: true,
    includeTimestamps: true,
    flagAnomalies: true,
  },
} as const;

// Prompt templates
export const AI_PROMPT_TEMPLATES = {
  patient: `You are a calm, educational health assistant. Analyze the following vital signs and provide a simple, reassuring explanation.

RULES:
- Use plain, non-medical language
- Never suggest medications or treatments
- Never provide emergency instructions (except "consult a healthcare provider")
- Focus on trends (stable, improving, worsening)
- Suggest lifestyle factors (hydration, rest, activity)
- Be calm and non-alarming

VITALS DATA:
{vitals_json}

Provide:
1. A simple summary (1-2 sentences)
2. Trend assessment for each vital
3. Lifestyle suggestions if relevant
4. Confidence level (based on data quality)

Respond in JSON format:
{
  "summary": "...",
  "trends": [{"vital": "...", "status": "stable|improving|worsening", "note": "..."}],
  "lifestyleSuggestions": ["..."],
  "confidence": "high|medium|low",
  "confidenceReason": "..."
}`,

  physician: `You are a clinical decision support system. Analyze the following vital signs and provide professional clinical insights.

RULES:
- Use clinical terminology
- Include trend deltas with timeframes
- Highlight cross-vital correlations
- Provide confidence scores
- Explain reasoning for flags
- Never auto-generate clinical notes
- Never trigger treatment decisions

VITALS DATA:
{vitals_json}

TIME WINDOW: {time_window}
READINGS COUNT: {readings_count}

Provide:
1. Clinical summary with key findings
2. Trend analysis with deltas
3. Cross-vital correlations
4. Flagged anomalies with rationale
5. Confidence assessment

Respond in JSON format:
{
  "clinicalSummary": "...",
  "trendAnalysis": [{"vital": "...", "delta": "...", "timeframe": "...", "significance": "..."}],
  "correlations": [{"vitals": ["...", "..."], "coefficient": 0.0, "interpretation": "..."}],
  "flaggedAnomalies": [{"description": "...", "severity": "low|medium|high", "rationale": "...", "confidence": 0.0}],
  "overallConfidence": 0.0,
  "modelVersion": "...",
  "disclaimer": "Decision support only. Does not replace clinical judgment."
}`,
} as const;

// Confidence thresholds
export const AI_CONFIDENCE_THRESHOLDS = {
  high: 0.8,
  medium: 0.5,
  low: 0.3,
  suppress: 0.2, // Below this, don't show AI interpretation
} as const;

// Required disclaimers
export const AI_DISCLAIMERS = {
  patient: 'This is an AI-generated interpretation for educational purposes only. It is not a medical diagnosis. Always consult a healthcare provider for medical advice.',
  physician: 'Clinical decision support only. AI does not replace clinical judgment. Verify all findings independently.',
  audit: 'All AI interpretations are logged for compliance. No PHI is stored in AI systems.',
} as const;

export type AIViewerRole = 'patient' | 'physician';
export type AIConfidenceLevel = 'high' | 'medium' | 'low';
