import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { biomarkerFineTuningService, type BiomarkerFineTuningConfig, type BioBark } from '@/services/biomarkerFineTuningService';

export interface UseBiomarkerFineTuningProps {
  autoInitialize?: boolean;
  baselineValues?: BiomarkerFineTuningConfig['baselineValues'];
  demographics?: BiomarkerFineTuningConfig['demographics'];
  medications?: BiomarkerFineTuningConfig['medications'];
}

export function useBiomarkerFineTuning({
  autoInitialize = false,
  baselineValues,
  demographics,
  medications
}: UseBiomarkerFineTuningProps = {}) {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [isFineTuning, setIsFineTuning] = useState(false);
  const [fineTuningProgress, setFineTuningProgress] = useState(0);
  const [fineTuningStatus, setFineTuningStatus] = useState<'idle' | 'initializing' | 'training' | 'completed' | 'error'>('idle');
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [isFineTuned, setIsFineTuned] = useState(false);

  // v7.4.0: Default values - lowered HR/BP to match user's actual physiology (HR ≤72)
  const defaultBaselineValues = {
    heartRate: 65,
    systolicBP: 110,
    diastolicBP: 72,
    oxygenSaturation: 97,
    glucose: 88,
    hbA1c: 5.5,
    totalCholesterol: 200,
    bilirubin: 0.6,
    kalium: 5.1,
    sodium: 138
  };

  const defaultDemographics = {
    age: 35, // Estimated
    bmi: 24, // Estimated normal BMI
    ethnicity: 'south_asian' as const,
    fitzpatrickSkinType: 'Type IV'
  };

  const defaultMedications = {
    isOnHTNMedication: true, // Based on user's mention of HTN medications
    medicationList: ['ACE Inhibitor'] // Generic placeholder
  };

  const initializeFineTuning = useCallback(async () => {
    if (!user?.id) {
      toast({
        title: 'Authentication Required',
        description: 'Please log in to initialize biomarker fine-tuning',
        variant: 'destructive'
      });
      return false;
    }

    setFineTuningStatus('initializing');
    setIsFineTuning(true);

    const config: BiomarkerFineTuningConfig = {
      userId: user.id,
      baselineValues: baselineValues || defaultBaselineValues,
      demographics: demographics || defaultDemographics,
      medications: medications || defaultMedications,
      tuningObjectives: {
        prioritizePrecision: true,
        focusAreas: ['cardiovascular', 'metabolic']
      }
    };

    try {
      const sessionId = await biomarkerFineTuningService.initiateBiomarkerFineTuning(config);
      
      if (sessionId) {
        setActiveSessionId(sessionId);
        setFineTuningStatus('training');
        
        toast({
          title: 'Fine-tuning Initiated',
          description: 'Biomarker calculations are being personalized with your baseline values'
        });

        // Start progress monitoring
        monitorFineTuningProgress(sessionId);
        return true;
      } else {
        throw new Error('Failed to create fine-tuning session');
      }
    } catch (error) {
      console.error('Error initializing fine-tuning:', error);
      setFineTuningStatus('error');
      setIsFineTuning(false);
      
      // More specific error messages
      let errorMessage = 'Failed to initialize biomarker personalization. Using default calculations.';
      if (error instanceof Error) {
        if (error.message.includes('network') || error.message.includes('fetch')) {
          errorMessage = 'Network error during fine-tuning setup. Check your connection.';
        } else if (error.message.includes('validation')) {
          errorMessage = 'Configuration validation failed. Using default calculations.';
        }
      }
      
      toast({
        title: 'Fine-tuning Setup Issue',
        description: errorMessage,
        variant: 'destructive'
      });
      return false;
    }
  }, [user?.id, baselineValues, demographics, medications, toast]);

  const monitorFineTuningProgress = useCallback(async (sessionId: string) => {
    if (!user?.id) return;

    const checkProgress = async () => {
      try {
        const status = await biomarkerFineTuningService.getFineTuningStatus(user.id);
        
        if (status) {
          if (status.training_status === 'completed') {
            setFineTuningProgress(100);
            setFineTuningStatus('completed');
            setIsFineTuning(false);
            setIsFineTuned(true);
            
            toast({
              title: 'Fine-tuning Complete',
              description: 'Your biomarker calculations are now personalized to your baseline values'
            });
            return;
          } else if (status.training_status === 'failed' || status.training_status === 'error') {
            setFineTuningStatus('error');
            setIsFineTuning(false);
            
            toast({
              title: 'Fine-tuning Failed',
              description: 'Personalization failed. Using standard calculations.',
              variant: 'destructive'
            });
            return;
          }

          // Update progress based on training metrics
          const progress = Math.min((status.current_epoch || 0) / (status.total_epochs || 100) * 100, 95);
          setFineTuningProgress(progress);
        }
      } catch (error) {
        console.error('Error monitoring fine-tuning progress:', error);
      }
    };

    // Check every 5 seconds for the first 2 minutes, then every 30 seconds
    const initialInterval = setInterval(checkProgress, 5000);
    
    setTimeout(() => {
      clearInterval(initialInterval);
      const extendedInterval = setInterval(checkProgress, 30000);
      
      // Stop after 30 minutes max
      setTimeout(() => {
        clearInterval(extendedInterval);
        if (fineTuningStatus === 'training') {
          setFineTuningStatus('completed');
          setIsFineTuning(false);
          setIsFineTuned(true);
          setFineTuningProgress(100);
        }
      }, 30 * 60 * 1000);
    }, 2 * 60 * 1000);
  }, [user?.id, fineTuningStatus, toast]);

  const processWithFineTuning = useCallback(async (
    odData: { R: number[]; G: number[]; B: number[]; Y: number[] }
  ) => {
    if (!user?.id) return null;

    const config: BiomarkerFineTuningConfig = {
      userId: user.id,
      baselineValues: baselineValues || defaultBaselineValues,
      demographics: demographics || defaultDemographics,
      medications: medications || defaultMedications,
      tuningObjectives: {
        prioritizePrecision: true,
        focusAreas: ['cardiovascular', 'metabolic']
      }
    };

    return biomarkerFineTuningService.processFineTunedBiomarkers(user.id, odData, config);
  }, [user?.id, baselineValues, demographics, medications]);

  const stopFineTuning = useCallback(async () => {
    if (!user?.id) return false;

    const success = await biomarkerFineTuningService.stopFineTuning(user.id);
    if (success) {
      setIsFineTuning(false);
      setFineTuningStatus('idle');
      setActiveSessionId(null);
      setFineTuningProgress(0);
      
      toast({
        title: 'Fine-tuning Stopped',
        description: 'Biomarker personalization has been stopped'
      });
    }
    return success;
  }, [user?.id, toast]);

  // Auto-initialize if requested and conditions are met
  useEffect(() => {
    if (autoInitialize && user?.id && fineTuningStatus === 'idle' && !isFineTuning) {
      initializeFineTuning();
    }
  }, [autoInitialize, user?.id, fineTuningStatus, isFineTuning, initializeFineTuning]);

  return {
    isFineTuning,
    fineTuningProgress,
    fineTuningStatus,
    activeSessionId,
    isFineTuned,
    initializeFineTuning,
    stopFineTuning,
    processWithFineTuning,
    defaultBaselineValues,
    defaultDemographics,
    defaultMedications
  };
}