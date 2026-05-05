
import React from 'react';
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

interface AutoDetectToggleProps {
  autoDetect: boolean;
  onAutoDetectChange: (checked: boolean) => void;
  disabled: boolean;
}

const AutoDetectToggle: React.FC<AutoDetectToggleProps> = ({
  autoDetect,
  onAutoDetectChange,
  disabled
}) => {
  return (
    <div className="flex items-center justify-between">
      <div className="space-y-0.5">
        <Label htmlFor="auto-detect">Auto-detect region</Label>
        <div className="text-sm text-muted-foreground">
          Automatically detect your region based on your browser settings
        </div>
      </div>
      <Switch
        id="auto-detect"
        checked={autoDetect}
        onCheckedChange={onAutoDetectChange}
        disabled={disabled}
      />
    </div>
  );
};

export default AutoDetectToggle;
