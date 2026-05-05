import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { LucideIcon } from 'lucide-react';

interface TabItem {
  value: string;
  label: string;
  icon?: LucideIcon;
  content: React.ReactNode;
  badge?: string;
  disabled?: boolean;
}

interface MobileInteroperabilityTabsProps {
  tabs: TabItem[];
  defaultValue?: string;
  className?: string;
  variant?: 'default' | 'compact';
}

export const MobileInteroperabilityTabs: React.FC<MobileInteroperabilityTabsProps> = ({
  tabs,
  defaultValue,
  className = "",
  variant = 'default'
}) => {
  const [isTabsExpanded, setIsTabsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState(defaultValue || tabs[0]?.value);

  const activeTabData = tabs.find(tab => tab.value === activeTab);

  // Mobile accordion-style tabs for small screens
  const MobileAccordionTabs = () => (
    <div className="sm:hidden space-y-2">
      <Button
        variant="outline"
        onClick={() => setIsTabsExpanded(!isTabsExpanded)}
        className="w-full justify-between min-h-[44px] touch-manipulation"
      >
        <div className="flex items-center gap-2">
          {activeTabData?.icon && <activeTabData.icon className="h-4 w-4" />}
          <span className="text-sm font-medium">{activeTabData?.label}</span>
          {activeTabData?.badge && (
            <span className="bg-primary text-primary-foreground text-xs px-2 py-0.5 rounded-full">
              {activeTabData.badge}
            </span>
          )}
        </div>
        {isTabsExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </Button>

      {isTabsExpanded && (
        <div className="space-y-1 border rounded-lg p-2 bg-background shadow-sm">
          {tabs.map((tab) => (
            <Button
              key={tab.value}
              variant={activeTab === tab.value ? 'default' : 'ghost'}
              onClick={() => {
                setActiveTab(tab.value);
                setIsTabsExpanded(false);
              }}
              disabled={tab.disabled}
              className="w-full justify-start min-h-[44px] touch-manipulation"
            >
              <div className="flex items-center gap-2 w-full">
                {tab.icon && <tab.icon className="h-4 w-4 flex-shrink-0" />}
                <span className="flex-1 text-left truncate">{tab.label}</span>
                {tab.badge && (
                  <span className="bg-muted text-muted-foreground text-xs px-2 py-0.5 rounded-full flex-shrink-0">
                    {tab.badge}
                  </span>
                )}
              </div>
            </Button>
          ))}
        </div>
      )}

      <div className="mt-4">
        {activeTabData?.content}
      </div>
    </div>
  );

  // Responsive tabs that wrap on mobile
  const ResponsiveTabs = () => (
    <Tabs 
      value={activeTab} 
      onValueChange={setActiveTab}
      className={className}
    >
      {/* Desktop/Tablet tabs - hidden on mobile */}
      <div className="hidden sm:block overflow-x-auto -mx-1 px-1">
        <TabsList className={`flex flex-wrap gap-1 h-auto p-1 w-full ${variant === 'compact' ? 'min-h-9' : 'min-h-10'}`}>
          {tabs.map((tab) => (
            <TabsTrigger 
              key={tab.value} 
              value={tab.value}
              disabled={tab.disabled}
              className={`flex items-center gap-1 sm:gap-2 ${variant === 'compact' ? 'text-xs px-2 py-1.5' : 'text-sm px-3 py-2'} whitespace-nowrap min-h-[40px] touch-manipulation`}
            >
              {tab.icon && <tab.icon className={variant === 'compact' ? 'h-3 w-3' : 'h-4 w-4'} />}
              <span>{tab.label}</span>
              {tab.badge && (
                <span className={`bg-muted text-muted-foreground rounded-full ${
                  variant === 'compact' ? 'text-xs px-1.5 py-0.5' : 'text-xs px-2 py-0.5'
                }`}>
                  {tab.badge}
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>

      {/* Mobile accordion tabs */}
      <MobileAccordionTabs />

      {/* Tab content - for desktop/tablet */}
      <div className="hidden sm:block">
        {tabs.map((tab) => (
          <TabsContent key={tab.value} value={tab.value} className="mt-4 sm:mt-6">
            {tab.content}
          </TabsContent>
        ))}
      </div>
    </Tabs>
  );

  return <ResponsiveTabs />;
};