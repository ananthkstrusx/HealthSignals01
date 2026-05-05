
import { ValidationBiomarker } from '@/types/blandAltmanValidation';

export const VALIDATION_BIOMARKERS: ValidationBiomarker[] = [
  {
    name: 'ALL',
    emoji: '🎯',
    prompt: "Comprehensive validation across all biomarkers. We'll validate all available biomarkers simultaneously to ensure overall system accuracy and reliability.",
    unit: 'various'
  },
  {
    name: 'heart_rate',
    emoji: '🫀',
    prompt: "Let's take a deep breath and measure what keeps you going. We're checking your heart rate through both traditional sensors and our camera-based method—side by side. If they dance to the same rhythm, you're in sync! Let's see how close they get.",
    unit: 'bpm'
  },
  {
    name: 'systolic_bp',
    emoji: '🩺',
    prompt: "We're gently comparing your BP readings: one from the cuff, one from our digital pulse transit time. Like two friends telling the same story, let's check if they're aligned—or if one's whispering a different truth.",
    unit: 'mmHg'
  },
  {
    name: 'diastolic_bp',
    emoji: '🩺',
    prompt: "We're gently comparing your BP readings: one from the cuff, one from our digital pulse transit time. Like two friends telling the same story, let's check if they're aligned—or if one's whispering a different truth.",
    unit: 'mmHg'
  },
  {
    name: 'respiration_rate',
    emoji: '🌬️',
    prompt: "Every breath you take tells a story. Our visual and manual count methods are comparing notes—checking how well we pick up your natural rhythm. If there's harmony, it's a promising sign.",
    unit: 'breaths/min'
  },
  {
    name: 'oxygen_saturation',
    emoji: '🫁',
    prompt: "Breathing easy starts with clarity. Today, we're seeing how your pulse oximeter and our light-touch camera sensors agree on your oxygen levels. If their voices match, we know we're reading you right.",
    unit: '%'
  },
  {
    name: 'temperature',
    emoji: '🌡️',
    prompt: "Are you feeling just right? We're estimating your warmth using time-of-day, pulse patterns, and heart rhythm—then comparing it with thermometer readings. If they're in sync, we're sensing your comfort precisely.",
    unit: '°F'
  },
  {
    name: 'hrv',
    emoji: '📈',
    prompt: "Your nervous system speaks through rhythm. Our HRV signals—derived from both ECG and camera—are being matched and mapped. If they tell the same story, we're building trust in every beat.",
    unit: 'ms'
  },
  {
    name: 'hemoglobin',
    emoji: '🩸',
    prompt: "The richness of your blood speaks volumes. We're estimating hemoglobin from facial and pulse cues, and comparing it with lab values. If they converge, your vitals are painting a clear picture.",
    unit: 'g/dL'
  },
  {
    name: 'blood_glucose',
    emoji: '🍬',
    prompt: "Your energy levels reflect your chemistry. Today we compare your fingerstick glucose with our anticipatory model inputs. If both agree on the sweetness, our lens is seeing what matters.",
    unit: 'mg/dL'
  },
  {
    name: 'hbA1c',
    emoji: '🧬',
    prompt: "Long-term sugar trends leave a subtle trace. Our HbA1c proxy learns from your daily rhythms and matches it against lab truths. If they echo each other, we're reading your metabolic story with heart.",
    unit: '%'
  },
  {
    name: 'total_cholesterol',
    emoji: '🧠',
    prompt: "Your cardiovascular future deserves transparency. We pair lab values with predictive models fed by heart signals and recovery rates. Let's see if they speak the same healthy language.",
    unit: 'mg/dL'
  }
];
