import React from 'react';
import { Clock, Sun, Moon, Activity } from 'lucide-react';
import { InfoBanner } from '../components/InfoBanner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CircadianRhythmProvider } from '@/contexts/CircadianRhythmContext';

const CircadianRhythmDashboard = React.lazy(() => import('@/components/circadian/CircadianRhythmDashboard'));

export function CircadianPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Circadian Rhythm Analysis"
        subtitle="Track your body's natural 24-hour biological clock patterns and optimize health based on circadian science."
        icon={Clock}
        gradient="orange"
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/30">
              <Sun className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Peak Performance</p>
              <p className="font-medium text-sm">10 AM - 2 PM</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30">
              <Moon className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Optimal Sleep</p>
              <p className="font-medium text-sm">10 PM - 6 AM</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
              <Activity className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Rhythm Score</p>
              <p className="font-medium text-sm">85%</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <CircadianRhythmProvider>
        <React.Suspense fallback={
          <Card>
            <CardContent className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </CardContent>
          </Card>
        }>
          <CircadianRhythmDashboard />
        </React.Suspense>
      </CircadianRhythmProvider>
    </div>
  );
}
