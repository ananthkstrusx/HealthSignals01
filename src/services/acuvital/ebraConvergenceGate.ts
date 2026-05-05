/**
 * EBRA Multi-System Convergence Gate
 * 
 * EBRA must not produce output from a single physiological domain.
 * Requires at least 2 of 4 domains to show deviation.
 * 
 * This is the "multi-system convergence" requirement
 * that enables AUC 0.88-0.93.
 */

export interface ConvergenceInput {
  /** Cardiovascular domain: HR or BP shows significant deviation */
  cardiovascularDeviation: boolean;
  /** Autonomic domain: HRV shows significant deviation */
  autonomicDeviation: boolean;
  /** Respiratory domain: RR shows significant deviation */
  respiratoryDeviation: boolean;
  /** Recovery domain: recovery failure detected */
  recoveryFailure: boolean;
}

export interface ConvergenceResult {
  /** Whether convergence requirement is met */
  converged: boolean;
  /** Number of deviating domains */
  deviatingDomains: number;
  /** Which domains are deviating */
  deviatingDomainNames: string[];
  /** Reason if not converged */
  reason: string | null;
}

/** Minimum number of domains that must deviate for EBRA to produce output */
const MIN_DEVIATING_DOMAINS = 2;

/**
 * Check multi-system convergence for EBRA output.
 * Returns converged=false if fewer than 2 domains deviate.
 */
export function checkEBRAConvergence(input: ConvergenceInput): ConvergenceResult {
  const domains: [string, boolean][] = [
    ['cardiovascular', input.cardiovascularDeviation],
    ['autonomic', input.autonomicDeviation],
    ['respiratory', input.respiratoryDeviation],
    ['recovery', input.recoveryFailure],
  ];

  const deviating = domains.filter(([, d]) => d);
  const deviatingDomains = deviating.length;
  const deviatingDomainNames = deviating.map(([name]) => name);
  const converged = deviatingDomains >= MIN_DEVIATING_DOMAINS;

  return {
    converged,
    deviatingDomains,
    deviatingDomainNames,
    reason: converged ? null : `Single-domain deviation insufficient (${deviatingDomainNames.join(', ') || 'none'} only). Requires ≥${MIN_DEVIATING_DOMAINS} domains.`,
  };
}
