import React, { useState } from 'react';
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

interface MobileOrganizationTabsProps {
  tabs: TabItem[];
  defaultValue?: string;
  className?: string;
  variant?: 'default' | 'compact';
}

export const MobileOrganizationTabs: React.FC<MobileOrganizationTabsProps> = ({
  tabs,
  defaultValue,
  className = "",
  variant = 'default'
}) => {
  const [isTabsExpanded, setIsTabsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState(defaultValue || tabs[0]?.value);

  const activeTabData = tabs.find(tab => tab.value === activeTab);

  const MobileAccordion = () => (
    <div className="sm:hidden space-y-2">
      <Button
        variant="outline"
        onClick={() => setIsTabsExpanded(!isTabsExpanded)}
        className={`w-full justify-between min-h-[44px] ${
          activeTabData ? 'bg-[#0B2347] text-white border-[#0B2347] hover:bg-[#0B2347]/90 hover:text-white' : ''
        }`}
      >
        <div className="flex items-center gap-2">
          {activeTabData?.icon && <activeTabData.icon className="h-4 w-4" />}
          <span>{activeTabData?.label}</span>
          {activeTabData?.badge && (
            <span className="bg-white/20 text-white text-xs px-2 py-0.5 rounded-full">
              {activeTabData.badge}
            </span>
          )}
        </div>
        {isTabsExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </Button>

      {isTabsExpanded && (
        <div className="space-y-1 border border-gray-200 rounded-xl p-2 bg-white">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.value;
            return (
              <button
                key={tab.value}
                onClick={() => {
                  setActiveTab(tab.value);
                  setIsTabsExpanded(false);
                }}
                disabled={tab.disabled}
                className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-all min-h-[44px] ${
                  isActive
                    ? 'bg-[#0B2347] text-white'
                    : 'bg-white text-gray-900 hover:bg-gray-50'
                } ${tab.disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {tab.icon && <tab.icon className={`h-4 w-4 ${isActive ? 'text-white' : 'text-gray-700'}`} />}
                <span className="flex-1 text-left">{tab.label}</span>
                {tab.badge && (
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    isActive ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'
                  }`}>
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

  const TileGrid = () => (
    <div className="hidden sm:block">
      <div className={`grid gap-3 ${
        tabs.length <= 3 ? 'grid-cols-3' : 'grid-cols-2 md:grid-cols-4'
      }`}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.value;
          return (
            <button
              key={tab.value}
              onClick={() => setActiveTab(tab.value)}
              disabled={tab.disabled}
              className={`flex items-center justify-center gap-2 px-3 py-3 rounded-xl text-sm font-medium transition-all min-h-[44px] ${
                isActive
                  ? 'bg-[#0B2347] text-white border border-[#0B2347] shadow-md'
                  : 'bg-white text-gray-900 border border-gray-200 hover:border-[#0B2347]/30'
              } ${tab.disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {tab.icon && <tab.icon className={`${variant === 'compact' ? 'h-3 w-3' : 'h-4 w-4'} ${isActive ? 'text-white' : 'text-gray-700'}`} />}
              <span>{tab.label}</span>
              {tab.badge && (
                <span className={`text-xs px-2 py-0.5 rounded-full ${
                  isActive ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'
                }`}>
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className={className}>
      <MobileAccordion />
      <TileGrid />
      <div className="mt-4 sm:mt-6">
        {activeTabData?.content}
      </div>
    </div>
  );
};
