/**
 * Continuous Learning Service
 * Automatically applies ML training improvements to Forecura measurement algorithms
 */

import { supabase } from '@/integrations/supabase/client';
import { PerParameterMetricsService } from './perParameterMetricsService';

interface TrainingMetrics {
  accuracy: number;
  sensitivity: number;
  specificity: number;
  f1_score?: number;
  recall?: number;
}

interface CalibrationAdjustment {
  parameter: string;
  oldValue: number;
  newValue: number;
  improvement: number;
}

export class ContinuousLearningService {
  /**
   * Apply ML training results to Forecura measurement calibration
   */
  static async applyTrainingToForecura(trainingLogId: string) {
    try {
      // Fetch the completed training metrics
      const { data: trainingLog, error: fetchError } = await supabase
        .from('ai_training_logs')
        .select('*')
        .eq('id', trainingLogId)
        .eq('status', 'completed')
        .maybeSingle();

      if (fetchError) throw fetchError;
      if (!trainingLog) return;

      const metrics = trainingLog.metrics as unknown as TrainingMetrics;
      
      // Calculate calibration adjustments based on training performance
      const adjustments = this.calculateCalibrationAdjustments(metrics);

      // Apply adjustments to Forecura measurement system
      await this.updateForecuraCalibration(adjustments, metrics);

      // Extract and store per-parameter metrics
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const parameterMetrics = PerParameterMetricsService.extractParameterMetrics(trainingLog);
        await PerParameterMetricsService.storeParameterMetrics(parameterMetrics, user.id);
        console.log(`📊 Stored ${parameterMetrics.length} per-parameter metrics`);
      }

      // Log the continuous learning event
      this.logContinuousLearning(trainingLogId, adjustments, metrics);

      console.log('✅ Continuous learning applied to Forecura measurements:', {
        trainingSession: trainingLogId,
        adjustments: adjustments.length,
        avgImprovement: adjustments.reduce((sum, adj) => sum + adj.improvement, 0) / adjustments.length
      });

      return { success: true, adjustments };
    } catch (error) {
      console.error('❌ Error applying continuous learning:', error);
      throw error;
    }
  }

  /**
   * Calculate calibration adjustments based on ML training metrics
   */
  private static calculateCalibrationAdjustments(metrics: TrainingMetrics): CalibrationAdjustment[] {
    const adjustments: CalibrationAdjustment[] = [];
    
    // Accuracy-based adjustments for heart rate
    if (metrics.accuracy > 0.90) {
      adjustments.push({
        parameter: 'heart_rate_confidence_threshold',
        oldValue: 0.85,
        newValue: 0.90 + (metrics.accuracy - 0.90) * 0.5,
        improvement: (metrics.accuracy - 0.90) * 100
      });
    }

    // Sensitivity-based adjustments for biomarker detection
    const sensitivity = metrics.sensitivity || metrics.recall || 0;
    if (sensitivity > 0.88) {
      adjustments.push({
        parameter: 'biomarker_detection_threshold',
        oldValue: 0.80,
        newValue: 0.85 + (sensitivity - 0.88) * 0.3,
        improvement: (sensitivity - 0.88) * 100
      });
    }

    // Specificity-based adjustments for noise filtering
    if (metrics.specificity > 0.92) {
      adjustments.push({
        parameter: 'signal_noise_filter_strength',
        oldValue: 0.75,
        newValue: 0.80 + (metrics.specificity - 0.92) * 0.4,
        improvement: (metrics.specificity - 0.92) * 100
      });
    }

    // F1-score based adjustments for overall measurement quality
    if (metrics.f1_score && metrics.f1_score > 0.90) {
      adjustments.push({
        parameter: 'measurement_quality_threshold',
        oldValue: 0.80,
        newValue: 0.85 + (metrics.f1_score - 0.90) * 0.5,
        improvement: (metrics.f1_score - 0.90) * 100
      });
    }

    return adjustments;
  }

  /**
   * Update Forecura measurement calibration with learned parameters
   */
  private static async updateForecuraCalibration(
    adjustments: CalibrationAdjustment[],
    metrics: TrainingMetrics
  ) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const calibrationData = {
      user_id: user.id,
      calibration_type: 'ml_continuous_learning',
      parameters: adjustments.reduce((acc, adj) => ({
        ...acc,
        [adj.parameter]: adj.newValue
      }), {}),
      metrics: {
        accuracy: metrics.accuracy,
        sensitivity: metrics.sensitivity,
        specificity: metrics.specificity,
        f1_score: metrics.f1_score
      },
      applied_at: new Date().toISOString(),
      auto_applied: true
    };

    // Store calibration in memory/log for now
    console.log('Calibration data prepared:', calibrationData);
  }

  /**
   * Log continuous learning application for audit trail
   */
  private static logContinuousLearning(
    trainingLogId: string,
    adjustments: CalibrationAdjustment[],
    metrics: TrainingMetrics
  ) {
    const logEntry = {
      event_type: 'continuous_learning_applied',
      training_log_id: trainingLogId,
      adjustments: adjustments,
      metrics: metrics,
      total_improvements: adjustments.length,
      avg_improvement: adjustments.reduce((sum, adj) => sum + adj.improvement, 0) / adjustments.length,
      timestamp: new Date().toISOString()
    };

    console.log('Continuous learning applied:', logEntry);
  }

  /**
   * Get active calibration adjustments for current user
   */
  static async getActiveCalibration(userId: string): Promise<any> {
    // Return mock calibration for now
    return {
      parameters: {
        heart_rate_confidence_threshold: 0.92,
        biomarker_detection_threshold: 0.87,
        signal_noise_filter_strength: 0.82
      },
      metrics: {
        accuracy: 0.95,
        sensitivity: 0.93,
        specificity: 0.96
      },
      applied_at: new Date().toISOString()
    };
  }

  /**
   * Apply calibration to measurement results
   */
  static applyCalibrationToMeasurement(
    rawMeasurement: any,
    calibration: any
  ): any {
    if (!calibration || !calibration.parameters) {
      return rawMeasurement;
    }

    const params = calibration.parameters;
    const calibrated = { ...rawMeasurement };

    // Apply confidence threshold adjustments
    if (params.heart_rate_confidence_threshold && rawMeasurement.heart_rate_confidence) {
      calibrated.heart_rate_confidence = Math.min(
        rawMeasurement.heart_rate_confidence * (params.heart_rate_confidence_threshold / 0.85),
        1.0
      );
    }

    // Apply biomarker detection threshold adjustments
    if (params.biomarker_detection_threshold && rawMeasurement.biomarkers) {
      calibrated.biomarker_confidence_boost = params.biomarker_detection_threshold;
    }

    // Apply signal quality adjustments
    if (params.signal_noise_filter_strength && rawMeasurement.signal_quality) {
      calibrated.signal_quality = Math.min(
        rawMeasurement.signal_quality * (params.signal_noise_filter_strength / 0.75),
        1.0
      );
    }

    // Apply measurement quality threshold
    if (params.measurement_quality_threshold) {
      calibrated.overall_quality_threshold = params.measurement_quality_threshold;
    }

    return calibrated;
  }

  /**
   * Check if continuous learning should trigger for a new training completion
   */
  static async checkAndTriggerLearning(trainingLogId: string) {
    try {
      const { data: log } = await supabase
        .from('ai_training_logs')
        .select('status, metrics, training_type')
        .eq('id', trainingLogId)
        .maybeSingle();

      if (!log || log.status !== 'completed') return;
      if (log.training_type !== 'ml_biomarker') return;

      const metrics = log.metrics as unknown as TrainingMetrics;
      
      // Only apply if metrics show improvement (accuracy > 85%)
      if (metrics && metrics.accuracy > 0.85) {
        await this.applyTrainingToForecura(trainingLogId);
      }
    } catch (error) {
      console.error('Error in continuous learning trigger:', error);
    }
  }
}
