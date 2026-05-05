/**
 * Pre-Scan Guidance Component
 * 
 * Displays population-based reference ranges and profile completion
 * status for uncalibrated users before they perform a scan.
 */

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Globe, CheckCircle2, Circle, User, HeartPulse, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

// Population reference ranges for healthy adults
export const POPULATION_REFERENCE_RANGES = {
  // Vitals
  heart_rate: { min: 60, max: 100, unit: 'bpm', label: 'Heart Rate' },
  respiratory_rate: { min: 12, max: 20, unit: 'br/min', label: 'Respiratory Rate' },
  spo2: { min: 95, max: 100, unit: '%', label: 'SpO₂' },
  temperature: { min: 36.1, max: 37.2, unit: '°C', label: 'Temperature' },
  blood_pressure_systolic: { min: 90, max: 120, unit: 'mmHg', label: 'Systolic BP' },
  blood_pressure_diastolic: { min: 60, max: 80, unit: 'mmHg', label: 'Diastolic BP' },
  hrv: { min: 20, max: 100, unit: 'ms', label: 'HRV (RMSSD)' },
  
  // Metabolic
  hemoglobin: { min: 12, max: 16, unit: 'g/dL', label: 'Hemoglobin' },
  hba1c: { min: 4.0, max: 5.6, unit: '%', label: 'HbA1c' },
  glucose: { min: 70, max: 100, unit: 'mg/dL', label: 'Blood Glucose' },
  cholesterol: { min: 125, max: 200, unit: 'mg/dL', label: 'Total Cholesterol' },
} as const;

interface ProfileCompleteness {
  hasAge: boolean;
  hasGender: boolean;
  hasBmi: boolean;
  hasNationality: boolean;
  hasFitzpatrick: boolean;
  age?: number;
  gender?: string;
  nationality?: string;
  fitzpatrickType?: string;
}

interface PreScanGuidanceProps {
  scanCount?: number;
  isCalibrated?: boolean;
  profileCompleteness?: ProfileCompleteness;
  onNavigateToProfile?: () => void;
  className?: string;
}

export function PreScanGuidance({
  scanCount = 0,
  isCalibrated = false,
  profileCompleteness,
  onNavigateToProfile,
  className,
}: PreScanGuidanceProps) {
  const completedFields = profileCompleteness 
    ? [
        profileCompleteness.hasAge,
        profileCompleteness.hasGender,
        profileCompleteness.hasBmi,
        profileCompleteness.hasNationality,
        profileCompleteness.hasFitzpatrick,
      ].filter(Boolean).length
    : 0;
  
  const totalFields = 5;
  const profileProgress = (completedFields / totalFields) * 100;
  
  return (
    <Card className={cn("border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/20", className)}>
      <CardContent className="pt-4 space-y-4">
        {/* Mode Indicator */}
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <span className="text-sm font-medium text-blue-900 dark:text-blue-300">
            {isCalibrated ? 'Calibrated Mode' : 'Population Baseline Mode'}
          </span>
          {!isCalibrated && (
            <Badge variant="outline" className="text-[10px] bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-900/50 dark:text-blue-300">
              {scanCount}/10 scans
            </Badge>
          )}
        </div>
        
        {/* Progress Message */}
        <p className="text-sm text-muted-foreground">
          {isCalibrated ? (
            'Using your personal calibration data for accurate estimates.'
          ) : scanCount === 0 ? (
            'Reference ranges shown below are for healthy adults. Start scanning to see how your vitals compare!'
          ) : scanCount < 10 ? (
            `Building your baseline: ${scanCount} of 10 scans completed. ${10 - scanCount} more for full personalization.`
          ) : (
            'Baseline ready! Your scans are now personalized.'
          )}
        </p>
        
        {/* Profile Completeness Checklist */}
        {profileCompleteness && !isCalibrated && (
          <div className="border rounded-lg p-3 bg-background/50">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Profile Completeness</span>
              </div>
              <span className="text-xs text-muted-foreground">
                {completedFields}/{totalFields} fields
              </span>
            </div>
            
            {/* Progress Bar */}
            <div className="w-full h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full mb-3">
              <div 
                className="h-full bg-blue-500 rounded-full transition-all"
                style={{ width: `${profileProgress}%` }}
              />
            </div>
            
            {/* Checklist */}
            <ul className="space-y-1 text-xs">
              <ProfileCheckItem 
                completed={profileCompleteness.hasAge} 
                label="Age" 
                value={profileCompleteness.age ? `${profileCompleteness.age} years` : undefined} 
              />
              <ProfileCheckItem 
                completed={profileCompleteness.hasGender} 
                label="Gender" 
                value={profileCompleteness.gender} 
              />
              <ProfileCheckItem 
                completed={profileCompleteness.hasBmi} 
                label="BMI (Height/Weight)" 
              />
              <ProfileCheckItem 
                completed={profileCompleteness.hasNationality} 
                label="Nationality" 
                value={profileCompleteness.nationality} 
              />
              <ProfileCheckItem 
                completed={profileCompleteness.hasFitzpatrick} 
                label="Skin Type" 
                value={profileCompleteness.fitzpatrickType ? `Type ${profileCompleteness.fitzpatrickType}` : undefined} 
              />
            </ul>
            
            {completedFields < totalFields && onNavigateToProfile && (
              <button
                onClick={onNavigateToProfile}
                className="mt-3 flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400 hover:underline"
              >
                Complete profile for better accuracy
                <ArrowRight className="h-3 w-3" />
              </button>
            )}
          </div>
        )}
        
        {/* Ready to Scan Prompt */}
        {scanCount === 0 && (
          <div className="flex items-center gap-3 p-3 bg-white dark:bg-gray-800 rounded-lg border">
            <HeartPulse className="h-8 w-8 text-blue-500 animate-pulse" />
            <div>
              <p className="text-sm font-medium">Ready to begin?</p>
              <p className="text-xs text-muted-foreground">
                Reference ranges shown below. Scan to see your actual values.
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ProfileCheckItem({ 
  completed, 
  label, 
  value 
}: { 
  completed: boolean; 
  label: string; 
  value?: string; 
}) {
  return (
    <li className="flex items-center gap-2">
      {completed ? (
        <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
      ) : (
        <Circle className="h-3.5 w-3.5 text-gray-400" />
      )}
      <span className={cn(
        completed ? 'text-foreground' : 'text-muted-foreground'
      )}>
        {label}
        {value && <span className="ml-1 text-muted-foreground">({value})</span>}
      </span>
    </li>
  );
}

/**
 * Compact reference range display for pre-scan state
 */
interface ReferenceRangeDisplayProps {
  metricType: keyof typeof POPULATION_REFERENCE_RANGES;
  className?: string;
}

export function ReferenceRangeDisplay({ metricType, className }: ReferenceRangeDisplayProps) {
  const range = POPULATION_REFERENCE_RANGES[metricType];
  if (!range) return null;
  
  return (
    <div className={cn("flex items-center gap-1", className)}>
      <Globe className="h-3 w-3 text-blue-500" />
      <span className="text-sm font-medium text-blue-700 dark:text-blue-300">
        {range.min}-{range.max} {range.unit}
      </span>
    </div>
  );
}

export default PreScanGuidance;
