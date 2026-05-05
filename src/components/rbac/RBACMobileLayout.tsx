import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Shield, LucideIcon } from 'lucide-react';

interface RBACMobileLayoutProps {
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

export const RBACMobileLayout: React.FC<RBACMobileLayoutProps> = ({
  title,
  description,
  icon: Icon = Shield,
  badges = [],
  headerActions,
  children,
  className = ""
}) => {
  return (
    <div className={`space-y-4 sm:space-y-6 ${className}`}>
      {/* Mobile-Optimized Header */}
      <div className="space-y-3 sm:space-y-4">
        <div className="flex flex-col space-y-3 sm:flex-row sm:items-start sm:justify-between sm:space-y-0">
          <div className="space-y-2 sm:space-y-3 flex-1 min-w-0">
            <div className="flex items-center gap-2 sm:gap-3">
              <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-primary flex-shrink-0" />
              <h2 className="text-lg sm:text-xl lg:text-2xl font-bold tracking-tight truncate">
                {title}
              </h2>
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

// Mobile-optimized info card component for RBAC
interface RBACMobileInfoCardProps {
  title: string;
  description: string;
  icon?: LucideIcon;
  variant?: 'default' | 'info' | 'warning' | 'success';
  children?: React.ReactNode;
}

export const RBACMobileInfoCard: React.FC<RBACMobileInfoCardProps> = ({
  title,
  description,
  icon: Icon,
  variant = 'default',
  children
}) => {
  const variantStyles = {
    default: 'border-border bg-card',
    info: 'border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950',
    warning: 'border-yellow-200 bg-yellow-50 dark:border-yellow-800 dark:bg-yellow-950',
    success: 'border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950'
  };

  const iconStyles = {
    default: 'text-foreground',
    info: 'text-blue-600 dark:text-blue-400',
    warning: 'text-yellow-600 dark:text-yellow-400',
    success: 'text-green-600 dark:text-green-400'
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