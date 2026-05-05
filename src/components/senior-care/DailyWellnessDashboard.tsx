import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Droplets, Footprints, Pill, Moon, Trophy, Target } from 'lucide-react';
import { toast } from 'sonner';

interface WellnessMetric {
  name: string;
  current: number;
  goal: number;
  unit: string;
  icon: any;
  color: string;
}

export function DailyWellnessDashboard() {
  const [metrics, setMetrics] = useState<WellnessMetric[]>([
    { name: 'Hydration', current: 6, goal: 8, unit: 'glasses', icon: Droplets, color: 'text-blue-500' },
    { name: 'Steps', current: 3500, goal: 5000, unit: 'steps', icon: Footprints, color: 'text-green-500' },
    { name: 'Sleep', current: 7, goal: 8, unit: 'hours', icon: Moon, color: 'text-purple-500' },
  ]);

  const [medications, setMedications] = useState([
    { name: 'Blood Pressure Med', time: '8:00 AM', taken: true },
    { name: 'Vitamin D', time: '12:00 PM', taken: true },
    { name: 'Evening Med', time: '8:00 PM', taken: false },
  ]);

  const [streakDays, setStreakDays] = useState(12);

  const handleLogActivity = (metricName: string) => {
    toast.success(`${metricName} logged successfully!`);
  };

  const handleMarkMedication = (index: number) => {
    const newMeds = [...medications];
    newMeds[index].taken = !newMeds[index].taken;
    setMedications(newMeds);
    toast.success(newMeds[index].taken ? 'Medication marked as taken' : 'Medication unmarked');
  };

  const calculateProgress = (current: number, goal: number) => {
    return Math.min((current / goal) * 100, 100);
  };

  return (
    <div className="space-y-6">
      {/* Streak & Motivation */}
      <Card className="bg-gradient-to-br from-primary/10 to-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-6 w-6 text-primary" />
            Wellness Streak
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="text-5xl font-bold text-primary">{streakDays}</div>
            <div>
              <p className="text-xl font-semibold">days in a row!</p>
              <p className="text-muted-foreground">Keep up the great work!</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Daily Goals */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {metrics.map((metric, index) => {
          const Icon = metric.icon;
          const progress = calculateProgress(metric.current, metric.goal);
          return (
            <Card key={index}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Icon className={`h-5 w-5 ${metric.color}`} />
                  {metric.name}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-2xl font-bold">{metric.current}</span>
                    <span className="text-muted-foreground">/ {metric.goal} {metric.unit}</span>
                  </div>
                  <Progress value={progress} className="h-2" />
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full"
                  onClick={() => handleLogActivity(metric.name)}
                >
                  Log Activity
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Medication Tracking */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Pill className="h-5 w-5" />
            Medication Schedule
          </CardTitle>
          <CardDescription>Track daily medication adherence</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {medications.map((med, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-4 border rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <div className={`h-10 w-10 rounded-full flex items-center justify-center ${
                    med.taken ? 'bg-green-500' : 'bg-muted'
                  }`}>
                    <Pill className={`h-5 w-5 ${med.taken ? 'text-white' : 'text-muted-foreground'}`} />
                  </div>
                  <div>
                    <p className="font-semibold">{med.name}</p>
                    <p className="text-sm text-muted-foreground">{med.time}</p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant={med.taken ? 'outline' : 'default'}
                  onClick={() => handleMarkMedication(index)}
                >
                  {med.taken ? 'Taken' : 'Mark as Taken'}
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* AI Recommendations */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Personalized Recommendations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3">
            <li className="flex items-start gap-2 p-3 bg-muted/50 rounded-lg">
              <span className="text-primary font-bold">1.</span>
              <div>
                <p className="font-semibold">Increase water intake</p>
                <p className="text-sm text-muted-foreground">
                  You're close to your daily goal! Just 2 more glasses to go.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-2 p-3 bg-muted/50 rounded-lg">
              <span className="text-primary font-bold">2.</span>
              <div>
                <p className="font-semibold">Light afternoon walk</p>
                <p className="text-sm text-muted-foreground">
                  A 15-minute walk would help you reach your step goal for today.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-2 p-3 bg-muted/50 rounded-lg">
              <span className="text-primary font-bold">3.</span>
              <div>
                <p className="font-semibold">Evening medication reminder</p>
                <p className="text-sm text-muted-foreground">
                  Don't forget your 8:00 PM medication in 2 hours.
                </p>
              </div>
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
