import React, { useEffect, useState } from 'react';

interface BlinkDetectionMessageProps {
  isScanning: boolean;
  blinkCount: number;
  minimumBlinks: number;
  hasMinimumBlinks: boolean;
  displayDuration?: number; // Duration in milliseconds
}

export const BlinkDetectionMessage: React.FC<BlinkDetectionMessageProps> = ({
  isScanning,
  blinkCount,
  minimumBlinks,
  hasMinimumBlinks,
  displayDuration = 0 // 0 means display for full scan duration
}) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (isScanning) {
      setIsVisible(true);
    } else {
      setIsVisible(false);
    }
  }, [isScanning]);

  if (!isVisible) return null;

  const getMessageColor = () => {
    if (hasMinimumBlinks) {
      return 'bg-green-600/90 border-green-400';
    }
    return 'bg-slate-700/90 border-slate-500';
  };

  // Two-line guidance as per spec
  const getPrimaryMessage = () => {
    if (hasMinimumBlinks) {
      return `✓ Liveness verified (${blinkCount} blinks detected)`;
    }
    return 'Blink a few times during the scan.';
  };

  const getSecondaryMessage = () => {
    if (hasMinimumBlinks) {
      return 'Keep breathing normally.';
    }
    return 'Keep breathing normally.';
  };

  return (
    <div className="w-full flex justify-center mt-4 px-4">
      <div className="relative overflow-hidden rounded-2xl border-2 shadow-lg max-w-md">
        <div className={`px-6 py-3 ${getMessageColor()}`}>
          <div className="flex flex-col items-center gap-1 text-center">
            <div className="text-sm font-medium text-white">
              {getPrimaryMessage()}
            </div>
            <div className="text-xs text-white/80">
              {getSecondaryMessage()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
