/**
 * Forecura ZROAP™ - Body Positioning Guide
 * Visual overlay to guide user positioning for optimal measurements
 */

import React from 'react';
import { VisibilityMode, VisibilityResult } from '@/services/anthropometry/visibilityDetection';

interface BodyPositioningGuideProps {
  visibilityResult?: VisibilityResult | null;
  isScanning: boolean;
}

export const BodyPositioningGuide: React.FC<BodyPositioningGuideProps> = ({
  visibilityResult,
  isScanning
}) => {
  const mode = visibilityResult?.mode || 'partial';
  const regions = visibilityResult?.regions || { head: 0, torso: 0, arms: 0, legs: 0 };
  
  const getRegionColor = (score: number): string => {
    if (score >= 0.7) return 'stroke-green-400';
    if (score >= 0.5) return 'stroke-yellow-400';
    return 'stroke-red-400';
  };
  
  const getRegionFill = (score: number): string => {
    if (score >= 0.7) return 'fill-green-400/20';
    if (score >= 0.5) return 'fill-yellow-400/20';
    return 'fill-red-400/10';
  };

  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
      {/* Body silhouette guide */}
      <svg
        viewBox="0 0 200 400"
        className="h-[85%] w-auto"
        style={{ filter: 'drop-shadow(0 0 10px rgba(0,0,0,0.5))' }}
      >
        {/* Head circle */}
        <circle
          cx="100"
          cy="35"
          r="25"
          className={`${getRegionColor(regions.head)} ${getRegionFill(regions.head)} stroke-2 transition-all duration-300`}
        />
        
        {/* Neck */}
        <line
          x1="100"
          y1="60"
          x2="100"
          y2="80"
          className={`${getRegionColor(regions.torso)} stroke-2`}
        />
        
        {/* Shoulders */}
        <line
          x1="55"
          y1="90"
          x2="145"
          y2="90"
          className={`${getRegionColor(regions.torso)} stroke-2 transition-all duration-300`}
        />
        
        {/* Torso */}
        <path
          d="M 55 90 L 55 180 L 70 200 L 130 200 L 145 180 L 145 90"
          className={`${getRegionColor(regions.torso)} ${getRegionFill(regions.torso)} stroke-2 transition-all duration-300`}
          fill="none"
        />
        
        {/* Left arm */}
        <path
          d="M 55 90 L 35 140 L 25 190"
          className={`${getRegionColor(regions.arms)} stroke-2 transition-all duration-300`}
          fill="none"
        />
        
        {/* Right arm */}
        <path
          d="M 145 90 L 165 140 L 175 190"
          className={`${getRegionColor(regions.arms)} stroke-2 transition-all duration-300`}
          fill="none"
        />
        
        {/* Left leg */}
        <path
          d="M 70 200 L 65 280 L 60 370"
          className={`${getRegionColor(regions.legs)} stroke-2 transition-all duration-300`}
          fill="none"
        />
        
        {/* Right leg */}
        <path
          d="M 130 200 L 135 280 L 140 370"
          className={`${getRegionColor(regions.legs)} stroke-2 transition-all duration-300`}
          fill="none"
        />
        
        {/* Keypoint markers */}
        {/* Head */}
        <circle cx="100" cy="35" r="4" className={`${getRegionFill(regions.head)} stroke-none`} />
        
        {/* Shoulders */}
        <circle cx="55" cy="90" r="4" className={`${getRegionFill(regions.torso)} stroke-none`} />
        <circle cx="145" cy="90" r="4" className={`${getRegionFill(regions.torso)} stroke-none`} />
        
        {/* Elbows */}
        <circle cx="35" cy="140" r="3" className={`${getRegionFill(regions.arms)} stroke-none`} />
        <circle cx="165" cy="140" r="3" className={`${getRegionFill(regions.arms)} stroke-none`} />
        
        {/* Wrists */}
        <circle cx="25" cy="190" r="3" className={`${getRegionFill(regions.arms)} stroke-none`} />
        <circle cx="175" cy="190" r="3" className={`${getRegionFill(regions.arms)} stroke-none`} />
        
        {/* Hips */}
        <circle cx="70" cy="200" r="4" className={`${getRegionFill(regions.torso)} stroke-none`} />
        <circle cx="130" cy="200" r="4" className={`${getRegionFill(regions.torso)} stroke-none`} />
        
        {/* Knees */}
        <circle cx="65" cy="280" r="3" className={`${getRegionFill(regions.legs)} stroke-none`} />
        <circle cx="135" cy="280" r="3" className={`${getRegionFill(regions.legs)} stroke-none`} />
        
        {/* Ankles */}
        <circle cx="60" cy="370" r="3" className={`${getRegionFill(regions.legs)} stroke-none`} />
        <circle cx="140" cy="370" r="3" className={`${getRegionFill(regions.legs)} stroke-none`} />
      </svg>
      
      {/* Mode indicator */}
      <div className="absolute bottom-4 left-0 right-0 flex justify-center">
        <div className={`px-4 py-2 rounded-full text-sm font-medium backdrop-blur-sm ${
          mode === 'full_body' ? 'bg-green-500/80 text-white' :
          mode === 'upper_body' ? 'bg-yellow-500/80 text-black' :
          mode === 'seated' ? 'bg-orange-500/80 text-white' :
          'bg-red-500/80 text-white'
        }`}>
          {mode === 'full_body' && '✓ Full Body Visible'}
          {mode === 'upper_body' && '⚠ Upper Body Only'}
          {mode === 'seated' && '⚠ Seated/Partial'}
          {mode === 'partial' && '✕ Adjust Position'}
        </div>
      </div>
      
      {/* Scanning animation */}
      {isScanning && (
        <div className="absolute inset-0">
          <div 
            className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary to-transparent animate-pulse"
            style={{
              animation: 'scan 2s ease-in-out infinite',
              top: '20%'
            }}
          />
        </div>
      )}
      
      {/* Corner guides */}
      <div className="absolute top-4 left-4 w-12 h-12 border-l-2 border-t-2 border-white/50" />
      <div className="absolute top-4 right-4 w-12 h-12 border-r-2 border-t-2 border-white/50" />
      <div className="absolute bottom-4 left-4 w-12 h-12 border-l-2 border-b-2 border-white/50" />
      <div className="absolute bottom-4 right-4 w-12 h-12 border-r-2 border-b-2 border-white/50" />
      
      <style>{`
        @keyframes scan {
          0%, 100% { top: 10%; opacity: 0.3; }
          50% { top: 80%; opacity: 1; }
        }
      `}</style>
    </div>
  );
};
