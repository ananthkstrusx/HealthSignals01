import React, { useState } from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TabItem {
  value: string;
  label: string;
  icon?: LucideIcon;
  content: React.ReactNode;
  badge?: string;
  disabled?: boolean;
}

interface MobileHealthTabsProps {
  tabs: TabItem[];
  defaultValue?: string;
  className?: string;
  variant?: 'default' | 'compact';
}

export const MobileHealthTabs: React.FC<MobileHealthTabsProps> = ({
  tabs,
  defaultValue,
  className = "",
  variant = 'default'
}) => {
  const [activeTab, setActiveTab] = useState(defaultValue || tabs[0]?.value);
  const activeTabData = tabs.find(tab => tab.value === activeTab);

  return (
    <div className={className}>
      {/* UA-themed tile grid */}
      <div className={cn(
        "grid gap-3",
        "grid-cols-2 sm:grid-cols-3 md:grid-cols-4",
      )}>
        {tabs.map((tab) => {
          const isSelected = activeTab === tab.value;
          const Icon = tab.icon;
          return (
            <button
              key={tab.value}
              onClick={() => !tab.disabled && setActiveTab(tab.value)}
              disabled={tab.disabled}
              className={cn(
                "relative flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 p-3 transition-all duration-200",
                variant === 'compact' ? 'min-h-[70px]' : 'min-h-[80px]',
                "focus:outline-none focus-visible:ring-2 focus-visible:ring-united-gold focus-visible:ring-offset-2",
                isSelected
                  ? "bg-united-navy border-united-gold text-white shadow-lg scale-[1.02]"
                  : "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white hover:border-united-navy/50 hover:shadow-md",
                tab.disabled && "opacity-50 cursor-not-allowed"
              )}
            >
              {Icon && (
                <Icon className={cn(
                  "h-5 w-5 flex-shrink-0",
                  isSelected ? "text-united-gold" : "text-united-navy dark:text-white"
                )} />
              )}
              <span className={cn(
                "text-xs sm:text-sm font-semibold text-center leading-tight",
                isSelected ? "text-white" : ""
              )}>
                {tab.label}
              </span>
              {tab.badge && (
                <span className={cn(
                  "text-[10px] px-1.5 py-0.5 rounded-full font-medium",
                  isSelected
                    ? "bg-united-gold/20 text-united-gold"
                    : "bg-united-navy/10 text-united-navy dark:bg-white/10 dark:text-white"
                )}>
                  {tab.badge}
                </span>
              )}
              {isSelected && (
                <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-6 h-1 bg-united-gold rounded-full" />
              )}
            </button>
          );
        })}
      </div>

      {/* Selected tile content */}
      {activeTabData && (
        <div className="mt-4 sm:mt-6">
          {activeTabData.content}
        </div>
      )}
    </div>
  );
};
