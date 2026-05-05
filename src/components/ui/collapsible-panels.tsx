import React from 'react';
import { cn } from '@/lib/utils';
import { useAutoHidePanelSettings } from '@/contexts/AutoHidePanelContext';
import { AutoHidePanel } from '@/components/ui/auto-hide-panel';
import { PanelType, PanelPosition } from '@/hooks/useAutoHidePanel';

interface CollapsibleSidePanelProps {
  children: React.ReactNode;
  panelId: string;
  title?: string;
  position?: PanelPosition;
  panelType?: PanelType;
  className?: string;
  expandedWidth?: number | string;
  defaultPinned?: boolean;
  hasActiveAlert?: boolean;
  hasCriticalData?: boolean;
}

/**
 * CollapsibleSidePanel - Easy-to-use wrapper for auto-hide panels
 * 
 * Usage:
 * <CollapsibleSidePanel panelId="filters" title="Filters" position="left">
 *   <FilterContent />
 * </CollapsibleSidePanel>
 */
export function CollapsibleSidePanel({
  children,
  panelId,
  title,
  position = 'left',
  panelType = 'secondary',
  className,
  expandedWidth = 280,
  defaultPinned = false,
  hasActiveAlert = false,
  hasCriticalData = false
}: CollapsibleSidePanelProps) {
  const { compactMode } = useAutoHidePanelSettings();

  // If not in compact mode, render children directly
  if (!compactMode) {
    return (
      <div className={cn('bg-card rounded-lg border shadow-sm', className)}>
        {title && (
          <div className="px-4 py-3 border-b">
            <h3 className="text-sm font-medium">{title}</h3>
          </div>
        )}
        {children}
      </div>
    );
  }

  return (
    <AutoHidePanel
      panelId={panelId}
      panelType={panelType}
      position={position}
      title={title}
      expandedWidth={expandedWidth}
      defaultPinned={defaultPinned}
      hasActiveAlert={hasActiveAlert}
      hasCriticalData={hasCriticalData}
      className={cn('bg-card rounded-lg border shadow-sm', className)}
    >
      {children}
    </AutoHidePanel>
  );
}

interface CollapsibleFilterPanelProps {
  children: React.ReactNode;
  panelId?: string;
  title?: string;
  className?: string;
}

/**
 * Pre-configured filter panel that collapses to the left
 */
export function CollapsibleFilterPanel({
  children,
  panelId = 'filters',
  title = 'Filters',
  className
}: CollapsibleFilterPanelProps) {
  return (
    <CollapsibleSidePanel
      panelId={panelId}
      title={title}
      position="left"
      panelType="secondary"
      expandedWidth={260}
      className={className}
    >
      {children}
    </CollapsibleSidePanel>
  );
}

interface CollapsibleAnalyticsPanelProps {
  children: React.ReactNode;
  panelId?: string;
  title?: string;
  className?: string;
}

/**
 * Pre-configured analytics panel that collapses to the right
 */
export function CollapsibleAnalyticsPanel({
  children,
  panelId = 'analytics',
  title = 'Analytics',
  className
}: CollapsibleAnalyticsPanelProps) {
  return (
    <CollapsibleSidePanel
      panelId={panelId}
      title={title}
      position="right"
      panelType="secondary"
      expandedWidth={320}
      className={className}
    >
      {children}
    </CollapsibleSidePanel>
  );
}

interface CollapsibleDebugPanelProps {
  children: React.ReactNode;
  panelId?: string;
  title?: string;
  className?: string;
}

/**
 * Pre-configured debug panel that collapses to the bottom
 */
export function CollapsibleDebugPanel({
  children,
  panelId = 'debug',
  title = 'Debug',
  className
}: CollapsibleDebugPanelProps) {
  return (
    <CollapsibleSidePanel
      panelId={panelId}
      title={title}
      position="bottom"
      panelType="debug"
      expandedWidth="100%"
      className={className}
    >
      {children}
    </CollapsibleSidePanel>
  );
}
