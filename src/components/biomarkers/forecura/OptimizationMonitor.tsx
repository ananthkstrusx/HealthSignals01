
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Activity, Cpu, HardDrive, Zap } from 'lucide-react';

interface OptimizationMonitorProps {
  metrics: {
    cpuUsage: number;
    memoryUsage: number;
    processingSpeed: number;
    signalQuality: number;
  };
}

const OptimizationMonitor: React.FC<OptimizationMonitorProps> = ({ metrics }) => {
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="w-5 h-5" />
          Performance Monitor
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4" />
              <span className="text-sm font-medium">CPU Usage</span>
            </div>
            <Progress value={metrics.cpuUsage} className="h-2" />
            <span className="text-xs text-muted-foreground">{metrics.cpuUsage.toFixed(1)}%</span>
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <HardDrive className="w-4 h-4" />
              <span className="text-sm font-medium">Memory Usage</span>
            </div>
            <Progress value={metrics.memoryUsage} className="h-2" />
            <span className="text-xs text-muted-foreground">{metrics.memoryUsage.toFixed(1)}%</span>
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4" />
              <span className="text-sm font-medium">Processing Speed</span>
            </div>
            <Progress value={metrics.processingSpeed} className="h-2" />
            <span className="text-xs text-muted-foreground">{metrics.processingSpeed.toFixed(1)} fps</span>
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4" />
              <span className="text-sm font-medium">Signal Quality</span>
            </div>
            <Progress value={metrics.signalQuality} className="h-2" />
            <span className="text-xs text-muted-foreground">{metrics.signalQuality.toFixed(1)}%</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default OptimizationMonitor;
