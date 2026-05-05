import React, { createContext, useContext, ReactNode } from 'react';
import { useCircadianRhythm } from '@/hooks/useCircadianRhythm';
import { CircadianSignatureVector, RhythmAlignmentScore, CircadianRhythmSession, UserChronotype, CircadianNudgingRecommendation } from '@/types/circadian';
import { secureLog } from '@/utils/secureLogger';

interface CircadianRhythmContextType {
  csvData: CircadianSignatureVector | null;
  raiScore: RhythmAlignmentScore | null;
  chronotype: UserChronotype | null;
  sessions: CircadianRhythmSession[];
  nudges: CircadianNudgingRecommendation[];
  isLoading: boolean;
  processRppgData: (rppgData: Record<string, any>) => Promise<void>;
  updateChronotype: (chronotypeClass: 'morning' | 'intermediate' | 'evening') => Promise<void>;
  refreshData: () => Promise<void>;
}

const CircadianRhythmContext = createContext<CircadianRhythmContextType | undefined>(undefined);

export const CircadianRhythmProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const circadianState = useCircadianRhythm();
  
  secureLog.log('CircadianRhythmProvider: Hydrating context with state', {
    hasCSV: !!circadianState.csvData,
    hasRAI: !!circadianState.raiScore,
    raiScore: circadianState.raiScore?.rai_score,
    sessionsCount: circadianState.sessions.length,
    isLoading: circadianState.isLoading
  });
  
  return (
    <CircadianRhythmContext.Provider value={circadianState}>
      {children}
    </CircadianRhythmContext.Provider>
  );
};

export const useCircadian = () => {
  const context = useContext(CircadianRhythmContext);
  if (context === undefined) {
    throw new Error('useCircadian must be used within a CircadianRhythmProvider');
  }
  return context;
};

// Optional version that returns null if provider is not available
export const useCircadianOptional = () => {
  return useContext(CircadianRhythmContext);
};
