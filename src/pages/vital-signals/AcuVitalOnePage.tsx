/**
 * AcuVital One - Main Page
 * 
 * Clean-slate health intelligence platform
 * Completely isolated from VitalFusion data
 */

import React, { useEffect, useState, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import { AcuVitalProvider, useAcuVital } from './context/AcuVitalContext';
import { AcuVitalHeader } from '@/components/acuvital/AcuVitalHeader';
import { AcuVitalTileNavigator } from '@/components/acuvital/AcuVitalTileNavigator';
import { AcuVitalSuperUserTiles } from '@/components/acuvital/AcuVitalSuperUserTiles';
import { AcuVitalSignalTiles } from '@/components/acuvital/AcuVitalSignalTiles';
import { AcuVitalsPanel } from '@/components/acuvital/panels/AcuVitalsPanel';
import { VitalsTrendsPanel } from '@/components/acuvital/panels/VitalsTrendsPanel';
import { AcuMetabolicPanel } from '@/components/acuvital/panels/AcuMetabolicPanel';
import { AcuElectrolytePanel } from '@/components/acuvital/panels/AcuElectrolytePanel';

import { MetabolicTrendsPanel } from '@/components/acuvital/panels/MetabolicTrendsPanel';
import { AcuRenalPanel } from '@/components/acuvital/panels/AcuRenalPanel';
import { AcuCompositePanel } from '@/components/acuvital/panels/AcuCompositePanel';
import { AcuEBRAPanel } from '@/components/acuvital/panels/AcuEBRAPanel';
import { EBRAComplementaryTiles } from '@/components/acuvital/ebra/EBRAComplementaryTiles';
import { AcuNeuroRiskPanel } from '@/components/acuvital/panels/AcuNeuroRiskPanel';
import { AcuRespiratoryRiskPanel } from '@/components/acuvital/panels/AcuRespiratoryRiskPanel';
import { AcuCircadianPanel } from '@/components/acuvital/panels/AcuCircadianPanel';
import { AcuVitalCircadianLayout } from '@/components/acuvital/circadian/AcuVitalCircadianLayout';
import { AcuVitalBPSpikeAlert } from '@/components/acuvital/panels/AcuVitalBPSpikeAlert';
import { PhysiologicalIntelligencePanel } from '@/components/acuvital/panels/PhysiologicalIntelligencePanel';
import { usePhysiologicalIntelligence } from '@/hooks/acuvital/usePhysiologicalIntelligence';
import { HypertensiveCrisisAlert } from '@/components/biomarkers/HypertensiveCrisisAlert';
import { useAcuVitalVitals } from '@/hooks/acuvital/useAcuVitalScanResults';
import { SimpleScanInterface, ScanMode } from '@/components/biomarkers/scan/SimpleScanInterface';
import { SpectraSensePanelNavigator } from '@/components/acuvital/spectrasense/SpectraSensePanelNavigator';
import { ScanModeToggle } from '@/components/acuvital/ui/ScanModeToggle';
import { PreScanBiometricDialog } from '@/components/acuvital/scan/PreScanBiometricDialog';
import { CalibrationGuidanceSection } from '@/components/acuvital/calibration/CalibrationGuidanceSection';
import { CalibrationStatusOverview } from '@/components/acuvital/calibration/CalibrationStatusOverview';
import { UnifiedAnchorsTable } from '@/components/acuvital/calibration/UnifiedAnchorsTable';
import { ClinicalCalibrationForm } from '@/components/acuvital/calibration/ClinicalCalibrationForm';
import { FitzpatrickTypeSelector } from '@/components/acuvital/calibration/FitzpatrickTypeSelector';
import { DeviceCalibrationReadOnly } from '@/components/acuvital/calibration/DeviceCalibrationReadOnly';
import { PassiveLearningReadOnly } from '@/components/acuvital/calibration/PassiveLearningReadOnly';
import { useUnifiedAnchors } from '@/hooks/acuvital/useUnifiedAnchors';
import { useScanBiometricVerification } from '@/hooks/useScanBiometricVerification';
import { useBiometricAuth } from '@/hooks/useBiometricAuth';
import { createInitialCalibrationState } from '@/services/acuvital/populationBaselineFallback';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Video, Activity, ShieldCheck, Settings2, Beaker, Palette, Database, RefreshCw } from 'lucide-react';
import { useCOAGovernanceGate } from '@/hooks/useCOAGovernanceGate';
import { PhysiologicalInsightsTile } from '@/components/acuvital/governance/PhysiologicalInsightsTile';
import { PeriodSelectionGate } from '@/components/acuvital/governance/PeriodSelectionGate';
import { GovernedInsightsView } from '@/components/acuvital/governance/GovernedInsightsView';
import { DateRangeContextView } from '@/components/acuvital/governance/DateRangeContextView';
import { OrchestrationView } from '@/components/acuvital/orchestrator/OrchestrationView';
const ConsentDashboard = React.lazy(() => import('@/components/consent/ConsentDashboard').then(m => ({ default: m.ConsentDashboard })));
const CPHIPatientDashboard = React.lazy(() => import('@/components/cphi/CPHIPatientDashboard'));
import { RhythmStatusCard } from '@/components/acurhythm/RhythmStatusCard';
import { AfibRiskCard } from '@/components/acurhythm/AfibRiskCard';
import { generateResultFromScanData } from '@/services/acurhythm/acuRhythmConfidenceEngine';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
function AcuVitalOneContent() {
  const { user } = useAuth();
  const { hasRole, loading: permissionsLoading } = useSecurePermissions(user?.id);
  const isPatient = hasRole('patient');
  const { 
    selectedTile, 
    setSelectedTile,
    isSuperUser,
    setIsSuperUser 
  } = useAcuVital();

  // Scan mode state
  const [scanMode, setScanMode] = useState<ScanMode>('calibrated');
  
  // COA Governance Gate
  const coaGate = useCOAGovernanceGate();
  const [periodConfirmed, setPeriodConfirmed] = useState(false);
  // Calibration sub-tab state
  const [calibrationTab, setCalibrationTab] = useState<'overview' | 'clinical' | 'fitzpatrick' | 'device' | 'passive'>('overview');
  
  // Biometric verification for scan
  const { getBiometricTypeName } = useBiometricAuth();
  const {
    state: biometricState,
    requestVerification,
    verifyBiometric,
    skipVerification,
    closeDialog,
    resetVerification,
  } = useScanBiometricVerification(user?.id);
  
  // Track verification failure for UI feedback
  const [verificationFailed, setVerificationFailed] = useState(false);
  
  // Get unified anchors to determine if user has calibration data
  const { anchors, isLoading: anchorsLoading, reconcile, isReconciling, getAnchor } = useUnifiedAnchors();
  const hasCalibrationData = anchors.length > 0;
  
  // Get live vitals for BP spike detection
  const liveVitals = useAcuVitalVitals();
  
  // Create initial calibration state for progress tracking
  const calibrationState = createInitialCalibrationState();

  // Super user check - restricted to specific developer email OR super_user role
  useEffect(() => {
    const allowedSuperUserEmail = 'asubramanian@forecura.ai'.toLowerCase().trim();
    const currentUserEmail = user?.email?.toLowerCase().trim();
    
    // Allow super user access via email match OR role-based check
    const isSuperUserByEmail = user && currentUserEmail === allowedSuperUserEmail;
    const isSuperUserByRole = hasRole('super_user');
    
    if (isSuperUserByEmail || isSuperUserByRole) {
      setIsSuperUser(true);
    } else {
      setIsSuperUser(false);
    }
  }, [user, setIsSuperUser, hasRole, permissionsLoading]);
  
  // Handle calibration saved - refresh anchors
  const handleCalibrationSaved = () => {
    reconcile();
  };

  const handleScanComplete = (results: any) => {
    console.log('🎯 AcuVital One scan completed:', results);
    console.log('📊 Scan Mode:', results.scanMode);
    // Reset verification after scan completes (for next scan)
    resetVerification();
  };
  
  // Handle biometric verification attempt
  const handleVerifyBiometric = async (): Promise<boolean> => {
    setVerificationFailed(false);
    const success = await verifyBiometric();
    if (!success) {
      setVerificationFailed(true);
    }
    return success;
  };
  
  // Handle starting scan - check if verification is needed
  const handleStartScan = () => {
    if (biometricState.biometricAvailable && 
        biometricState.shouldAskForVerification && 
        !biometricState.isVerified) {
      requestVerification();
    }
  };

  const renderTileContent = () => {
    switch (selectedTile) {
      case 'insights': {
        // Before any scan/validation, show data freely. COA gates post-scan.
        const effectiveDecision = coaGate.hasValidated
          ? coaGate.decision
          : { ...coaGate.decision, status: 'APPROVED' as const, explanation: 'Awaiting first scan validation.' };
        const effectiveCanView = coaGate.hasValidated ? coaGate.canViewData : true;
        const effectiveCanExport = coaGate.hasValidated ? coaGate.canExportData : false;

        return (
          <PeriodSelectionGate
            onPeriodSelected={(selection) => {
              coaGate.setPeriodSelection(selection);
              setPeriodConfirmed(true);
            }}
            isValidating={coaGate.isValidating}
            periodConfirmed={periodConfirmed}
          >
            <GovernedInsightsView
              decision={effectiveDecision}
              canViewData={effectiveCanView}
              canExportData={effectiveCanExport}
            />
            <DateRangeContextView periodSelection={coaGate.periodSelection} />
          </PeriodSelectionGate>
        );
      }
      
      case 'orchestrator':
        return <OrchestrationView userId={user?.id} />;
      
      case 'calibration':
        return (
          <div className="space-y-6">
            {/* Header with Sync */}
            <Card className="border-united-gold/30 bg-united-blue-muted/20">
              <CardHeader className="pb-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Settings2 className="h-8 w-8 text-united-gold" />
                    <div>
                      <CardTitle className="text-xl text-united-navy">
                        Calibration Center
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Setup calibration for personalized health estimates
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Badge variant="outline" className="flex items-center gap-1 border-united-gold text-united-navy">
                      <Database className="h-3 w-3" />
                      {anchors.length} Anchors
                    </Badge>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => reconcile()}
                      disabled={isReconciling}
                      className="gap-1 border-united-gold text-united-navy hover:bg-united-gold/10"
                    >
                      <RefreshCw className={`h-3 w-3 ${isReconciling ? 'animate-spin' : ''}`} />
                      Sync
                    </Button>
                  </div>
                </div>
              </CardHeader>
            </Card>

            {/* Guidance Section (first before any calibration) */}
            <CalibrationGuidanceSection hasAnchors={hasCalibrationData} />

            {/* Calibration Sub-Navigation */}
            <div className="grid grid-cols-5 gap-2">
              {[
                { value: 'overview', icon: Activity, label: 'Status' },
                { value: 'clinical', icon: Beaker, label: 'Clinical' },
                { value: 'fitzpatrick', icon: Palette, label: 'Skin Type' },
                { value: 'device', icon: Settings2, label: 'Device' },
                { value: 'passive', icon: Activity, label: 'Learning' },
              ].map((tab) => {
                const Icon = tab.icon;
                const isSelected = calibrationTab === tab.value;
                return (
                  <button
                    key={tab.value}
                    onClick={() => setCalibrationTab(tab.value as typeof calibrationTab)}
                    className={`flex flex-col items-center justify-center gap-1 px-2 py-2.5 rounded-lg text-xs font-medium transition-all min-h-[56px] border-2 ${
                      isSelected
                        ? 'bg-united-navy text-white border-united-gold shadow-lg'
                        : 'bg-white text-united-navy border-united-blue-light/30 hover:border-united-gold hover:shadow-md'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${isSelected ? 'text-united-gold' : 'text-united-gold'}`} />
                    <span className="text-[10px] sm:text-xs">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Calibration Tab Content */}
            {calibrationTab === 'overview' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <CalibrationStatusOverview />
                <UnifiedAnchorsTable onAddCalibration={() => setCalibrationTab('clinical')} />
              </div>
            )}
            {calibrationTab === 'clinical' && (
              <ClinicalCalibrationForm onSaved={handleCalibrationSaved} />
            )}
            {calibrationTab === 'fitzpatrick' && (
              <FitzpatrickTypeSelector onSaved={handleCalibrationSaved} />
            )}
            {calibrationTab === 'device' && (
              <DeviceCalibrationReadOnly />
            )}
            {calibrationTab === 'passive' && (
              <PassiveLearningReadOnly />
            )}
          </div>
        );
      
      case 'ebra':
        return (
          <div className="space-y-6">
            <AcuEBRAPanel />
            <EBRAComplementaryTiles />
          </div>
        );
      
      case 'overview':
        // Get BP values for alerts
        const overviewSystolic = liveVitals?.bloodPressure?.systolic?.valueRange 
          ? (liveVitals.bloodPressure.systolic.valueRange.min + liveVitals.bloodPressure.systolic.valueRange.max) / 2 
          : 0;
        const overviewDiastolic = liveVitals?.bloodPressure?.diastolic?.valueRange 
          ? (liveVitals.bloodPressure.diastolic.valueRange.min + liveVitals.bloodPressure.diastolic.valueRange.max) / 2 
          : 0;
        const overviewSysAnchor = getAnchor('blood_pressure_systolic')?.anchorValue;
        const overviewDiaAnchor = getAnchor('blood_pressure_diastolic')?.anchorValue;
        
        // Get HR value from RiskBandEstimate (midpoint of range)
        const hrEstimate = liveVitals?.heartRate;
        const currentHR = hrEstimate ? (hrEstimate.valueRange.min + hrEstimate.valueRange.max) / 2 : 0;
        const currentSQI = liveVitals?.heartRate?.confidence || 0.5;
        
        return (
          <div className="space-y-6">
            {/* Hypertensive Crisis Alert (extreme BP) */}
            {overviewSystolic > 0 && overviewDiastolic > 0 && (
              <HypertensiveCrisisAlert systolic={overviewSystolic} diastolic={overviewDiastolic} />
            )}
            
            {/* BP Spike Alert (for medicated patients) */}
            <AcuVitalBPSpikeAlert
              systolic={overviewSystolic}
              diastolic={overviewDiastolic}
              sysAnchor={overviewSysAnchor}
              diaAnchor={overviewDiaAnchor}
              isCalibrated={!!overviewSysAnchor}
            />
            
            <AcuVitalsPanel />
            
            {/* Physiological Intelligence Panel - 9 Layer Display */}
            {overviewSystolic > 0 && (
              <PhysiologicalIntelligencePanelWrapper
                sbp={overviewSystolic}
                dbp={overviewDiastolic}
                hr={currentHR}
                sqi={currentSQI}
                sysAnchor={overviewSysAnchor}
                diaAnchor={overviewDiaAnchor}
                showDetailedView={isSuperUser}
              />
            )}
            
            <VitalsTrendsPanel />
            <AcuMetabolicPanel />
            <MetabolicTrendsPanel />
            <AcuElectrolytePanel />
            <AcuRenalPanel />
            <AcuNeuroRiskPanel />
            <AcuRespiratoryRiskPanel />
            <AcuCircadianPanel />
            <AcuCompositePanel />
          </div>
        );
      
      case 'spectrasense':
        // Determine if we need to show verification prompt
        const needsVerification = biometricState.biometricAvailable && 
                                  biometricState.shouldAskForVerification && 
                                  !biometricState.isVerified;
        
        return (
          <div className="space-y-6">
            <Card className="border-united-gold/30">
              <CardHeader>
                <CardTitle className="text-united-navy flex items-center gap-2">
                  <Video className="h-5 w-5 text-united-gold" />
                  SpectraSense Scan
                </CardTitle>
                <CardDescription>
                  Start a new scan to capture vital signals from facial video
                </CardDescription>
                
                {/* Verification Status Badge */}
                {biometricState.biometricAvailable && (
                  <div className="flex items-center gap-2 mt-2">
                    <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                      biometricState.isVerified 
                        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' 
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                    }`}>
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {biometricState.isVerified ? 'Identity Verified' : 'Verification Recommended'}
                    </div>
                  </div>
                )}
                
                {/* Scan Mode Toggle */}
                <ScanModeToggle
                  mode={scanMode}
                  onModeChange={setScanMode}
                  hasCalibrationData={hasCalibrationData}
                  calibrationState={calibrationState}
                  className="mt-4 border-united-gold/30 bg-white dark:bg-card"
                />
              </CardHeader>
              <CardContent>
                {/* Verification Prompt for Biometric Users */}
                {needsVerification && (
                  <div className="mb-4 p-4 bg-united-gold/10 border border-united-gold/30 rounded-lg">
                    <div className="flex items-start gap-3">
                      <ShieldCheck className="h-5 w-5 text-united-gold mt-0.5" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-united-navy">
                          Verify Your Identity
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          For accurate scan results linked to your health profile, 
                          verify using {getBiometricTypeName()} before scanning.
                        </p>
                        <Button
                          onClick={requestVerification}
                          size="sm"
                          className="mt-3 bg-united-gold hover:bg-united-gold/90 text-united-navy"
                        >
                          <ShieldCheck className="h-4 w-4 mr-1.5" />
                          Verify Now
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
                
                <SimpleScanInterface 
                  userId={user?.id} 
                  onScanComplete={handleScanComplete}
                  hideCalibration={true}
                  scanMode={scanMode}
                  isAcuVitalOne={true}
                />
              </CardContent>
            </Card>
            
            {/* Result Panels - Always visible after scan interface */}
            {/* BP Alerts for SpectraSense view */}
            {(() => {
              const scanSystolic = liveVitals?.bloodPressure?.systolic?.valueRange 
                ? (liveVitals.bloodPressure.systolic.valueRange.min + liveVitals.bloodPressure.systolic.valueRange.max) / 2 
                : 0;
              const scanDiastolic = liveVitals?.bloodPressure?.diastolic?.valueRange 
                ? (liveVitals.bloodPressure.diastolic.valueRange.min + liveVitals.bloodPressure.diastolic.valueRange.max) / 2 
                : 0;
              const scanSysAnchor = getAnchor('blood_pressure_systolic')?.anchorValue;
              const scanDiaAnchor = getAnchor('blood_pressure_diastolic')?.anchorValue;
              
              return (
                <>
                  {scanSystolic > 0 && scanDiastolic > 0 && (
                    <HypertensiveCrisisAlert systolic={scanSystolic} diastolic={scanDiastolic} />
                  )}
                  <AcuVitalBPSpikeAlert
                    systolic={scanSystolic}
                    diastolic={scanDiastolic}
                    sysAnchor={scanSysAnchor}
                    diaAnchor={scanDiaAnchor}
                    isCalibrated={!!scanSysAnchor}
                  />
                </>
              );
            })()}
            
            {isPatient ? (
              <PatientSpectraSenseResults liveVitals={liveVitals} />
            ) : (
              <>
                <AcuVitalsPanel />
                <VitalsTrendsPanel />
                <AcuMetabolicPanel />
                <MetabolicTrendsPanel />
                <AcuElectrolytePanel />
                
                <AcuRenalPanel />
                <AcuNeuroRiskPanel />
                <AcuRespiratoryRiskPanel />
                <AcuCircadianPanel />
                <AcuCompositePanel />
                
                {/* Senior Care Panels - available when embedded in Senior Care Hub */}
                <SpectraSensePanelNavigator />
              </>
            )}
          </div>
        );
      
      case 'signal':
        return <AcuVitalSignalTiles />;
      
      case 'circadian':
        return <AcuVitalCircadianLayout userId={user?.id} />;
      
      case 'consent':
        return (
          <React.Suspense fallback={<div className="flex justify-center py-12 text-muted-foreground">Loading...</div>}>
            <ConsentDashboard />
          </React.Suspense>
        );
      
      default:
        return (
          <Card className="border-muted">
            <CardContent className="py-12 text-center">
              <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">
                Select a tile above to view content
              </p>
            </CardContent>
          </Card>
        );
    }
  };

  return (
    <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-6">
      {/* Header */}
      <AcuVitalHeader />
      
      {/* Primary Tile Navigator */}
      <AcuVitalTileNavigator 
        selectedTile={selectedTile} 
        onTileSelect={(tile) => {
          setSelectedTile(tile);
          if (tile !== 'insights') setPeriodConfirmed(false);
        }}
        userEmail={user?.email}
        isPatient={isPatient}
      />
      
      {/* Tile Content */}
      {renderTileContent()}
      
      {/* Super User Section */}
      {isSuperUser && (
        <div className="pt-6 border-t border-muted">
          <AcuVitalSuperUserTiles />
        </div>
      )}
      
      {/* Biometric Verification Dialog */}
      <PreScanBiometricDialog
        open={biometricState.showDialog}
        onOpenChange={(open) => !open && closeDialog()}
        onVerify={handleVerifyBiometric}
        onSkip={skipVerification}
        isVerifying={biometricState.isVerifying}
        biometricAvailable={biometricState.biometricAvailable}
        biometricTypeName={getBiometricTypeName()}
        verificationFailed={verificationFailed}
      />
    </div>
  );
}

export function AcuVitalOnePage() {
  return (
    <AcuVitalProvider>
      <AcuVitalOneContent />
    </AcuVitalProvider>
  );
}

// ============================================================================
// PHYSIOLOGICAL INTELLIGENCE WRAPPER
// ============================================================================

interface PhysiologicalIntelligencePanelWrapperProps {
  sbp: number;
  dbp: number;
  hr: number;
  sqi: number;
  sysAnchor?: number;
  diaAnchor?: number;
  showDetailedView?: boolean;
}

function PhysiologicalIntelligencePanelWrapper({
  sbp,
  dbp,
  hr,
  sqi,
  sysAnchor,
  diaAnchor,
  showDetailedView = false,
}: PhysiologicalIntelligencePanelWrapperProps) {
  const { analyze, analysis } = usePhysiologicalIntelligence();
  
  // Analyze when values change
  React.useEffect(() => {
    if (sbp > 0 && dbp > 0) {
      analyze(sbp, dbp, hr, sqi, sysAnchor, diaAnchor);
    }
  }, [sbp, dbp, hr, sqi, sysAnchor, diaAnchor, analyze]);
  
  return (
    <PhysiologicalIntelligencePanel 
      intelligence={analysis} 
      showDetailedView={showDetailedView}
    />
  );
}

// ============================================================================
// PATIENT SPECTRASENSE RESULTS — Collapsible sections for patient role
// ============================================================================

function CollapsibleSection({ title, defaultOpen = true, children }: { title: string; defaultOpen?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger className="flex items-center justify-between w-full px-4 py-3 bg-united-navy/5 dark:bg-united-navy/20 rounded-lg hover:bg-united-navy/10 transition-colors">
        <span className="text-sm font-semibold text-united-navy dark:text-white">{title}</span>
        {open ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
      </CollapsibleTrigger>
      <CollapsibleContent className="pt-3 space-y-4">
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}

function PatientSpectraSenseResults({ liveVitals }: { liveVitals: ReturnType<typeof useAcuVitalVitals> }) {
  // Derive AcuRhythm data from scan vitals
  const rhythmResult = useMemo(() => {
    const hr = liveVitals?.heartRate
      ? (liveVitals.heartRate.valueRange.min + liveVitals.heartRate.valueRange.max) / 2
      : null;
    const hrv = liveVitals?.hrv
      ? (liveVitals.hrv.valueRange.min + liveVitals.hrv.valueRange.max) / 2
      : null;
    const spo2 = liveVitals?.spo2Proxy
      ? (liveVitals.spo2Proxy.valueRange.min + liveVitals.spo2Proxy.valueRange.max) / 2
      : null;
    const sqi = liveVitals?.heartRate?.confidence ?? 0.5;

    if (hr === null && hrv === null) return null;
    return generateResultFromScanData({ heartRate: hr, hrv, spo2 }, sqi);
  }, [liveVitals]);

  return (
    <div className="space-y-4">
      <CollapsibleSection title="Latest Vital Signs" defaultOpen={true}>
        <AcuVitalsPanel />
        <VitalsTrendsPanel />
      </CollapsibleSection>

      <CollapsibleSection title="Metabolic Biomarkers" defaultOpen={true}>
        <AcuMetabolicPanel />
        <MetabolicTrendsPanel />
      </CollapsibleSection>

      <CollapsibleSection title="Circadian" defaultOpen={true}>
        <AcuCircadianPanel />
      </CollapsibleSection>

      <CollapsibleSection title="Risk Assessment" defaultOpen={true}>
        <AcuEBRAPanel />
      </CollapsibleSection>

      <CollapsibleSection title="Cardiac Rhythm" defaultOpen={true}>
        {rhythmResult ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <RhythmStatusCard
              rhythmState={rhythmResult.rhythmState}
              signalQuality={rhythmResult.signalQuality}
              variabilityScore={rhythmResult.variabilityScore}
              timestamp={rhythmResult.timestamp}
            />
            <AfibRiskCard
              score={rhythmResult.afibRiskScore}
              level={rhythmResult.afibRiskLevel}
            />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-4">
            Complete a scan to view cardiac rhythm analysis
          </p>
        )}
      </CollapsibleSection>

      <CollapsibleSection title="Preventive Health Score" defaultOpen={true}>
        <React.Suspense fallback={<div className="flex justify-center py-8 text-muted-foreground">Loading CPHI...</div>}>
          <CPHIPatientDashboard />
        </React.Suspense>
      </CollapsibleSection>
    </div>
  );
}

export default AcuVitalOnePage;
