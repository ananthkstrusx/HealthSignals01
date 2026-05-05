import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Menu, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

interface AIServiceMobileLayoutProps {
  title: string;
  description: string;
  badges?: Array<{
    label: string;
    variant?: 'default' | 'secondary' | 'destructive' | 'outline';
    icon?: React.ComponentType<{ className?: string }>;
  }>;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  showMobileNav?: boolean;
  mobileNavContent?: React.ReactNode;
}

export const AIServiceMobileLayout: React.FC<AIServiceMobileLayoutProps> = ({
  title,
  description,
  badges = [],
  headerActions,
  children,
  className,
  showMobileNav = false,
  mobileNavContent
}) => {
  const [isHeaderExpanded, setIsHeaderExpanded] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  return (
    <div className={cn("min-h-screen bg-background", className)}>
      {/* Mobile Navigation */}
      {showMobileNav && mobileNavContent && (
        <div className="md:hidden">
          <Sheet open={isMobileNavOpen} onOpenChange={setIsMobileNavOpen}>
            <SheetTrigger asChild>
              <Button 
                variant="ghost" 
                size="sm" 
                className="fixed top-4 left-4 z-50 h-9 w-9 p-0 bg-background/80 backdrop-blur border"
              >
                <Menu className="h-4 w-4" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-80 p-0">
              <div className="p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">Navigation</h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsMobileNavOpen(false)}
                    className="h-6 w-6 p-0"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                {mobileNavContent}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      )}

      {/* Main Content */}
      <div className={cn(
        "container mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6",
        showMobileNav && "md:pl-8"
      )}>
        {/* Header Section */}
        <div className="space-y-4">
          {/* Title and Actions */}
          <div className="flex flex-col space-y-3 sm:space-y-0 sm:flex-row sm:justify-between sm:items-start">
            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground leading-tight">
                {title}
              </h1>
              
              {/* Mobile: Collapsible description */}
              <div className="sm:hidden">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsHeaderExpanded(!isHeaderExpanded)}
                  className="h-auto p-0 text-muted-foreground hover:text-foreground"
                >
                  <span className="text-sm mr-2">
                    {isHeaderExpanded ? 'Hide details' : 'Show details'}
                  </span>
                  {isHeaderExpanded ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </Button>
                
                {isHeaderExpanded && (
                  <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                    {description}
                  </p>
                )}
              </div>

              {/* Desktop: Always visible description */}
              <p className="hidden sm:block text-sm sm:text-base text-muted-foreground max-w-3xl leading-relaxed">
                {description}
              </p>
            </div>

            {/* Header Actions */}
            {headerActions && (
              <div className="flex flex-wrap gap-2 sm:flex-nowrap">
                {headerActions}
              </div>
            )}
          </div>

          {/* Badges */}
          {badges.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {badges.map((badge, index) => {
                const IconComponent = badge.icon;
                return (
                  <Badge 
                    key={index}
                    variant={badge.variant || 'outline'} 
                    className="text-xs sm:text-sm px-2 py-1 sm:px-3 sm:py-1.5 whitespace-nowrap"
                  >
                    {IconComponent && (
                      <IconComponent className="w-3 h-3 sm:w-4 sm:h-4 mr-1.5 flex-shrink-0" />
                    )}
                    {badge.label}
                  </Badge>
                );
              })}
            </div>
          )}
        </div>

        {/* Content Area */}
        <div className="space-y-6">
          {children}
        </div>
      </div>
    </div>
  );
};

// Mobile-optimized card component for AI services
export const AIServiceCard: React.FC<{
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  collapsible?: boolean;
  defaultExpanded?: boolean;
  icon?: React.ComponentType<{ className?: string }>;
}> = ({
  title,
  description,
  children,
  className,
  collapsible = false,
  defaultExpanded = true,
  icon: Icon
}) => {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  return (
    <Card className={cn("overflow-hidden", className)}>
      <CardHeader className={cn(
        "pb-3",
        collapsible && "cursor-pointer hover:bg-muted/50 transition-colors"
      )} onClick={collapsible ? () => setIsExpanded(!isExpanded) : undefined}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {Icon && <Icon className="h-5 w-5 text-primary flex-shrink-0" />}
            <div className="min-w-0 flex-1">
              <h3 className="text-lg font-semibold truncate">{title}</h3>
              {description && (
                <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                  {description}
                </p>
              )}
            </div>
          </div>
          {collapsible && (
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0 flex-shrink-0">
              {isExpanded ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </Button>
          )}
        </div>
      </CardHeader>
      
      {(!collapsible || isExpanded) && (
        <CardContent className="pt-0">
          {children}
        </CardContent>
      )}
    </Card>
  );
};

export default AIServiceMobileLayout;