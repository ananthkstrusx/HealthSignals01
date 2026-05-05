
import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Activity } from 'lucide-react';

interface EEGDataSectionProps {
  eegThetaElectrodes: number[];
  eegAlphaElectrodes: number[];
  eegBetaElectrodes: number[];
  eegNotes: string;
  onArrayChange: (field: 'eeg_theta_electrodes' | 'eeg_alpha_electrodes' | 'eeg_beta_electrodes', index: number, value: string) => void;
  onTextChange: (field: string, value: string) => void;
}

const EEGDataSection: React.FC<EEGDataSectionProps> = ({
  eegThetaElectrodes,
  eegAlphaElectrodes,
  eegBetaElectrodes,
  eegNotes,
  onArrayChange,
  onTextChange
}) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-blue-600" />
          EEG Data (Electroencephalography)
          <Badge variant="outline">Required Medical Device</Badge>
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          EEG measures electrical activity in the brain. Values represent power spectral density in different frequency bands.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-3">
            <Label className="text-sm font-medium">Theta Band (4-7 Hz) - µV²</Label>
            <p className="text-xs text-muted-foreground">Associated with deep relaxation, meditation, and memory formation</p>
            <div className="space-y-2">
              {[0, 1, 2, 3].map(i => (
                <div key={i} className="flex items-center gap-2">
                  <Label className="w-20 text-xs">Electrode {i + 1}:</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={eegThetaElectrodes[i]}
                    onChange={(e) => onArrayChange('eeg_theta_electrodes', i, e.target.value)}
                    className="flex-1"
                    placeholder="0.00"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <Label className="text-sm font-medium">Alpha Band (8-12 Hz) - µV²</Label>
            <p className="text-xs text-muted-foreground">Associated with relaxed awareness and calm alertness</p>
            <div className="space-y-2">
              {[0, 1, 2, 3].map(i => (
                <div key={i} className="flex items-center gap-2">
                  <Label className="w-20 text-xs">Electrode {i + 1}:</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={eegAlphaElectrodes[i]}
                    onChange={(e) => onArrayChange('eeg_alpha_electrodes', i, e.target.value)}
                    className="flex-1"
                    placeholder="0.00"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <Label className="text-sm font-medium">Beta Band (13-30 Hz) - µV²</Label>
            <p className="text-xs text-muted-foreground">Associated with active thinking, focus, and alertness</p>
            <div className="space-y-2">
              {[0, 1, 2, 3].map(i => (
                <div key={i} className="flex items-center gap-2">
                  <Label className="w-20 text-xs">Electrode {i + 1}:</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={eegBetaElectrodes[i]}
                    onChange={(e) => onArrayChange('eeg_beta_electrodes', i, e.target.value)}
                    className="flex-1"
                    placeholder="0.00"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div>
          <Label htmlFor="eeg_notes">EEG Notes</Label>
          <Textarea
            id="eeg_notes"
            value={eegNotes}
            onChange={(e) => onTextChange('eeg_notes', e.target.value)}
            placeholder="Any observations about the EEG recording conditions, patient state, or artifacts..."
            className="mt-1"
          />
        </div>
      </CardContent>
    </Card>
  );
};

export default EEGDataSection;
