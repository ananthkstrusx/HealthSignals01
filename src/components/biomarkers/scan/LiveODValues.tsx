
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Activity } from 'lucide-react';

interface LiveODValuesProps {
  liveOds: {
    R: number[];
    G: number[];
    B: number[];
    Y: number[];
  } | null;
}

export const LiveODValues: React.FC<LiveODValuesProps> = ({ liveOds }) => {
  const getLatestValues = () => {
    if (!liveOds) return null;
    
    return {
      R: liveOds.R[liveOds.R.length - 1] || 0,
      G: liveOds.G[liveOds.G.length - 1] || 0,
      B: liveOds.B[liveOds.B.length - 1] || 0,
      Y: liveOds.Y[liveOds.Y.length - 1] || 0
    };
  };

  const latestValues = getLatestValues();

  const channels = [
    { key: 'R', label: 'Red', color: '#ef4444', bgColor: 'bg-red-500' },
    { key: 'G', label: 'Green', color: '#22c55e', bgColor: 'bg-green-500' },
    { key: 'B', label: 'Blue', color: '#3b82f6', bgColor: 'bg-blue-500' },
    { key: 'Y', label: 'Yellow', color: '#eab308', bgColor: 'bg-yellow-500' }
  ];

  return (
    <Card className="w-full">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm">
          <Activity className="h-4 w-4 text-blue-600" />
          Live OD Signals
          {liveOds && (
            <span className="text-xs text-muted-foreground ml-auto">
              Real-time
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {!latestValues ? (
          <div className="text-center py-4 text-sm text-muted-foreground">
            No OD data available
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {channels.map((channel) => (
              <div key={channel.key} className="text-center">
                <div className={`w-8 h-8 rounded-full ${channel.bgColor} mx-auto mb-2 flex items-center justify-center`}>
                  <span className="text-white font-bold text-xs">{channel.key}</span>
                </div>
                <div className="text-lg font-mono font-bold" style={{ color: channel.color }}>
                  {latestValues[channel.key as keyof typeof latestValues].toFixed(1)}
                </div>
                <div className="text-xs text-muted-foreground">
                  {channel.label}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
