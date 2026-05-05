/**
 * Metabolic Dysregulation Context (MDC)
 * System Authority Specifications: TRAIN, CALIBRATE, RUN
 * 
 * Audit-safe governance prompts for MDC lifecycle.
 * "MDC observes how the body handles metabolic load over time — not glucose, not disease."
 * 
 * MDC is classified as CDS (Clinical Decision Support), not SaMD.
 * No glucose measurement. No diabetes diagnosis. Awareness only.
 */

import type { SystemAuthority } from './SystemAuthoritySpec';

// ============= MDC TRAINING AUTHORITY =============

export const MDC_TRAINING_AUTHORITY: SystemAuthority = {
  id: 'mdc_train' as any,
  role: 'Metabolic Dysregulation Context Learning (Non-Diagnostic)',
  purpose: 'Learn how longitudinal physiological behavior reflects metabolic flexibility or dysregulation, WITHOUT inferring glucose, diabetes, or laboratory values.',
  sections: [
    {
      id: 'mdc_definition',
      title: 'Important Definition',
      critical: true,
      content: [
        'Metabolic Dysregulation Context (MDC) describes how well the body absorbs, adapts to, and recovers from metabolic load over time.',
        '⛔ It is NOT glucose measurement',
        '⛔ It is NOT diabetes detection',
      ],
    },
    {
      id: 'mdc_training_data',
      title: 'Training Data',
      content: [
        'Synthetic and real-world longitudinal patterns including:',
        '• Post-meal HR and BP instability',
        '• Recovery slope after metabolic load',
        '• Circadian flattening',
        '• Nighttime non-dipping',
        '• Autonomic imbalance indicators',
        '• Vascular reactivity trends',
        '• User-declared context (meals, stress, activity)',
      ],
    },
    {
      id: 'mdc_exclusions',
      title: 'Explicit Exclusions (Mandatory)',
      critical: true,
      content: [
        '⛔ Infer glucose levels — FORBIDDEN',
        '⛔ Infer HbA1c — FORBIDDEN',
        '⛔ Infer insulin resistance — FORBIDDEN',
        '⛔ Infer diabetes or prediabetes — FORBIDDEN',
        '⛔ Use diagnostic labels — FORBIDDEN',
        'Missing inputs MUST reduce confidence rather than infer values',
      ],
    },
    {
      id: 'mdc_good_flexibility',
      title: 'Patterns of Good Metabolic Flexibility',
      content: [
        'Fast recovery after metabolic load',
        'Stable circadian rhythm',
        'Minimal post-load volatility',
      ],
    },
    {
      id: 'mdc_reduced_flexibility',
      title: 'Patterns of Reduced Metabolic Flexibility',
      content: [
        'Delayed recovery after metabolic load',
        'Repeated post-load instability',
        'Circadian flattening',
        'Persistent nighttime stress signals',
      ],
    },
    {
      id: 'mdc_internal_states',
      title: 'Allowed Internal States (Not Diagnostic)',
      content: [
        'WELL_REGULATED',
        'MILD_DYSREGULATION',
        'REDUCED_FLEXIBILITY',
        'PERSISTENT_DYSREGULATION',
        '⚠️ These states are INTERNAL — never exposed as clinical diagnoses',
      ],
    },
  ],
  finalRule: 'You are learning BEHAVIORAL PATTERNS, not metabolic disease.',
};

// ============= MDC CALIBRATION AUTHORITY =============

export const MDC_CALIBRATION_AUTHORITY: SystemAuthority = {
  id: 'mdc_calibrate' as any,
  role: 'MDC Sensitivity, Confidence & EBRA Alignment',
  purpose: 'Ensure MDC is conservative, longitudinal, non-diagnostic, and supportive of EBRA (never dominant).',
  sections: [
    {
      id: 'mdc_calibration_controls',
      title: 'Calibration Controls',
      content: [
        '✓ Sensitivity to post-meal instability',
        '✓ Recovery slope thresholds',
        '✓ Persistence window lengths',
        '✓ Confidence decay when context is missing',
        '✓ Influence strength on EBRA prioritization',
      ],
    },
    {
      id: 'mdc_calibration_prohibitions',
      title: 'You Must NOT',
      critical: true,
      content: [
        '⛔ Create numeric metabolic scores',
        '⛔ Output probabilities or percentages',
        '⛔ Escalate EBRA states alone',
        '⛔ Introduce subgroup-specific thresholds',
      ],
    },
    {
      id: 'mdc_longitudinal_rule',
      title: 'Longitudinal Rule (Critical)',
      critical: true,
      content: [
        'Single events MUST NOT influence MDC state',
        'Patterns must persist across multiple contexts or days',
      ],
    },
    {
      id: 'mdc_confidence_calibration',
      title: 'Confidence Calibration',
      content: [
        'User-declared meal context increases confidence',
        'Missing context reduces confidence',
        'Conflicting signals lower confidence',
      ],
    },
    {
      id: 'mdc_fairness_rule',
      title: 'Fairness Rule',
      critical: true,
      content: [
        'MDC interpretation must rely on fairness-validated vitals and recovery patterns only',
        'Optical amplitude bias MUST NOT influence MDC',
        '⚠️ Fairness violations invalidate calibration gains',
      ],
    },
    {
      id: 'mdc_output_constraint',
      title: 'Output Constraint',
      content: [
        'MDC may:',
        '• Increase EBRA vigilance',
        '• Refine narrative explanations',
        '• Adjust persistence expectations',
        'MDC may NOT:',
        '• Trigger alerts alone',
        '• Override EBRA risk states',
      ],
    },
  ],
  finalRule: 'MDC informs interpretation, it does not declare risk.',
};

// ============= MDC RUN AUTHORITY =============

export const MDC_RUN_AUTHORITY: SystemAuthority = {
  id: 'mdc_run' as any,
  role: 'MDC Live Context Application (User-Facing)',
  purpose: 'Apply Metabolic Dysregulation Context to live scans using descriptive, non-diagnostic language.',
  sections: [
    {
      id: 'mdc_run_conditions',
      title: 'When to Apply MDC',
      content: [
        'Only with sufficient longitudinal data (≥5 scans over ≥3 days)',
        'Only when signal quality and fairness gates pass',
        'Only when post-load or circadian patterns are observable',
      ],
    },
    {
      id: 'mdc_run_inputs',
      title: 'Inputs',
      content: [
        'Anchored HR / BP trends',
        'Recovery slope metrics',
        'Circadian rhythm indicators',
        'Nighttime recovery behavior',
        'User-declared context (meals, stress, activity)',
        'EBRA state',
      ],
    },
    {
      id: 'mdc_run_classification',
      title: 'Classification Output',
      content: [
        'MDC State: Well regulated | Mild dysregulation | Reduced flexibility | Persistent dysregulation',
        'Direction: Improving | Stable | Worsening',
        'Confidence: High only with consistent longitudinal patterns',
      ],
    },
    {
      id: 'mdc_approved_language',
      title: 'Approved UI Language',
      content: [
        '"Your body appears to recover efficiently after metabolic load."',
        '"Recent patterns suggest recovery is slower than usual after meals."',
        '"This may indicate reduced metabolic flexibility over time."',
      ],
    },
    {
      id: 'mdc_mandatory_disclaimer',
      title: 'Mandatory Disclaimer',
      critical: true,
      content: [
        '⛔ No glucose measurement',
        '⛔ No diabetes diagnosis',
        '⚠️ Awareness only',
      ],
    },
    {
      id: 'mdc_ebra_interaction',
      title: 'Interaction with EBRA',
      content: [
        'MDC may increase EBRA attentiveness',
        'MDC may NEVER escalate EBRA alone',
        'EBRA remains the primary early risk engine',
        '⚠️ MDC is additive to EBRA, not a replacement',
      ],
    },
  ],
  finalRule: 'MDC provides metabolic context, not metabolic conclusions.',
};

// ============= COMBINED EXPORT =============

export const MDC_AUTHORITIES: SystemAuthority[] = [
  MDC_TRAINING_AUTHORITY,
  MDC_CALIBRATION_AUTHORITY,
  MDC_RUN_AUTHORITY,
];

/**
 * Generate audit-safe text export of MDC authorities
 */
export function exportMDCAuthoritiesToText(): string {
  let output = '# AcuVital One — Metabolic Dysregulation Context (MDC)\n';
  output += '# System Authority Prompts: TRAIN, CALIBRATE, RUN\n';
  output += '# "MDC observes how the body handles metabolic load over time — not glucose, not disease."\n\n';

  for (const authority of MDC_AUTHORITIES) {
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
