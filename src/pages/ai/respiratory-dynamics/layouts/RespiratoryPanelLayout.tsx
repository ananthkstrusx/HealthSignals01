import React from 'react';
import { useRespiratoryPanels } from '../context/useRespiratoryPanels';
import { RespiratoryDashboard } from '@/components/respiratory/RespiratoryDashboard';
import { RespiratoryCapture } from '@/components/respiratory/RespiratoryCapture';
import { RespiratoryPatientList } from '@/components/respiratory/RespiratoryPatientList';
import { RespiratorySessionList } from '@/components/respiratory/RespiratorySessionList';
import { RespiratoryHowToGuide } from '@/components/respiratory/RespiratoryHowToGuide';
import { ResultsPanel } from '../panels/ResultsPanel';
import { SharingPanel } from '../panels/SharingPanel';
import { MLTrainingPanel } from '../panels/MLTrainingPanel';
import { CoughIntelligencePanel } from '../panels/CoughIntelligencePanel';
import { RespiratoryIndicesPanel } from '../panels/RespiratoryIndicesPanel';
import { LongitudinalPanel } from '../panels/LongitudinalPanel';
import { GovernancePanel } from '../panels/GovernancePanel';
import { PhysicianReviewPanel } from '../panels/PhysicianReviewPanel';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { RespiratoryPatient } from '@/hooks/useRespiratoryPatients';

export const RespiratoryPanelLayout: React.FC = () => {
  const { activePanel, selectedPatient, setSelectedPatient, setActivePanel, canManagePatients } = useRespiratoryPanels();

  const handlePatientSelect = (patient: RespiratoryPatient) => {
    setSelectedPatient(patient);
    toast.info(`Selected patient: ${patient.patient_name}`);
  };

  const handleCaptureComplete = (sessionId: string) => {
    toast.success('Recording session completed and analyzed');
    setActivePanel('results');
  };

  const handleViewSession = (sessionId: string) => {
    toast.info(`Viewing session: ${sessionId}`);
  };

  const renderPanel = () => {
    switch (activePanel) {
      case 'patients':
        return (
          <div className="grid lg:grid-cols-3 gap-4">
            <RespiratoryPatientList 
              onSelectPatient={handlePatientSelect}
              selectedPatientId={selectedPatient?.id}
            />
            <div className="lg:col-span-2">
              {selectedPatient ? (
                <Card>
                  <CardHeader>
                    <CardTitle>{selectedPatient.patient_name}</CardTitle>
                    <p className="text-sm text-muted-foreground">Patient ID: {selectedPatient.patient_id}</p>
                  </CardHeader>
                  <CardContent>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm font-medium">Date of Birth</p>
                        <p className="text-sm text-muted-foreground">
                          {selectedPatient.date_of_birth || 'Not specified'}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm font-medium">Gender</p>
                        <p className="text-sm text-muted-foreground capitalize">
                          {selectedPatient.gender || 'Not specified'}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm font-medium">Smoking History</p>
                        <p className="text-sm text-muted-foreground capitalize">
                          {selectedPatient.smoking_history?.replace('_', ' ') || 'Not specified'}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm font-medium">Respiratory Conditions</p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {selectedPatient.respiratory_conditions && selectedPatient.respiratory_conditions.length > 0 ? (
                            selectedPatient.respiratory_conditions.map((condition, i) => (
                              <Badge key={i} variant="secondary" className="text-xs">
                                {condition}
                              </Badge>
                            ))
                          ) : (
                            <span className="text-sm text-muted-foreground">None listed</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardContent className="flex items-center justify-center py-12">
                    <div className="text-center text-muted-foreground">
                      <p>Select a patient to view details or enroll a new patient</p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        );

      case 'capture':
        return (
          <div className="grid lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2">
              <RespiratoryCapture 
                patientId={selectedPatient?.id}
                onCaptureComplete={handleCaptureComplete}
              />
            </div>
            <div className="space-y-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Selected Patient</CardTitle>
                </CardHeader>
                <CardContent>
                  {selectedPatient ? (
                    <div className="space-y-2">
                      <p className="font-medium">{selectedPatient.patient_name}</p>
                      <p className="text-sm text-muted-foreground">ID: {selectedPatient.patient_id}</p>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No patient selected. Recording will be saved to your profile.
                    </p>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Quick Tips</CardTitle>
                </CardHeader>
                <CardContent className="text-xs space-y-2 text-muted-foreground">
                  <p>• Hold device 30-50cm from chest</p>
                  <p>• Ensure good lighting conditions</p>
                  <p>• Minimize background noise</p>
                  <p>• Breathe naturally during recording</p>
                </CardContent>
              </Card>
            </div>
          </div>
        );

      case 'sessions':
        return <RespiratorySessionList patientId={selectedPatient?.id} onViewSession={handleViewSession} />;

      case 'results':
        return <ResultsPanel />;

      case 'physician-review':
        return <PhysicianReviewPanel />;

      case 'cough-intelligence':
        return <CoughIntelligencePanel />;

      case 'respiratory-indices':
        return <RespiratoryIndicesPanel />;

      case 'longitudinal':
        return <LongitudinalPanel />;

      case 'sharing':
        return <SharingPanel />;

      case 'dashboard':
        return <RespiratoryDashboard />;

      case 'guide':
        return <RespiratoryHowToGuide />;

      case 'ml-training':
        return <MLTrainingPanel />;

      case 'governance':
        return <GovernancePanel />;

      default:
        return <RespiratoryDashboard />;
    }
  };

  return (
    <div className="space-y-4">
      {renderPanel()}
    </div>
  );
};
