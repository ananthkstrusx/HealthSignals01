import React, { memo } from 'react';
import { PatientHeader } from './diagnostic/PatientHeader';
import { MultimodalResults } from './diagnostic/MultimodalResults';
import { AIOrchestration } from './diagnostic/AIOrchestration';
import { LLMOrchestrator } from './diagnostic/LLMOrchestrator';
import { ClinicalGuidance } from './diagnostic/ClinicalGuidance';
import { ClinicianNotes } from './diagnostic/ClinicianNotes';
import { ExportPanel } from './diagnostic/ExportPanel';
import { useAuth } from '@/contexts/AuthContext';
import { useNeuropsychAssessments } from '@/hooks/ai-neuropsych/useNeuropsychAssessments';

const NeuroPsychDiagnosticEngine = () => {
  const { user } = useAuth();
  const { getLatestAssessment, loading } = useNeuropsychAssessments();
  
  const latestAssessment = getLatestAssessment('multimodal') || getLatestAssessment();
  
  // Build session data from real user data or provide defaults
  const sessionData = {
    patientName: user?.user_metadata?.first_name && user?.user_metadata?.last_name
      ? `${user.user_metadata.first_name} ${user.user_metadata.last_name}`
      : user?.email?.split('@')[0] || 'Patient',
    patientId: user?.id?.substring(0, 8) || 'N/A',
    sessionDate: latestAssessment?.assessment_date 
      ? new Date(latestAssessment.assessment_date).toLocaleDateString('en-US', { 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        })
      : new Date().toLocaleDateString('en-US', { 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        }),
    clinician: latestAssessment?.clinician_approved_by || 'Pending Assignment',
    sessionSource: (latestAssessment ? 'Uploaded' : 'Live') as 'Live' | 'Uploaded' | 'API',
    aiConfidence: latestAssessment?.llm_confidence || 0,
    cognitiveHealthScore: latestAssessment?.cognitive_load || 0
  };

  if (loading) {
    return (
      <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6">
        <div className="flex items-center justify-center p-8">
          <div className="animate-pulse text-muted-foreground">Loading diagnostic data...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
      {/* Patient Header */}
      <PatientHeader {...sessionData} />

      {/* Multimodal Results */}
      <MultimodalResults />

      {/* AI Fusion & Orchestration */}
      <AIOrchestration />

      {/* LLM Interpretation Layer */}
      <LLMOrchestrator />

      {/* Clinical Guidance */}
      <ClinicalGuidance />

      {/* Clinician Notes */}
      <ClinicianNotes />

      {/* Export Panel */}
      <ExportPanel />
    </div>
  );
};

export default NeuroPsychDiagnosticEngine;
