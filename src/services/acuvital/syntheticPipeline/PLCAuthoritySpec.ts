/**
 * Pulmonary Load Context (PLC)
 * System Authority Specifications: TRAIN, CALIBRATE, RUN
 * 
 * Audit-safe governance prompts for PLC lifecycle.
 * "PLC observes cardio-respiratory coupling strain — not lung disease, not spirometry."
 * 
 * PLC is classified as CDS (Clinical Decision Support), not SaMD.
 * No COPD diagnosis. No lung function staging. No spirometry inference.
 */

import type { SystemAuthority } from './SystemAuthoritySpec';

// ============= PLC TRAINING AUTHORITY =============

export const PLC_TRAINING_AUTHORITY: SystemAuthority = {
  id: 'plc_train' as any,
  role: 'Pulmonary Load Context Learning (Non-Diagnostic)',
  purpose: 'Identify cardio-respiratory coupling strain and reduced pulmonary adaptability from non-invasive signals, WITHOUT producing disease labels or inferring spirometry values.',
  sections: [
    {
      id: 'plc_definition',
      title: 'Important Definition',
      critical: true,
      content: [
        'Pulmonary Load Context (PLC) describes cardio-respiratory coupling patterns consistent with increased pulmonary load over time.',
        '⛔ It is NOT COPD diagnosis',
        '⛔ It is NOT lung function staging',
        '⛔ It is NOT spirometry inference',
      ],
    },
    {
      id: 'plc_training_data',
      title: 'Training Data',
      content: [
        'Synthetic and real-world longitudinal patterns including:',
        '• HR recovery delay',
        '• Reduced respiratory sinus arrhythmia',
        '• Elevated resting HR trends',
        '• Vascular reactivity suppression',
        '• Activity-linked recovery failure',
        '• Longitudinal EBRA instability',
      ],
    },
    {
      id: 'plc_exclusions',
      title: 'Explicit Exclusions (Mandatory)',
      critical: true,
      content: [
        '⛔ COPD diagnosis — FORBIDDEN',
        '⛔ Lung function staging — FORBIDDEN',
        '⛔ Spirometry inference — FORBIDDEN',
        '⛔ Smoking attribution — FORBIDDEN',
        '⛔ Use disease labels — FORBIDDEN',
        'Missing inputs MUST reduce confidence rather than infer values',
      ],
    },
    {
      id: 'plc_learning_objective',
      title: 'Learning Objective',
      content: [
        'Detect PULMONARY LOAD PATTERNS as:',
        '• Transient respiratory strain',
        '• Reduced adaptability',
        '• Persistent load behavior',
        'Persistence across exertion & rest required',
      ],
    },
    {
      id: 'plc_internal_states',
      title: 'Allowed Internal States (Not Diagnostic)',
      content: [
        'LOW',
        'TRANSIENT',
        'REDUCED_ADAPTABILITY',
        'PERSISTENT',
        '⚠️ These states are INTERNAL — never exposed as clinical diagnoses',
      ],
    },
  ],
  finalRule: 'You are learning RESPIRATORY LOAD PATTERNS, not pulmonary disease.',
};

// ============= PLC CALIBRATION AUTHORITY =============

export const PLC_CALIBRATION_AUTHORITY: SystemAuthority = {
  id: 'plc_calibrate' as any,
  role: 'PLC Sensitivity, Confidence & EBRA Alignment',
  purpose: 'Ensure PLC is conservative, exertion-validated, non-diagnostic, and supportive of EBRA (never dominant).',
  sections: [
    {
      id: 'plc_calibration_controls',
      title: 'Calibration Controls',
      content: [
        '✓ Activation requires exertion-linked persistence',
        '✓ Resting-only changes insufficient',
        '✓ Confidence decay when context is missing',
        '✓ Influence strength on EBRA prioritization',
      ],
    },
    {
      id: 'plc_calibration_prohibitions',
      title: 'You Must NOT',
      critical: true,
      content: [
        '⛔ Create numeric pulmonary scores',
        '⛔ Output probabilities or percentages',
        '⛔ Escalate EBRA states alone',
        '⛔ Introduce subgroup-specific thresholds',
      ],
    },
    {
      id: 'plc_fairness',
      title: 'Fairness Enforcement',
      critical: true,
      content: [
        'Subgroup deltas ≤ 3%',
        'Rhythm-based features prioritized over amplitude',
        'Context cannot escalate EBRA alone',
        '⚠️ Fairness violations invalidate calibration gains',
      ],
    },
    {
      id: 'plc_language_guard',
      title: 'Language Guard',
      content: [
        'Use phrasing: "patterns consistent with increased pulmonary load"',
        'Avoid disease terminology',
      ],
    },
  ],
  finalRule: 'PLC context may INFLUENCE interpretation, but NEVER decide outcomes.',
};

// ============= PLC RUN AUTHORITY =============

export const PLC_RUN_AUTHORITY: SystemAuthority = {
  id: 'plc_run' as any,
  role: 'PLC Live Context Application (User-Facing)',
  purpose: 'Apply Pulmonary Load Context to live scans using descriptive, non-diagnostic language.',
  sections: [
    {
      id: 'plc_run_display',
      title: 'What to Show',
      content: [
        'State (Low | Transient | Reduced Adaptability | Persistent)',
        'Confidence level',
        'Explanation tied to exertion & recovery',
        'Longitudinal arrow',
      ],
    },
    {
      id: 'plc_run_rules',
      title: 'Runtime Rules',
      critical: true,
      content: [
        'Informational only',
        'No diagnosis language',
        'Supports EBRA explanation only',
        'Cannot escalate EBRA independently',
      ],
    },
    {
      id: 'plc_approved_language',
      title: 'Approved UI Language',
      content: [
        '"Patterns consistent with increased pulmonary load. Recovery after exertion appears delayed."',
        '"Cardio-respiratory coupling patterns appear stable."',
        '"Recent trends suggest improving respiratory adaptability."',
      ],
    },
    {
      id: 'plc_disallowed_language',
      title: 'Disallowed Language',
      critical: true,
      content: [
        '⛔ "COPD"',
        '⛔ "Lung disease"',
        '⛔ "FEV1" or "spirometry"',
        '⛔ "Smoking-related"',
        '⛔ Any clinical pulmonary terminology',
      ],
    },
  ],
  finalRule: 'PLC provides respiratory context, not respiratory conclusions.',
};

// ============= COMBINED EXPORT =============

export const PLC_AUTHORITIES: SystemAuthority[] = [
  PLC_TRAINING_AUTHORITY,
  PLC_CALIBRATION_AUTHORITY,
  PLC_RUN_AUTHORITY,
];

export function exportPLCAuthoritiesToText(): string {
  let output = '# AcuVital One — Pulmonary Load Context (PLC)\n';
  output += '# System Authority Prompts: TRAIN, CALIBRATE, RUN\n';
  output += '# "PLC observes cardio-respiratory coupling strain — not lung disease, not spirometry."\n\n';

  for (const authority of PLC_AUTHORITIES) {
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
