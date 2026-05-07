import React, { memo,  useState  } from 'react';
import { EEGUploadSection } from './eeg/EEGUploadSection';
import { EEGVisualization } from './eeg/EEGVisualization';
import { EEGFeatureDisplay } from './eeg/EEGFeatureDisplay';
import { EEGAIAnalysis } from './eeg/EEGAIAnalysis';
import { EEGClinicianNotes } from './eeg/EEGClinicianNotes';

const EEGDataVisualization = () => {
  const [hasData, setHasData] = useState(false);
  const [sessionData, setSessionData] = useState<any>(null);

  // Mock EEG features
  const mockFeatures = {
    spectralPower: {
      alpha: 42.5,
      beta: 28.3,
      delta: 15.7,
      theta: 35.2,
      gamma: 8.4
    },
    ratios: {
      thetaBeta: 1.24
    },
    coherence: 0.78,
    cognitiveLoad: 62,
    relaxationIndex: 71
  };

  // Mock AI analysis results
  const mockAnalysisResult = {
    cognitiveHealthScore: 78,
    detectedEvents: ['Alpha dominance', 'Normal synchrony', 'Minimal artifacts'],
    cognitiveState: {
      attention: 72,
      focus: 68,
      stress: 35,
      fatigue: 28
    },
    emotionArousal: {
      valence: 65,
      arousal: 58
    },
    anomalies: [
      {
        type: 'Mild frontal asymmetry detected',
        confidence: 0.72,
        severity: 'low' as const
      }
    ],
    interpretation: 'The EEG analysis shows predominantly normal patterns with good alpha rhythm organization. Cognitive load is moderate, suggesting active but not excessive mental effort. The theta/beta ratio is within normal range, indicating balanced attention and relaxation states. Minor frontal asymmetry may warrant follow-up but is not clinically significant at this time.'
  };

  const handleDataUploaded = (data: any) => {
    setSessionData(data);
    setHasData(true);
  };

  const handleSaveNotes = (notes: any) => {
    console.log('Clinician notes saved:', notes);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Upload Section - Always visible */}
      <EEGUploadSection onDataUploaded={handleDataUploaded} />

      {/* Analysis Sections - Show after data upload */}
      {hasData && (
        <>
          {/* Visualization */}
          <EEGVisualization />

          {/* Feature Extraction */}
          <EEGFeatureDisplay features={mockFeatures} />

          {/* AI Analysis */}
          <EEGAIAnalysis analysisResult={mockAnalysisResult} />

          {/* Clinician Notes */}
          <EEGClinicianNotes 
            sessionId={sessionData?.sessionId || 'N/A'}
            onSave={handleSaveNotes}
          />
        </>
      )}
    </div>
  );
};

export default EEGDataVisualization;
