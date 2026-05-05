import { Target, TrendingUp, Award, Calendar } from 'lucide-react';
import { InfoBanner } from '../components/InfoBanner';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { HealthGoalsTrackerTab } from '@/components/ai-biomarkers/HealthGoalsTrackerTab';

export function GoalsTrackerPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Health Goals Tracker"
        subtitle="Set personalized health targets, track your progress, and receive AI-powered recommendations to achieve optimal biomarker levels."
        icon={Target}
        gradient="green"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <Target className="h-5 w-5 text-green-500" />
              <span className="text-xs text-muted-foreground">Heart Rate</span>
            </div>
            <Progress value={75} className="h-2 mb-2" />
            <p className="text-xs text-muted-foreground">75% to goal</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <TrendingUp className="h-5 w-5 text-blue-500" />
              <span className="text-xs text-muted-foreground">Blood Pressure</span>
            </div>
            <Progress value={60} className="h-2 mb-2" />
            <p className="text-xs text-muted-foreground">60% to goal</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <Award className="h-5 w-5 text-amber-500" />
              <span className="text-xs text-muted-foreground">HbA1c</span>
            </div>
            <Progress value={90} className="h-2 mb-2" />
            <p className="text-xs text-muted-foreground">90% to goal</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <Calendar className="h-5 w-5 text-purple-500" />
              <span className="text-xs text-muted-foreground">Streak</span>
            </div>
            <p className="text-2xl font-bold">14</p>
            <p className="text-xs text-muted-foreground">days active</p>
          </CardContent>
        </Card>
      </div>

      <HealthGoalsTrackerTab />
    </div>
  );
}
