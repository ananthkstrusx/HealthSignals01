
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Activity } from 'lucide-react';

interface ODSignalDisplayProps {
  liveOds: {
    R: number[];
    G: number[];
    B: number[];
    Y: number[];
  } | null;
}

const ODSignalDisplay: React.FC<ODSignalDisplayProps> = ({ liveOds }) => {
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

  if (!latestValues) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-gray-500" />
            OD Signal Values
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-center py-4">
            No OD signal data available. Start a scan to see real-time values.
          </p>
        </CardContent>
      </Card>
    );
  }

  const channels = [
    { key: 'R', label: 'Red Channel', color: 'bg-red-500', textColor: 'text-red-700' },
    { key: 'G', label: 'Green Channel', color: 'bg-green-500', textColor: 'text-green-700' },
    { key: 'B', label: 'Blue Channel', color: 'bg-blue-500', textColor: 'text-blue-700' },
    { key: 'Y', label: 'Yellow Channel', color: 'bg-yellow-500', textColor: 'text-yellow-700' }
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-blue-600" />
          Real-Time OD Signal Values
          <Badge variant="outline" className="ml-auto">
            {liveOds.R.length} samples
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {channels.map((channel) => (
            <div key={channel.key} className="text-center">
              <div className={`w-12 h-12 rounded-full ${channel.color} mx-auto mb-2 flex items-center justify-center`}>
                <span className="text-white font-bold text-sm">{channel.key}</span>
              </div>
              <div className={`text-lg font-mono font-bold ${channel.textColor}`}>
                {latestValues[channel.key as keyof typeof latestValues].toFixed(4)}
              </div>
              <div className="text-xs text-muted-foreground">
                {channel.label}
              </div>
            </div>
          ))}
        </div>
        
        <div className="mt-6 bg-gray-50 rounded-lg p-4">
          <h4 className="font-medium mb-2">Signal Statistics</h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            {channels.map((channel) => {
              const channelData = liveOds[channel.key as keyof typeof liveOds];
              const avg = channelData.reduce((a, b) => a + b, 0) / channelData.length;
              const min = Math.min(...channelData);
              const max = Math.max(...channelData);
              
              return (
                <div key={`${channel.key}-stats`} className="space-y-1">
                  <div className={`font-medium ${channel.textColor}`}>{channel.key} Channel</div>
                  <div className="text-xs space-y-0.5">
                    <div>Avg: {avg.toFixed(4)}</div>
                    <div>Min: {min.toFixed(4)}</div>
                    <div>Max: {max.toFixed(4)}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ODSignalDisplay;
