import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

interface ResultCardProps {
  metric: string;
  value: number | string;
  unit?: string;
  confidence?: number;
  trend?: 'up' | 'down' | 'stable';
  normalRange?: { min: number; max: number };
  isGood?: boolean;
}

export function ResultCard({ 
  metric, 
  value, 
  unit, 
  confidence, 
  trend,
  normalRange,
  isGood = true
}: ResultCardProps) {
  const numValue = typeof value === 'string' ? parseFloat(value) : value;
  const isInRange = normalRange 
    ? numValue >= normalRange.min && numValue <= normalRange.max
    : true;

  const getTrendIcon = () => {
    switch (trend) {
      case 'up':
        return <TrendingUp className={`h-4 w-4 ${isGood ? 'text-green-500' : 'text-red-500'}`} />;
      case 'down':
        return <TrendingDown className={`h-4 w-4 ${isGood ? 'text-green-500' : 'text-red-500'}`} />;
      default:
        return <Minus className="h-4 w-4 text-muted-foreground" />;
    }
  };

  return (
    <Card className={`transition-all hover:shadow-md ${
      isInRange ? 'border-border' : 'border-yellow-500/50 bg-yellow-500/5'
    }`}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-muted-foreground">{metric}</span>
          {trend && getTrendIcon()}
        </div>
        
        <div className="flex items-baseline gap-2 mb-3">
          <span className="text-2xl font-bold">
            {typeof value === 'number' ? value.toFixed(1) : value}
          </span>
          {unit && <span className="text-sm text-muted-foreground">{unit}</span>}
        </div>
        
        {confidence !== undefined && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Confidence</span>
              <span className="font-medium">{Math.round(confidence * 100)}%</span>
            </div>
            <Progress value={confidence * 100} className="h-1.5" />
          </div>
        )}
        
        {normalRange && (
          <div className="mt-2 text-xs text-muted-foreground">
            Normal: {normalRange.min} - {normalRange.max} {unit}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
