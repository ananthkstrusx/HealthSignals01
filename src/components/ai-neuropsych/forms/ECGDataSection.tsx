
import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Heart } from 'lucide-react';

interface ECGDataSectionProps {
  ecgLfPower: number;
  ecgHfPower: number;
  ecgSdnn: number;
  ecgNotes: string;
  onNumberChange: (field: string, value: string) => void;
  onTextChange: (field: string, value: string) => void;
}

const ECGDataSection: React.FC<ECGDataSectionProps> = ({
  ecgLfPower,
  ecgHfPower,
  ecgSdnn,
  ecgNotes,
  onNumberChange,
  onTextChange
}) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Heart className="h-5 w-5 text-red-600" />
          ECG/HRV Data (Heart Rate Variability)
          <Badge variant="outline">Heart Monitor Required</Badge>
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          HRV measures variations in heart rate and reflects autonomic nervous system function.
        </p>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <Label htmlFor="ecg_lf_power">LF Power (ms²)</Label>
            <p className="text-xs text-muted-foreground mb-2">Low frequency power (0.04-0.15 Hz) - reflects sympathetic and parasympathetic activity</p>
            <Input
              id="ecg_lf_power"
              type="number"
              step="0.01"
              value={ecgLfPower}
              onChange={(e) => onNumberChange('ecg_lf_power', e.target.value)}
              placeholder="0.00"
            />
          </div>

          <div>
            <Label htmlFor="ecg_hf_power">HF Power (ms²)</Label>
            <p className="text-xs text-muted-foreground mb-2">High frequency power (0.15-0.4 Hz) - reflects parasympathetic activity</p>
            <Input
              id="ecg_hf_power"
              type="number"
              step="0.01"
              value={ecgHfPower}
              onChange={(e) => onNumberChange('ecg_hf_power', e.target.value)}
              placeholder="0.00"
            />
          </div>

          <div>
            <Label htmlFor="ecg_sdnn">SDNN (ms)</Label>
            <p className="text-xs text-muted-foreground mb-2">Standard deviation of NN intervals - overall HRV measure</p>
            <Input
              id="ecg_sdnn"
              type="number"
              step="0.01"
              value={ecgSdnn}
              onChange={(e) => onNumberChange('ecg_sdnn', e.target.value)}
              placeholder="0.00"
            />
          </div>
        </div>

        <div>
          <Label htmlFor="ecg_notes">ECG/HRV Notes</Label>
          <Textarea
            id="ecg_notes"
            value={ecgNotes}
            onChange={(e) => onTextChange('ecg_notes', e.target.value)}
            placeholder="Recording conditions, patient position, any arrhythmias detected..."
            className="mt-1"
          />
        </div>
      </CardContent>
    </Card>
  );
};

export default ECGDataSection;
