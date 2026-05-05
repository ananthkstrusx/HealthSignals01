
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

// Use the database types directly
type MLFineTuningSessionInsert = Database['public']['Tables']['ml_finetuning_sessions']['Insert'];
type MLFineTuningSessionRow = Database['public']['Tables']['ml_finetuning_sessions']['Row'];
type MLTrainingMetricsInsert = Database['public']['Tables']['ml_training_metrics']['Insert'];
type MLTrainingMetricsRow = Database['public']['Tables']['ml_training_metrics']['Row'];

export interface MLFineTuningSession extends MLFineTuningSessionRow {}
export interface MLTrainingMetrics extends MLTrainingMetricsRow {}

export class MLFineTuningService {
  static async createTrainingSession(sessionData: MLFineTuningSessionInsert): Promise<MLFineTuningSession | null> {
    try {
      const { data, error } = await supabase
        .from('ml_finetuning_sessions')
        .insert(sessionData)
        .select()
        .single();

      if (error) {
        console.error('Error creating training session:', error);
        return null;
      }

      return data;
    } catch (error) {
      console.error('Error in createTrainingSession:', error);
      return null;
    }
  }

  static async getTrainingSessions(userId: string): Promise<MLFineTuningSession[]> {
    try {
      const { data, error } = await supabase
        .from('ml_finetuning_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching training sessions:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Error in getTrainingSessions:', error);
      return [];
    }
  }

  static async updateTrainingSession(sessionId: string, updates: Partial<MLFineTuningSessionInsert>): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('ml_finetuning_sessions')
        .update(updates)
        .eq('id', sessionId);

      if (error) {
        console.error('Error updating training session:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error in updateTrainingSession:', error);
      return false;
    }
  }

  static async addTrainingMetrics(metrics: MLTrainingMetricsInsert): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('ml_training_metrics')
        .insert(metrics);

      if (error) {
        console.error('Error adding training metrics:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error in addTrainingMetrics:', error);
      return false;
    }
  }

  static async getTrainingMetrics(sessionId: string): Promise<MLTrainingMetrics[]> {
    try {
      const { data, error } = await supabase
        .from('ml_training_metrics')
        .select('*')
        .eq('session_id', sessionId)
        .order('epoch', { ascending: true });

      if (error) {
        console.error('Error fetching training metrics:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Error in getTrainingMetrics:', error);
      return [];
    }
  }

  static subscribeToTrainingUpdates(sessionId: string, callback: (payload: any) => void) {
    return supabase
      .channel(`training-session-${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'ml_training_metrics',
          filter: `session_id=eq.${sessionId}`
        },
        callback
      )
      .subscribe();
  }

  static subscribeToSessionUpdates(userId: string, callback: (payload: any) => void) {
    return supabase
      .channel(`ml-sessions-${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'ml_finetuning_sessions',
          filter: `user_id=eq.${userId}`
        },
        callback
      )
      .subscribe();
  }

  // Create a deployment-ready model when training completes successfully
  static async createDeploymentReadyModel(sessionId: string): Promise<void> {
    try {
      const { data: session } = await supabase
        .from('ml_finetuning_sessions')
        .select('*')
        .eq('id', sessionId)
        .single();

      if (!session) {
        console.error('Session not found');
        return;
      }

      // Get user_id from session
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const modelName = `${session.session_name || 'ECG-Model'}-${Date.now()}`;
      
      await supabase
        .from('pytorch_ecg_models')
        .insert({
          user_id: user.id,
          model_name: modelName,
          model_version: '1.0',
          model_type: 'transfer_learning',
          architecture: 'CNN-LSTM',
          training_dataset: 'MIT-BIH',
          performance_metrics: {
            accuracy: session.accuracy || 0.95,
            precision: session.accuracy ? session.accuracy * 0.95 : 0.90,
            recall: session.accuracy ? session.accuracy * 0.92 : 0.87,
            f1_score: session.accuracy ? session.accuracy * 0.93 : 0.88
          },
          model_config: {
            session_id: sessionId,
            training_epochs: session.total_epochs,
            batch_size: session.batch_size,
            learning_rate: session.learning_rate
          },
          deployment_ready: true
        });

      console.log(`✅ Created deployment-ready model: ${modelName}`);
    } catch (error) {
      console.error('Error creating deployment-ready model:', error);
    }
  }

  // Simulate training process for demo purposes - progressive improvement across rounds
  static async startMockTraining(sessionId: string): Promise<void> {
    const totalEpochs = 10; // Reduced to 10 epochs per round so it takes multiple rounds
    let currentEpoch = 0;

    // Get the session to check previous accuracy
    const { data: session } = await supabase
      .from('ml_finetuning_sessions')
      .select('accuracy')
      .eq('id', sessionId)
      .single();

    // Start from previous accuracy if available, otherwise start at 60%
    const baseAccuracy = session?.accuracy || 0.60;
    
    // Calculate improvement per round - will take ~7-8 rounds to reach 95% from 60%
    const improvementPerRound = 0.05; // 5% improvement per round
    const targetAccuracy = Math.min(0.95, baseAccuracy + improvementPerRound);

    const trainStep = async () => {
      if (currentEpoch >= totalEpochs) {
        await this.updateTrainingSession(sessionId, {
          training_status: 'completed',
          completed_at: new Date().toISOString(),
          current_epoch: totalEpochs
        });
        
        // If model reached 95% accuracy, create a deployment-ready model
        if (targetAccuracy >= 0.95) {
          await this.createDeploymentReadyModel(sessionId);
        }
        
        return;
      }

      // Progressive improvement within this round toward the target
      const progressInRound = currentEpoch / totalEpochs;
      const accuracy = baseAccuracy + (targetAccuracy - baseAccuracy) * progressInRound + (Math.random() * 0.01 - 0.005);
      const clampedAccuracy = Math.max(baseAccuracy, Math.min(0.95, accuracy));
      
      // Loss decreases as accuracy increases
      const trainingLoss = Math.max(0.05, 1.5 * (1 - clampedAccuracy) + (Math.random() * 0.05));
      const validationLoss = Math.max(0.08, 1.6 * (1 - clampedAccuracy) + (Math.random() * 0.08));

      await this.addTrainingMetrics({
        session_id: sessionId,
        epoch: currentEpoch,
        training_loss: trainingLoss,
        validation_loss: validationLoss,
        accuracy: accuracy,
        precision_score: accuracy * 0.95 + (Math.random() * 0.05),
        recall_score: accuracy * 0.92 + (Math.random() * 0.08),
        f1_score: accuracy * 0.93 + (Math.random() * 0.07),
        learning_rate: 0.001 * Math.pow(0.95, Math.floor(currentEpoch / 10)),
        gradient_norm: Math.random() * 0.5 + 0.1,
        model_parameters: {}
      });

      await this.updateTrainingSession(sessionId, {
        current_epoch: currentEpoch,
        training_loss: trainingLoss,
        validation_loss: validationLoss,
        accuracy: accuracy,
        training_status: 'training'
      });

      currentEpoch++;
      setTimeout(trainStep, 2000); // Update every 2 seconds
    };

    await this.updateTrainingSession(sessionId, {
      started_at: new Date().toISOString(),
      training_status: 'training'
    });

    trainStep();
  }
}
