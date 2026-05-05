
import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Users } from 'lucide-react';

interface FacialDataSectionProps {
  facialDeltaFau: number[];
  facialBaselineFau: number[];
  facialNotes: string;
  onArrayChange: (field: 'facial_delta_fau' | 'facial_baseline_fau', index: number, value: string) => void;
  onTextChange: (field: string, value: string) => void;
}

const FacialDataSection: React.FC<FacialDataSectionProps> = ({
  facialDeltaFau,
  facialBaselineFau,
  facialNotes,
  onArrayChange,
  onTextChange
}) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5 text-orange-600" />
          Facial Expression Analysis
          <Badge variant="outline">Video Analysis</Badge>
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Facial Action Units (FAUs) measure micro-expressions that may indicate emotional states.
        </p>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div className="space-y-3">
            <Label className="text-sm font-medium">Delta FAU (Change in intensity)</Label>
            <p className="text-xs text-muted-foreground">Measure changes from baseline facial expressions</p>
            <div className="space-y-2">
              {[0, 1, 2].map(i => (
                <div key={i} className="flex items-center gap-2">
                  <Label className="w-16 text-xs">FAU {i + 1}:</Label>
                  <Input
                    type="number"
                    step="0.001"
                    value={facialDeltaFau[i]}
                    onChange={(e) => onArrayChange('facial_delta_fau', i, e.target.value)}
                    className="flex-1"
                    placeholder="0.000"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <Label className="text-sm font-medium">Baseline FAU (Reference intensity)</Label>
            <p className="text-xs text-muted-foreground">Baseline facial expression intensity measurements</p>
            <div className="space-y-2">
              {[0, 1, 2].map(i => (
                <div key={i} className="flex items-center gap-2">
                  <Label className="w-16 text-xs">FAU {i + 1}:</Label>
                  <Input
                    type="number"
                    step="0.001"
                    value={facialBaselineFau[i]}
                    onChange={(e) => onArrayChange('facial_baseline_fau', i, e.target.value)}
                    className="flex-1"
                    placeholder="0.000"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div>
          <Label htmlFor="facial_notes">Facial Expression Notes</Label>
          <Textarea
            id="facial_notes"
            value={facialNotes}
            onChange={(e) => onTextChange('facial_notes', e.target.value)}
            placeholder="Observations about facial expressions, micro-expressions, emotional indicators..."
            className="mt-1"
          />
        </div>
      </CardContent>
    </Card>
  );
};

export default FacialDataSection;
