import { Card, CardContent } from '@/components/ui/card';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  icon?: LucideIcon;
  variant?: 'default' | 'success' | 'warning' | 'error';
}

const variantClasses = {
  default: 'bg-muted/50',
  success: 'bg-green-500/10 border-green-500/20',
  warning: 'bg-yellow-500/10 border-yellow-500/20',
  error: 'bg-red-500/10 border-red-500/20'
};

const textClasses = {
  default: 'text-foreground',
  success: 'text-green-600',
  warning: 'text-yellow-600',
  error: 'text-red-600'
};

export function MetricCard({ 
  label, 
  value, 
  subtitle, 
  icon: Icon,
  variant = 'default' 
}: MetricCardProps) {
  return (
    <Card className={`border ${variantClasses[variant]}`}>
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          {Icon && (
            <div className={`p-2 rounded-lg ${variant === 'default' ? 'bg-primary/10' : ''}`}>
              <Icon className={`h-4 w-4 ${textClasses[variant]}`} />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-xs text-muted-foreground truncate">{label}</p>
            <p className={`text-lg font-bold ${textClasses[variant]}`}>{value}</p>
            {subtitle && (
              <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
