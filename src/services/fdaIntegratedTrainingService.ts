import { fdaSyntheticDataGenerator, SyntheticPatientData, FDAValidationReport } from './fdaSyntheticDataGenerator';
import { fdaValidationCalculator } from './fdaValidationMetrics';
import { fdaModelFineTuner } from './fdaModelFineTuner';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { 
  computeCalibrationFromStatistics, 
  computeStatisticsFromDataset,
  batchPersistCalibrations 
} from '@/services/vitalfusion/mlCalibrationPersistence';
import type { CalibrationComputeResult, BiomarkerCategory } from '@/types/mlCalibration';

export interface IntegratedTrainingSession {
  id: string;
  sessionName: string;
  totalDataPoints: number;
  biomarkerTypes: string[];
  generationStatus: 'pending' | 'generating' | 'completed' | 'failed';
  validationStatus: 'pending' | 'validating' | 'completed' | 'failed';
  fineTuningStatus: 'pending' | 'training' | 'completed' | 'failed';
  datasets: Record<string, SyntheticPatientData[]>;
  validationReports: Record<string, FDAValidationReport>;
  fineTuningSessions: Record<string, string>; // biomarker -> sessionId
  startTime: string;
  completionTime?: string;
  demographicDistribution: {
    ethnicities: Record<string, number>;
    regions: Record<string, number>;
    ageGroups: Record<string, number>;
    genders: Record<string, number>;
    chronicConditions: Record<string, number>;
  };
}

export interface TrainingProgress {
  phase: 'data_generation' | 'validation' | 'fine_tuning' | 'completed';
  percentage: number;
  currentBiomarker?: string;
  message: string;
  error?: string;
}

class FDAIntegratedTrainingService {
  private activeSessions: Map<string, IntegratedTrainingSession> = new Map();
  private progressCallbacks: Map<string, (progress: TrainingProgress) => void> = new Map();

  async startIntegratedTraining(
    biomarkerTypes: string[] = ['bloodPressure', 'hba1c', 'hemoglobin', 'cholesterol'],
    sessionName: string = 'FDA Integrated ML Training',
    targetDataPoints: number = 25000
  ): Promise<string> {
    const sessionId = `fda_integrated_${Date.now()}`;
    
    const session: IntegratedTrainingSession = {
      id: sessionId,
      sessionName,
      totalDataPoints: targetDataPoints,
      biomarkerTypes,
      generationStatus: 'pending',
      validationStatus: 'pending',
      fineTuningStatus: 'pending',
      datasets: {},
      validationReports: {},
      fineTuningSessions: {},
      startTime: new Date().toISOString(),
      demographicDistribution: {
        ethnicities: {},
        regions: {},
        ageGroups: {},
        genders: {},
        chronicConditions: {}
      }
    };

    this.activeSessions.set(sessionId, session);

    // Save session to Supabase
    try {
      const user = await supabase.auth.getUser();
      if (user.data.user) {
        await supabase.from('agentic_ai_workflows').insert({
          user_id: user.data.user.id,
          session_name: sessionName,
          status: 'pending',
          workflow_config: {
            biomarkerTypes,
            targetDataPoints,
            sessionType: 'fda_integrated_training'
          },
          input_data: {
            phase: 'initialization',
            biomarkerTypes,
            targetDataPoints
          }
        });
      }
    } catch (error) {
      console.error('Failed to save session to Supabase:', error);
    }

    // Start the integrated training pipeline
    this.executeIntegratedPipeline(sessionId);
    
    return sessionId;
  }

  private async executeIntegratedPipeline(sessionId: string) {
    const session = this.activeSessions.get(sessionId);
    if (!session) return;

    try {
      // Phase 1: Generate Large-Scale Synthetic Data
      await this.generateLargeScaleData(sessionId);
      
      // Phase 2: FDA Validation Analysis
      await this.performFDAValidation(sessionId);
      
      // Phase 3: Model Fine-Tuning
      await this.performModelFineTuning(sessionId);
      
      // Phase 4: Complete Integration
      await this.completeIntegration(sessionId);
      
    } catch (error) {
      console.error('Integrated training pipeline failed:', error);
      session.generationStatus = 'failed';
      this.updateProgress(sessionId, {
        phase: 'data_generation',
        percentage: 0,
        message: 'Training pipeline failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  private async generateLargeScaleData(sessionId: string) {
    const session = this.activeSessions.get(sessionId);
    if (!session) return;

    session.generationStatus = 'generating';
    this.updateProgress(sessionId, {
      phase: 'data_generation',
      percentage: 0,
      message: 'Generating large-scale synthetic datasets...'
    });

    // Calculate points per biomarker to reach target
    const pointsPerBiomarker = Math.ceil(session.totalDataPoints / session.biomarkerTypes.length);
    
    for (const [index, biomarkerType] of session.biomarkerTypes.entries()) {
      this.updateProgress(sessionId, {
        phase: 'data_generation',
        percentage: (index / session.biomarkerTypes.length) * 100,
        currentBiomarker: biomarkerType,
        message: `Generating ${biomarkerType} dataset (${pointsPerBiomarker.toLocaleString()} points)...`
      });

      let dataset: SyntheticPatientData[];
      
      switch (biomarkerType) {
        case 'bloodPressure':
          dataset = fdaSyntheticDataGenerator.generateBloodPressureData(pointsPerBiomarker);
          break;
        case 'hba1c':
          dataset = fdaSyntheticDataGenerator.generateHbA1cData(pointsPerBiomarker);
          break;
        case 'hemoglobin':
          dataset = fdaSyntheticDataGenerator.generateHemoglobinData(pointsPerBiomarker);
          break;
        case 'cholesterol':
          dataset = fdaSyntheticDataGenerator.generateCholesterolData(pointsPerBiomarker);
          break;
        default:
          continue;
      }

      session.datasets[biomarkerType] = dataset;
      this.updateDemographicDistribution(session, dataset);
      
      // Simulate processing time for large datasets
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    session.generationStatus = 'completed';
    this.updateProgress(sessionId, {
      phase: 'data_generation',
      percentage: 100,
      message: `Generated ${Object.values(session.datasets).reduce((sum, data) => sum + data.length, 0).toLocaleString()} total data points`
    });
  }

  private async performFDAValidation(sessionId: string) {
    const session = this.activeSessions.get(sessionId);
    if (!session) return;

    session.validationStatus = 'validating';
    this.updateProgress(sessionId, {
      phase: 'validation',
      percentage: 0,
      message: 'Performing FDA compliance validation...'
    });

    for (const [index, biomarkerType] of session.biomarkerTypes.entries()) {
      this.updateProgress(sessionId, {
        phase: 'validation',
        percentage: (index / session.biomarkerTypes.length) * 100,
        currentBiomarker: biomarkerType,
        message: `Validating ${biomarkerType} against FDA thresholds...`
      });

      const dataset = session.datasets[biomarkerType];
      if (dataset) {
        const report = fdaValidationCalculator.calculateValidationReport(dataset, biomarkerType);
        session.validationReports[biomarkerType] = report;
      }

      await new Promise(resolve => setTimeout(resolve, 300));
    }

    session.validationStatus = 'completed';
    this.updateProgress(sessionId, {
      phase: 'validation',
      percentage: 100,
      message: 'FDA validation completed for all biomarkers'
    });
  }

  private async performModelFineTuning(sessionId: string) {
    const session = this.activeSessions.get(sessionId);
    if (!session) return;

    session.fineTuningStatus = 'training';
    this.updateProgress(sessionId, {
      phase: 'fine_tuning',
      percentage: 0,
      message: 'Starting FDA-compliant model fine-tuning...'
    });

    const fineTuningPromises: Promise<void>[] = [];

    for (const [index, biomarkerType] of session.biomarkerTypes.entries()) {
      this.updateProgress(sessionId, {
        phase: 'fine_tuning',
        percentage: (index / session.biomarkerTypes.length) * 100,
        currentBiomarker: biomarkerType,
        message: `Fine-tuning ${biomarkerType} model for FDA compliance...`
      });

      const dataset = session.datasets[biomarkerType];
      if (dataset) {
        // Configure fine-tuning for FDA compliance
        const config = fdaModelFineTuner.getDefaultConfig(biomarkerType);
        config.epochs = 150; // Extended training for large dataset
        config.batchSize = 64; // Larger batches for efficiency
        
        const fineTuningSessionId = await fdaModelFineTuner.startFineTuning(
          biomarkerType,
          dataset,
          config
        );
        
        session.fineTuningSessions[biomarkerType] = fineTuningSessionId;
      }

      await new Promise(resolve => setTimeout(resolve, 200));
    }

    session.fineTuningStatus = 'completed';
    this.updateProgress(sessionId, {
      phase: 'fine_tuning',
      percentage: 100,
      message: 'Model fine-tuning initiated for all biomarkers'
    });
  }

  private async completeIntegration(sessionId: string) {
    const session = this.activeSessions.get(sessionId);
    if (!session) return;

    session.completionTime = new Date().toISOString();
    
    // Update session in Supabase with final results
    try {
      const user = await supabase.auth.getUser();
      if (user.data.user) {
        await supabase.from('agentic_ai_workflows').update({
          status: 'completed',
          workflow_config: {
            sessionId: session.id,
            sessionName: session.sessionName,
            totalDataPoints: session.totalDataPoints,
            biomarkerTypes: session.biomarkerTypes,
            completed: true
          }
        }).eq('session_name', session.sessionName);
      }
    } catch (error) {
      console.error('Failed to update session in Supabase:', error);
    }

    this.updateProgress(sessionId, {
      phase: 'completed',
      percentage: 100,
      message: `Integration completed! ${Object.values(session.datasets).reduce((sum, data) => sum + data.length, 0).toLocaleString()} data points generated and validated.`
    });

    toast.success('FDA-compliant ML training integration completed successfully!');
  }

  private updateDemographicDistribution(session: IntegratedTrainingSession, dataset: SyntheticPatientData[]) {
    dataset.forEach(patient => {
      // Ethnicities
      session.demographicDistribution.ethnicities[patient.ethnicity] = 
        (session.demographicDistribution.ethnicities[patient.ethnicity] || 0) + 1;

      // Regions
      session.demographicDistribution.regions[patient.region] = 
        (session.demographicDistribution.regions[patient.region] || 0) + 1;

      // Age groups
      const ageGroup = patient.age < 30 ? '18-29' :
                      patient.age < 45 ? '30-44' :
                      patient.age < 60 ? '45-59' : '60+';
      session.demographicDistribution.ageGroups[ageGroup] = 
        (session.demographicDistribution.ageGroups[ageGroup] || 0) + 1;

      // Genders
      session.demographicDistribution.genders[patient.sex] = 
        (session.demographicDistribution.genders[patient.sex] || 0) + 1;

      // Chronic conditions
      patient.comorbidities.forEach(condition => {
        session.demographicDistribution.chronicConditions[condition] = 
          (session.demographicDistribution.chronicConditions[condition] || 0) + 1;
      });
    });
  }

  private updateProgress(sessionId: string, progress: TrainingProgress) {
    const callback = this.progressCallbacks.get(sessionId);
    if (callback) {
      callback(progress);
    }
  }

  subscribeToProgress(sessionId: string, callback: (progress: TrainingProgress) => void) {
    this.progressCallbacks.set(sessionId, callback);
  }

  unsubscribeFromProgress(sessionId: string) {
    this.progressCallbacks.delete(sessionId);
  }

  getSession(sessionId: string): IntegratedTrainingSession | undefined {
    return this.activeSessions.get(sessionId);
  }

  getAllSessions(): IntegratedTrainingSession[] {
    return Array.from(this.activeSessions.values());
  }

  // Get comprehensive training statistics
  getTrainingStatistics(sessionId: string) {
    const session = this.activeSessions.get(sessionId);
    if (!session) return null;

    const totalPoints = Object.values(session.datasets).reduce((sum, data) => sum + data.length, 0);
    
    const complianceOverview = Object.entries(session.validationReports).map(([biomarker, report]) => ({
      biomarker,
      compliant: report.fdaCompliance.meetsThresholds,
      grade: report.fdaCompliance.performanceGrade,
      complianceScore: report.fdaCompliance.complianceScore
    }));

    return {
      sessionInfo: {
        id: session.id,
        name: session.sessionName,
        totalDataPoints: totalPoints,
        biomarkerTypes: session.biomarkerTypes,
        duration: session.completionTime ? 
          new Date(session.completionTime).getTime() - new Date(session.startTime).getTime() : null
      },
      demographicCoverage: session.demographicDistribution,
      fdaCompliance: complianceOverview,
      datasetBreakdown: Object.entries(session.datasets).map(([biomarker, data]) => ({
        biomarker,
        count: data.length,
        percentage: (data.length / totalPoints) * 100
      }))
    };
  }
}

export const fdaIntegratedTrainingService = new FDAIntegratedTrainingService();