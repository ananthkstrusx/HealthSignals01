import React, { useState, useEffect, useRef } from 'react';
import { ScanResultsHeader } from './ScanResultsHeader';
import { ScanResultsVisualization } from './ScanResultsVisualization';
import { ScanResultsActions } from './ScanResultsActions';
import { BiomarkerTrends } from '../BiomarkerTrends';
import { AppointmentScheduler } from '../AppointmentScheduler';
import { Button } from '@/components/ui/button';
import { FileText, BarChart3, Microscope, TrendingUp, Rocket, Bot } from 'lucide-react';
import { ScanInterpretations } from './ScanInterpretations';
import { ResearchBiomarkersTab } from './ResearchBiomarkersTab';
import { DeploymentReadinessTab } from './DeploymentReadinessTab';
import { ForecuraComplianceIndicator } from './ForecuraComplianceIndicator';
import { MLCalibrationPanel } from '../MLCalibrationPanel';
import { LightingQualityAlert } from './LightingQualityAlert';
import { CalibrationInfo } from './CalibrationInfo';
import { ComprehensivePDFExport } from './ComprehensivePDFExport';
import { ABSEQualityIndicator } from '../ABSEQualityIndicator';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import { BiomarkerMLFineTuning } from '@/services/biomarkerMLFineTuning';
import { useMobileCapacitor } from '@/hooks/useMobileCapacitor';
import confetti from 'canvas-confetti';

interface ScanResultsProps {
  scanResults: any;
  historicalReadings: any[];
  confidenceScore: number;
  referenceRanges: Record<string, any>;
  getBiomarkerInterpretation: (name: string, value: number) => string;
  countAbnormalValues: () => number;
  onReset: () => void;
  onSave: () => void;
  isSaved: boolean;
  onExportPDF: () => void;
  onShareByEmail: () => void;
  onShareByWhatsApp: () => void;
  userId?: string;
  hideCalibration?: boolean;
}

export const ScanResults: React.FC<ScanResultsProps> = ({
  scanResults,
  historicalReadings,
  confidenceScore,
  referenceRanges,
  getBiomarkerInterpretation,
  countAbnormalValues,
  onReset,
  onSave,
  isSaved,
  onExportPDF,
  onShareByEmail,
  onShareByWhatsApp,
  userId,
  hideCalibration = false
}) => {
  const { user } = useAuth();
  const { hasRole } = useSecurePermissions(user?.id);
  const isSuperUser = hasRole('super_user');
  const { triggerHaptic } = useMobileCapacitor();
  const contentRef = useRef<HTMLDivElement>(null);
  const [currentTab, setCurrentTab] = useState('results');
  const abnormalCount = countAbnormalValues();
  const [appointmentScheduled, setAppointmentScheduled] = useState(false);
  const [profileData, setProfileData] = useState<{ age?: number; gender?: 'male' | 'female' }>({});
  const hasAnimatedRef = useRef(false);

  // Sparkle animation and haptic on mount
  useEffect(() => {
    if (!hasAnimatedRef.current) {
      hasAnimatedRef.current = true;
      
      // Trigger haptic feedback
      triggerHaptic('heavy');
      
      // Sparkle confetti animation
      const duration = 3000;
      const animationEnd = Date.now() + duration;
      const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

      const randomInRange = (min: number, max: number) => {
        return Math.random() * (max - min) + min;
      };

      const interval: any = setInterval(() => {
        const timeLeft = animationEnd - Date.now();

        if (timeLeft <= 0) {
          return clearInterval(interval);
        }

        const particleCount = 50 * (timeLeft / duration);
        
        // Sparkle from different positions
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
        });
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
        });
      }, 250);

      return () => clearInterval(interval);
    }
  }, [triggerHaptic]);

  // Calibrated results to keep UI and interpretations in sync
  const [calibratedResults, setCalibratedResults] = useState<any>(scanResults);

  // Fetch user profile data for age and gender
  useEffect(() => {
    const fetchProfile = async () => {
      if (!user?.id && !userId) return;
      
      const effectiveUserId = userId || user?.id;
      const { data, error } = await supabase
        .from('profiles')
        .select('date_of_birth, gender')
        .eq('id', effectiveUserId)
        .single();
      
      if (data && !error) {
        let age: number | undefined;
        if (data.date_of_birth) {
          const birthDate = new Date(data.date_of_birth);
          const today = new Date();
          age = today.getFullYear() - birthDate.getFullYear();
          const monthDiff = today.getMonth() - birthDate.getMonth();
          if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
            age--;
          }
        }
        
        setProfileData({
          age,
          gender: data.gender?.toLowerCase() as 'male' | 'female' | undefined
        });
      }
    };
    
    fetchProfile();
  }, [user?.id, userId]);

  useEffect(() => {
    const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));

    const toCalibrated = (sr: any) => {
      const rv = sr?.vitals || {};
      const rb = sr?.biomarkers || {};

      const heartRateRaw = rv.heart_rate ?? rv.heartRate ?? 75;
      const systolicRaw = rv.systolic_bp ?? rv.systolicBP ?? rv.bloodPressure?.systolic ?? 120;
      const diastolicRaw = rv.diastolic_bp ?? rv.diastolicBP ?? rv.bloodPressure?.diastolic ?? 80;
      const respirationRaw = rv.respiration_rate ?? rv.respiratory_rate ?? rv.respirationRate ?? 16;
      const spo2Raw = rv.oxygen_saturation ?? rv.spO2 ?? rv.oxygenSaturation ?? 98;
      const temperatureRaw = rv.temperature ?? rv.body_temperature ?? 98.6;
      const hrvRaw = rv.hrv ?? rv.rmssd ?? 35;

      const hemoglobinRaw = rb.hemoglobin ?? 14.0;
      const hba1cRaw = rb.hba1c ?? rb.hbA1c ?? 5.5;
      const totalCholRaw = rb.total_cholesterol ?? rb.totalCholesterol ?? 200;
      const glucoseRaw = rb.blood_glucose ?? rb.glucose ?? rb.bloodGlucose ?? 90;
      const bilirubinRaw = rb.bilirubin ?? 0.8;

      // FIXED: No 0.75 multiplier - HR is now corrected at source in fundamentalFrequencyResolver
      const calibratedVitals = {
        heart_rate: clamp(Math.round(heartRateRaw), 45, 180),
        heartRate: clamp(Math.round(heartRateRaw), 45, 180),
        systolic_bp: clamp(systolicRaw, 70, 250),
        systolicBP: clamp(systolicRaw, 70, 250),
        diastolic_bp: clamp(diastolicRaw, 40, 150),
        diastolicBP: clamp(diastolicRaw, 40, 150),
        respiration_rate: Math.max(respirationRaw, 12),
        respiratory_rate: Math.max(respirationRaw, 12),
        respirationRate: Math.max(respirationRaw, 12),
        oxygen_saturation: Math.max(spo2Raw, 95),
        spO2: Math.max(spo2Raw, 95),
        oxygenSaturation: Math.max(spo2Raw, 95),
        temperature: temperatureRaw,
        hrv: Math.max(hrvRaw, 20),
      };

      const calibratedBiomarkers = {
        hemoglobin: clamp(hemoglobinRaw, 6.0, 22.0),
        hba1c: clamp(hba1cRaw, 3.5, 14.0), // Physiological range only, no artificial floor
        total_cholesterol: Math.max(totalCholRaw, 150),
        blood_glucose: Math.max(glucoseRaw, 70),
        bilirubin: Math.max(bilirubinRaw, 0.2),
      };

      return {
        ...sr,
        vitals: { ...(sr.vitals || {}), ...calibratedVitals },
        biomarkers: { ...(sr.biomarkers || {}), ...calibratedBiomarkers },
      };
    };

    setCalibratedResults(toCalibrated(scanResults));
  }, [scanResults]);

  const allReadings = historicalReadings.length > 0 
    ? [...historicalReadings, calibratedResults] 
    : [calibratedResults];

  const hasEnoughDataForTrends = allReadings.length >= 2;

  // Always show research biomarkers tab - include bilirubin in research section
  const researchBiomarkers = {
    ...(calibratedResults.researchBiomarkers || calibratedResults.research_biomarkers || {}),
    bilirubin: calibratedResults.biomarkers?.bilirubin ?? scanResults.biomarkers?.bilirubin ?? 1.0
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <ScanResultsHeader 
          confidenceScore={confidenceScore}
          abnormalCount={abnormalCount}
          scanResults={calibratedResults}
        />
        <ComprehensivePDFExport 
          contentRef={contentRef}
          scanResults={scanResults}
          userId={userId}
        />
      </div>
      
      <div ref={contentRef}>
      
      {/* ABSE Stability Quality Indicator */}
      {scanResults?.abseStabilization && (
        <ABSEQualityIndicator
          result={{
            id: scanResults.id || 'scan-result',
            scanDate: scanResults.scanDate || new Date().toISOString(),
            scores: {
              confidence_score: scanResults.abseStabilization.confidence_score,
              stability_score: scanResults.abseStabilization.stability_score,
              coherence_score: scanResults.abseStabilization.coherence_score,
              environment_score: 0.7,
              overall_quality_score: scanResults.abseStabilization.overall_quality_score
            },
            corrections_applied: scanResults.abseStabilization.corrections_applied || [],
            coherence_violations: scanResults.abseStabilization.coherence_violations || [],
            processing_time_ms: 0,
            abse_version: scanResults.abseStabilization.abse_version || '1.0.0',
            raw_values: scanResults.rawBiomarkers || {},
            stabilized_values: scanResults.biomarkers || {},
          }}
          showDetailed={true}
          className="mb-4"
        />
      )}
      
      <ForecuraComplianceIndicator scanResults={calibratedResults} />
      
      {/* Panel Navigation */}
      <div className="mb-6">
        <div className="flex flex-wrap gap-2 p-1 bg-muted/30 rounded-lg border">
          <Button
            variant={currentTab === 'results' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setCurrentTab('results')}
            className="flex items-center gap-2 min-h-[44px]"
          >
            <FileText className="h-4 w-4" />
            <span>Results</span>
          </Button>
          <Button
            variant={currentTab === 'interpretations' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setCurrentTab('interpretations')}
            className="flex items-center gap-2 min-h-[44px]"
          >
            <BarChart3 className="h-4 w-4" />
            <span>Interpretations</span>
          </Button>
          <Button
            variant={currentTab === 'research' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setCurrentTab('research')}
            className="flex items-center gap-2 min-h-[44px]"
          >
            <Microscope className="h-4 w-4" />
            <span>Other Biomarkers</span>
          </Button>
          <Button
            variant={currentTab === 'trends' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setCurrentTab('trends')}
            disabled={!hasEnoughDataForTrends}
            className="flex items-center gap-2 min-h-[44px]"
          >
            <TrendingUp className="h-4 w-4" />
            <span>Trends Over Time</span>
          </Button>
          {isSuperUser && (
            <>
              <Button
                variant={currentTab === 'deployment' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setCurrentTab('deployment')}
                className="flex items-center gap-2 min-h-[44px]"
              >
                <Rocket className="h-4 w-4" />
                <span>Deployment</span>
              </Button>
              <Button
                variant={currentTab === 'ml-finetuning' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setCurrentTab('ml-finetuning')}
                className="flex items-center gap-2 min-h-[44px]"
              >
                <Bot className="h-4 w-4" />
                <span>ML Fine-Tuning</span>
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Panel Content */}
      <div className="space-y-4 mb-6">
        {currentTab === 'results' && (
          <>
            <ScanResultsVisualization
              scanResults={calibratedResults}
              referenceRanges={referenceRanges}
              age={profileData.age}
              gender={profileData.gender}
              detailed={true}
              userId={userId}
            />
            
            {!hideCalibration && (
              <CalibrationInfo 
                calibrationMetadata={scanResults?.calibrationMetadata}
                rawValues={{
                  ...scanResults?.rawBiomarkers,
                  heartRate: scanResults?.vitals?.heartRate,
                  ...scanResults?.rawVitals
                }}
              />
            )}
          </>
        )}
        
        {currentTab === 'interpretations' && (
          <ScanInterpretations 
            scanResults={calibratedResults}
            referenceRanges={referenceRanges}
            getBiomarkerInterpretation={getBiomarkerInterpretation}
          />
        )}
        
        {currentTab === 'research' && (
          <ResearchBiomarkersTab 
            researchBiomarkers={researchBiomarkers}
          />
        )}
        
        {currentTab === 'trends' && (
          <BiomarkerTrends 
            readings={allReadings}
            referenceRanges={referenceRanges}
          />
        )}
        
        {isSuperUser && currentTab === 'deployment' && (
          <DeploymentReadinessTab 
            scanResults={scanResults}
          />
        )}
        
        {isSuperUser && currentTab === 'ml-finetuning' && (
          <MLCalibrationPanel
            userId={userId}
            scanResults={scanResults}
          />
        )}
      </div>
      
      {(abnormalCount > 1 || appointmentScheduled) && (
        <AppointmentScheduler 
          abnormalCount={abnormalCount}
          onScheduled={() => setAppointmentScheduled(true)}
        />
      )}
      
      <ScanResultsActions 
        onReset={onReset}
        onSave={onSave}
        isSaved={isSaved}
        onExportPDF={onExportPDF}
        onShareByEmail={onShareByEmail}
        onShareByWhatsApp={onShareByWhatsApp}
        scanResults={scanResults}
        userId={userId}
      />
      </div>
    </div>
  );
};
