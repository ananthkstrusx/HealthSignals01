import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Eye, EyeOff, Maximize2 } from 'lucide-react';

interface Channel {
  id: string;
  name: string;
  enabled: boolean;
  color: string;
}

const CHANNELS: Channel[] = [
  { id: 'fp1', name: 'Fp1', enabled: true, color: '#8b5cf6' },
  { id: 'fp2', name: 'Fp2', enabled: true, color: '#ec4899' },
  { id: 'f3', name: 'F3', enabled: true, color: '#3b82f6' },
  { id: 'f4', name: 'F4', enabled: true, color: '#10b981' },
  { id: 't3', name: 'T3', enabled: false, color: '#f59e0b' },
  { id: 't4', name: 'T4', enabled: false, color: '#ef4444' },
  { id: 'o1', name: 'O1', enabled: false, color: '#06b6d4' },
  { id: 'o2', name: 'O2', enabled: false, color: '#84cc16' },
];

// Generate mock EEG waveform data
const generateWaveformData = () => {
  return Array.from({ length: 100 }, (_, i) => ({
    time: i * 0.1,
    fp1: Math.sin(i * 0.3) * 10 + Math.random() * 3,
    fp2: Math.cos(i * 0.25) * 12 + Math.random() * 3,
    f3: Math.sin(i * 0.2) * 8 + Math.random() * 2,
    f4: Math.cos(i * 0.35) * 9 + Math.random() * 2,
  }));
};

// Generate PSD data
const generatePSDData = () => [
  { frequency: 'Delta\n0.5-4Hz', power: 35 },
  { frequency: 'Theta\n4-8Hz', power: 45 },
  { frequency: 'Alpha\n8-13Hz', power: 75 },
  { frequency: 'Beta\n13-30Hz', power: 55 },
  { frequency: 'Gamma\n30-50Hz', power: 25 },
];

// Generate coherence heatmap data
const generateCoherenceData = () => [
  { region: 'Frontal', value: 0.82 },
  { region: 'Temporal', value: 0.65 },
  { region: 'Parietal', value: 0.78 },
  { region: 'Occipital', value: 0.71 },
];

export const EEGVisualization: React.FC = () => {
  const [channels, setChannels] = useState<Channel[]>(CHANNELS);
  const [activeView, setActiveView] = useState<'waveform' | 'psd' | 'coherence'>('waveform');
  
  const waveformData = generateWaveformData();
  const psdData = generatePSDData();
  const coherenceData = generateCoherenceData();

  const toggleChannel = (channelId: string) => {
    setChannels(channels.map(ch => 
      ch.id === channelId ? { ...ch, enabled: !ch.enabled } : ch
    ));
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base sm:text-lg">EEG Visualization</CardTitle>
            <CardDescription className="text-sm">
              Multi-channel analysis and spectral display
            </CardDescription>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button
              variant={activeView === 'waveform' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveView('waveform')}
            >
              Waveform
            </Button>
            <Button
              variant={activeView === 'psd' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveView('psd')}
            >
              PSD
            </Button>
            <Button
              variant={activeView === 'coherence' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveView('coherence')}
            >
              Coherence
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Channel Controls */}
        <div className="flex flex-wrap gap-2">
          {channels.map((channel) => (
            <Button
              key={channel.id}
              variant={channel.enabled ? 'default' : 'outline'}
              size="sm"
              onClick={() => toggleChannel(channel.id)}
              className="text-xs"
            >
              {channel.enabled ? <Eye className="h-3 w-3 mr-1" /> : <EyeOff className="h-3 w-3 mr-1" />}
              {channel.name}
            </Button>
          ))}
        </div>

        {/* Visualization Area */}
        <div className="border rounded-lg p-2 sm:p-4 bg-card min-h-[300px] sm:min-h-[400px]">
          {activeView === 'waveform' && (
            <ResponsiveContainer width="100%" height={350}>
              <LineChart data={waveformData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis 
                  dataKey="time" 
                  label={{ value: 'Time (s)', position: 'insideBottom', offset: -5 }}
                  tick={{ fontSize: 12 }}
                />
                <YAxis 
                  label={{ value: 'Amplitude (μV)', angle: -90, position: 'insideLeft' }}
                  tick={{ fontSize: 12 }}
                />
                <Tooltip 
                  contentStyle={{ fontSize: 12 }}
                  labelStyle={{ fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {channels.filter(ch => ch.enabled).map(channel => (
                  <Line
                    key={channel.id}
                    type="monotone"
                    dataKey={channel.id}
                    stroke={channel.color}
                    dot={false}
                    strokeWidth={2}
                    name={channel.name}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          )}

          {activeView === 'psd' && (
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={psdData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis 
                  dataKey="frequency" 
                  tick={{ fontSize: 11 }}
                  interval={0}
                />
                <YAxis 
                  label={{ value: 'Power (μV²)', angle: -90, position: 'insideLeft' }}
                  tick={{ fontSize: 12 }}
                />
                <Tooltip 
                  contentStyle={{ fontSize: 12 }}
                  labelStyle={{ fontSize: 12 }}
                />
                <Bar dataKey="power" fill="hsl(var(--primary))" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}

          {activeView === 'coherence' && (
            <ResponsiveContainer width="100%" height={350}>
              <AreaChart data={coherenceData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis 
                  dataKey="region" 
                  tick={{ fontSize: 12 }}
                />
                <YAxis 
                  domain={[0, 1]}
                  label={{ value: 'Coherence', angle: -90, position: 'insideLeft' }}
                  tick={{ fontSize: 12 }}
                />
                <Tooltip 
                  contentStyle={{ fontSize: 12 }}
                  labelStyle={{ fontSize: 12 }}
                />
                <Area 
                  type="monotone" 
                  dataKey="value" 
                  stroke="hsl(var(--primary))" 
                  fill="hsl(var(--primary) / 0.2)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
          <div className="p-2 sm:p-3 rounded-lg bg-muted">
            <p className="text-xs text-muted-foreground">Duration</p>
            <p className="text-sm sm:text-base font-semibold">180s</p>
          </div>
          <div className="p-2 sm:p-3 rounded-lg bg-muted">
            <p className="text-xs text-muted-foreground">Channels</p>
            <p className="text-sm sm:text-base font-semibold">{channels.filter(ch => ch.enabled).length}/8</p>
          </div>
          <div className="p-2 sm:p-3 rounded-lg bg-muted">
            <p className="text-xs text-muted-foreground">Sample Rate</p>
            <p className="text-sm sm:text-base font-semibold">256 Hz</p>
          </div>
          <div className="p-2 sm:p-3 rounded-lg bg-muted">
            <p className="text-xs text-muted-foreground">Quality</p>
            <p className="text-sm sm:text-base font-semibold">
              <Badge variant="secondary" className="bg-green-500/10 text-green-700 dark:text-green-400">
                Good
              </Badge>
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
