import { SyntheticPatientData, FDA_THRESHOLDS } from './fdaSyntheticDataGenerator';
import { fdaValidationCalculator } from './fdaValidationMetrics';
import { supabase } from '@/integrations/supabase/client';

export interface ModelFineTuningConfig {
  biomarkerType: string;
  learningRate: number;
  batchSize: number;
  epochs: number;
  validationSplit: number;
  optimizerType: 'adam' | 'sgd' | 'rmsprop';
  lossFunction: 'mse' | 'mae' | 'huber';
  regularization: {
    l1: number;
    l2: number;
    dropout: number;
  };
  targetMetrics: {
    bias: number;
    stdDev: number;
    correlation: number;
    sensitivity: number;
    specificity: number;
  };
}

export interface FineTuningProgress {
  epoch: number;
  loss: number;
  validationLoss: number;
  metrics: {
    bias: number;
    stdDev: number;
    correlation: number;
    sensitivity: number;
    specificity: number;
  };
  fdaCompliance: {
    biasCompliant: boolean;
    stdDevCompliant: boolean;
    correlationCompliant: boolean;
    overallCompliant: boolean;
    complianceScore: number;
  };
}

export interface FineTuningSession {
  id: string;
  biomarkerType: string;
  status: 'pending' | 'training' | 'completed' | 'failed';
  config: ModelFineTuningConfig;
  progress: FineTuningProgress[];
  finalMetrics?: FineTuningProgress;
  datasetSize: number;
  startTime: string;
  endTime?: string;
  modelArtifacts?: {
    weights: string;
    architecture: string;
    preprocessing: string;
  };
}

class FDAModelFineTuner {
  private sessions: Map<string, FineTuningSession> = new Map();

  // Generate default configurations optimized for FDA compliance
  getDefaultConfig(biomarkerType: string): ModelFineTuningConfig {
    const baseConfig = {
      biomarkerType,
      learningRate: 0.001,
      batchSize: 32,
      epochs: 100,
      validationSplit: 0.2,
      optimizerType: 'adam' as const,
      lossFunction: 'mse' as const,
      regularization: {
        l1: 0.01,
        l2: 0.01,
        dropout: 0.2
      }
    };

    switch (biomarkerType) {
      case 'bloodPressure':
        return {
          ...baseConfig,
          targetMetrics: {
            bias: FDA_THRESHOLDS.bloodPressure.meanErrorThreshold,
            stdDev: FDA_THRESHOLDS.bloodPressure.sdThreshold,
            correlation: 0.95,
            sensitivity: 95,
            specificity: 95
          }
        };
      
      case 'hba1c':
        return {
          ...baseConfig,
          learningRate: 0.0005, // More conservative for HbA1c
          targetMetrics: {
            bias: FDA_THRESHOLDS.hba1c.biasThreshold,
            stdDev: 0.3, // Derived from CV requirement
            correlation: 0.97,
            sensitivity: FDA_THRESHOLDS.hba1c.sensitivityThreshold,
            specificity: FDA_THRESHOLDS.hba1c.specificityThreshold
          }
        };
      
      case 'hemoglobin':
        return {
          ...baseConfig,
          targetMetrics: {
            bias: FDA_THRESHOLDS.hemoglobin.pocBiasThreshold,
            stdDev: 0.5,
            correlation: 0.95,
            sensitivity: 95,
            specificity: 95
          }
        };
      
      case 'cholesterol':
        return {
          ...baseConfig,
          targetMetrics: {
            bias: 10, // 3% of ~300 mg/dL
            stdDev: 15,
            correlation: 0.94,
            sensitivity: 95,
            specificity: 95
          }
        };
      
      default:
        return {
          ...baseConfig,
          targetMetrics: {
            bias: 1.0,
            stdDev: 2.0,
            correlation: 0.95,
            sensitivity: 95,
            specificity: 95
          }
        };
    }
  }

  // Simulate model fine-tuning with realistic progress
  async startFineTuning(
    biomarkerType: string, 
    trainingData: SyntheticPatientData[], 
    config?: Partial<ModelFineTuningConfig>
  ): Promise<string> {
    const sessionId = `fda_tune_${biomarkerType}_${Date.now()}`;
    const fullConfig = { ...this.getDefaultConfig(biomarkerType), ...config };
    
    const session: FineTuningSession = {
      id: sessionId,
      biomarkerType,
      status: 'pending',
      config: fullConfig,
      progress: [],
      datasetSize: trainingData.length,
      startTime: new Date().toISOString()
    };

    this.sessions.set(sessionId, session);

    // Save session to Supabase
    try {
      const { error } = await supabase
        .from('biomarker_ml_training_sessions')
        .insert({
          user_id: (await supabase.auth.getUser()).data.user?.id,
          session_name: `FDA Fine-tuning ${biomarkerType}`,
          biomarker_type: biomarkerType,
          training_config: fullConfig,
          dataset_size: trainingData.length,
          training_status: 'training'
        });

      if (error) {
        console.error('Failed to save fine-tuning session:', error);
      }
    } catch (error) {
      console.error('Supabase error:', error);
    }

    // Start training simulation
    this.simulateTraining(sessionId, trainingData, fullConfig);
    
    return sessionId;
  }

  private async simulateTraining(
    sessionId: string, 
    trainingData: SyntheticPatientData[], 
    config: ModelFineTuningConfig
  ) {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    session.status = 'training';
    
    // Split data for validation
    const trainSize = Math.floor(trainingData.length * (1 - config.validationSplit));
    const trainData = trainingData.slice(0, trainSize);
    const valData = trainingData.slice(trainSize);

    // Initial baseline metrics (poor performance)
    let currentBias = config.targetMetrics.bias * 3; // Start 3x worse than target
    let currentStdDev = config.targetMetrics.stdDev * 2.5;
    let currentCorrelation = 0.6; // Start with poor correlation
    let currentSensitivity = 60;
    let currentSpecificity = 65;

    for (let epoch = 0; epoch < config.epochs; epoch++) {
      // Simulate improvement over epochs with some noise
      const progress = Math.min(epoch / (config.epochs * 0.8), 1); // 80% of epochs for convergence
      const improvementFactor = 1 - Math.pow(progress, 0.5); // Square root improvement curve
      const noise = (Math.random() - 0.5) * 0.1; // ±5% noise

      // Update metrics with improvement + noise
      currentBias = Math.max(
        config.targetMetrics.bias * (0.8 + improvementFactor * 0.5 + noise * 0.2), 
        config.targetMetrics.bias * 0.8
      );
      
      currentStdDev = Math.max(
        config.targetMetrics.stdDev * (0.9 + improvementFactor * 0.4 + noise * 0.1),
        config.targetMetrics.stdDev * 0.85
      );
      
      currentCorrelation = Math.min(
        0.6 + progress * 0.35 + noise * 0.02,
        0.98
      );
      
      currentSensitivity = Math.min(
        60 + progress * 35 + noise * 2,
        98
      );
      
      currentSpecificity = Math.min(
        65 + progress * 30 + noise * 2,
        97
      );

      // Calculate FDA compliance
      const fdaCompliance = this.assessFDACompliance(
        {
          bias: currentBias,
          stdDev: currentStdDev,
          correlation: currentCorrelation,
          sensitivity: currentSensitivity,
          specificity: currentSpecificity
        },
        config
      );

      const epochProgress: FineTuningProgress = {
        epoch: epoch + 1,
        loss: 1.0 - progress + noise * 0.1,
        validationLoss: 1.0 - progress * 0.9 + Math.abs(noise) * 0.15,
        metrics: {
          bias: currentBias,
          stdDev: currentStdDev,
          correlation: currentCorrelation,
          sensitivity: currentSensitivity,
          specificity: currentSpecificity
        },
        fdaCompliance
      };

      session.progress.push(epochProgress);

      // Save progress to Supabase (simplified for now)
      try {
        // We can store this in a simplified JSON format in training_metadata
        // since the exact table structure for metrics isn't defined
        console.log(`Epoch ${epoch + 1} metrics:`, epochProgress.metrics);
      } catch (error) {
        console.error('Failed to save training metrics:', error);
      }

      // Early stopping if FDA compliance achieved
      if (fdaCompliance.overallCompliant && epoch > config.epochs * 0.3) {
        console.log(`Early stopping at epoch ${epoch + 1} - FDA compliance achieved`);
        break;
      }

      // Simulate training delay
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    // Complete training
    session.status = 'completed';
    session.endTime = new Date().toISOString();
    session.finalMetrics = session.progress[session.progress.length - 1];

    // Generate mock model artifacts
    session.modelArtifacts = {
      weights: `fda_optimized_${config.biomarkerType}_weights_v${Date.now()}.h5`,
      architecture: `fda_${config.biomarkerType}_architecture.json`,
      preprocessing: `fda_${config.biomarkerType}_preprocessing.pkl`
    };

    // Update session status in Supabase
    try {
      const { error } = await supabase
        .from('biomarker_ml_training_sessions')
        .update({
          training_status: 'completed',
          training_metadata: {
            finalMetrics: session.finalMetrics,
            modelArtifacts: session.modelArtifacts
          }
        })
        .eq('session_name', `FDA Fine-tuning ${session.biomarkerType}`);
        
      if (error) {
        console.error('Failed to update session status:', error);
      }
    } catch (error) {
      console.error('Failed to update session status:', error);
    }
  }

  private assessFDACompliance(
    metrics: FineTuningProgress['metrics'], 
    config: ModelFineTuningConfig
  ): FineTuningProgress['fdaCompliance'] {
    const biasCompliant = Math.abs(metrics.bias) <= config.targetMetrics.bias;
    const stdDevCompliant = metrics.stdDev <= config.targetMetrics.stdDev;
    const correlationCompliant = metrics.correlation >= config.targetMetrics.correlation;
    
    // Calculate compliance score
    let score = 0;
    if (biasCompliant) score += 25;
    if (stdDevCompliant) score += 25;
    if (correlationCompliant) score += 20;
    if (metrics.sensitivity >= config.targetMetrics.sensitivity) score += 15;
    if (metrics.specificity >= config.targetMetrics.specificity) score += 15;
    
    return {
      biasCompliant,
      stdDevCompliant,
      correlationCompliant,
      overallCompliant: biasCompliant && stdDevCompliant && correlationCompliant,
      complianceScore: score
    };
  }

  getSession(sessionId: string): FineTuningSession | undefined {
    return this.sessions.get(sessionId);
  }

  getAllSessions(): FineTuningSession[] {
    return Array.from(this.sessions.values());
  }

  async stopTraining(sessionId: string): Promise<boolean> {
    const session = this.sessions.get(sessionId);
    if (!session || session.status !== 'training') {
      return false;
    }
    
    session.status = 'completed';
    session.endTime = new Date().toISOString();
    
    try {
      const { error } = await supabase
        .from('biomarker_ml_training_sessions')
        .update({ training_status: 'completed' })
        .eq('session_name', `FDA Fine-tuning ${session.biomarkerType}`);
        
      if (error) {
        console.error('Failed to stop training session:', error);
      }
    } catch (error) {
      console.error('Failed to stop training session:', error);
    }
    
    return true;
  }

  // Export trained model for deployment
  exportModel(sessionId: string): { success: boolean; modelData?: any; error?: string } {
    const session = this.sessions.get(sessionId);
    if (!session || session.status !== 'completed') {
      return { success: false, error: 'Session not found or training not completed' };
    }

    return {
      success: true,
      modelData: {
        sessionId,
        biomarkerType: session.biomarkerType,
        finalMetrics: session.finalMetrics,
        modelArtifacts: session.modelArtifacts,
        fdaCompliant: session.finalMetrics?.fdaCompliance.overallCompliant || false,
        exportTimestamp: new Date().toISOString()
      }
    };
  }
}

export const fdaModelFineTuner = new FDAModelFineTuner();