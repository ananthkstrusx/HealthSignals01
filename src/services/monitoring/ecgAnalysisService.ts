export interface ECGAnalysisResult {
  patientId: string;
  patientName: string;
  rhythm: string;
  arrhythmiaDetected: boolean;
  ischemiaRisk: 'low' | 'moderate' | 'high';
  confidence: number;
  samplingRate: number;
  analyzedAt: string;
  findings: string[];
}

export const mockECGResults: ECGAnalysisResult[] = [
  {
    patientId: 'P-1042', patientName: 'James Robertson', rhythm: 'Sinus Tachycardia',
    arrhythmiaDetected: false, ischemiaRisk: 'moderate', confidence: 0.94, samplingRate: 500,
    analyzedAt: '2026-03-16T14:20:00Z',
    findings: ['Elevated ST segment in leads II, III, aVF', 'Heart rate 112 bpm'],
  },
  {
    patientId: 'P-3011', patientName: 'Ahmad Hassan', rhythm: 'Atrial Fibrillation',
    arrhythmiaDetected: true, ischemiaRisk: 'high', confidence: 0.97, samplingRate: 500,
    analyzedAt: '2026-03-16T14:18:00Z',
    findings: ['Irregularly irregular rhythm', 'ST depression V4-V6', 'Rapid ventricular response'],
  },
  {
    patientId: 'P-4055', patientName: 'Lisa Chen', rhythm: 'Normal Sinus',
    arrhythmiaDetected: false, ischemiaRisk: 'low', confidence: 0.99, samplingRate: 500,
    analyzedAt: '2026-03-16T14:15:00Z',
    findings: ['Normal sinus rhythm', 'No ST changes'],
  },
];

// SVG path data for a mock ECG waveform
export const mockECGWaveformPath = 'M0,50 L10,50 L12,50 L14,48 L16,52 L18,50 L20,50 L22,50 L24,50 L26,20 L28,80 L30,10 L32,50 L34,50 L36,45 L38,50 L40,50 L42,50 L44,50 L46,50 L48,50 L50,50 L52,50 L54,48 L56,52 L58,50 L60,50 L62,50 L64,50 L66,20 L68,80 L70,10 L72,50 L74,50 L76,45 L78,50 L80,50 L82,50 L84,50 L86,50 L88,50 L90,50 L92,50 L94,48 L96,52 L98,50 L100,50';
