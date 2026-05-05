/**
 * TodayForecastPanel Component
 * Time-of-day emphasis rotation with same underlying guidance
 * Morning: hydration, Midday: activity, Evening: recovery, Night: rest
 * Encouraging, observational tone (never directive)
 */

import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Droplets, Activity, Moon, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

type TimeOfDay = 'morning' | 'midday' | 'evening' | 'night';

interface ForecastEmphasis {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  message: string;
  colorClass: string;
}

const getTimeOfDay = (): TimeOfDay => {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 17) return 'midday';
  if (hour >= 17 && hour < 22) return 'evening';
  return 'night';
};

const forecastConfig: Record<TimeOfDay, ForecastEmphasis> = {
  morning: {
    icon: Droplets,
    title: 'Hydration Focus',
    message: 'Your body responds well to consistent hydration in the morning hours. Consider starting with water before your first coffee.',
    colorClass: 'text-info',
  },
  midday: {
    icon: Activity,
    title: 'Activity Window',
    message: 'Midday is often your peak activity period. Brief movement breaks can support your cardiovascular patterns.',
    colorClass: 'text-success',
  },
  evening: {
    icon: Moon,
    title: 'Recovery Time',
    message: 'As evening approaches, your body begins transitioning toward recovery. Gentle activities support this natural rhythm.',
    colorClass: 'text-primary',
  },
  night: {
    icon: Sparkles,
    title: 'Rest & Restore',
    message: 'Nighttime is when your body does its deepest restoration work. Quality rest supports your overall health patterns.',
    colorClass: 'text-muted-foreground',
  },
};

interface TodayForecastPanelProps {
  className?: string;
}

export const TodayForecastPanel = ({ className }: TodayForecastPanelProps) => {
  const timeOfDay = useMemo(() => getTimeOfDay(), []);
  const forecast = forecastConfig[timeOfDay];
  const Icon = forecast.icon;

  return (
    <Card className={cn("", className)}>
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-medium flex items-center gap-2">
          <Icon className={cn("h-4 w-4", forecast.colorClass)} />
          Today's Focus: {forecast.title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {forecast.message}
        </p>
      </CardContent>
    </Card>
  );
};

export default TodayForecastPanel;
