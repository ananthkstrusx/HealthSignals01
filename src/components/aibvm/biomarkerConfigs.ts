import { Activity, Heart, Wind, Droplet, FlaskConical, Candy, Brain, Zap } from 'lucide-react';

export interface BiomarkerConfig {
  name: string;
  unit: string;
  normalRange: { min: number; max: number };
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}

export const BIOMARKER_CONFIGS: Record<string, BiomarkerConfig> = {
  heart_rate: {
    name: 'Heart Rate',
    unit: 'bpm',
    normalRange: { min: 60, max: 100 },
    icon: Heart,
    color: '#ef4444'
  },
  respiration_rate: {
    name: 'Respiration Rate',
    unit: 'breaths/min',
    normalRange: { min: 12, max: 20 },
    icon: Wind,
    color: '#8b5cf6'
  },
  oxygen_saturation: {
    name: 'SpO2',
    unit: '%',
    normalRange: { min: 95, max: 100 },
    icon: Activity,
    color: '#3b82f6'
  },
  hemoglobin: {
    name: 'Hemoglobin',
    unit: 'g/dL',
    normalRange: { min: 12, max: 16 },
    icon: Droplet,
    color: '#dc2626'
  },
  hba1c: {
    name: 'HbA1c',
    unit: '%',
    normalRange: { min: 4, max: 5.6 },
    icon: FlaskConical,
    color: '#059669'
  },
  blood_glucose: {
    name: 'Blood Glucose',
    unit: 'mg/dL',
    normalRange: { min: 70, max: 100 },
    icon: Candy,
    color: '#f59e0b'
  },
  total_cholesterol: {
    name: 'Total Cholesterol',
    unit: 'mg/dL',
    normalRange: { min: 125, max: 200 },
    icon: Brain,
    color: '#6366f1'
  },
  bilirubin: {
    name: 'Bilirubin',
    unit: 'mg/dL',
    normalRange: { min: 0.1, max: 1.2 },
    icon: Zap,
    color: '#eab308'
  }
};
