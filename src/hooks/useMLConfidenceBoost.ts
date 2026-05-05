import { useEffect, useState } from 'react';
import { MLFineTuningService } from '@/services/mlFineTuningService';

interface UseMLConfidenceBoostResult {
  boost: number;
  loading: boolean;
}

// Computes a dynamic confidence boost (0-10) from ML training progression and metrics trends
export function useMLConfidenceBoost(userId?: string): UseMLConfidenceBoostResult {
  const [boost, setBoost] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      try {
        if (!userId) {
          if (!cancelled) {
            setBoost(0);
            setLoading(false);
          }
          return;
        }

        const sessions = await MLFineTuningService.getTrainingSessions(userId);
        if (!sessions.length) {
          if (!cancelled) {
            setBoost(0);
            setLoading(false);
          }
          return;
        }

        const latest = sessions[0];
        const metrics = await MLFineTuningService.getTrainingMetrics(latest.id);

        // Progress component (0-1)
        const progressFromEpochs = latest.current_epoch != null && latest.total_epochs ? latest.current_epoch / latest.total_epochs : 0;
        const progress = Math.max(0, Math.min(1, progressFromEpochs));

        let computedBoost = 0;
        // Up to +5 from progress
        computedBoost += progress * 5;

        if (metrics.length > 1) {
          const first = metrics[0];
          const last = metrics[metrics.length - 1];

          // Validation loss improvement (decrease is good)
          const firstVal = typeof first.validation_loss === 'number' ? first.validation_loss : undefined;
          const lastVal = typeof last.validation_loss === 'number' ? last.validation_loss : undefined;
          if (firstVal != null && lastVal != null) {
            const lossImprovement = Math.max(0, firstVal - lastVal); // positive if improved
            // Scale: 0..1.5 loss reduction -> up to +3 boost
            computedBoost += Math.min(3, lossImprovement * 2);
          }

          // Accuracy gain (increase is good)
          const firstAcc = typeof first.accuracy === 'number' ? first.accuracy : 0;
          const lastAcc = typeof last.accuracy === 'number' ? last.accuracy : (typeof latest.accuracy === 'number' ? latest.accuracy : 0);
          const accGain = Math.max(0, lastAcc - firstAcc);
          // Scale: 0..0.5 accuracy gain -> up to +2 boost
          computedBoost += Math.min(2, accGain * 4);
        }

        // Cap total boost at 10
        computedBoost = Math.max(0, Math.min(10, computedBoost));

        if (!cancelled) setBoost(Math.round(computedBoost * 10) / 10); // keep 0.1 precision
      } catch (e) {
        console.warn('useMLConfidenceBoost: failed to compute boost', e);
        if (!cancelled) setBoost(0);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  return { boost, loading };
}
