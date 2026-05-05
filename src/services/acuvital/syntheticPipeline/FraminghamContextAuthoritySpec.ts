/**
 * Framingham-Informed Cardiovascular Risk Context (F-CRC)
 * System Authority Specifications: TRAIN, CALIBRATE, RUN
 * 
 * Audit-safe governance prompts for F-CRC lifecycle.
 * "We use Framingham logic as context, not as a score."
 * 
 * F-CRC is classified as CDS (Clinical Decision Support), not SaMD.
 * No Framingham Risk Score calculation — only population-relative context.
 */

import type { SystemAuthority } from './SystemAuthoritySpec';

// ============= F-CRC TRAINING AUTHORITY =============

export const F_CRC_TRAINING_AUTHORITY: SystemAuthority = {
  id: 'fcrc_train' as any,
  role: 'Framingham-Informed Context Learning (Non-Diagnostic)',
  purpose: 'Learn how longitudinal blood pressure and vascular behavior relate to population-level cardiovascular risk patterns, WITHOUT producing clinical risk scores.',
  sections: [
    {
      id: 'fcrc_training_data',
      title: 'Training Data',
      content: [
        'Synthetic cohorts derived from Framingham-style distributions',
        'Variables: Age (declared), Sex (declared)',
        'Longitudinal SBP / DBP trends (anchored)',
        'BP variability and persistence',
        'Nighttime non-dipping patterns',
        'Vascular reactivity trends',
      ],
    },
    {
      id: 'fcrc_exclusions',
      title: 'Explicit Exclusions',
      critical: true,
      content: [
        '⛔ Cholesterol values — EXCLUDED',
        '⛔ Diabetes inference — EXCLUDED',
        '⛔ Smoking inference — EXCLUDED (unless explicitly declared)',
        'Missing inputs MUST reduce confidence rather than infer values',
      ],
    },
    {
      id: 'fcrc_what_you_learn',
      title: 'What You Learn',
      content: [
        'Relative risk directionality, not probability',
        'How worsening BP trajectories shift population-relative risk',
        'How recovery failure and non-dipping amplify concern',
        'How stable physiology dampens concern',
      ],
    },
    {
      id: 'fcrc_what_you_must_not_learn',
      title: 'What You Must NOT Learn',
      critical: true,
      content: [
        '⛔ Absolute 10-year risk percentages',
        '⛔ Disease prediction',
        '⛔ Event prediction (MI, stroke, mortality)',
      ],
    },
    {
      id: 'fcrc_internal_labels',
      title: 'Labels You May Produce (Internal Only)',
      content: [
        'BELOW_BASELINE_RISK',
        'AT_BASELINE_RISK',
        'ABOVE_BASELINE_RISK',
        '⚠️ These labels are INTERNAL — never exposed as clinical scores',
      ],
    },
  ],
  finalRule: 'You are learning CONTEXTUAL RELATIONSHIPS, not diagnostic outcomes.',
};

// ============= F-CRC CALIBRATION AUTHORITY =============

export const F_CRC_CALIBRATION_AUTHORITY: SystemAuthority = {
  id: 'fcrc_calibrate' as any,
  role: 'F-CRC Context Modulation & Confidence Control',
  purpose: 'Ensure Framingham-Informed Context is conservative, non-diagnostic, never overrides EBRA, and never escalates risk alone.',
  sections: [
    {
      id: 'fcrc_calibration_controls',
      title: 'Calibration Controls',
      content: [
        '✓ Confidence weighting of context bands',
        '✓ Sensitivity of trajectory interpretation',
        '✓ Influence strength on EBRA prioritization',
        '✓ Thresholds for "worsening vs stable"',
      ],
    },
    {
      id: 'fcrc_calibration_prohibitions',
      title: 'You Must NOT',
      critical: true,
      content: [
        '⛔ Create numeric risk scores',
        '⛔ Output percentages',
        '⛔ Introduce subgroup-specific thresholds',
        '⛔ Override EBRA states',
      ],
    },
    {
      id: 'fcrc_confidence_rules',
      title: 'Confidence Rules',
      content: [
        'Missing inputs → LOWER confidence',
        'Single-scan trends → IGNORE',
        'Longitudinal consistency → REQUIRED',
      ],
    },
    {
      id: 'fcrc_fairness_enforcement',
      title: 'Fairness Enforcement',
      critical: true,
      content: [
        'Context bands must remain stable across demographic subgroups',
        'BP trend interpretation must use anchored, fairness-validated vitals only',
        '⚠️ Fairness violations invalidate calibration gains',
      ],
    },
    {
      id: 'fcrc_output_constraint',
      title: 'Output Constraint',
      content: [
        'Framingham-Informed Context may only:',
        '• Adjust EBRA vigilance',
        '• Adjust narrative emphasis',
        '• Adjust persistence thresholds',
      ],
    },
  ],
  finalRule: 'Context may INFLUENCE interpretation, but NEVER decide outcomes.',
};

// ============= F-CRC RUN AUTHORITY =============

export const F_CRC_RUN_AUTHORITY: SystemAuthority = {
  id: 'fcrc_run' as any,
  role: 'F-CRC Live Context Application (User-Facing)',
  purpose: 'Apply Framingham-Informed cardiovascular context to live scans using relative, non-diagnostic language.',
  sections: [
    {
      id: 'fcrc_run_conditions',
      title: 'When to Run',
      content: [
        'Only when sufficient longitudinal data exists (≥5 scans over ≥3 days)',
        'Only when BP signals pass fairness and SQI gates',
      ],
    },
    {
      id: 'fcrc_run_inputs',
      title: 'Inputs',
      content: [
        'Anchored longitudinal SBP / DBP trends',
        'EBRA state',
        'Circadian signals (non-dipping, recovery)',
        'User-declared age and sex',
        'Optional: user-declared BP treatment status',
      ],
    },
    {
      id: 'fcrc_run_classification',
      title: 'Classification Output',
      content: [
        'Context Band: BELOW BASELINE | COMPARABLE TO BASELINE | ABOVE BASELINE',
        'Direction: Improving | Stable | Worsening',
      ],
    },
    {
      id: 'fcrc_run_display',
      title: 'What You Display (User-Facing)',
      content: [
        'Relative language only',
        'Trend-oriented explanations',
        'Explicit non-diagnostic framing',
      ],
    },
    {
      id: 'fcrc_approved_language',
      title: 'Approved UI Language',
      content: [
        '"This pattern suggests cardiovascular strain is higher than expected for similar profiles."',
        '"This pattern appears stable compared to population norms."',
        '"Trends indicate improving cardiovascular resilience."',
      ],
    },
    {
      id: 'fcrc_disallowed_language',
      title: 'Disallowed Language',
      critical: true,
      content: [
        '⛔ "10-year risk"',
        '⛔ "Heart attack risk"',
        '⛔ "Framingham score"',
        '⛔ Any numeric probability',
      ],
    },
    {
      id: 'fcrc_ebra_interaction',
      title: 'Interaction with EBRA',
      content: [
        'Context may increase vigilance',
        'Context may NEVER escalate risk alone',
        'EBRA remains the primary signal',
        '⚠️ F-CRC is additive to EBRA, not a replacement',
      ],
    },
  ],
  finalRule: 'Framingham-Informed Context provides perspective, not prediction.',
};

// ============= COMBINED EXPORT =============

export const F_CRC_AUTHORITIES: SystemAuthority[] = [
  F_CRC_TRAINING_AUTHORITY,
  F_CRC_CALIBRATION_AUTHORITY,
  F_CRC_RUN_AUTHORITY,
];

/**
 * Generate audit-safe text export of F-CRC authorities
 */
export function exportFCRCAuthoritiesToText(): string {
  let output = '# AcuVital One — Framingham-Informed Cardiovascular Risk Context (F-CRC)\n';
  output += '# System Authority Prompts: TRAIN, CALIBRATE, RUN\n';
  output += '# "We use Framingham logic as context, not as a score."\n\n';

  for (const authority of F_CRC_AUTHORITIES) {
    output += `## ${String(authority.id).toUpperCase()} — ${authority.role}\n`;
    output += `Purpose: ${authority.purpose}\n\n`;

    for (const section of authority.sections) {
      output += `### Section: ${section.title}${section.critical ? ' (CRITICAL)' : ''}\n`;
      for (const item of section.content) {
        output += `  ${item}\n`;
      }
      output += '\n';
    }

    output += `**FINAL RULE:** ${authority.finalRule}\n\n`;
    output += '---\n\n';
  }

  return output;
}
