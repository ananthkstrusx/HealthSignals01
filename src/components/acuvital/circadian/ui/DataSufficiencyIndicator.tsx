/**
 * Data Sufficiency Indicator
 * 
 * Visual indicator for circadian data gates
 * Shows session count, AM/PM balance, and quality thresholds
 */

import React from 'react';
import { Progress } from '@/components/ui/progress';
import { CheckCircle, Circle, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DATA_SUFFICIENCY_GATES } from '../types/CircadianTileTypes';

interface DataSufficiencyIndicatorProps {
  sessionCount: number;
  amSessionCount: number;
  pmSessionCount: number;
  avgFaceConfidence: number;
  avgMotionRMS: number;
  className?: string;
}

interface GateStatus {
  label: string;
  current: number;
  required: number;
  passed: boolean;
  suffix?: string;
}

export function DataSufficiencyIndicator({
  sessionCount,
  amSessionCount,
  pmSessionCount,
  avgFaceConfidence,
  avgMotionRMS,
  className
}: DataSufficiencyIndicatorProps) {
  const gates: GateStatus[] = [
    {
      label: 'Sessions',
      current: sessionCount,
      required: DATA_SUFFICIENCY_GATES.minSessions,
      passed: sessionCount >= DATA_SUFFICIENCY_GATES.minSessions
    },
    {
      label: 'AM Sessions',
      current: amSessionCount,
      required: DATA_SUFFICIENCY_GATES.minAMSessions,
      passed: amSessionCount >= DATA_SUFFICIENCY_GATES.minAMSessions
    },
    {
      label: 'PM Sessions',
      current: pmSessionCount,
      required: DATA_SUFFICIENCY_GATES.minPMSessions,
      passed: pmSessionCount >= DATA_SUFFICIENCY_GATES.minPMSessions
    },
    {
      label: 'Face Confidence',
      current: Math.round(avgFaceConfidence * 100),
      required: Math.round(DATA_SUFFICIENCY_GATES.minFaceConfidence * 100),
      passed: avgFaceConfidence >= DATA_SUFFICIENCY_GATES.minFaceConfidence,
      suffix: '%'
    },
    {
      label: 'Motion Quality',
      current: Math.round((1 - avgMotionRMS) * 100),
      required: Math.round((1 - DATA_SUFFICIENCY_GATES.maxMotionRMS) * 100),
      passed: avgMotionRMS <= DATA_SUFFICIENCY_GATES.maxMotionRMS,
      suffix: '%'
    }
  ];
  
  const passedCount = gates.filter(g => g.passed).length;
  const allPassed = passedCount === gates.length;
  
  return (
    <div className={cn('space-y-4', className)}>
      {/* Overall Progress */}
      <div className="flex items-center gap-3">
        {allPassed ? (
          <CheckCircle className="h-5 w-5 text-green-600" />
        ) : (
          <AlertCircle className="h-5 w-5 text-amber-500" />
        )}
        <div className="flex-1">
          <div className="flex justify-between text-sm mb-1">
            <span className="font-medium text-united-navy dark:text-foreground">
              Data Sufficiency
            </span>
            <span className={cn(
              'font-medium',
              allPassed ? 'text-green-600' : 'text-amber-500'
            )}>
              {passedCount}/{gates.length} Gates
            </span>
          </div>
          <Progress 
            value={(passedCount / gates.length) * 100} 
            className="h-2"
          />
        </div>
      </div>
      
      {/* Individual Gates */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {gates.map((gate) => (
          <div 
            key={gate.label}
            className={cn(
              'flex items-center gap-2 px-3 py-2 rounded-md text-sm',
              gate.passed 
                ? 'bg-green-50 dark:bg-green-900/20' 
                : 'bg-amber-50 dark:bg-amber-900/20'
            )}
          >
            {gate.passed ? (
              <CheckCircle className="h-4 w-4 text-green-600 shrink-0" />
            ) : (
              <Circle className="h-4 w-4 text-amber-500 shrink-0" />
            )}
            <span className="flex-1 text-united-navy dark:text-foreground">
              {gate.label}
            </span>
            <span className={cn(
              'font-medium',
              gate.passed ? 'text-green-600' : 'text-amber-600'
            )}>
              {gate.current}{gate.suffix || ''}/{gate.required}{gate.suffix || ''}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default DataSufficiencyIndicator;
