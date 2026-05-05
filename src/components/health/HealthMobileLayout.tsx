import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Heart, LucideIcon } from 'lucide-react';

interface HealthMobileLayoutProps {
  title: string;
  description: string;
  icon?: LucideIcon;
  badges?: Array<{
    label: string;
    variant?: 'default' | 'secondary' | 'destructive' | 'outline';
    icon?: LucideIcon;
  }>;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const HealthMobileLayout: React.FC<HealthMobileLayoutProps> = ({
  title,
  description,
  icon: Icon = Heart,
  badges = [],
  headerActions,
  children,
  className = ""
}) => {
  return (
    <div className={`container mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6 ${className}`}>
      {/* Mobile-Optimized Header */}
      <div className="space-y-3 sm:space-y-4">
        <div className="flex flex-col space-y-3 sm:flex-row sm:items-start sm:justify-between sm:space-y-0">
          <div className="space-y-2 sm:space-y-3 flex-1 min-w-0">
            <div className="flex items-center gap-2 sm:gap-3">
              <Icon className="h-6 w-6 sm:h-8 sm:w-8 text-united-navy dark:text-united-gold flex-shrink-0" />
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight truncate text-united-navy dark:text-white">
                {title}
              </h1>
            </div>
            
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              {description}
            </p>
          </div>
          
          {headerActions && (
            <div className="flex-shrink-0 self-start">
              {headerActions}
            </div>
          )}
        </div>

        {/* Mobile-Friendly Badges */}
        {badges.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {badges.map((badge, index) => (
              <Badge 
                key={index} 
                variant={badge.variant || 'default'}
                className="flex items-center gap-1 text-xs sm:text-sm py-1 px-2 sm:px-3"
              >
                {badge.icon && <badge.icon className="h-3 w-3 sm:h-4 sm:w-4" />}
                {badge.label}
              </Badge>
            ))}
          </div>
        )}
      </div>

      {/* Content Area */}
      <div className="space-y-4 sm:space-y-6">
        {children}
      </div>
    </div>
  );
};

// Mobile-optimized info card component for health data
interface HealthMobileInfoCardProps {
  title: string;
  description: string;
  icon?: LucideIcon;
  variant?: 'default' | 'info' | 'warning' | 'success';
  children?: React.ReactNode;
}

export const HealthMobileInfoCard: React.FC<HealthMobileInfoCardProps> = ({
  title,
  description,
  icon: Icon,
  variant = 'default',
  children
}) => {
  const variantStyles = {
    default: 'border-border bg-card',
    info: 'border-united-navy/20 bg-united-navy/5',
    warning: 'border-united-gold/30 bg-united-gold/10',
    success: 'border-green-200 bg-green-50'
  };

  const iconStyles = {
    default: 'text-foreground',
    info: 'text-united-navy',
    warning: 'text-united-gold-muted',
    success: 'text-green-600'
  };

  return (
    <Card className={variantStyles[variant]}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
          {Icon && <Icon className={`h-4 w-4 sm:h-5 sm:w-5 ${iconStyles[variant]}`} />}
          {title}
        </CardTitle>
        <CardDescription className="text-sm">
          {description}
        </CardDescription>
      </CardHeader>
      {children && (
        <CardContent className="pt-0">
          {children}
        </CardContent>
      )}
    </Card>
  );
};