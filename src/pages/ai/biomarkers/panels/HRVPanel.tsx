import React from 'react';
import { Heart, Activity, TrendingUp, BarChart3 } from 'lucide-react';
import { InfoBanner } from '../components/InfoBanner';
import { Card, CardContent } from '@/components/ui/card';

const HRVAnalysisPanel = React.lazy(() => import('@/components/hrv/HRVAnalysisPanel'));

export function HRVPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Heart Rate Variability Analysis"
        subtitle="Advanced HRV metrics including time-domain (SDNN, RMSSD), frequency-domain (LF/HF ratio), and non-linear analysis for autonomic nervous system health assessment."
        icon={Heart}
        gradient="red"
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="p-4 text-center">
            <Heart className="h-6 w-6 text-red-500 mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">SDNN</p>
            <p className="text-lg font-semibold">48ms</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <Activity className="h-6 w-6 text-blue-500 mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">RMSSD</p>
            <p className="text-lg font-semibold">32ms</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <TrendingUp className="h-6 w-6 text-green-500 mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">LF/HF Ratio</p>
            <p className="text-lg font-semibold">1.4</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <BarChart3 className="h-6 w-6 text-purple-500 mx-auto mb-2" />
            <p className="text-xs text-muted-foreground">HRV Score</p>
            <p className="text-lg font-semibold">72</p>
          </CardContent>
        </Card>
      </div>

      <React.Suspense fallback={
        <Card>
          <CardContent className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </CardContent>
        </Card>
      }>
        <HRVAnalysisPanel />
      </React.Suspense>
    </div>
  );
}
