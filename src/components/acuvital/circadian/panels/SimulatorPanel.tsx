/**
 * Simulator Panel (Super User Only)
 * 
 * What-If Simulator for circadian rhythm scenarios
 * Simulates sleep onset, duration, and duty start impact on RAI
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  FlaskConical, 
  Play, 
  Moon, 
  Clock, 
  Sun, 
  TrendingUp,
  Shield,
  RotateCcw
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  ResponsiveContainer, 
  Legend,
  Tooltip
} from 'recharts';
import { CircadianStatusBadge } from '../ui/CircadianStatusBadge';
import { cn } from '@/lib/utils';

interface SimulationResult {
  hour: string;
  actual: number;
  simulated: number;
}

export function SimulatorPanel() {
  const [sleepOnset, setSleepOnset] = useState('22:00');
  const [sleepDuration, setSleepDuration] = useState('7');
  const [dutyStart, setDutyStart] = useState('08:00');
  const [isSimulating, setIsSimulating] = useState(false);
  const [results, setResults] = useState<SimulationResult[]>([]);

  const handleSimulate = async () => {
    setIsSimulating(true);
    
    // Simulate API call - in production this would POST to /v1/rai/simulate
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Generate mock simulation data
    const mockResults: SimulationResult[] = [];
    for (let i = 0; i < 24; i++) {
      const hour = `${i.toString().padStart(2, '0')}:00`;
      // Create a sine wave pattern with some variation
      const baseActual = 0.5 + 0.3 * Math.sin((i - 6) * Math.PI / 12);
      const baseSimulated = 0.5 + 0.35 * Math.sin((i - parseInt(sleepOnset.split(':')[0]) + 14) * Math.PI / 12);
      
      mockResults.push({
        hour,
        actual: Math.max(0, Math.min(1, baseActual + (Math.random() - 0.5) * 0.1)),
        simulated: Math.max(0, Math.min(1, baseSimulated + (Math.random() - 0.5) * 0.1)),
      });
    }
    
    setResults(mockResults);
    setIsSimulating(false);
  };

  const handleReset = () => {
    setSleepOnset('22:00');
    setSleepDuration('7');
    setDutyStart('08:00');
    setResults([]);
  };

  // Calculate simulated outcomes
  const avgActual = results.length > 0 
    ? results.reduce((sum, r) => sum + r.actual, 0) / results.length 
    : 0;
  const avgSimulated = results.length > 0 
    ? results.reduce((sum, r) => sum + r.simulated, 0) / results.length 
    : 0;

  return (
    <div className="space-y-4">
      {/* Header */}
      <Card className="border-united-gold/30 bg-united-blue-muted/20">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-lg text-united-navy flex items-center gap-2">
                <FlaskConical className="h-5 w-5 text-united-gold" />
                What-If Simulator
              </CardTitle>
              <CardDescription className="text-xs mt-1">
                Explore how schedule changes might affect your circadian rhythm
              </CardDescription>
            </div>
            <Badge className="bg-united-navy text-white">Super User</Badge>
          </div>
        </CardHeader>
      </Card>

      {/* Input Controls */}
      <Card className="border-united-blue-light/50">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Sleep Onset */}
            <div className="space-y-2">
              <Label htmlFor="sleep-onset" className="flex items-center gap-1.5 text-sm">
                <Moon className="h-4 w-4 text-indigo-500" />
                Sleep Onset
              </Label>
              <Input
                id="sleep-onset"
                type="time"
                value={sleepOnset}
                onChange={(e) => setSleepOnset(e.target.value)}
                className="border-united-blue-light"
              />
            </div>
            
            {/* Sleep Duration */}
            <div className="space-y-2">
              <Label htmlFor="sleep-duration" className="flex items-center gap-1.5 text-sm">
                <Clock className="h-4 w-4 text-blue-500" />
                Duration (hours)
              </Label>
              <Input
                id="sleep-duration"
                type="number"
                min="4"
                max="12"
                value={sleepDuration}
                onChange={(e) => setSleepDuration(e.target.value)}
                className="border-united-blue-light"
              />
            </div>
            
            {/* Duty Start */}
            <div className="space-y-2">
              <Label htmlFor="duty-start" className="flex items-center gap-1.5 text-sm">
                <Sun className="h-4 w-4 text-amber-500" />
                Duty Start
              </Label>
              <Input
                id="duty-start"
                type="time"
                value={dutyStart}
                onChange={(e) => setDutyStart(e.target.value)}
                className="border-united-blue-light"
              />
            </div>
          </div>
          
          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2 mt-4">
            <Button
              variant="outline"
              onClick={handleReset}
              className="gap-2 border-united-blue-light"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </Button>
            <Button
              onClick={handleSimulate}
              disabled={isSimulating}
              className="gap-2 bg-united-gold hover:bg-united-gold/90 text-united-navy"
            >
              <Play className="h-4 w-4" />
              {isSimulating ? 'Simulating...' : 'Run Simulation'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Results Chart */}
      {results.length > 0 && (
        <Card className="border-united-blue-light/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-united-navy flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-united-gold" />
              24-Hour Rhythm Comparison
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={results}>
                  <XAxis 
                    dataKey="hour" 
                    tick={{ fontSize: 10 }}
                    interval={3}
                  />
                  <YAxis 
                    hide 
                    domain={[0, 1]} 
                  />
                  <Tooltip 
                    content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null;
                      return (
                        <div className="bg-white dark:bg-card p-2 rounded shadow-lg border text-xs">
                          <p className="font-medium mb-1">{label}</p>
                          <p className="text-blue-600">Actual: {payload[0].value?.toFixed ? (payload[0].value * 100).toFixed(0) : '0'}%</p>
                          <p className="text-united-gold">Simulated: {payload[1].value?.toFixed ? (payload[1].value * 100).toFixed(0) : '0'}%</p>
                        </div>
                      );
                    }}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="actual"
                    stroke="hsl(210, 100%, 50%)"
                    strokeWidth={2}
                    dot={false}
                    name="Current Pattern"
                  />
                  <Line
                    type="monotone"
                    dataKey="simulated"
                    stroke="hsl(45, 50%, 52%)"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={false}
                    name="Simulated Pattern"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            
            {/* Summary */}
            <div className="grid grid-cols-2 gap-4 mt-4">
              <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <span className="text-xs text-muted-foreground">Current Average</span>
                <div className="flex items-center gap-2 mt-1">
                  <CircadianStatusBadge 
                    status={avgActual >= 0.7 ? 'Aligned' : avgActual >= 0.4 ? 'Mildly Misaligned' : 'Disrupted'} 
                    size="sm"
                  />
                </div>
              </div>
              <div className="p-3 bg-united-gold/10 rounded-lg">
                <span className="text-xs text-muted-foreground">Simulated Average</span>
                <div className="flex items-center gap-2 mt-1">
                  <CircadianStatusBadge 
                    status={avgSimulated >= 0.7 ? 'Aligned' : avgSimulated >= 0.4 ? 'Mildly Misaligned' : 'Disrupted'} 
                    size="sm"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Compliance Footer */}
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground px-1">
        <Shield className="h-3 w-3" />
        <span>AI Estimate – Not for Diagnostics. Simulations are hypothetical only.</span>
      </div>
    </div>
  );
}

export default SimulatorPanel;
