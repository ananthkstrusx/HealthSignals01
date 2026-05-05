/**
 * Daily Monitoring Flow - Mobile Patient App Screen
 * Task-based monitoring for patients with VitalFusion AI integration
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  Activity, 
  Camera, 
  Check, 
  ChevronRight, 
  Clock, 
  Droplet, 
  Heart, 
  Thermometer, 
  Weight,
  Bluetooth,
  BluetoothOff,
  RefreshCw,
  AlertCircle,
  Sparkles
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useNavigate } from 'react-router-dom';

interface MonitoringTask {
  id: string;
  type: 'vital' | 'measurement' | 'scan';
  name: string;
  description: string;
  icon: React.ReactNode;
  completed: boolean;
  value?: string;
  unit?: string;
  lastReading?: string;
  deviceRequired?: boolean;
  deviceConnected?: boolean;
  aiEnabled?: boolean;
}

interface DailyMonitoringFlowProps {
  patientId?: string;
}

export const DailyMonitoringFlow: React.FC<DailyMonitoringFlowProps> = ({ patientId }) => {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<MonitoringTask[]>([
    {
      id: 'vitalfusion',
      type: 'scan',
      name: 'VitalFusion AI Scan',
      description: 'Complete your daily facial scan for comprehensive health insights',
      icon: <Camera className="h-5 w-5" />,
      completed: false,
      aiEnabled: true
    },
    {
      id: 'spo2',
      type: 'vital',
      name: 'Blood Oxygen (SpO₂)',
      description: 'Measure your oxygen saturation with pulse oximeter',
      icon: <Droplet className="h-5 w-5 text-blue-500" />,
      completed: false,
      unit: '%',
      deviceRequired: true,
      deviceConnected: false
    },
    {
      id: 'bp',
      type: 'vital',
      name: 'Blood Pressure',
      description: 'Take your blood pressure reading',
      icon: <Heart className="h-5 w-5 text-red-500" />,
      completed: false,
      unit: 'mmHg',
      deviceRequired: true,
      deviceConnected: false
    },
    {
      id: 'weight',
      type: 'measurement',
      name: 'Weight',
      description: 'Step on your connected scale',
      icon: <Weight className="h-5 w-5 text-purple-500" />,
      completed: false,
      unit: 'kg',
      deviceRequired: true,
      deviceConnected: false
    },
    {
      id: 'temp',
      type: 'vital',
      name: 'Temperature',
      description: 'Take your body temperature',
      icon: <Thermometer className="h-5 w-5 text-orange-500" />,
      completed: false,
      unit: '°C',
      deviceRequired: true,
      deviceConnected: false
    },
    {
      id: 'glucose',
      type: 'vital',
      name: 'Blood Glucose',
      description: 'Check your blood glucose level',
      icon: <Activity className="h-5 w-5 text-green-500" />,
      completed: false,
      unit: 'mg/dL',
      deviceRequired: true,
      deviceConnected: false
    }
  ]);

  const completedCount = tasks.filter(t => t.completed).length;
  const progress = (completedCount / tasks.length) * 100;

  const handleTaskComplete = (taskId: string, value?: string) => {
    setTasks(prev => prev.map(task => 
      task.id === taskId 
        ? { ...task, completed: true, value, lastReading: new Date().toISOString() }
        : task
    ));
  };

  const handleVitalFusionScan = () => {
    navigate('/ai/vitalfusion');
  };

  const handleDeviceConnect = (taskId: string) => {
    // Simulate device connection
    setTasks(prev => prev.map(task => 
      task.id === taskId ? { ...task, deviceConnected: true } : task
    ));
  };

  const TaskCard: React.FC<{ task: MonitoringTask }> = ({ task }) => (
    <Card className={cn(
      "transition-all duration-200",
      task.completed && "bg-muted/50 border-green-500/50"
    )}>
      <CardContent className="p-4">
        <div className="flex items-start gap-4">
          {/* Status indicator */}
          <div className={cn(
            "flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center",
            task.completed ? "bg-green-500/20" : "bg-muted"
          )}>
            {task.completed ? (
              <Check className="h-5 w-5 text-green-500" />
            ) : (
              task.icon
            )}
          </div>

          {/* Task details */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-medium">{task.name}</h3>
              {task.aiEnabled && (
                <Badge variant="secondary" className="text-xs">
                  <Sparkles className="h-3 w-3 mr-1" />
                  AI
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              {task.description}
            </p>

            {/* Value display if completed */}
            {task.completed && task.value && (
              <div className="mt-2 flex items-center gap-2">
                <span className="text-lg font-bold text-green-600">
                  {task.value}
                </span>
                <span className="text-sm text-muted-foreground">{task.unit}</span>
              </div>
            )}

            {/* Device status */}
            {task.deviceRequired && !task.completed && (
              <div className="mt-2">
                {task.deviceConnected ? (
                  <Badge variant="outline" className="text-xs text-green-600">
                    <Bluetooth className="h-3 w-3 mr-1" />
                    Device Connected
                  </Badge>
                ) : (
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => handleDeviceConnect(task.id)}
                    className="text-xs"
                  >
                    <BluetoothOff className="h-3 w-3 mr-1" />
                    Connect Device
                  </Button>
                )}
              </div>
            )}
          </div>

          {/* Action button */}
          {!task.completed && (
            <Button
              size="sm"
              onClick={() => {
                if (task.id === 'vitalfusion') {
                  handleVitalFusionScan();
                } else {
                  // Simulate reading
                  const mockValues: Record<string, string> = {
                    spo2: '98',
                    bp: '120/80',
                    weight: '72.5',
                    temp: '36.8',
                    glucose: '95'
                  };
                  handleTaskComplete(task.id, mockValues[task.id]);
                }
              }}
              disabled={task.deviceRequired && !task.deviceConnected && task.id !== 'vitalfusion'}
            >
              {task.id === 'vitalfusion' ? 'Start Scan' : 'Measure'}
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="min-h-screen bg-background p-4 pb-20 safe-area-inset">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Daily Monitoring</h1>
        <p className="text-muted-foreground">Complete your health checks for today</p>
      </div>

      {/* Progress Card */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Today's Progress</span>
            <span className="text-sm text-muted-foreground">
              {completedCount} of {tasks.length} completed
            </span>
          </div>
          <Progress value={progress} className="h-2" />
          
          {progress === 100 && (
            <div className="mt-3 p-3 bg-green-500/10 rounded-lg flex items-center gap-2">
              <Check className="h-5 w-5 text-green-500" />
              <span className="text-sm text-green-600 font-medium">
                Great job! All tasks completed for today.
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* VitalFusion AI Card - Featured */}
      <Card className="mb-6 border-primary/50 bg-gradient-to-br from-primary/5 to-primary/10">
        <CardContent className="p-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
              <Sparkles className="h-6 w-6 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold">VitalFusion AI Scan</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Get comprehensive health insights from a 30-second facial scan. 
                No devices needed.
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                <Badge variant="secondary" className="text-xs">Heart Rate</Badge>
                <Badge variant="secondary" className="text-xs">SpO₂</Badge>
                <Badge variant="secondary" className="text-xs">Blood Pressure</Badge>
                <Badge variant="secondary" className="text-xs">Stress</Badge>
              </div>
            </div>
          </div>
          <Button 
            className="w-full mt-4" 
            onClick={handleVitalFusionScan}
          >
            <Camera className="h-4 w-4 mr-2" />
            Start AI Scan
          </Button>
        </CardContent>
      </Card>

      {/* Task List */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Activity className="h-5 w-5" />
          Device Measurements
        </h2>
        {tasks.filter(t => t.id !== 'vitalfusion').map(task => (
          <TaskCard key={task.id} task={task} />
        ))}
      </div>

      {/* AI Recommendations */}
      {completedCount > 0 && (
        <Card className="mt-6">
          <CardHeader className="py-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-blue-500" />
              AI Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="p-3 bg-muted/50 rounded-lg">
              <p className="text-sm">
                💧 <strong>Hydration Reminder:</strong> Drink at least 8 glasses of water today for accurate readings.
              </p>
            </div>
            <div className="p-3 bg-muted/50 rounded-lg">
              <p className="text-sm">
                🧘 <strong>Best Time:</strong> Take your blood pressure reading after 5 minutes of rest for most accurate results.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Refresh Button */}
      <div className="fixed bottom-20 right-4">
        <Button
          variant="outline"
          size="icon"
          className="rounded-full shadow-lg bg-background"
          onClick={() => window.location.reload()}
        >
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};

export default DailyMonitoringFlow;
