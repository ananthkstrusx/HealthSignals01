/**
 * Non-intrusive lighting quality indicator for scan interface
 * Positioned to not obscure face area
 */

import React from 'react';
import { Sun, Cloud, CloudOff, AlertTriangle } from 'lucide-react';
import type { LightingQualityResult } from '@/services/forecura/lightingQualityAssessment';

interface LightingQualityIndicatorProps {
  quality: LightingQualityResult | null;
  isScanning: boolean;
  elapsedSeconds?: number;
  recommendedDuration?: number;
}

export const LightingQualityIndicator: React.FC<LightingQualityIndicatorProps> = ({
  quality,
  isScanning,
  elapsedSeconds = 0,
  recommendedDuration = 60
}) => {
  if (!quality) return null;
  
  const getColorClasses = () => {
    switch (quality.class) {
      case 'excellent':
        return 'bg-green-500/90 text-white border-green-600';
      case 'good':
        return 'bg-blue-500/90 text-white border-blue-600';
      case 'moderate':
        return 'bg-yellow-500/90 text-white border-yellow-600';
      case 'poor':
        return 'bg-red-500/90 text-white border-red-600';
      default:
        return 'bg-gray-500/90 text-white border-gray-600';
    }
  };
  
  const getIcon = () => {
    switch (quality.class) {
      case 'excellent':
        return <Sun className="h-4 w-4" />;
      case 'good':
        return <Cloud className="h-4 w-4" />;
      case 'moderate':
        return <CloudOff className="h-4 w-4" />;
      case 'poor':
        return <AlertTriangle className="h-4 w-4" />;
      default:
        return null;
    }
  };
  
  const getLabel = () => {
    switch (quality.class) {
      case 'excellent':
        return 'Excellent';
      case 'good':
        return 'Good';
      case 'moderate':
        return 'Moderate';
      case 'poor':
        return 'Poor';
      default:
        return 'Unknown';
    }
  };
  
  return (
    <div className="absolute top-2 left-2 z-10 flex flex-col gap-1.5 max-w-[180px] pointer-events-none">
      {/* Compact Lighting Quality Badge - Top-left corner */}
      <div className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border shadow-lg pointer-events-auto ${getColorClasses()}`}>
        {getIcon()}
        <div className="flex-1 min-w-0">
          <div className="text-xs font-semibold">{getLabel()}</div>
        </div>
        {quality.snr !== undefined && (
          <div className="text-[10px] font-mono opacity-90">
            {(quality.snr * 100).toFixed(0)}%
          </div>
        )}
      </div>
      
      {/* Scan duration indicator - Below quality badge */}
      {isScanning && (
        <div className="bg-black/85 text-white px-2 py-1 rounded-lg text-[10px] font-mono text-center pointer-events-auto">
          {Math.floor(elapsedSeconds)}s / {recommendedDuration}s
        </div>
      )}
      
      {/* Expandable Quality Message - Only show when quality is poor/moderate */}
      {(quality.class === 'poor' || quality.class === 'moderate') && quality.message && (
        <div className="bg-black/85 text-white px-2 py-1.5 rounded-lg text-[10px] leading-tight pointer-events-auto">
          {quality.message}
        </div>
      )}
    </div>
  );
};
