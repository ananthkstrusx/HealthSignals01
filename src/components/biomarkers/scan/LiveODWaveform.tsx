
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Activity } from 'lucide-react';

interface LiveODWaveformProps {
  liveOds: {
    R: number[];
    G: number[];
    B: number[];
    Y: number[];
  } | null;
}

export const LiveODWaveform: React.FC<LiveODWaveformProps> = ({ liveOds }) => {
  const renderWaveform = (data: number[], color: string, label: string) => {
    if (!data || data.length < 2) {
      return (
        <div className="h-16 bg-gray-50 rounded flex items-center justify-center">
          <span className="text-xs text-gray-400">No signal</span>
        </div>
      );
    }

    // Normalize data for display
    const max = Math.max(...data);
    const min = Math.min(...data);
    const range = max - min || 1;
    
    const points = data.map((value, index) => {
      const x = (index / (data.length - 1)) * 100;
      const y = 100 - ((value - min) / range) * 80; // 80% of height, centered
      return `${x},${y}`;
    }).join(' ');

    return (
      <div className="relative h-16 bg-gray-50 rounded overflow-hidden">
        <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          <polyline
            fill="none"
            stroke={color}
            strokeWidth="1"
            points={points}
            className="opacity-80"
          />
        </svg>
        <div className="absolute top-1 left-2 text-xs font-medium" style={{ color }}>
          {label}
        </div>
        {data.length > 0 && (
          <div className="absolute top-1 right-2 text-xs font-mono" style={{ color }}>
            {data[data.length - 1].toFixed(3)}
          </div>
        )}
      </div>
    );
  };

  return (
    <Card className="w-full">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm">
          <Activity className="h-4 w-4 text-blue-600" />
          Live OD Signals
          {liveOds && (
            <span className="text-xs text-muted-foreground ml-auto">
              {liveOds.R.length} samples
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {renderWaveform(liveOds?.R || [], '#ef4444', 'Red')}
        {renderWaveform(liveOds?.G || [], '#22c55e', 'Green')}
        {renderWaveform(liveOds?.B || [], '#3b82f6', 'Blue')}
        {renderWaveform(liveOds?.Y || [], '#eab308', 'Yellow')}
      </CardContent>
    </Card>
  );
};
