import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { Play, Download, RotateCcw, Clock, Bed, Briefcase } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface SimulationParams {
  sleepOnset: string;
  sleepDuration: number;
  dutyStart: string;
  dutyDuration: number;
}

interface SimulationResult {
  hour: number;
  timeLabel: string;
  actualRAI: number;
  simulatedRAI: number;
  difference: number;
}

const SimulationSandbox: React.FC = () => {
  const { toast } = useToast();
  
  const [params, setParams] = useState<SimulationParams>({
    sleepOnset: '23:00',
    sleepDuration: 8,
    dutyStart: '08:00',
    dutyDuration: 8
  });
  
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationData, setSimulationData] = useState<SimulationResult[]>([]);
  const [showComparison, setShowComparison] = useState(false);

  // Generate 24-hour simulation data
  const generateSimulationData = (simParams: SimulationParams): SimulationResult[] => {
    const data: SimulationResult[] = [];
    
    // Parse time strings
    const sleepOnsetHour = parseInt(simParams.sleepOnset.split(':')[0]) + parseInt(simParams.sleepOnset.split(':')[1]) / 60;
    const dutyStartHour = parseInt(simParams.dutyStart.split(':')[0]) + parseInt(simParams.dutyStart.split(':')[1]) / 60;
    const wakeTime = (sleepOnsetHour + simParams.sleepDuration) % 24;
    
    for (let hour = 0; hour < 24; hour++) {
      const timeLabel = `${hour.toString().padStart(2, '0')}:00`;
      
      // Calculate actual RAI (current baseline)
      let actualRAI = 70; // Base RAI
      if (hour >= 6 && hour <= 22) actualRAI += 10; // Daytime boost
      if (hour >= 14 && hour <= 16) actualRAI -= 5; // Afternoon dip
      actualRAI += Math.sin((hour - 6) * Math.PI / 12) * 15; // Circadian rhythm
      
      // Calculate simulated RAI based on new parameters
      let simulatedRAI = 70; // Base RAI
      
      // Sleep quality impact
      const timeSinceWake = (hour - wakeTime + 24) % 24;
      if (timeSinceWake < 2) simulatedRAI -= 15; // Sleep inertia
      if (timeSinceWake > 16) simulatedRAI -= 10; // Sleep pressure
      
      // Sleep duration impact
      const sleepQualityFactor = Math.min(simParams.sleepDuration / 8, 1.2);
      simulatedRAI *= sleepQualityFactor;
      
      // Duty time impact
      const dutyEndHour = (dutyStartHour + simParams.dutyDuration) % 24;
      if ((hour >= dutyStartHour && hour < dutyEndHour) || 
          (dutyEndHour < dutyStartHour && (hour >= dutyStartHour || hour < dutyEndHour))) {
        simulatedRAI += 5; // Active duty boost
        const dutyProgress = ((hour - dutyStartHour + 24) % 24) / simParams.dutyDuration;
        if (dutyProgress > 0.7) simulatedRAI -= 10; // Fatigue accumulation
      }
      
      // Add some natural variation
      simulatedRAI += (Math.random() - 0.5) * 8;
      
      // Clamp values
      actualRAI = Math.max(0, Math.min(100, actualRAI));
      simulatedRAI = Math.max(0, Math.min(100, simulatedRAI));
      
      data.push({
        hour,
        timeLabel,
        actualRAI: Math.round(actualRAI * 10) / 10,
        simulatedRAI: Math.round(simulatedRAI * 10) / 10,
        difference: Math.round((simulatedRAI - actualRAI) * 10) / 10
      });
    }
    
    return data;
  };

  const handleSimulate = async () => {
    setIsSimulating(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Generate simulation data
      const data = generateSimulationData(params);
      setSimulationData(data);
      setShowComparison(true);
      
      // Mock POST to /v1/rai/simulate
      console.log('Running RAI simulation:', {
        parameters: params,
        simulation_points: data.length
      });
      
      toast({
        title: "Simulation Complete",
        description: `Generated 24-hour RAI projection with new parameters`,
      });
    } catch (error) {
      toast({
        title: "Simulation Failed",
        description: "Failed to run simulation. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSimulating(false);
    }
  };

  const handleExportPDF = async () => {
    try {
      // Simulate PDF export
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      toast({
        title: "Export Complete",
        description: "Simulation scenario exported to PDF successfully",
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Failed to export PDF. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleReset = () => {
    setParams({
      sleepOnset: '23:00',
      sleepDuration: 8,
      dutyStart: '08:00',
      dutyDuration: 8
    });
    setSimulationData([]);
    setShowComparison(false);
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-background border rounded-lg p-3 shadow-lg">
          <p className="font-medium">{`Time: ${label}`}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} style={{ color: entry.color }}>
              {`${entry.name}: ${entry.value.toFixed(1)}`}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  const averageImprovement = simulationData.length > 0 
    ? simulationData.reduce((sum, point) => sum + point.difference, 0) / simulationData.length
    : 0;

  return (
    <div className="space-y-6">
      {/* Input Parameters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Play className="h-5 w-5" />
            What-if Simulator
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Simulate RAI changes with different sleep and duty parameters
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Sleep Parameters */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Bed className="h-4 w-4" />
                Sleep Parameters
              </div>
              
              <div className="space-y-3">
                <div>
                  <Label htmlFor="sleep-onset">Sleep Onset Time</Label>
                  <Input
                    id="sleep-onset"
                    type="time"
                    value={params.sleepOnset}
                    onChange={(e) => setParams(prev => ({ ...prev, sleepOnset: e.target.value }))}
                  />
                </div>
                
                <div>
                  <Label htmlFor="sleep-duration">Sleep Duration (hours)</Label>
                  <Select 
                    value={params.sleepDuration.toString()} 
                    onValueChange={(value) => setParams(prev => ({ ...prev, sleepDuration: parseFloat(value) }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="6">6 hours</SelectItem>
                      <SelectItem value="6.5">6.5 hours</SelectItem>
                      <SelectItem value="7">7 hours</SelectItem>
                      <SelectItem value="7.5">7.5 hours</SelectItem>
                      <SelectItem value="8">8 hours</SelectItem>
                      <SelectItem value="8.5">8.5 hours</SelectItem>
                      <SelectItem value="9">9 hours</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Duty Parameters */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Briefcase className="h-4 w-4" />
                Duty Parameters
              </div>
              
              <div className="space-y-3">
                <div>
                  <Label htmlFor="duty-start">Duty Start Time</Label>
                  <Input
                    id="duty-start"
                    type="time"
                    value={params.dutyStart}
                    onChange={(e) => setParams(prev => ({ ...prev, dutyStart: e.target.value }))}
                  />
                </div>
                
                <div>
                  <Label htmlFor="duty-duration">Duty Duration (hours)</Label>
                  <Select 
                    value={params.dutyDuration.toString()} 
                    onValueChange={(value) => setParams(prev => ({ ...prev, dutyDuration: parseFloat(value) }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="6">6 hours</SelectItem>
                      <SelectItem value="8">8 hours</SelectItem>
                      <SelectItem value="10">10 hours</SelectItem>
                      <SelectItem value="12">12 hours</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </div>

          {/* Control Buttons */}
          <div className="flex gap-3 pt-4 border-t">
            <Button 
              onClick={handleSimulate}
              disabled={isSimulating}
              className="flex items-center gap-2"
            >
              <Play className="h-4 w-4" />
              {isSimulating ? 'Running Simulation...' : 'Run Simulation'}
            </Button>
            <Button 
              variant="outline" 
              onClick={handleReset}
              className="flex items-center gap-2"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </Button>
            {showComparison && (
              <Button 
                variant="outline" 
                onClick={handleExportPDF}
                className="flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                Export PDF
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Simulation Results */}
      {showComparison && (
        <>
          {/* Summary Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="text-center space-y-1">
                  <div className="text-2xl font-bold">
                    {averageImprovement >= 0 ? '+' : ''}{averageImprovement.toFixed(1)}
                  </div>
                  <div className="text-xs text-muted-foreground">Avg RAI Change</div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="text-center space-y-1">
                  <div className="text-2xl font-bold">{params.sleepDuration}h</div>
                  <div className="text-xs text-muted-foreground">Sleep Duration</div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="text-center space-y-1">
                  <div className="text-2xl font-bold">{params.dutyDuration}h</div>
                  <div className="text-xs text-muted-foreground">Duty Duration</div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="text-center space-y-1">
                  <div className="text-2xl font-bold">
                    {simulationData.filter(d => d.simulatedRAI > d.actualRAI).length}
                  </div>
                  <div className="text-xs text-muted-foreground">Hours Improved</div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Comparison Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  24-Hour RAI Comparison
                </div>
                <Badge variant={averageImprovement > 0 ? "default" : "secondary"}>
                  {averageImprovement >= 0 ? 'Improvement' : 'Decline'}: {Math.abs(averageImprovement).toFixed(1)}
                </Badge>
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Compare current RAI projection with simulated scenario
              </p>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={simulationData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="timeLabel" 
                      tick={{ fontSize: 10 }}
                      interval={3}
                    />
                    <YAxis 
                      domain={[0, 100]}
                      tick={{ fontSize: 12 }}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    
                    {/* Reference lines */}
                    <ReferenceLine y={50} stroke="#94a3b8" strokeDasharray="2 2" opacity={0.5} />
                    <ReferenceLine y={75} stroke="#10b981" strokeDasharray="2 2" opacity={0.5} />
                    
                    {/* Actual RAI curve */}
                    <Line 
                      type="monotone" 
                      dataKey="actualRAI" 
                      stroke="hsl(var(--muted-foreground))" 
                      strokeWidth={2}
                      name="Current RAI"
                      dot={false}
                    />
                    
                    {/* Simulated RAI curve */}
                    <Line 
                      type="monotone" 
                      dataKey="simulatedRAI" 
                      stroke="hsl(var(--primary))" 
                      strokeWidth={3}
                      name="Simulated RAI"
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};

export default SimulationSandbox;