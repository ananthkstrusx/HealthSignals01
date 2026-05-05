/**
 * Liver Stress Context (LSC)
 * System Authority Specifications: TRAIN, CALIBRATE, RUN
 * 
 * Audit-safe governance prompts for LSC lifecycle.
 * "LSC observes metabolic and hepatic load patterns — not liver disease, not lab values."
 * 
 * LSC is classified as CDS (Clinical Decision Support), not SaMD.
 * No fatty liver diagnosis. No fibrosis staging. No ALT/AST inference.
 */

import type { SystemAuthority } from './SystemAuthoritySpec';

// ============= LSC TRAINING AUTHORITY =============

export const LSC_TRAINING_AUTHORITY: SystemAuthority = {
  id: 'lsc_train' as any,
  role: 'Liver Stress Context Learning (Non-Diagnostic)',
  purpose: 'Detect metabolic and hepatic load patterns from non-invasive physiology, WITHOUT producing disease labels or inferring laboratory values.',
  sections: [
    {
      id: 'lsc_definition',
      title: 'Important Definition',
      critical: true,
      content: [
        'Liver Stress Context (LSC) describes metabolic patterns consistent with hepatic load over time.',
        '⛔ It is NOT fatty liver diagnosis',
        '⛔ It is NOT fibrosis or staging',
        '⛔ It is NOT ALT/AST inference',
      ],
    },
    {
      id: 'lsc_training_data',
      title: 'Training Data',
      content: [
        'Synthetic and real-world longitudinal patterns including:',
        '• Post-meal instability (MDC patterns)',
        '• Circadian rhythm flattening',
        '• Nighttime recovery suppression',
        '• HR variability reduction',
        '• Reserve depletion trajectory',
        '• Longitudinal metabolic strain trends',
      ],
    },
    {
      id: 'lsc_exclusions',
      title: 'Explicit Exclusions (Mandatory)',
      critical: true,
      content: [
        '⛔ Fatty liver diagnosis — FORBIDDEN',
        '⛔ Fibrosis or staging — FORBIDDEN',
        '⛔ ALT/AST inference — FORBIDDEN',
        '⛔ Alcohol attribution — FORBIDDEN',
        '⛔ Use disease labels — FORBIDDEN',
        'Missing inputs MUST reduce confidence rather than infer values',
      ],
    },
    {
      id: 'lsc_learning_objective',
      title: 'Learning Objective',
      content: [
        'Identify LIVER STRESS PATTERNS as:',
        '• Transient metabolic load',
        '• Reduced clearance efficiency',
        '• Persistent metabolic stress behavior',
        'Longitudinal recovery behavior required',
        'Multi-context persistence required',
      ],
    },
    {
      id: 'lsc_internal_states',
      title: 'Allowed Internal States (Not Diagnostic)',
      content: [
        'LOW',
        'TRANSIENT',
        'REDUCED_CLEARANCE',
        'PERSISTENT',
        '⚠️ These states are INTERNAL — never exposed as clinical diagnoses',
      ],
    },
  ],
  finalRule: 'You are learning METABOLIC LOAD PATTERNS, not liver disease.',
};

// ============= LSC CALIBRATION AUTHORITY =============

export const LSC_CALIBRATION_AUTHORITY: SystemAuthority = {
  id: 'lsc_calibrate' as any,
  role: 'LSC Sensitivity, Confidence & EBRA Alignment',
  purpose: 'Ensure LSC is conservative, longitudinal, non-diagnostic, and supportive of EBRA (never dominant).',
  sections: [
    {
      id: 'lsc_calibration_controls',
      title: 'Calibration Controls',
      content: [
        '✓ Requires repeated post-prandial instability',
        '✓ Nighttime recovery must contribute',
        '✓ Single meal effects = informational only',
        '✓ Confidence decay when context is missing',
      ],
    },
    {
      id: 'lsc_calibration_prohibitions',
      title: 'You Must NOT',
      critical: true,
      content: [
        '⛔ Create numeric liver scores',
        '⛔ Output probabilities or percentages',
        '⛔ Escalate EBRA states alone',
        '⛔ Introduce subgroup-specific thresholds',
      ],
    },
    {
      id: 'lsc_fairness',
      title: 'Fairness Enforcement',
      critical: true,
      content: [
        'Equal activation probability across subgroups',
        'Confidence mapping allowed',
        'Decision thresholds fixed',
        '⚠️ Fairness violations invalidate calibration gains',
      ],
    },
    {
      id: 'lsc_language_guard',
      title: 'Language Guard',
      content: [
        'Use phrasing: "metabolic patterns consistent with liver stress"',
        'Avoid disease terminology',
      ],
    },
  ],
  finalRule: 'LSC context may INFLUENCE interpretation, but NEVER decide outcomes.',
};

// ============= LSC RUN AUTHORITY =============

export const LSC_RUN_AUTHORITY: SystemAuthority = {
  id: 'lsc_run' as any,
  role: 'LSC Live Context Application (User-Facing)',
  purpose: 'Apply Liver Stress Context to live scans using descriptive, non-diagnostic language.',
  sections: [
    {
      id: 'lsc_run_display',
      title: 'What to Show',
      content: [
        'State (Low | Transient | Reduced Clearance | Persistent)',
        'Confidence level',
        'Explanation tied to meals, recovery, rhythm',
        'Trend direction',
      ],
    },
    {
      id: 'lsc_run_rules',
      title: 'Runtime Rules',
      critical: true,
      content: [
        'Informational context only',
        'Never imply liver disease',
        'Used to explain EBRA & MDC behavior',
        'Cannot escalate EBRA independently',
      ],
    },
    {
      id: 'lsc_approved_language',
      title: 'Approved UI Language',
      content: [
        '"Metabolic patterns consistent with liver stress. Recovery appears slower after meals."',
        '"Hepatic load patterns appear stable."',
        '"Recent trends suggest improving metabolic clearance."',
      ],
    },
    {
      id: 'lsc_disallowed_language',
      title: 'Disallowed Language',
      critical: true,
      content: [
        '⛔ "Fatty liver"',
        '⛔ "Fibrosis" or "cirrhosis"',
        '⛔ "ALT" or "AST"',
        '⛔ "Alcohol-related"',
        '⛔ Any lab value reference',
      ],
    },
  ],
  finalRule: 'LSC provides hepatic context, not hepatic conclusions.',
};

// ============= COMBINED EXPORT =============

export const LSC_AUTHORITIES: SystemAuthority[] = [
  LSC_TRAINING_AUTHORITY,
  LSC_CALIBRATION_AUTHORITY,
  LSC_RUN_AUTHORITY,
];

export function exportLSCAuthoritiesToText(): string {
  let output = '# AcuVital One — Liver Stress Context (LSC)\n';
  output += '# System Authority Prompts: TRAIN, CALIBRATE, RUN\n';
  output += '# "LSC observes metabolic and hepatic load patterns — not liver disease, not lab values."\n\n';

  for (const authority of LSC_AUTHORITIES) {
    output += `## ${String(authority.id).toUpperCase()} — ${authority.role}\n`;
    output += `Purpose: ${authority.purpose}\n\n`;
    for (const section of authority.sections) {
      output += `### Section: ${section.title}${section.critical ? ' (CRITICAL)' : ''}\n`;
      for (const item of section.content) {
        output += `  ${item}\n`;
      }
      output += '\n';
    }
    output += `**FINAL RULE:** ${authority.finalRule}\n\n---\n\n`;
  }
  return output;
}
