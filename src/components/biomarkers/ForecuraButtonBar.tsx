
import React from "react";
import { Button } from "@/components/ui/button";
import { Play, Pause, Save, SkipBack } from "lucide-react";

type Props = {
  onStart?: () => void;
  onPause?: () => void;
  onSave?: () => void;
  onRetake?: () => void;
  isRunning?: boolean;
  isDisabled?: boolean;
};

/**
 * A bar with Start, Pause, Save, and Retake buttons for Forecura scans.
 */
export const ForecuraButtonBar: React.FC<Props> = ({
  onStart,
  onPause,
  onSave,
  onRetake,
  isRunning = false,
  isDisabled = false
}) => (
  <div className="flex gap-3 mb-6">
    <Button
      variant="default"
      onClick={onStart}
      disabled={isRunning || isDisabled}
      className="flex items-center gap-1"
    >
      <Play className="w-4 h-4" />
      Start
    </Button>
    <Button
      variant="destructive"
      onClick={onPause}
      disabled={!isRunning || isDisabled}
      className="flex items-center gap-1"
    >
      <Pause className="w-4 h-4" />
      Pause
    </Button>
    <Button
      variant="secondary"
      onClick={onSave}
      disabled={isDisabled}
      className="flex items-center gap-1"
    >
      <Save className="w-4 h-4" />
      Save
    </Button>
    <Button
      variant="ghost"
      onClick={onRetake}
      disabled={isDisabled}
      className="flex items-center gap-1"
    >
      <SkipBack className="w-4 h-4" />
      Retake
    </Button>
  </div>
);

export default ForecuraButtonBar;
