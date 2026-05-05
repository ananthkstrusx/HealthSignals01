import { useState, useEffect } from 'react';
import { secureLog } from '@/utils/secureLogger';

export interface VitalFusionCognitiveData {
  cognitive: { attention: number; fatigue: number; mood: number; alertness: number; };
  vitals: { heartRate: number; hrv: number; bloodPressure: { systolic: number; diastolic: number }; };
  compositeIndices: { cognitiveHealthIndex: number; stressRecoveryScore: number; };
  timestamp: string;
  confidence: number;
}

export const useVitalFusionCognitiveData = (userId?: string) => {
  const [cognitiveData, setCognitiveData] = useState<VitalFusionCognitiveData | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Legacy vitalFusionStorage removed — cognitive data now from AcuVital pipeline
    setCognitiveData(null);
    setIsLoading(false);
  }, [userId]);

  return { cognitiveData, isLoading, hasCognitiveData: !!cognitiveData };
};
