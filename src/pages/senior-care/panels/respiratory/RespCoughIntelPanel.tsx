import { Stethoscope, Droplets, Wind, Moon, TrendingUp, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

export function RespCoughIntelPanel() {
  // Mock cough intelligence data
  const coughData = {
    wetDryIndex: 35, // 0 = pure dry, 100 = pure wet
    coughFrequency: 12, // per hour
    fatigueSlope: -0.15,
    nocturnalDominance: 65, // % of coughs at night
    dryToWetProgression: 'stable',
    morphology: {
      dry: 45,
      wet: 30,
      barking: 10,
      paroxysmal: 10,
      chronicLowEnergy: 5
    }
  };

  return (
    <div className="space-y-6">
      <Card className="bg-gradient-to-r from-orange-500/10 to-amber-500/10 border-orange-500/20">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Stethoscope className="h-5 w-5 text-orange-600" />
                Cough Intelligence
              </CardTitle>
              <CardDescription>
                Detailed cough pattern analysis from FRDE™ engine
              </CardDescription>
            </div>
            <Badge variant="outline" className="bg-orange-50 text-orange-700">Caregiver View</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Wet/Dry Index */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold flex items-center gap-2">
                  <Droplets className="h-4 w-4" />
                  Wet/Dry Index
                </h4>
                <span className="text-lg font-bold">{coughData.wetDryIndex}%</span>
              </div>
              <div className="relative">
                <Progress value={coughData.wetDryIndex} className="h-3" />
                <div className="flex justify-between text-xs text-muted-foreground mt-1">
                  <span>Dry</span>
                  <span>Wet</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Key Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Card className="bg-muted/30">
              <CardContent className="p-4 text-center">
                <Wind className="h-5 w-5 mx-auto mb-2 text-blue-500" />
                <p className="text-xl font-bold">{coughData.coughFrequency}</p>
                <p className="text-xs text-muted-foreground">Coughs/Hour</p>
              </CardContent>
            </Card>
            <Card className="bg-muted/30">
              <CardContent className="p-4 text-center">
                <TrendingUp className="h-5 w-5 mx-auto mb-2 text-green-500" />
                <p className="text-xl font-bold">{coughData.fatigueSlope.toFixed(2)}</p>
                <p className="text-xs text-muted-foreground">Fatigue Slope</p>
              </CardContent>
            </Card>
            <Card className="bg-muted/30">
              <CardContent className="p-4 text-center">
                <Moon className="h-5 w-5 mx-auto mb-2 text-indigo-500" />
                <p className="text-xl font-bold">{coughData.nocturnalDominance}%</p>
                <p className="text-xs text-muted-foreground">Nocturnal</p>
              </CardContent>
            </Card>
            <Card className="bg-muted/30">
              <CardContent className="p-4 text-center">
                <AlertTriangle className="h-5 w-5 mx-auto mb-2 text-amber-500" />
                <p className="text-xl font-bold capitalize">{coughData.dryToWetProgression}</p>
                <p className="text-xs text-muted-foreground">Progression</p>
              </CardContent>
            </Card>
          </div>

          {/* Cough Morphology */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Cough Morphology Classification</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {Object.entries(coughData.morphology).map(([type, percentage]) => (
                <div key={type} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="capitalize">{type.replace(/([A-Z])/g, ' $1').trim()}</span>
                    <span className="font-medium">{percentage}%</span>
                  </div>
                  <Progress value={percentage} className="h-2" />
                </div>
              ))}
            </CardContent>
          </Card>
        </CardContent>
      </Card>
    </div>
  );
}