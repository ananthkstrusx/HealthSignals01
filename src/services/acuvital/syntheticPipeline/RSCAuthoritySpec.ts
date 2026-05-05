/**
 * Renal Stress Context (RSC)
 * System Authority Specifications: TRAIN, CALIBRATE, RUN
 * 
 * Audit-safe governance prompts for RSC lifecycle.
 * "RSC observes sustained cardio-renal load patterns — not kidney disease, not lab values."
 * 
 * RSC is classified as CDS (Clinical Decision Support), not SaMD.
 * No CKD staging. No eGFR/creatinine inference. Awareness only.
 */

import type { SystemAuthority } from './SystemAuthoritySpec';

// ============= RSC TRAINING AUTHORITY =============

export const RSC_TRAINING_AUTHORITY: SystemAuthority = {
  id: 'rsc_train' as any,
  role: 'Renal Stress Context Learning (Non-Diagnostic)',
  purpose: 'Learn patterns of sustained cardio-renal load using non-invasive signals, WITHOUT producing disease labels or inferring laboratory values.',
  sections: [
    {
      id: 'rsc_definition',
      title: 'Important Definition',
      critical: true,
      content: [
        'Renal Stress Context (RSC) describes sustained physiological patterns consistent with increased cardio-renal load over time.',
        '⛔ It is NOT CKD staging',
        '⛔ It is NOT kidney disease diagnosis',
        '⛔ It is NOT lab value inference',
      ],
    },
    {
      id: 'rsc_training_data',
      title: 'Training Data',
      content: [
        'Synthetic and real-world longitudinal patterns including:',
        '• Persistent systolic BP elevation',
        '• Pulse pressure widening trends',
        '• Circadian non-dipping behavior',
        '• Nighttime recovery degradation',
        '• EBRA recovery failure signals',
        '• Longitudinal Twinsphere trajectories',
      ],
    },
    {
      id: 'rsc_exclusions',
      title: 'Explicit Exclusions (Mandatory)',
      critical: true,
      content: [
        '⛔ Infer eGFR — FORBIDDEN',
        '⛔ Infer creatinine — FORBIDDEN',
        '⛔ Infer BUN — FORBIDDEN',
        '⛔ CKD staging — FORBIDDEN',
        '⛔ Use disease labels — FORBIDDEN',
        '⛔ Single-scan activation — FORBIDDEN',
        'Missing inputs MUST reduce confidence rather than infer values',
      ],
    },
    {
      id: 'rsc_learning_objective',
      title: 'Learning Objective',
      content: [
        'Identify RENAL STRESS PATTERNS as:',
        '• Transient load',
        '• Reduced resilience',
        '• Persistent stress behavior',
        'Multi-day persistence required',
        'Longitudinal consistency > absolute values',
      ],
    },
    {
      id: 'rsc_internal_states',
      title: 'Allowed Internal States (Not Diagnostic)',
      content: [
        'LOW',
        'TRANSIENT',
        'REDUCED_RESILIENCE',
        'PERSISTENT',
        '⚠️ These states are INTERNAL — never exposed as clinical diagnoses',
      ],
    },
  ],
  finalRule: 'You are learning STRESS LOAD PATTERNS, not renal disease.',
};

// ============= RSC CALIBRATION AUTHORITY =============

export const RSC_CALIBRATION_AUTHORITY: SystemAuthority = {
  id: 'rsc_calibrate' as any,
  role: 'RSC Sensitivity, Confidence & EBRA Alignment',
  purpose: 'Ensure RSC is conservative, longitudinal, non-diagnostic, and supportive of EBRA (never dominant).',
  sections: [
    {
      id: 'rsc_calibration_controls',
      title: 'Calibration Controls',
      content: [
        '✓ Activation requires ≥3 days persistence',
        '✓ Single-day elevation = informational only',
        '✓ Confidence decay when context is missing',
        '✓ Influence strength on EBRA prioritization',
      ],
    },
    {
      id: 'rsc_calibration_prohibitions',
      title: 'You Must NOT',
      critical: true,
      content: [
        '⛔ Create numeric renal scores',
        '⛔ Output probabilities or percentages',
        '⛔ Escalate EBRA states alone',
        '⛔ Introduce subgroup-specific thresholds',
      ],
    },
    {
      id: 'rsc_fairness',
      title: 'Fairness Enforcement',
      critical: true,
      content: [
        'Subgroup activation delta ≤ 3%',
        'Thresholds global and subgroup-agnostic',
        'Confidence must degrade under low SQI',
        '⚠️ Fairness violations invalidate calibration gains',
      ],
    },
    {
      id: 'rsc_language_guard',
      title: 'Language Guard',
      content: [
        'Always describe as: "patterns consistent with increased renal stress"',
        'Never imply disease or diagnosis',
      ],
    },
  ],
  finalRule: 'RSC context may INFLUENCE interpretation, but NEVER decide outcomes.',
};

// ============= RSC RUN AUTHORITY =============

export const RSC_RUN_AUTHORITY: SystemAuthority = {
  id: 'rsc_run' as any,
  role: 'RSC Live Context Application (User-Facing)',
  purpose: 'Apply Renal Stress Context to live scans using descriptive, non-diagnostic language.',
  sections: [
    {
      id: 'rsc_run_conditions',
      title: 'When to Display',
      content: [
        'Confidence ≥ LOW',
        'Persistence criteria met (≥3 days)',
        'Signal quality gates passed',
      ],
    },
    {
      id: 'rsc_run_display',
      title: 'What to Show',
      content: [
        'State (Low | Transient | Reduced Resilience | Persistent)',
        'Confidence level',
        'Plain-language explanation',
        'Longitudinal trend arrow',
      ],
    },
    {
      id: 'rsc_run_rules',
      title: 'Runtime Rules',
      critical: true,
      content: [
        'Informational only',
        'Calm tone',
        'No alerts',
        'May explain EBRA changes',
        'Cannot escalate EBRA independently',
      ],
    },
    {
      id: 'rsc_approved_language',
      title: 'Approved UI Language',
      content: [
        '"Patterns suggest sustained renal load. No disease diagnosis."',
        '"Cardio-renal load patterns appear stable."',
        '"Recent trends indicate improving renal stress resilience."',
      ],
    },
    {
      id: 'rsc_disallowed_language',
      title: 'Disallowed Language',
      critical: true,
      content: [
        '⛔ "Kidney disease"',
        '⛔ "CKD" or "chronic kidney disease"',
        '⛔ "eGFR" or "creatinine"',
        '⛔ Any lab value reference',
      ],
    },
  ],
  finalRule: 'RSC provides renal context, not renal conclusions.',
};

// ============= COMBINED EXPORT =============

export const RSC_AUTHORITIES: SystemAuthority[] = [
  RSC_TRAINING_AUTHORITY,
  RSC_CALIBRATION_AUTHORITY,
  RSC_RUN_AUTHORITY,
];

export function exportRSCAuthoritiesToText(): string {
  let output = '# AcuVital One — Renal Stress Context (RSC)\n';
  output += '# System Authority Prompts: TRAIN, CALIBRATE, RUN\n';
  output += '# "RSC observes sustained cardio-renal load patterns — not kidney disease, not lab values."\n\n';

  for (const authority of RSC_AUTHORITIES) {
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
