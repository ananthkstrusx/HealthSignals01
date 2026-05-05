import React, { useState, useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

interface TabItem {
  value: string;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  content: React.ReactNode;
  disabled?: boolean;
  badge?: string;
}

interface MobileOptimizedTabsProps {
  tabs: TabItem[];
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  className?: string;
  orientation?: 'horizontal' | 'vertical';
  variant?: 'default' | 'pills' | 'underline';
}

export const MobileOptimizedTabs: React.FC<MobileOptimizedTabsProps> = ({
  tabs,
  defaultValue,
  value,
  onValueChange,
  className,
  orientation = 'horizontal',
  variant = 'default'
}) => {
  const [activeTab, setActiveTab] = useState(value || defaultValue || tabs[0]?.value);
  const [showOverflow, setShowOverflow] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const tabsListRef = useRef<HTMLDivElement>(null);

  const handleTabChange = (tabValue: string) => {
    setActiveTab(tabValue);
    onValueChange?.(tabValue);
  };

  const checkScroll = () => {
    if (scrollContainerRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
      setCanScrollLeft(scrollLeft > 0);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 1);
      setShowOverflow(scrollWidth > clientWidth);
    }
  };

  const scrollTabs = (direction: 'left' | 'right') => {
    if (scrollContainerRef.current) {
      const scrollAmount = 200;
      const newScrollLeft = scrollContainerRef.current.scrollLeft + 
        (direction === 'right' ? scrollAmount : -scrollAmount);
      
      scrollContainerRef.current.scrollTo({
        left: newScrollLeft,
        behavior: 'smooth'
      });
    }
  };

  useEffect(() => {
    const checkScrollDebounced = () => {
      requestAnimationFrame(checkScroll);
    };

    const container = scrollContainerRef.current;
    if (container) {
      container.addEventListener('scroll', checkScrollDebounced);
      checkScrollDebounced();

      // Check on resize
      const resizeObserver = new ResizeObserver(checkScrollDebounced);
      resizeObserver.observe(container);

      return () => {
        container.removeEventListener('scroll', checkScrollDebounced);
        resizeObserver.disconnect();
      };
    }
  }, [tabs]);

  useEffect(() => {
    if (value !== undefined) {
      setActiveTab(value);
    }
  }, [value]);

  // Mobile breakpoint detection
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const visibleTabs = tabs.slice(0, isMobile ? 3 : 6);
  const overflowTabs = tabs.slice(isMobile ? 3 : 6);
  const hasOverflow = overflowTabs.length > 0;

  if (orientation === 'vertical') {
    return (
      <div className={cn("flex flex-col md:flex-row gap-4", className)}>
        {/* Mobile: Horizontal scrolling tabs */}
        <div className="block md:hidden">
          <div className="relative">
            {canScrollLeft && (
              <Button
                variant="ghost"
                size="sm"
                className="absolute left-0 top-1/2 -translate-y-1/2 z-10 h-8 w-8 p-0 bg-background/80 backdrop-blur"
                onClick={() => scrollTabs('left')}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
            )}
            
            <div
              ref={scrollContainerRef}
              className="flex gap-1 overflow-x-auto scrollbar-hide py-2 px-8"
            >
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.value}
                    onClick={() => handleTabChange(tab.value)}
                    disabled={tab.disabled}
                    className={cn(
                      "flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md whitespace-nowrap transition-colors min-h-[36px]",
                      "disabled:opacity-50 disabled:cursor-not-allowed",
                      activeTab === tab.value
                        ? "bg-united-navy text-white"
                        : "bg-muted hover:bg-muted/80"
                    )}
                  >
                    {Icon && <Icon className="h-4 w-4 flex-shrink-0" />}
                    <span className="truncate">{tab.label}</span>
                    {tab.badge && (
                      <span className="ml-1 px-1.5 py-0.5 text-xs bg-background/20 rounded">
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {canScrollRight && (
              <Button
                variant="ghost"
                size="sm"
                className="absolute right-0 top-1/2 -translate-y-1/2 z-10 h-8 w-8 p-0 bg-background/80 backdrop-blur"
                onClick={() => scrollTabs('right')}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        {/* Desktop: Vertical sidebar */}
        <div className="hidden md:block w-64 flex-shrink-0">
          <div className="space-y-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.value}
                  onClick={() => handleTabChange(tab.value)}
                  disabled={tab.disabled}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md transition-colors",
                    "disabled:opacity-50 disabled:cursor-not-allowed",
                    activeTab === tab.value
                      ? "bg-united-navy text-white"
                      : "hover:bg-muted"
                  )}
                >
                  {Icon && <Icon className="h-4 w-4 flex-shrink-0" />}
                  <span className="flex-1 text-left truncate">{tab.label}</span>
                  {tab.badge && (
                    <span className="px-2 py-0.5 text-xs bg-muted rounded">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {tabs.map((tab) => (
            <div
              key={tab.value}
              className={cn(
                "space-y-4",
                activeTab === tab.value ? "block" : "hidden"
              )}
            >
              {tab.content}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <Tabs 
      value={activeTab} 
      onValueChange={handleTabChange}
      className={cn("w-full", className)}
    >
      <div className="relative w-full overflow-hidden">
        {/* Mobile: Horizontal scrollable layout */}
        <div className="md:hidden">
          <div className="relative">
            {showOverflow && canScrollLeft && (
              <Button
                variant="ghost"
                size="sm"
                className="absolute left-0 top-1/2 -translate-y-1/2 z-10 h-8 w-8 p-0 bg-background/95 backdrop-blur shadow-md"
                onClick={() => scrollTabs('left')}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
            )}
            
            <div
              ref={scrollContainerRef}
              className="flex gap-2 overflow-x-auto scrollbar-hide py-2 px-1 snap-x snap-mandatory"
            >
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.value}
                    onClick={() => handleTabChange(tab.value)}
                    disabled={tab.disabled}
                    className={cn(
                      "flex flex-col items-center gap-1.5 px-3 py-2.5 text-xs font-medium rounded-lg transition-all snap-start flex-shrink-0",
                      "min-w-[90px] max-w-[110px] min-h-[75px]",
                      "disabled:opacity-50 disabled:cursor-not-allowed",
                      activeTab === tab.value
                        ? "bg-united-navy text-white shadow-sm"
                        : "bg-muted hover:bg-muted/80"
                    )}
                  >
                    {Icon && <Icon className="h-4 w-4 flex-shrink-0" />}
                    <span className="text-center leading-tight text-[10px] line-clamp-2 break-words w-full">
                      {tab.label}
                    </span>
                    {tab.badge && (
                      <span className="px-1.5 py-0.5 text-[9px] bg-background/20 rounded whitespace-nowrap">
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {showOverflow && canScrollRight && (
              <Button
                variant="ghost"
                size="sm"
                className="absolute right-0 top-1/2 -translate-y-1/2 z-10 h-8 w-8 p-0 bg-background/95 backdrop-blur shadow-md"
                onClick={() => scrollTabs('right')}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        {/* Tablet & Desktop: Grid layout */}
        <TabsList className={cn(
          "hidden md:grid gap-3 h-auto p-2 w-full",
          "grid-cols-[repeat(auto-fit,minmax(140px,1fr))]",
          variant === 'pills' && "bg-transparent",
          variant === 'underline' && "bg-transparent border-b border-border gap-0 pb-0"
        )}>
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                disabled={tab.disabled}
                className={cn(
                  "flex flex-col items-center justify-center gap-1.5 px-3 py-3 text-sm font-medium min-h-[70px] transition-all",
                  "whitespace-normal text-center break-words",
                  variant === 'pills' && "rounded-lg data-[state=active]:bg-united-navy data-[state=active]:text-white",
                  variant === 'underline' && "border-b-2 border-transparent data-[state=active]:border-united-navy rounded-none bg-transparent"
                )}
              >
                {Icon && <Icon className="h-4 w-4 flex-shrink-0" />}
                <span className="text-center leading-tight text-xs lg:text-sm line-clamp-2">
                  {tab.label}
                </span>
                {tab.badge && (
                  <span className="px-1.5 py-0.5 text-[10px] bg-united-navy/10 rounded flex-shrink-0 whitespace-nowrap">
                    {tab.badge}
                  </span>
                )}
              </TabsTrigger>
            );
          })}
        </TabsList>
      </div>

      {/* Tab Content */}
      <div className="mt-4 w-full overflow-hidden">
        {tabs.map((tab) => (
          <TabsContent 
            key={tab.value} 
            value={tab.value} 
            className="space-y-4 mt-0 w-full overflow-x-auto"
          >
            {tab.content}
          </TabsContent>
        ))}
      </div>
    </Tabs>
  );
};

export default MobileOptimizedTabs;