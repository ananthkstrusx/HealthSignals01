import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Activity, Heart, Smartphone, BarChart3, Users, Stethoscope, Wifi, ChevronRight, X, Thermometer, Droplets } from 'lucide-react';
import { MedicalServiceMobileLayout, MobileInfoCard } from '@/components/medical-services/MedicalServiceMobileLayout';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

interface TileConfig {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  content: React.ReactNode;
  badge?: string;
}

// Simulated real-time health data
const useHealthData = () => {
  const [data, setData] = useState({
    heartRate: 72,
    systolic: 118,
    diastolic: 76,
    oxygenSaturation: 98,
    temperature: 98.4,
    lastUpdated: new Date(),
    // Care plan metrics
    medicationAdherence: 85,
    bpGoalProgress: 72,
    exerciseGoalProgress: 90,
    dietProgress: 78,
    sleepQuality: 82,
    // Analytics data
    avgBpChange: -5,
    avgHrChange: -2,
    stepsToday: 6842,
    stepsGoal: 8000,
    caloriesBurned: 1856,
    waterIntake: 6,
    waterGoal: 8
  });

  useEffect(() => {
    // Simulate real-time updates every 30 seconds
    const interval = setInterval(() => {
      setData(prev => ({
        heartRate: Math.max(60, Math.min(100, prev.heartRate + (Math.random() - 0.5) * 4)),
        systolic: Math.max(100, Math.min(140, prev.systolic + (Math.random() - 0.5) * 6)),
        diastolic: Math.max(60, Math.min(90, prev.diastolic + (Math.random() - 0.5) * 4)),
        oxygenSaturation: Math.max(95, Math.min(100, prev.oxygenSaturation + (Math.random() - 0.5) * 1)),
        temperature: Math.max(97.5, Math.min(99.5, prev.temperature + (Math.random() - 0.5) * 0.3)),
        lastUpdated: new Date(),
        medicationAdherence: Math.max(70, Math.min(100, prev.medicationAdherence + (Math.random() - 0.4) * 2)),
        bpGoalProgress: Math.max(50, Math.min(100, prev.bpGoalProgress + (Math.random() - 0.3) * 3)),
        exerciseGoalProgress: Math.max(60, Math.min(100, prev.exerciseGoalProgress + (Math.random() - 0.5) * 2)),
        dietProgress: Math.max(60, Math.min(95, prev.dietProgress + (Math.random() - 0.5) * 2)),
        sleepQuality: Math.max(65, Math.min(95, prev.sleepQuality + (Math.random() - 0.5) * 3)),
        avgBpChange: prev.avgBpChange,
        avgHrChange: prev.avgHrChange,
        stepsToday: Math.min(prev.stepsGoal + 500, prev.stepsToday + Math.floor(Math.random() * 50)),
        stepsGoal: prev.stepsGoal,
        caloriesBurned: Math.min(2500, prev.caloriesBurned + Math.floor(Math.random() * 20)),
        waterIntake: Math.min(prev.waterGoal, prev.waterIntake + (Math.random() > 0.9 ? 1 : 0)),
        waterGoal: prev.waterGoal
      }));
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  return data;
};

const RpmCcmServices: React.FC = () => {
  const { user } = useAuth();
  const isProvider = user?.role === 'physician' || user?.role === 'nurse' || user?.role === 'org_admin';
  const [activeTile, setActiveTile] = useState<string | null>(null);
  const healthData = useHealthData();

  const tiles: TileConfig[] = [
    {
      id: 'rpm',
      title: 'Remote Patient Monitoring',
      description: 'Real-time vital signs and health metrics',
      icon: Activity,
      badge: 'Live',
      content: (
        <div className="space-y-4">
          <MobileInfoCard
            title="Real-time Health Monitoring"
            description="Monitor patient vital signs and health metrics remotely using connected devices"
            icon={Activity}
            variant="default"
          >
            <div className="grid grid-cols-2 gap-3">
              <div className="text-center p-4 bg-united-blue-muted/20 border border-united-blue-light rounded-lg">
                <Heart className="h-8 w-8 mx-auto mb-2 text-united-gold" />
                <div className="text-2xl font-bold text-united-navy">{Math.round(healthData.heartRate)}</div>
                <div className="text-xs text-muted-foreground">Heart Rate (bpm)</div>
              </div>
              <div className="text-center p-4 bg-united-blue-muted/20 border border-united-blue-light rounded-lg">
                <Activity className="h-8 w-8 mx-auto mb-2 text-united-blue" />
                <div className="text-2xl font-bold text-united-navy">{Math.round(healthData.systolic)}/{Math.round(healthData.diastolic)}</div>
                <div className="text-xs text-muted-foreground">Blood Pressure</div>
              </div>
              <div className="text-center p-4 bg-united-blue-muted/20 border border-united-blue-light rounded-lg">
                <Droplets className="h-8 w-8 mx-auto mb-2 text-united-navy" />
                <div className="text-2xl font-bold text-united-navy">{healthData.oxygenSaturation.toFixed(0)}%</div>
                <div className="text-xs text-muted-foreground">SpO₂</div>
              </div>
              <div className="text-center p-4 bg-united-blue-muted/20 border border-united-blue-light rounded-lg">
                <Thermometer className="h-8 w-8 mx-auto mb-2 text-united-gold" />
                <div className="text-2xl font-bold text-united-navy">{healthData.temperature.toFixed(1)}°F</div>
                <div className="text-xs text-muted-foreground">Temperature</div>
              </div>
            </div>
            <p className="text-xs text-center text-muted-foreground mt-3">
              Last updated: {healthData.lastUpdated.toLocaleTimeString()}
            </p>
          </MobileInfoCard>

          <Card className="border-united-blue-light bg-gradient-to-br from-background to-united-blue-muted/10">
            <CardHeader className="bg-united-blue-muted/10 border-b border-united-blue-light/30">
              <CardTitle className="text-base text-united-navy">Connected Devices</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-4">
              <div className="flex items-center justify-between p-3 border border-united-blue-light rounded-lg hover:border-united-gold transition-colors">
                <div className="flex items-center gap-3">
                  <Smartphone className="h-5 w-5 text-united-blue" />
                  <div>
                    <div className="font-medium text-sm text-united-navy">Blood Pressure Monitor</div>
                    <div className="text-xs text-muted-foreground">Last reading: 2 hours ago</div>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Wifi className="h-4 w-4 text-united-gold" />
                  <span className="text-xs text-united-gold">Connected</span>
                </div>
              </div>
              
              <div className="flex items-center justify-between p-3 border border-united-blue-light rounded-lg hover:border-united-gold transition-colors">
                <div className="flex items-center gap-3">
                  <Heart className="h-5 w-5 text-united-gold" />
                  <div>
                    <div className="font-medium text-sm text-united-navy">Heart Rate Monitor</div>
                    <div className="text-xs text-muted-foreground">Last reading: 5 minutes ago</div>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Wifi className="h-4 w-4 text-united-gold" />
                  <span className="text-xs text-united-gold">Connected</span>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 border border-united-blue-light rounded-lg hover:border-united-gold transition-colors">
                <div className="flex items-center gap-3">
                  <Droplets className="h-5 w-5 text-united-navy" />
                  <div>
                    <div className="font-medium text-sm text-united-navy">Pulse Oximeter</div>
                    <div className="text-xs text-muted-foreground">Last reading: 10 minutes ago</div>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Wifi className="h-4 w-4 text-united-gold" />
                  <span className="text-xs text-united-gold">Connected</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )
    },
    {
      id: 'ccm',
      title: 'Chronic Care Management',
      description: 'Care coordination for chronic conditions',
      icon: Stethoscope,
      badge: 'Care Plan',
      content: (
        <div className="space-y-4">
          <MobileInfoCard
            title="Comprehensive Care Coordination"
            description="Coordinated care management for patients with chronic conditions"
            icon={Stethoscope}
            variant="info"
          >
            <Button className="w-full bg-united-gold hover:bg-united-gold/90 text-white">
              <Users className="h-4 w-4 mr-2" />
              View Care Team
            </Button>
          </MobileInfoCard>

          <Card className="border-united-blue-light bg-gradient-to-br from-background to-united-blue-muted/10">
            <CardHeader className="bg-united-blue-muted/10 border-b border-united-blue-light/30">
              <CardTitle className="text-base text-united-navy">Care Plan Progress</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-united-navy">Medication Adherence</span>
                  <span className="text-united-gold font-semibold">{Math.round(healthData.medicationAdherence)}%</span>
                </div>
                <div className="w-full bg-united-blue-muted/30 rounded-full h-2">
                  <div className="bg-united-gold h-2 rounded-full transition-all duration-500" style={{ width: `${healthData.medicationAdherence}%` }}></div>
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-united-navy">Blood Pressure Goals</span>
                  <span className="text-united-blue font-semibold">{Math.round(healthData.bpGoalProgress)}%</span>
                </div>
                <div className="w-full bg-united-blue-muted/30 rounded-full h-2">
                  <div className="bg-united-blue h-2 rounded-full transition-all duration-500" style={{ width: `${healthData.bpGoalProgress}%` }}></div>
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-united-navy">Exercise Goals</span>
                  <span className="text-united-navy font-semibold">{Math.round(healthData.exerciseGoalProgress)}%</span>
                </div>
                <div className="w-full bg-united-blue-muted/30 rounded-full h-2">
                  <div className="bg-united-navy h-2 rounded-full transition-all duration-500" style={{ width: `${healthData.exerciseGoalProgress}%` }}></div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-united-navy">Diet & Nutrition</span>
                  <span className="text-united-gold font-semibold">{Math.round(healthData.dietProgress)}%</span>
                </div>
                <div className="w-full bg-united-blue-muted/30 rounded-full h-2">
                  <div className="bg-united-gold h-2 rounded-full transition-all duration-500" style={{ width: `${healthData.dietProgress}%` }}></div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-united-navy">Sleep Quality</span>
                  <span className="text-united-blue font-semibold">{Math.round(healthData.sleepQuality)}%</span>
                </div>
                <div className="w-full bg-united-blue-muted/30 rounded-full h-2">
                  <div className="bg-united-blue h-2 rounded-full transition-all duration-500" style={{ width: `${healthData.sleepQuality}%` }}></div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-united-blue-light bg-gradient-to-br from-background to-united-blue-muted/10">
            <CardHeader className="bg-united-blue-muted/10 border-b border-united-blue-light/30">
              <CardTitle className="text-base text-united-navy">Care Team</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-4">
              <div className="flex items-center justify-between p-3 border border-united-blue-light rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-united-navy/10 flex items-center justify-center">
                    <Stethoscope className="h-4 w-4 text-united-navy" />
                  </div>
                  <div>
                    <div className="font-medium text-sm text-united-navy">Dr. Sarah Mitchell</div>
                    <div className="text-xs text-muted-foreground">Primary Care Physician</div>
                  </div>
                </div>
                <Badge className="bg-united-gold/10 text-united-gold border-united-gold/30">Active</Badge>
              </div>
              <div className="flex items-center justify-between p-3 border border-united-blue-light rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-united-navy/10 flex items-center justify-center">
                    <Heart className="h-4 w-4 text-united-gold" />
                  </div>
                  <div>
                    <div className="font-medium text-sm text-united-navy">Dr. James Chen</div>
                    <div className="text-xs text-muted-foreground">Cardiologist</div>
                  </div>
                </div>
                <Badge className="bg-united-blue/10 text-united-blue border-united-blue/30">Consulting</Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      )
    },
    {
      id: 'analytics',
      title: 'Health Analytics',
      description: 'Trends and AI-powered insights',
      icon: BarChart3,
      badge: 'AI',
      content: (
        <div className="space-y-4">
          <MobileInfoCard
            title="Health Trends & Insights"
            description="Advanced analytics and trend analysis of patient health data"
            icon={BarChart3}
            variant="success"
          >
            <Button className="w-full bg-united-gold hover:bg-united-gold/90 text-white">
              <BarChart3 className="h-4 w-4 mr-2" />
              View Detailed Analytics
            </Button>
          </MobileInfoCard>

          {/* Daily Activity Summary */}
          <Card className="border-united-blue-light bg-gradient-to-br from-background to-united-blue-muted/10">
            <CardHeader className="bg-united-blue-muted/10 border-b border-united-blue-light/30">
              <CardTitle className="text-base text-united-navy">Today's Activity</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="text-center p-3 bg-united-blue-muted/20 border border-united-blue-light rounded-lg">
                  <Activity className="h-6 w-6 mx-auto mb-1 text-united-gold" />
                  <div className="text-lg font-bold text-united-navy">{healthData.stepsToday.toLocaleString()}</div>
                  <div className="text-xs text-muted-foreground">Steps</div>
                  <div className="text-xs text-united-blue">Goal: {healthData.stepsGoal.toLocaleString()}</div>
                </div>
                <div className="text-center p-3 bg-united-blue-muted/20 border border-united-blue-light rounded-lg">
                  <Activity className="h-6 w-6 mx-auto mb-1 text-united-navy" />
                  <div className="text-lg font-bold text-united-navy">{healthData.caloriesBurned}</div>
                  <div className="text-xs text-muted-foreground">Calories</div>
                  <div className="text-xs text-united-blue">Goal: 2,000</div>
                </div>
                <div className="text-center p-3 bg-united-blue-muted/20 border border-united-blue-light rounded-lg">
                  <Droplets className="h-6 w-6 mx-auto mb-1 text-united-blue" />
                  <div className="text-lg font-bold text-united-navy">{healthData.waterIntake}/{healthData.waterGoal}</div>
                  <div className="text-xs text-muted-foreground">Glasses</div>
                  <div className="text-xs text-united-blue">Water</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-united-blue-light bg-gradient-to-br from-background to-united-blue-muted/10">
            <CardHeader className="bg-united-blue-muted/10 border-b border-united-blue-light/30">
              <CardTitle className="text-base text-united-navy">Recent Trends (14 Days)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <div className="p-3 bg-united-blue-muted/20 border border-united-blue-light rounded-lg">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-united-gold rounded-full"></div>
                    <span className="text-sm font-medium text-united-navy">Blood Pressure</span>
                  </div>
                  <span className="text-sm font-semibold text-united-gold">{healthData.avgBpChange} mmHg</span>
                </div>
                <p className="text-xs text-muted-foreground">Average systolic decreased over 2 weeks - Great progress!</p>
              </div>
              
              <div className="p-3 bg-united-blue-muted/20 border border-united-blue-light rounded-lg">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-united-blue rounded-full"></div>
                    <span className="text-sm font-medium text-united-navy">Heart Rate</span>
                  </div>
                  <span className="text-sm font-semibold text-united-blue">{healthData.avgHrChange} bpm</span>
                </div>
                <p className="text-xs text-muted-foreground">Resting heart rate stable within target range (60-80 bpm)</p>
              </div>
              
              <div className="p-3 bg-united-blue-muted/20 border border-united-blue-light rounded-lg">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-united-navy rounded-full"></div>
                    <span className="text-sm font-medium text-united-navy">Oxygen Saturation</span>
                  </div>
                  <span className="text-sm font-semibold text-united-navy">{healthData.oxygenSaturation.toFixed(0)}%</span>
                </div>
                <p className="text-xs text-muted-foreground">Consistently above 97% - Normal levels maintained</p>
              </div>

              <div className="p-3 bg-united-gold/10 border border-united-gold/30 rounded-lg">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-2 h-2 bg-united-gold rounded-full"></div>
                  <span className="text-sm font-medium text-united-navy">AI Recommendation</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Increase daily steps by {(healthData.stepsGoal - healthData.stepsToday).toLocaleString()} to reach today's goal. 
                  Consider a 15-minute evening walk.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )
    }
  ];

  const activeTileConfig = tiles.find(t => t.id === activeTile);

  return (
    <MedicalServiceMobileLayout
      title="RPM & CCM Services"
      description={isProvider 
        ? "Comprehensive remote patient monitoring and chronic care management platform for healthcare providers"
        : "Your personalized remote monitoring and chronic care management dashboard"
      }
      icon={Activity}
      badges={[
        { label: "Real-time Monitoring", variant: 'default', icon: Activity },
        { label: "Care Coordination", variant: 'secondary', icon: Users },
        { label: "AI Analytics", variant: 'outline', icon: BarChart3 }
      ]}
    >
      {/* Tile Navigation */}
      {!activeTile && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {tiles.map((tile) => {
            const IconComponent = tile.icon;
            return (
              <Card
                key={tile.id}
                onClick={() => setActiveTile(tile.id)}
                className={cn(
                  "cursor-pointer transition-all duration-200 hover:shadow-lg",
                  "border-united-blue-light hover:border-united-gold",
                  "bg-gradient-to-br from-background to-united-blue-muted/10"
                )}
              >
                <CardHeader className="bg-united-blue-muted/10 border-b border-united-blue-light/30">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-united-navy/10">
                        <IconComponent className="h-5 w-5 text-united-gold" />
                      </div>
                      <CardTitle className="text-lg text-united-navy">{tile.title}</CardTitle>
                    </div>
                    {tile.badge && (
                      <Badge className="bg-united-gold text-white">{tile.badge}</Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="pt-4">
                  <p className="text-sm text-muted-foreground mb-4">{tile.description}</p>
                  <div className="flex items-center justify-end text-united-blue">
                    <span className="text-sm font-medium">Open</span>
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Active Tile Content */}
      {activeTile && activeTileConfig && (
        <div className="space-y-4">
          {/* Tile Header with Back Button */}
          <Card className="border-united-blue-light bg-gradient-to-br from-united-blue-muted/20 to-background">
            <CardHeader className="bg-united-navy/5 border-b border-united-blue-light/30">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-united-navy/10">
                    <activeTileConfig.icon className="h-5 w-5 text-united-gold" />
                  </div>
                  <div>
                    <CardTitle className="text-united-navy">{activeTileConfig.title}</CardTitle>
                    <CardDescription>{activeTileConfig.description}</CardDescription>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setActiveTile(null)}
                  className="border-united-navy text-united-navy hover:bg-united-navy hover:text-white"
                >
                  <X className="h-4 w-4 mr-1" />
                  Close
                </Button>
              </div>
            </CardHeader>
          </Card>

          {/* Content Area */}
          <div className="min-h-[300px]">
            {activeTileConfig.content}
          </div>
        </div>
      )}
    </MedicalServiceMobileLayout>
  );
};

export default RpmCcmServices;
