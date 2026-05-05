/**
 * IADL: Multi-Signal Validator
 * 
 * Validates anomaly strength via corroboration patterns from config.
 * Reads pattern definitions from DB (e.g., HR↑+HRV↓ = strong).
 */

import type { PSLConfig, SpikeResult, MultiSignalResult } from './types';

/**
 * Derive signal direction tags from spike results.
 */
function deriveSignalTags(spikes: SpikeResult[]): Set<string> {
  const tags = new Set<string>();
  
  for (const s of spikes) {
    if (!s.triggered) continue;
    
    const name = s.metric.toLowerCase();
    
    if (name.includes('heart') || name === 'hr') {
      tags.add(s.delta > 0 ? 'hr_up' : 'hr_down');
    }
    if (name.includes('hrv')) {
      tags.add(s.delta > 0 ? 'hrv_up' : 'hrv_down');
    }
    if (name.includes('resp') || name === 'rr') {
      tags.add(s.delta > 0 ? 'resp_up' : 'resp_down');
    }
    if (name.includes('spo2')) {
      tags.add(s.delta > 0 ? 'spo2_up' : 'spo2_down');
    }
    if (name.includes('systolic') || name.includes('diastolic') || name.includes('bp')) {
      tags.add(s.delta > 0 ? 'bp_up' : 'bp_down');
    }
    if (name.includes('temperature') || name.includes('temp')) {
      tags.add(s.delta > 0 ? 'temp_up' : 'temp_down');
    }
  }
  
  return tags;
}

/**
 * Validate spikes against config-defined multi-signal patterns.
 */
export function validateMultiSignal(
  spikes: SpikeResult[],
  config: PSLConfig
): MultiSignalResult {
  const tags = deriveSignalTags(spikes);
  const patterns = config.multiSignalPatterns;
  
  const matched: string[] = [];
  const details: Record<string, string> = {};
  let strongCorroboration = false;

  for (const pattern of patterns) {
    const allPresent = pattern.signals.every(sig => tags.has(sig));
    if (allPresent) {
      matched.push(pattern.name);
      details[pattern.name] = `Matched: ${pattern.signals.join(' + ')} (${pattern.strength})`;
      if (pattern.strength === 'strong') {
        strongCorroboration = true;
      }
    }
  }

  return {
    patternsMatched: matched,
    strongCorroboration,
    details,
  };
}
