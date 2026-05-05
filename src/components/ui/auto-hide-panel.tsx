import React, { forwardRef } from 'react';
import { cn } from '@/lib/utils';
import { Pin, PinOff, ChevronLeft, ChevronRight, ChevronUp, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAutoHidePanel, AutoHidePanelConfig, PanelPosition } from '@/hooks/useAutoHidePanel';
import { useAutoHidePanelSettings } from '@/contexts/AutoHidePanelContext';

interface AutoHidePanelProps extends AutoHidePanelConfig {
  children: React.ReactNode;
  className?: string;
  collapsedWidth?: number;
  expandedWidth?: number | string;
  collapsedHeight?: number;
  expandedHeight?: number | string;
  showPinButton?: boolean;
  showTriggerIndicator?: boolean;
  triggerClassName?: string;
  contentClassName?: string;
  title?: string;
}

const positionStyles: Record<PanelPosition, string> = {
  left: 'left-0 top-0 bottom-0',
  right: 'right-0 top-0 bottom-0',
  top: 'top-0 left-0 right-0',
  bottom: 'bottom-0 left-0 right-0'
};

const triggerPositionStyles: Record<PanelPosition, string> = {
  left: 'right-0 top-0 bottom-0 w-3 cursor-e-resize',
  right: 'left-0 top-0 bottom-0 w-3 cursor-w-resize',
  top: 'bottom-0 left-0 right-0 h-3 cursor-s-resize',
  bottom: 'top-0 left-0 right-0 h-3 cursor-n-resize'
};

const ChevronIcon: Record<PanelPosition, typeof ChevronLeft> = {
  left: ChevronRight,
  right: ChevronLeft,
  top: ChevronDown,
  bottom: ChevronUp
};

export const AutoHidePanel = forwardRef<HTMLDivElement, AutoHidePanelProps>(({
  children,
  className,
  panelId,
  panelType = 'secondary',
  autoHide = true,
  defaultPinned = false,
  orientation = 'vertical',
  position = 'left',
  hideDelay = 400,
  hasActiveAlert = false,
  hasCriticalData = false,
  hasIncompleteInput = false,
  hasValidationError = false,
  collapsedWidth = 12,
  expandedWidth = 280,
  collapsedHeight = 12,
  expandedHeight = 'auto',
  showPinButton = true,
  showTriggerIndicator = true,
  triggerClassName,
  contentClassName,
  title
}, ref) => {
  const { compactMode } = useAutoHidePanelSettings();
  
  const {
    isVisible,
    isPinned,
    participatesInAutoHide,
    prefersReducedMotion,
    isTouchDevice,
    panelRef,
    handlers,
    actions
  } = useAutoHidePanel({
    panelId,
    panelType,
    autoHide,
    defaultPinned,
    orientation,
    position,
    hideDelay,
    hasActiveAlert,
    hasCriticalData,
    hasIncompleteInput,
    hasValidationError
  });

  const isHorizontal = orientation === 'horizontal';
  const Chevron = ChevronIcon[position];

  // Touch device handling
  const handleTouchStart = (e: React.TouchEvent) => {
    if (!isTouchDevice || !participatesInAutoHide) return;
    actions.expand();
  };

  const handleTouchOutside = () => {
    if (!isTouchDevice || !participatesInAutoHide || isPinned) return;
    actions.collapse();
  };

  // If not in compact mode or panel doesn't participate, render normally
  if (!participatesInAutoHide) {
    return (
      <div ref={ref} className={className}>
        {children}
      </div>
    );
  }

  const animationDuration = prefersReducedMotion ? '0ms' : '180ms';

  return (
    <div
      ref={panelRef}
      className={cn(
        'relative group',
        className
      )}
      {...handlers}
      onTouchStart={handleTouchStart}
      role="region"
      aria-expanded={isVisible}
      aria-hidden={!isVisible}
      aria-label={title || `${panelType} panel`}
    >
      {/* Collapsed Edge Strip / Trigger Zone */}
      {!isVisible && (
        <div
          className={cn(
            'absolute z-10 flex items-center justify-center',
            'bg-gradient-to-r from-muted/40 to-transparent',
            'hover:from-muted/60 hover:to-muted/20',
            'transition-colors duration-150',
            triggerPositionStyles[position],
            triggerClassName
          )}
          style={{
            minWidth: isHorizontal ? undefined : `${collapsedWidth}px`,
            minHeight: isHorizontal ? `${collapsedHeight}px` : undefined
          }}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              actions.expand();
            }
          }}
        >
          {showTriggerIndicator && (
            <Chevron className="w-3 h-3 text-muted-foreground/50 group-hover:text-muted-foreground transition-colors" />
          )}
        </div>
      )}

      {/* Panel Content */}
      <div
        className={cn(
          'overflow-hidden',
          'transition-all ease-out',
          isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none',
          contentClassName
        )}
        style={{
          transitionDuration: animationDuration,
          width: isHorizontal ? undefined : (isVisible ? expandedWidth : 0),
          height: isHorizontal ? (isVisible ? expandedHeight : 0) : undefined,
          transform: isVisible ? 'translateX(0) translateY(0)' : 
            position === 'left' ? 'translateX(-100%)' :
            position === 'right' ? 'translateX(100%)' :
            position === 'top' ? 'translateY(-100%)' :
            'translateY(100%)'
        }}
      >
        {/* Panel Header with Pin */}
        {showPinButton && isVisible && (
          <div className="flex items-center justify-between px-3 py-2 border-b border-border/50 bg-muted/30">
            {title && (
              <span className="text-xs font-medium text-muted-foreground">{title}</span>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 ml-auto"
              onClick={actions.togglePin}
              aria-label={isPinned ? 'Unpin panel' : 'Pin panel'}
            >
              {isPinned ? (
                <Pin className="h-3 w-3 text-primary" />
              ) : (
                <PinOff className="h-3 w-3 text-muted-foreground" />
              )}
            </Button>
          </div>
        )}

        {/* Actual Content */}
        <div className="h-full">
          {children}
        </div>
      </div>

      {/* Shadow/Elevation when expanded */}
      {isVisible && (
        <div
          className={cn(
            'absolute inset-0 -z-10 rounded-lg',
            'shadow-lg shadow-black/5 dark:shadow-black/20',
            'pointer-events-none'
          )}
          style={{
            transitionDuration: animationDuration
          }}
        />
      )}
    </div>
  );
});

AutoHidePanel.displayName = 'AutoHidePanel';

// Compact Mode Toggle Component
export function CompactModeToggle({ className }: { className?: string }) {
  const { compactMode, setCompactMode } = useAutoHidePanelSettings();

  return (
    <Button
      variant="ghost"
      size="sm"
      className={cn('gap-2', className)}
      onClick={() => setCompactMode(!compactMode)}
      aria-pressed={compactMode}
    >
      {compactMode ? (
        <>
          <ChevronRight className="h-4 w-4" />
          <span className="text-xs">Expand Panels</span>
        </>
      ) : (
        <>
          <ChevronLeft className="h-4 w-4" />
          <span className="text-xs">Compact Mode</span>
        </>
      )}
    </Button>
  );
}
