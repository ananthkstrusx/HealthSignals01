import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Heart, Brain, Users, Activity, Bell, FileText, Camera, User, Video, Zap, FlaskConical, Microscope, Stethoscope, Syringe, TrendingUp, Shield } from 'lucide-react';
import { SeniorHealthHub } from '@/components/senior-care/SeniorHealthHub';
import { CognitiveDashboard } from '@/components/senior-care/CognitiveDashboard';
import { FamilyConnectDashboard } from '@/components/senior-care/FamilyConnectDashboard';
import { DailyWellnessDashboard } from '@/components/senior-care/DailyWellnessDashboard';
import { RiskAlertEngine } from '@/components/senior-care/RiskAlertEngine';
import { MedicalRecordsViewer } from '@/components/senior-care/MedicalRecordsViewer';
import { CameraDashboard } from '@/components/senior-care/CameraDashboard';
import { PersonaDashboard } from '@/components/senior-care/PersonaDashboard';
import { NeurodegenerativeRiskIndex } from '@/components/senior-care/NeurodegenerativeRiskIndex';
import { useAuth } from '@/contexts/AuthContext';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import { PatientAssessment } from '@/components/cognitive/PatientAssessment';
import { ClinicianValidation } from '@/components/cognitive/ClinicianValidation';
import { CognitiveTestBattery } from '@/components/acuvital/cognitive/CognitiveTestBattery';
import { CognitiveCompositeIndex } from '@/components/acuvital/cognitive/CognitiveCompositeIndex';
import { CognitiveHistory } from '@/components/acuvital/cognitive/CognitiveHistory';
import { SeniorViewDashboard } from '@/components/senior-care/senior-view/SeniorViewDashboard';
import { CaregiverViewDashboard } from '@/components/senior-care/caregiver-view/CaregiverViewDashboard';
import { NurseViewDashboard } from '@/components/senior-care/nurse-view/NurseViewDashboard';
import { FamilyViewDashboard } from '@/components/senior-care/family-view/FamilyViewDashboard';
import { CareManagementAdmin } from '@/components/senior-care/admin/CareManagementAdmin';
import { AutoIterativeTrainingPanel } from '@/components/ai-biomarkers/ml-training/AutoIterativeTrainingPanel';
import SyntheticDataMLTraining from '@/components/biomarkers/SyntheticDataMLTraining';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AIServiceConsentPanel, AI_SERVICE_KEYS } from '@/components/consent/AIServiceConsentPanel';
import { ConsultationRecordingsPanel } from '@/components/consultation/teams/ConsultationRecordingsPanel';
import { AIBiomarkerTabPreamble, biomarkerTabPreambles } from '@/components/ai-biomarkers/AIBiomarkerTabPreamble';

export default function ForecuraSeniorCareHub() {
  const { user } = useAuth();
  const { hasRole, isAdmin, isMedicalProvider, loading: permissionsLoading } = useSecurePermissions(user?.id);
  
  const getInitialTab = () => {
    if (hasRole('patient') || hasRole('senior') || hasRole('family_member')) return 'seniorcare';
    if (isMedicalProvider()) return 'caremanagement';
    if (hasRole('org_admin') || hasRole('super_user')) return 'camera';
    return 'seniorcare';
  };
  
  const [activeTab, setActiveTab] = useState(getInitialTab());
  
  const initialSeniorCareTab = (): 'senior' | 'family' | 'history' | 'consent' => {
    if (hasRole('family_member')) return 'family';
    if (hasRole('patient') || hasRole('senior')) return 'senior';
    return 'senior';
  };
  
  const [seniorCareSubTab, setSeniorCareSubTab] = useState(initialSeniorCareTab());
  const userRole = user?.user_metadata?.senior_care_role || 'family';
  
  const isSuperUser = hasRole('super_user');
  const isSeniorOrPatient = hasRole('patient') || hasRole('senior') || isSuperUser;
  const isFamilyMember = hasRole('family_member') || isSuperUser;
  const isPhysician = hasRole('physician') || isSuperUser;
  const isNurse = hasRole('nurse') || isSuperUser;
  const canAccessCameraManagement = hasRole('org_admin') || hasRole('super_user');
  const canAccessAlerts = hasRole('physician') || hasRole('nurse') || isSuperUser;

  const [careManagementSubTab, setCareManagementSubTab] = useState<'caregiver' | 'nurse' | 'admin' | 'calibrate' | 'alerts' | 'video'>(
    isPhysician ? 'caregiver' : isNurse ? 'nurse' : 'alerts'
  );
  
  const [superUserSubTab, setSuperUserSubTab] = useState<'mltraining' | 'autotrain' | 'synthetic'>('mltraining');

  const [cognitiveIndices, setCognitiveIndices] = useState({
    memory: 0, attention: 0, language: 0, executive: 0
  });

  React.useEffect(() => {
    const handleAssessmentComplete = (event: CustomEvent) => {
      const { testResults } = event.detail;
      const indices = { memory: 0, attention: 0, language: 0, executive: 0 };
      const counts = { memory: 0, attention: 0, language: 0, executive: 0 };

      testResults.forEach((result: any) => {
        if (result.scoring?.normalizedScore) {
          indices[result.testType as keyof typeof indices] += result.scoring.normalizedScore;
          counts[result.testType as keyof typeof counts]++;
        }
      });

      Object.keys(indices).forEach(key => {
        const k = key as keyof typeof indices;
        if (counts[k] > 0) indices[k] = Math.round(indices[k] / counts[k]);
      });

      setCognitiveIndices(indices);
      setActiveTab('cognitive');
    };

    const handleNavigateToSeniorView = () => {
      setActiveTab('seniorcare');
      setSeniorCareSubTab('senior');
    };

    window.addEventListener('cognitive-assessment-complete', handleAssessmentComplete as EventListener);
    window.addEventListener('navigate-to-senior-view', handleNavigateToSeniorView);
    
    return () => {
      window.removeEventListener('cognitive-assessment-complete', handleAssessmentComplete as EventListener);
      window.removeEventListener('navigate-to-senior-view', handleNavigateToSeniorView);
    };
  }, []);

  if (permissionsLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
        <div className="container mx-auto p-3 sm:p-6">
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <div className="container mx-auto p-3 sm:p-6 space-y-4 sm:space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-4xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            Forecura Senior Care Hub
          </h1>
          <p className="text-sm sm:text-lg text-muted-foreground">
            Comprehensive health monitoring and care coordination for seniors
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="text-xs sm:text-sm px-2 sm:px-3 py-1">
            <Brain className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
            Forecura Vytalynx
          </Badge>
          <Badge variant="default" className="text-xs sm:text-sm px-2 sm:px-3 py-1 bg-primary">
            <Zap className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
            Standalone Module
          </Badge>
        </div>

        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <Activity className="h-5 w-5 sm:h-6 sm:w-6 text-primary flex-shrink-0" />
              <div className="min-w-0">
                <h3 className="font-semibold text-sm sm:text-base text-foreground">Integrated Forecura Vytalynx</h3>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Complete biomarker analysis with ML training, calibration, and comprehensive health insights
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <div className="overflow-x-auto -mx-3 px-3 sm:mx-0 sm:px-0">
            <TabsList className={`w-full grid ${isSuperUser ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4' : 'grid-cols-2 sm:grid-cols-2 lg:grid-cols-3'} gap-1 h-auto p-1 min-w-max sm:min-w-0`}>
              {(isSeniorOrPatient || isFamilyMember) && (
                <TabsTrigger value="seniorcare" className="flex items-center gap-1 px-2 py-2 h-auto min-h-[44px] text-xs bg-primary/10">
                  <Heart className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                  <span className="truncate font-bold">Senior Care</span>
                </TabsTrigger>
              )}
              
              {isMedicalProvider() && (
                <TabsTrigger value="caremanagement" className="flex items-center gap-1 px-2 py-2 h-auto min-h-[44px] text-xs bg-primary/10">
                  <Stethoscope className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                  <span className="truncate font-bold">Care Management</span>
                </TabsTrigger>
              )}
              
              {isSuperUser && (
                <TabsTrigger value="superuser" className="flex items-center gap-1 px-2 py-2 h-auto min-h-[44px] text-xs bg-primary text-primary-foreground">
                  <Brain className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                  <span className="truncate font-bold">Super User</span>
                </TabsTrigger>
              )}
              
              {canAccessCameraManagement && (
                <TabsTrigger value="camera" className="flex items-center gap-1 px-2 py-2 h-auto min-h-[44px] text-xs">
                  <Camera className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                  <span className="truncate">Ext Camera</span>
                </TabsTrigger>
              )}
            </TabsList>
          </div>

          {/* Super User Tab */}
          {isSuperUser && (
            <TabsContent value="superuser" className="space-y-4">
              <Card className="border-primary/30 bg-primary/5">
                <CardContent className="p-3 sm:p-6">
                  <AIBiomarkerTabPreamble
                    title="Super User Dashboard"
                    description="Advanced ML training and AI model management tools for Forecura Vytalynx."
                    details="Super user tools enable model optimization for senior care applications including age-adjusted vital ranges, medication impact modeling, and cognitive decline patterns."
                    interpretation="Access restricted to super_user role only. Changes affect AI model behavior across the platform."
                    icon={<Brain className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
                  />
                  
                  <Tabs value={superUserSubTab} onValueChange={(value) => setSuperUserSubTab(value as typeof superUserSubTab)} className="space-y-4">
                    <div className="overflow-x-auto -mx-3 px-3 sm:mx-0 sm:px-0">
                      <TabsList className="w-full grid grid-cols-3 gap-1 h-auto p-1 min-w-max sm:min-w-0">
                        <TabsTrigger value="mltraining" className="flex items-center gap-1 px-2 py-2 h-auto min-h-[44px] text-xs">
                          <Microscope className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                          <span className="truncate">ML Training</span>
                        </TabsTrigger>
                        <TabsTrigger value="autotrain" className="flex items-center gap-1 px-2 py-2 h-auto min-h-[44px] text-xs">
                          <Zap className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                          <span className="truncate">Auto-Train</span>
                        </TabsTrigger>
                        <TabsTrigger value="synthetic" className="flex items-center gap-1 px-2 py-2 h-auto min-h-[44px] text-xs">
                          <Activity className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                          <span className="truncate">Synthetic</span>
                        </TabsTrigger>
                      </TabsList>
                    </div>

                    <TabsContent value="mltraining" className="space-y-4 mt-4">
                      <SyntheticDataMLTraining />
                    </TabsContent>

                    <TabsContent value="autotrain" className="space-y-4 mt-4">
                      <AutoIterativeTrainingPanel />
                    </TabsContent>

                    <TabsContent value="synthetic" className="space-y-4 mt-4">
                      <SyntheticDataMLTraining />
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* Senior Care Tab */}
          {(isSeniorOrPatient || isFamilyMember) && (
            <TabsContent value="seniorcare" className="space-y-4">
              <Card className="border-primary/20">
                <CardContent className="p-3 sm:p-6">
                  <Tabs value={seniorCareSubTab} onValueChange={(value) => setSeniorCareSubTab(value as typeof seniorCareSubTab)} className="space-y-4">
                    <div className="overflow-x-auto -mx-3 px-3 sm:mx-0 sm:px-0">
                      <TabsList className={`w-full grid ${isSeniorOrPatient && isFamilyMember ? 'grid-cols-3' : isSeniorOrPatient ? 'grid-cols-2' : 'grid-cols-1'} gap-1 h-auto p-1 min-w-max sm:min-w-0`}>
                        {isSeniorOrPatient && (
                          <>
                            <TabsTrigger value="senior" className="flex items-center gap-1 px-2 py-2 h-auto min-h-[44px] text-xs">
                              <Heart className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                              <span className="truncate">Senior View</span>
                            </TabsTrigger>
                            <TabsTrigger value="consent" className="flex items-center gap-1 px-2 py-2 h-auto min-h-[44px] text-xs">
                              <Shield className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                              <span className="truncate">Senior Consent</span>
                            </TabsTrigger>
                          </>
                        )}
                        
                        {isFamilyMember && (
                          <TabsTrigger value="family" className="flex items-center gap-1 px-2 py-2 h-auto min-h-[44px] text-xs">
                            <Users className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                            <span className="truncate">Family View</span>
                          </TabsTrigger>
                        )}
                      </TabsList>
                    </div>

                    {isSeniorOrPatient && (
                      <TabsContent value="senior" className="space-y-4 mt-4">
                        <AIBiomarkerTabPreamble
                          title={biomarkerTabPreambles.seniorView.title}
                          description={biomarkerTabPreambles.seniorView.description}
                          details={biomarkerTabPreambles.seniorView.details}
                          interpretation={biomarkerTabPreambles.seniorView.interpretation}
                          icon={<Heart className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
                        />
                        <SeniorViewDashboard userName={user?.user_metadata?.full_name || 'Friend'} />
                      </TabsContent>
                    )}

                    {isFamilyMember && (
                      <TabsContent value="family" className="space-y-4 mt-4">
                        <AIBiomarkerTabPreamble
                          title={biomarkerTabPreambles.familyView.title}
                          description={biomarkerTabPreambles.familyView.description}
                          details={biomarkerTabPreambles.familyView.details}
                          interpretation={biomarkerTabPreambles.familyView.interpretation}
                          icon={<Users className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
                        />
                        <FamilyViewDashboard patientName={user?.user_metadata?.full_name || 'Your Loved One'} />
                      </TabsContent>
                    )}

                    {isSeniorOrPatient && (
                      <TabsContent value="consent" className="space-y-4 mt-4">
                        <AIBiomarkerTabPreamble
                          title={biomarkerTabPreambles.seniorConsent.title}
                          description={biomarkerTabPreambles.seniorConsent.description}
                          details={biomarkerTabPreambles.seniorConsent.details}
                          interpretation={biomarkerTabPreambles.seniorConsent.interpretation}
                          icon={<Shield className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
                        />
                        <AIServiceConsentPanel 
                          aiServiceKey={AI_SERVICE_KEYS.SENIOR_CARE_HUB}
                          aiServiceName="Senior Care Hub"
                          description="Grant or revoke access to your Senior Care Hub health data for physicians, nurses, and family members"
                          showComplianceBanner={false}
                        />
                      </TabsContent>
                    )}
                  </Tabs>
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* Care Management Tab */}
          {isMedicalProvider() && (
            <TabsContent value="caremanagement" className="space-y-4">
              <Card className="border-primary/20">
                <CardContent className="p-3 sm:p-6">
                  <Tabs value={careManagementSubTab} onValueChange={(value) => setCareManagementSubTab(value as typeof careManagementSubTab)} className="space-y-4">
                    <div className="overflow-x-auto -mx-3 px-3 sm:mx-0 sm:px-0">
                      <TabsList className="w-full grid grid-cols-3 sm:grid-cols-5 gap-1 h-auto p-1 min-w-max sm:min-w-0">
                        {isPhysician && (
                          <TabsTrigger value="caregiver" className="flex items-center gap-1 px-2 py-2 h-auto min-h-[44px] text-xs">
                            <Stethoscope className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                            <span className="truncate">Caregiver</span>
                          </TabsTrigger>
                        )}
                        {isNurse && (
                          <TabsTrigger value="nurse" className="flex items-center gap-1 px-2 py-2 h-auto min-h-[44px] text-xs">
                            <Syringe className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                            <span className="truncate">Nurse</span>
                          </TabsTrigger>
                        )}
                        {(isPhysician || isNurse) && (
                          <TabsTrigger value="video" className="flex items-center gap-1 px-2 py-2 h-auto min-h-[44px] text-xs bg-primary/10">
                            <Video className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                            <span className="truncate font-bold">Video</span>
                          </TabsTrigger>
                        )}
                        {isSuperUser && (
                          <TabsTrigger value="admin" className="flex items-center gap-1 px-2 py-2 h-auto min-h-[44px] text-xs bg-primary text-primary-foreground">
                            <Users className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                            <span className="truncate">Admin</span>
                          </TabsTrigger>
                        )}
                        {canAccessAlerts && (
                          <TabsTrigger value="alerts" className="flex items-center gap-1 px-2 py-2 h-auto min-h-[44px] text-xs">
                            <Bell className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                            <span className="truncate">Alerts</span>
                          </TabsTrigger>
                        )}
                      </TabsList>
                    </div>

                    {isPhysician && (
                      <TabsContent value="caregiver" className="space-y-4 mt-4">
                        <CaregiverViewDashboard />
                      </TabsContent>
                    )}

                    {isNurse && (
                      <TabsContent value="nurse" className="space-y-4 mt-4">
                        <NurseViewDashboard />
                      </TabsContent>
                    )}

                    {isSuperUser && (
                      <TabsContent value="admin" className="space-y-4 mt-4">
                        <CareManagementAdmin />
                      </TabsContent>
                    )}

                    {canAccessAlerts && (
                      <TabsContent value="alerts" className="space-y-4 mt-4">
                        <RiskAlertEngine />
                      </TabsContent>
                    )}

                    {(isPhysician || isNurse) && (
                      <TabsContent value="video" className="space-y-4 mt-4">
                        <Card>
                          <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                              <Video className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                              Video Consultations
                            </CardTitle>
                            <p className="text-xs sm:text-sm text-muted-foreground">
                              Manage Teams video consultations and view recordings
                            </p>
                          </CardHeader>
                          <CardContent className="space-y-6">
                            <ConsultationRecordingsPanel />
                          </CardContent>
                        </Card>
                      </TabsContent>
                    )}
                  </Tabs>
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* Camera Tab */}
          {canAccessCameraManagement && (
            <TabsContent value="camera" className="space-y-4">
              <AIBiomarkerTabPreamble
                title={biomarkerTabPreambles.cameraManagement.title}
                description={biomarkerTabPreambles.cameraManagement.description}
                details={biomarkerTabPreambles.cameraManagement.details}
                interpretation={biomarkerTabPreambles.cameraManagement.interpretation}
                icon={<Camera className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
              />
              <CameraDashboard />
            </TabsContent>
          )}
        </Tabs>
      </div>
    </div>
  );
}
