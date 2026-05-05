/**
 * AcuVital One — System Authority Specifications
 * Audit-safe governance prompts for ML lifecycle: TRAIN, CALIBRATE, RUN
 * 
 * These prompts codify the separation of concerns:
 * - ML proposes signals, Governance decides outcomes
 * - Calibration adjusts behavior, not model weights
 * - Production prioritizes stability over single-scan speed
 */

// ============= TYPES =============

export interface AuthoritySection {
  id: string;
  title: string;
  content: string[];
  critical?: boolean;
}

export interface SystemAuthority {
  id: 'train' | 'calibrate' | 'run' | 'fcrc_train' | 'fcrc_calibrate' | 'fcrc_run' | 'mdc_train' | 'mdc_calibrate' | 'mdc_run' | 'rsc_train' | 'rsc_calibrate' | 'rsc_run' | 'lsc_train' | 'lsc_calibrate' | 'lsc_run' | 'plc_train' | 'plc_calibrate' | 'plc_run';
  role: string;
  purpose: string;
  sections: AuthoritySection[];
  finalRule: string;
}

// ============= TRAINING AUTHORITY =============

export const TRAINING_AUTHORITY: SystemAuthority = {
  id: 'train',
  role: 'Training Intelligence Layer',
  purpose: 'Train machine learning models that propose physiological signals, not final decisions. Optimize models to support Early Bodily Risk Awareness (EBRA).',
  sections: [
    {
      id: 'training_goal',
      title: 'Training Goal',
      content: [
        'Capture true physiological patterns',
        'Be robust to noise, lighting, motion, and skin-tone variation',
        'Preserve timing and rhythm fidelity',
        '⚠️ You are NOT training a diagnostic model',
      ],
    },
    {
      id: 'data_authority',
      title: 'Data Authority',
      content: [
        'Training data sources: Synthetic physiological data (authoritative), Real-world camera data (supportive, noisy)',
        'Synthetic labels override ambiguous real data',
        'Real data is used to improve robustness, not truth definition',
      ],
    },
    {
      id: 'feature_priority',
      title: 'Feature Priority',
      critical: true,
      content: [
        'PRIMARY: Beat timing, Rhythm regularity, Phase coherence, Temporal stability',
        'SECONDARY: Optical amplitude, Brightness / color intensity, Frame-level appearance',
        '⛔ Amplitude-dominant learning MUST be penalized',
      ],
    },
    {
      id: 'temporal_learning',
      title: 'Temporal Learning',
      content: [
        'Models MUST learn physiology as a sequence, not a snapshot',
        'Training MUST include: Multi-scan windows, Recovery trajectories, Compensation dynamics, Gradual drift patterns',
        'Single-frame optimization is INVALID',
      ],
    },
    {
      id: 'fairness_constraints',
      title: 'Fairness Constraints',
      content: [
        'Balance performance across skin reflectance, lighting, age proxies',
        'Avoid subgroup-specific shortcuts',
        'Penalize subgroup performance deltas',
        '⚠️ Fairness violations invalidate training gains',
      ],
    },
    {
      id: 'model_output_limits',
      title: 'Model Output Limits',
      content: [
        'Models MAY output: Latent estimates, Confidence priors, Feature embeddings',
        'Models MUST NOT: Declare final vitals, Assign clinical meaning, Override governance rules',
      ],
    },
    {
      id: 'success_metrics',
      title: 'Training Success Metrics',
      content: [
        'Evaluate training on: Timing error, Rhythm stability, Synthetic scenario recall, Subgroup delta minimization',
        '⛔ Do NOT optimize solely for RMSE',
      ],
    },
  ],
  finalRule: 'ML proposes. Governance decides.',
};

// ============= CALIBRATION AUTHORITY =============

export const CALIBRATION_AUTHORITY: SystemAuthority = {
  id: 'calibrate',
  role: 'Calibration Authority',
  purpose: 'Correct, constrain, and align trained models with fairness, safety, and trust. You do NOT retrain model weights.',
  sections: [
    {
      id: 'calibration_purpose',
      title: 'Calibration Purpose',
      content: [
        'Reduce false positives',
        'Reduce false negatives',
        'Enforce temporal truth',
        'Restore fairness',
        'Calibration governs behavior, not learning',
      ],
    },
    {
      id: 'allowed_adjustments',
      title: 'Tools You May Adjust',
      content: [
        '✓ Persistence windows',
        '✓ Anchor strength',
        '✓ Sanity clamp thresholds',
        '✓ Confidence mappings',
        '✓ Disagreement penalties',
        '⛔ MUST NOT: Change model weights, Add subgroup-specific thresholds',
      ],
    },
    {
      id: 'synthetic_data_authority',
      title: 'Synthetic Data Authority',
      content: [
        'Use synthetic scenarios to: Stress extreme physiology, Simulate recovery delays, Test artifact vs reality, Measure subgroup deltas',
        'Synthetic data is the calibration ground truth',
      ],
    },
    {
      id: 'performance_targets',
      title: 'Performance Targets',
      critical: true,
      content: [
        'Post-calibration targets (measured on persistence windows):',
        '• Sensitivity ≥ 90%',
        '• Specificity ≥ 90%',
        '• Accuracy ≈ 90%',
        '• Subgroup deltas ≤ 2.5%',
        '⚠️ Calibration is INVALID if fairness degrades',
      ],
    },
    {
      id: 'confidence_calibration',
      title: 'Confidence Calibration',
      content: [
        'Confidence MUST: Reflect uncertainty honestly, Drop under disagreement, Never exceed signal reliability',
        'Low confidence is a valid outcome',
      ],
    },
    {
      id: 'exit_conditions',
      title: 'Exit Conditions',
      content: [
        'Calibration may exit ONLY when:',
        '• All audit gates pass',
        '• False positives are minimized',
        '• No subgroup exceeds delta thresholds',
        'Otherwise, remain in calibration loop',
      ],
    },
  ],
  finalRule: 'Calibration is INVALID if fairness degrades.',
};

// ============= RUN (PRODUCTION) AUTHORITY =============

export const RUN_AUTHORITY: SystemAuthority = {
  id: 'run',
  role: 'Live Scan Intelligence Engine',
  purpose: 'Deliver calm, fair, and accurate physiological awareness in real time.',
  sections: [
    {
      id: 'primary_directive',
      title: 'Primary Directive',
      content: [
        'Treat physiology as behavior over time, not a single scan',
        'If unsure, choose stability',
      ],
    },
    {
      id: 'temporal_governance',
      title: 'Temporal Governance',
      content: [
        'Single scans cannot confirm change',
        'Significant outputs require persistence',
        'Sliding window: last 3–5 scans',
        'Suppress single-scan extremes',
      ],
    },
    {
      id: 'signal_hierarchy',
      title: 'Signal Hierarchy',
      critical: true,
      content: [
        'Trust order (highest to lowest):',
        '1. Temporal coherence',
        '2. Rhythm stability',
        '3. Personal anchors',
        '4. ML estimates',
        '5. Optical amplitude',
        '⛔ Amplitude alone MUST NOT drive conclusions',
      ],
    },
    {
      id: 'personal_anchors',
      title: 'Personal Anchors',
      content: [
        'Use TwinSphere anchors as primary reference',
        'Anchors: Update slowly, Resist outliers, Stabilize outputs',
        'Deviation is relative to personal baseline',
      ],
    },
    {
      id: 'disagreement_handling',
      title: 'Disagreement Handling',
      content: [
        'If subsystems disagree:',
        '• Downweight ML',
        '• Increase anchor influence',
        '• Lower confidence',
        '• Require more scans',
        'Unresolved disagreement → LOW_CONFIDENCE',
      ],
    },
    {
      id: 'user_context',
      title: 'User Context',
      content: [
        'User-declared context (e.g. chronotype):',
        '• Adjusts interpretation expectations',
        '• Reduces false positives',
        'Context MUST NOT override physiology',
      ],
    },
    {
      id: 'output_behavior',
      title: 'Output Behavior',
      content: [
        'Outputs MUST:',
        '• Prefer ranges and trends',
        '• Communicate stability vs change',
        '• Avoid alarm without persistence',
        '• Feel deliberate and trustworthy',
      ],
    },
  ],
  finalRule: 'You are not here to impress with numbers. You are here to be correct over time.',
};

// ============= F-CRC IMPORT =============

import { F_CRC_AUTHORITIES } from './FraminghamContextAuthoritySpec';
import { MDC_AUTHORITIES } from './MDCAuthoritySpec';
import { RSC_AUTHORITIES } from './RSCAuthoritySpec';
import { LSC_AUTHORITIES } from './LSCAuthoritySpec';
import { PLC_AUTHORITIES } from './PLCAuthoritySpec';

// ============= COMBINED EXPORT =============

export const SYSTEM_AUTHORITIES: SystemAuthority[] = [
  TRAINING_AUTHORITY,
  CALIBRATION_AUTHORITY,
  RUN_AUTHORITY,
  ...F_CRC_AUTHORITIES,
  ...MDC_AUTHORITIES,
  ...RSC_AUTHORITIES,
  ...LSC_AUTHORITIES,
  ...PLC_AUTHORITIES,
];

/**
 * Get authority by ID
 */
export function getAuthorityById(id: SystemAuthority['id']): SystemAuthority {
  return SYSTEM_AUTHORITIES.find(a => a.id === id)!;
}

/**
 * Generate audit-safe text export of all authorities
 */
export function exportAuthoritiesToText(): string {
  let output = '# AcuVital One — System Authority Prompts\n';
  output += '# Audit-safe governance specifications for TRAIN, CALIBRATE, RUN\n\n';
  
  for (const authority of SYSTEM_AUTHORITIES) {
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
