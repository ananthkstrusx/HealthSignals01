/**
 * ScanModeSelector
 * 
 * Toggle component for switching between Face and Finger scan modes.
 * Displays mode-specific instructions and visual indicators.
 */

import React from 'react';
import { User, Fingerprint } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ScanMethodMode = 'face' | 'finger';

interface ScanModeSelectorProps {
  mode: ScanMethodMode;
  onModeChange: (mode: ScanMethodMode) => void;
  disabled?: boolean;
}

export const ScanModeSelector: React.FC<ScanModeSelectorProps> = ({
  mode,
  onModeChange,
  disabled = false
}) => {
  return (
    <div className="space-y-2">
      {/* Label */}
      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Scan Method
      </span>
      
      {/* Toggle Buttons */}
      <div className={cn(
        'flex rounded-lg border border-border overflow-hidden',
        disabled && 'opacity-50 pointer-events-none'
      )}>
        {/* Face Option */}
        <button
          onClick={() => onModeChange('face')}
          disabled={disabled}
          className={cn(
            'flex-1 flex items-center justify-center gap-2 py-2 px-3 text-sm font-medium transition-colors',
            mode === 'face'
              ? 'bg-primary text-primary-foreground'
              : 'bg-background text-muted-foreground hover:bg-muted'
          )}
        >
          <User className="w-4 h-4" />
          Face
        </button>
        
        {/* Finger Option */}
        <button
          onClick={() => onModeChange('finger')}
          disabled={disabled}
          className={cn(
            'flex-1 flex items-center justify-center gap-2 py-2 px-3 text-sm font-medium transition-colors',
            mode === 'finger'
              ? 'bg-primary text-primary-foreground'
              : 'bg-background text-muted-foreground hover:bg-muted'
          )}
        >
          <Fingerprint className="w-4 h-4" />
          Finger
        </button>
      </div>
      
      {/* Mode-specific instructions */}
      <p className="text-xs text-muted-foreground">
        {mode === 'face' ? (
          <>Position your face within the circle. Ensure good lighting and hold steady.</>
        ) : (
          <>Place your fingertip firmly over the rear camera lens. Enable flash for best results.</>
        )}
      </p>
    </div>
  );
};
