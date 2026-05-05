/**
 * healthLensVoiceScripts.ts — Deterministic voice scripts for HealthLens guided flow.
 * Each step has entry, guidance, and reassurance variants.
 */

export type HealthLensStep = 'consent' | 'profile' | 'calibration' | 'calibration_stale' | 'scan' | 'results' | 'dashboard';
export type ScriptVariant = 'entry' | 'guidance' | 'reassurance';

interface StepScripts {
  entry: string;
  guidance: string;
  reassurance: string;
}

const SCRIPTS: Record<HealthLensStep, StepScripts> = {
  consent: {
    entry: 'Welcome to HealthLens. Before we begin, I need your consent to process health data. Your data is protected and you can revoke consent at any time.',
    guidance: 'Please review the consent options below. Clinical Access Consent is required to proceed. The Research option is entirely optional.',
    reassurance: 'Your privacy is our priority. All data is handled in compliance with HIPAA and PDPA regulations.',
  },
  profile: {
    entry: "Let's make sure your profile is up to date. I'll need your name, date of birth, and gender for accurate health insights.",
    guidance: 'Please fill in the required fields marked with an asterisk. Your gender helps us personalize AI estimates.',
    reassurance: 'Your profile information is stored securely and only used to improve the accuracy of your health insights.',
  },
  calibration: {
    entry: "Now let's check your clinical calibration. If you have recent lab values, entering them will improve the accuracy of your AI estimates.",
    guidance: 'Enter values from your most recent blood test. Even a few values help — you can always add more later.',
    reassurance: "Don't worry if you don't have lab values right now. The system will use population baselines and you can add your values anytime.",
  },
  calibration_stale: {
    entry: 'Your calibration data is over 90 days old. I recommend updating your lab values, but you can skip if you prefer.',
    guidance: 'Updated lab values help maintain the accuracy of your AI health estimates. You can update now or continue with existing data.',
    reassurance: 'Your existing calibration data is still usable. Updating is recommended but not required.',
  },
  scan: {
    entry: "We're ready for your SpectraSense scan. Please sit comfortably, ensure good lighting, and hold still during the scan.",
    guidance: 'Position your face within the frame. The scan uses your camera to analyze subtle signals. Stay as still as possible for best results.',
    reassurance: 'The scan is completely non-invasive and uses only your camera. No data leaves your device during scanning.',
  },
  results: {
    entry: 'Your scan is complete. Your health insights are displayed below. Tap any category to explore details, or tap a value range to see your history.',
    guidance: 'Each metric shows a value range and a health band. Tap the value to see your trend over time. Use the info icon for explanations.',
    reassurance: 'Remember, all values are AI estimates for wellness awareness only — not for clinical diagnosis.',
  },
  dashboard: {
    entry: 'Welcome back. You can start a new scan, review your health history, or manage your profile and settings.',
    guidance: 'Use the SpectraSense tile for a new scan, Health History for past results, or Others to manage your profile and consents.',
    reassurance: 'Your health data is always available and securely stored. Take a scan anytime for updated insights.',
  },
};

export function getHealthLensScript(step: HealthLensStep, variant: ScriptVariant = 'entry'): string {
  return SCRIPTS[step]?.[variant] ?? '';
}
