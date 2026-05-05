import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useProfile } from '@/contexts/ProfileContext';
import { useConsentGate } from '@/hooks/useConsentGate';
import { loadUnifiedCalibration } from '@/services/vitalfusion/calibration/unifiedCalibrationLoader';
import { ConsentStep } from '@/components/healthlens/steps/ConsentStep';
import { ProfileStep } from '@/components/healthlens/steps/ProfileStep';
import { CalibrationStep } from '@/components/healthlens/steps/CalibrationStep';
import { ScanStep } from '@/components/healthlens/steps/ScanStep';
import { HealthLensResultsDashboard } from '@/components/healthlens/HealthLensResultsDashboard';
import { HealthLensGuidanceBanner } from '@/components/healthlens/HealthLensGuidanceBanner';
import { VoiceIntensityControl } from '@/components/acuvital/ui/VoiceIntensityControl';
import { useHealthLensVoice } from '@/hooks/useHealthLensVoice';
import { SeniorMainTiles, type SeniorTileId } from './SeniorMainTiles';
import { SeniorOthersPanel } from './SeniorOthersPanel';
import { SeniorEmergencyButton } from './SeniorEmergencyButton';
import { HeartPulse } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

type FlowStep = 'consent' | 'profile' | 'calibration' | 'scan';
type ViewMode = 'setup' | 'dashboard' | 'spectrasense' | 'history' | 'others';

const SETUP_STEPS: FlowStep[] = ['consent', 'profile', 'calibration', 'scan'];
const STEP_LABELS: Record<FlowStep, string> = {
  consent: 'Consent',
  profile: 'Profile',
  calibration: 'Calibration',
  scan: 'Scan',
};

export default function HealthLensSeniorLayout() {
  const { user } = useAuth();
  const { profileData, isLoading: profileLoading } = useProfile();
  const { hasAccess: hasConsent, loading: consentLoading } = useConsentGate(user?.id, 'healthlens');
  const [isCalibrated, setIsCalibrated] = useState(false);
  const [calibrationLoading, setCalibrationLoading] = useState(true);
  const [calibrationAgeDays, setCalibrationAgeDays] = useState<number | null>(null);
  const [consentGranted, setConsentGranted] = useState(false);
  const [profileComplete, setProfileComplete] = useState(false);
  const [view, setView] = useState<ViewMode>('setup');
  const [setupStep, setSetupStep] = useState<FlowStep>('consent');

  const voice = useHealthLensVoice();

  // Check calibration status + age
  useEffect(() => {
    async function checkCalibration() {
      if (!user?.id) return;
      try {
        const cal = await loadUnifiedCalibration(user.id);
        setIsCalibrated(cal.isCalibrated);
        if (cal.anchors.length > 0) {
          const mostRecent = cal.anchors.reduce((latest, a) =>
            new Date(a.sourceDate) > new Date(latest.sourceDate) ? a : latest
          );
          const ageDays = Math.floor((Date.now() - new Date(mostRecent.sourceDate).getTime()) / (1000 * 60 * 60 * 24));
          setCalibrationAgeDays(ageDays);
        }
      } catch {
        setIsCalibrated(false);
      } finally {
        setCalibrationLoading(false);
      }
    }
    checkCalibration();
  }, [user?.id]);

  // Check profile completeness
  useEffect(() => {
    if (profileData) {
      const hasRequired = !!(profileData.first_name && profileData.last_name && profileData.date_of_birth);
      setProfileComplete(hasRequired);
    }
  }, [profileData]);

  // Auto-advance on consent check
  useEffect(() => {
    if (!consentLoading && hasConsent) {
      setConsentGranted(true);
    }
  }, [consentLoading, hasConsent]);

  // Determine initial view after loading
  useEffect(() => {
    if (consentLoading || calibrationLoading || profileLoading) return;

    const calibrationFresh = isCalibrated && (calibrationAgeDays == null || calibrationAgeDays <= 90);
    const isReturningUser = consentGranted && profileComplete;

    if (isReturningUser) {
      setView('dashboard');
      voice.speakStep('dashboard', 'entry');
    } else {
      setView('setup');
      if (!consentGranted) {
        setSetupStep('consent');
        voice.speakStep('consent', 'entry');
      } else if (!profileComplete) {
        setSetupStep('profile');
        voice.speakStep('profile', 'entry');
      } else if (!calibrationFresh) {
        setSetupStep('calibration');
        voice.speakStep(calibrationAgeDays != null && calibrationAgeDays > 90 ? 'calibration_stale' : 'calibration', 'entry');
      } else {
        setView('dashboard');
        voice.speakStep('dashboard', 'entry');
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [consentLoading, calibrationLoading, profileLoading]);

  const handleConsentComplete = useCallback(() => {
    setConsentGranted(true);
    if (profileComplete) {
      const calibrationFresh = isCalibrated && (calibrationAgeDays == null || calibrationAgeDays <= 90);
      if (calibrationFresh) {
        setView('dashboard');
        voice.speakStep('dashboard', 'entry');
      } else {
        setSetupStep('calibration');
        voice.speakStep('calibration', 'entry');
      }
    } else {
      setSetupStep('profile');
      voice.speakStep('profile', 'entry');
    }
  }, [profileComplete, isCalibrated, calibrationAgeDays, voice]);

  const handleProfileComplete = useCallback(() => {
    setProfileComplete(true);
    const calibrationFresh = isCalibrated && (calibrationAgeDays == null || calibrationAgeDays <= 90);
    if (calibrationFresh) {
      setView('dashboard');
      voice.speakStep('dashboard', 'entry');
    } else {
      setSetupStep('calibration');
      voice.speakStep('calibration', 'entry');
    }
  }, [isCalibrated, calibrationAgeDays, voice]);

  const handleCalibrationComplete = useCallback((calibrated: boolean) => {
    setIsCalibrated(calibrated);
    setView('dashboard');
    voice.speakStep('dashboard', 'entry');
  }, [voice]);

  const handleScanComplete = useCallback(() => {
    setView('history');
    voice.speakStep('results', 'entry');
  }, [voice]);

  const handleViewResults = useCallback(() => {
    setView('history');
    voice.speakStep('results', 'entry');
  }, [voice]);

  const handleTileSelect = useCallback((tile: SeniorTileId) => {
    if (tile === 'scan') {
      setView('spectrasense');
      voice.speakStep('scan', 'entry');
    } else if (tile === 'results') {
      setView('history');
      voice.speakStep('results', 'entry');
    } else {
      setView('others');
    }
  }, [voice]);

  const setupStepIndex = SETUP_STEPS.indexOf(setupStep);

  if (consentLoading || calibrationLoading || profileLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <HeartPulse className="h-6 w-6 text-[hsl(var(--united-gold))]" />
          <h1 className="text-xl sm:text-2xl font-bold text-foreground">
            HealthLens — Senior
          </h1>
        </div>
        <VoiceIntensityControl intensity={voice.intensity} onIntensityChange={voice.setIntensity} />
      </div>

      {/* Emergency SOS — always visible */}
      <SeniorEmergencyButton />

      {/* Guidance Banner */}
      <HealthLensGuidanceBanner text={voice.currentText} intensity={voice.intensity} />

      {/* Setup Flow for New Users */}
      {view === 'setup' && (
        <>
          {/* Progress Indicator */}
          <div className="flex items-center justify-center gap-2 mb-4">
            {SETUP_STEPS.map((step, idx) => (
              <div key={step} className="flex items-center gap-2">
                <div className="flex flex-col items-center">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold transition-colors min-h-[44px] min-w-[44px] ${
                      idx < setupStepIndex
                        ? 'bg-accent text-accent-foreground'
                        : idx === setupStepIndex
                        ? 'bg-[hsl(var(--united-navy))] text-white'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {idx + 1}
                  </div>
                  <span className="text-xs mt-1 text-muted-foreground hidden sm:block">
                    {STEP_LABELS[step]}
                  </span>
                </div>
                {idx < SETUP_STEPS.length - 1 && (
                  <div className={`w-6 sm:w-10 h-0.5 ${idx < setupStepIndex ? 'bg-accent' : 'bg-muted'}`} />
                )}
              </div>
            ))}
          </div>

          {setupStep === 'consent' && <ConsentStep onComplete={handleConsentComplete} />}
          {setupStep === 'profile' && <ProfileStep onComplete={handleProfileComplete} />}
          {setupStep === 'calibration' && (
            <CalibrationStep
              onComplete={handleCalibrationComplete}
              isCalibrated={isCalibrated}
              calibrationAgeDays={calibrationAgeDays}
            />
          )}
          {setupStep === 'scan' && <ScanStep onComplete={handleScanComplete} isCalibrated={isCalibrated} />}
        </>
      )}

      {/* 3-Tile Dashboard for Returning Users */}
      {view === 'dashboard' && (
        <SeniorMainTiles
          onSelect={handleTileSelect}
          isCalibrated={isCalibrated}
          profileComplete={profileComplete}
          hasConsent={consentGranted}
        />
      )}

      {/* SpectraSense Scan */}
      {view === 'spectrasense' && (
        <div className="space-y-4">
          <button
            onClick={() => setView('dashboard')}
            className="text-sm text-muted-foreground hover:text-foreground min-h-[44px]"
          >
            ← Back to Dashboard
          </button>
          <ScanStep onComplete={handleScanComplete} onViewResults={handleViewResults} isCalibrated={isCalibrated} />
        </div>
      )}

      {/* Health Scan Results History */}
      {view === 'history' && (
        <div className="space-y-4">
          <button
            onClick={() => setView('dashboard')}
            className="text-sm text-muted-foreground hover:text-foreground min-h-[44px]"
          >
            ← Back to Dashboard
          </button>
          <HealthLensResultsDashboard />
        </div>
      )}

      {/* Others Panel */}
      {view === 'others' && (
        <SeniorOthersPanel
          profileComplete={profileComplete}
          isCalibrated={isCalibrated}
          calibrationAgeDays={calibrationAgeDays}
          hasConsent={consentGranted}
          onProfileComplete={() => setProfileComplete(true)}
          onCalibrationComplete={(cal) => setIsCalibrated(cal)}
          onBack={() => setView('dashboard')}
        />
      )}
    </div>
  );
}
