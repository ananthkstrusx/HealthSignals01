
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Info, AlertCircle, CheckCircle, TrendingUp } from 'lucide-react';
import { CircadianSignatureVector, RhythmAlignmentScore } from '@/types/circadian';

interface CircadianMetricsInterpretationProps {
  csvData: CircadianSignatureVector | null;
  raiScore: RhythmAlignmentScore | null;
}

const CircadianMetricsInterpretation: React.FC<CircadianMetricsInterpretationProps> = ({
  csvData,
  raiScore
}) => {
  const getMetricStatus = (value: number, thresholds: { good: number; moderate: number }) => {
    if (value <= thresholds.good) return { status: 'good', color: 'bg-green-100 text-green-800', icon: CheckCircle };
    if (value <= thresholds.moderate) return { status: 'moderate', color: 'bg-yellow-100 text-yellow-800', icon: AlertCircle };
    return { status: 'concerning', color: 'bg-red-100 text-red-800', icon: AlertCircle };
  };

  const getRAIStatus = (score: number) => {
    const percentage = score * 100;
    if (percentage > 70) return { status: 'Normal', color: 'bg-green-100 text-green-800', icon: CheckCircle };
    if (percentage >= 41) return { status: 'Amber', color: 'bg-amber-100 text-amber-800', icon: TrendingUp };
    return { status: 'Red', color: 'bg-red-100 text-red-800', icon: AlertCircle };
  };

  const interpretHRVPhaseDrift = (value: number) => {
    const status = getMetricStatus(value, { good: 0.15, moderate: 0.25 });
    return {
      ...status,
      interpretation: value <= 0.15 
        ? "Your heart rate variability maintains excellent phase consistency, indicating strong autonomic nervous system regulation."
        : value <= 0.25 
        ? "Moderate phase drift detected. Your autonomic nervous system shows some variability but is within normal range."
        : "High phase drift suggests your autonomic nervous system may be under stress or your circadian rhythm is disrupted."
    };
  };

  const interpretPulseAmplitudeVariability = (value: number) => {
    const status = getMetricStatus(value, { good: 0.20, moderate: 0.35 });
    return {
      ...status,
      interpretation: value <= 0.20 
        ? "Excellent pulse amplitude consistency, indicating strong cardiovascular regulation and good sleep quality."
        : value <= 0.35 
        ? "Moderate pulse amplitude variability. Your cardiovascular system shows normal adaptive responses."
        : "High pulse amplitude variability may indicate cardiovascular stress or poor sleep quality affecting your circadian rhythm."
    };
  };

  const interpretTimeOfDayEntropy = (value: number) => {
    const status = getMetricStatus(value, { good: 0.25, moderate: 0.40 });
    return {
      ...status,
      interpretation: value <= 0.25 
        ? "Low entropy indicates excellent circadian rhythm consistency with predictable daily patterns."
        : value <= 0.40 
        ? "Moderate entropy suggests some variability in your daily rhythm patterns, which is normal."
        : "High entropy indicates irregular daily patterns that may be disrupting your circadian rhythm."
    };
  };

  const interpretDataQuality = (confidence: number) => {
    const status = getMetricStatus(100 - confidence, { good: 10, moderate: 25 });
    return {
      ...status,
      interpretation: confidence >= 90 
        ? "Excellent data quality ensures highly reliable circadian rhythm analysis."
        : confidence >= 75 
        ? "Good data quality provides reliable insights into your circadian patterns."
        : "Lower data quality may affect the accuracy of your circadian rhythm analysis. Consider improving scan conditions."
    };
  };

  const interpretRAIScore = (score: number) => {
    const status = getRAIStatus(score);
    const percentage = score * 100;
    return {
      ...status,
      interpretation: percentage > 70 
        ? "Normal circadian rhythm alignment! Your daily activities and biological rhythms are well-synchronized, promoting optimal health and performance."
        : percentage >= 41 
        ? "Amber zone - your rhythm alignment shows moderate synchronization with room for improvement to reach optimal health benefits."
        : "Red zone - significant circadian disruption detected. Your daily activities and natural rhythm are misaligned, which may impact sleep, energy, and overall health."
    };
  };

  if (!csvData && !raiScore) return null;

  return (
    <div className="space-y-6">
      {/* CSV Metrics Interpretation */}
      {csvData && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Info className="h-5 w-5 text-blue-600" />
              Circadian Signature Vector Interpretation
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* HRV Phase Drift */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-medium">HRV Phase Drift</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm">{(csvData.hrv_phase_drift * 100).toFixed(1)}%</span>
                  <Badge className={interpretHRVPhaseDrift(csvData.hrv_phase_drift).color}>
                    {interpretHRVPhaseDrift(csvData.hrv_phase_drift).status}
                  </Badge>
                </div>
              </div>
              <p className="text-sm text-gray-600">
                {interpretHRVPhaseDrift(csvData.hrv_phase_drift).interpretation}
              </p>
            </div>

            {/* Pulse Amplitude Variability */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-medium">Pulse Amplitude Variability</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm">{(csvData.pulse_amplitude_variability * 100).toFixed(1)}%</span>
                  <Badge className={interpretPulseAmplitudeVariability(csvData.pulse_amplitude_variability).color}>
                    {interpretPulseAmplitudeVariability(csvData.pulse_amplitude_variability).status}
                  </Badge>
                </div>
              </div>
              <p className="text-sm text-gray-600">
                {interpretPulseAmplitudeVariability(csvData.pulse_amplitude_variability).interpretation}
              </p>
            </div>

            {/* Time-of-Day Entropy */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-medium">Time-of-Day Entropy</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm">{(csvData.time_of_day_entropy * 100).toFixed(1)}%</span>
                  <Badge className={interpretTimeOfDayEntropy(csvData.time_of_day_entropy).color}>
                    {interpretTimeOfDayEntropy(csvData.time_of_day_entropy).status}
                  </Badge>
                </div>
              </div>
              <p className="text-sm text-gray-600">
                {interpretTimeOfDayEntropy(csvData.time_of_day_entropy).interpretation}
              </p>
            </div>

            {/* Data Quality */}
            {csvData.data_sufficiency_flags?.face_tracking_confidence && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-medium">Data Quality</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm">{(csvData.data_sufficiency_flags.face_tracking_confidence * 100).toFixed(1)}%</span>
                    <Badge className={interpretDataQuality(csvData.data_sufficiency_flags.face_tracking_confidence * 100).color}>
                      {interpretDataQuality(csvData.data_sufficiency_flags.face_tracking_confidence * 100).status}
                    </Badge>
                  </div>
                </div>
                <p className="text-sm text-gray-600">
                  {interpretDataQuality(csvData.data_sufficiency_flags.face_tracking_confidence * 100).interpretation}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* RAI Score Interpretation */}
      {raiScore && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Info className="h-5 w-5 text-purple-600" />
              Rhythm Alignment Index Interpretation
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-medium">RAI Score Meaning</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm">{(raiScore.rai_score * 100).toFixed(1)}%</span>
                  <Badge className={interpretRAIScore(raiScore.rai_score).color}>
                    {interpretRAIScore(raiScore.rai_score).status}
                  </Badge>
                </div>
              </div>
              <p className="text-sm text-gray-600">
                {interpretRAIScore(raiScore.rai_score).interpretation}
              </p>
            </div>

            <div className="bg-blue-50 rounded-lg p-4">
              <h4 className="font-medium text-blue-900 mb-2">What does this percentage mean?</h4>
              <p className="text-sm text-blue-800">
                Your RAI score represents how well your daily activities align with your natural circadian rhythm. 
                It's calculated by comparing your biomarker patterns, activity timing, and sleep-wake cycles against 
                your chronotype template. A higher percentage indicates better synchronization between your lifestyle 
                and your biological clock.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default CircadianMetricsInterpretation;
