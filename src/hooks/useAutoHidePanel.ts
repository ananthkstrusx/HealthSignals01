import { useState, useCallback, useRef, useEffect } from 'react';
import { useAutoHidePanelSettings } from '@/contexts/AutoHidePanelContext';

export type PanelType = 'primary' | 'secondary' | 'debug';
export type PanelOrientation = 'horizontal' | 'vertical';
export type PanelPosition = 'left' | 'right' | 'top' | 'bottom';

export interface AutoHidePanelConfig {
  panelId: string;
  panelType: PanelType;
  autoHide?: boolean;
  defaultPinned?: boolean;
  orientation?: PanelOrientation;
  position?: PanelPosition;
  hideDelay?: number;
  hasActiveAlert?: boolean;
  hasCriticalData?: boolean;
  hasIncompleteInput?: boolean;
  hasValidationError?: boolean;
}

export function useAutoHidePanel(config: AutoHidePanelConfig) {
  const {
    panelId,
    panelType,
    autoHide = true,
    defaultPinned = false,
    hideDelay = 400,
    hasActiveAlert = false,
    hasCriticalData = false,
    hasIncompleteInput = false,
    hasValidationError = false
  } = config;

  const { compactMode, isPinned, togglePin } = useAutoHidePanelSettings();
  const [isExpanded, setIsExpanded] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const hideTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Check if panel should never auto-hide due to safety rules
  const shouldNeverHide = hasActiveAlert || hasCriticalData || hasIncompleteInput || hasValidationError;
  
  // Primary panels don't auto-hide
  const participatesInAutoHide = autoHide && panelType !== 'primary' && compactMode;
  
  // Panel is pinned by user or default
  const pinned = isPinned(panelId) || defaultPinned;

  // Determine if panel should be visible
  const isVisible = !participatesInAutoHide || pinned || isExpanded || isFocused || shouldNeverHide;

  const clearHideTimeout = useCallback(() => {
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
      hideTimeoutRef.current = null;
    }
  }, []);

  const handleMouseEnter = useCallback(() => {
    if (!participatesInAutoHide) return;
    clearHideTimeout();
    setIsExpanded(true);
  }, [participatesInAutoHide, clearHideTimeout]);

  const handleMouseLeave = useCallback(() => {
    if (!participatesInAutoHide || pinned || shouldNeverHide) return;
    clearHideTimeout();
    hideTimeoutRef.current = setTimeout(() => {
      setIsExpanded(false);
    }, hideDelay);
  }, [participatesInAutoHide, pinned, shouldNeverHide, hideDelay, clearHideTimeout]);

  const handleFocus = useCallback(() => {
    if (!participatesInAutoHide) return;
    clearHideTimeout();
    setIsFocused(true);
    setIsExpanded(true);
  }, [participatesInAutoHide, clearHideTimeout]);

  const handleBlur = useCallback((e: React.FocusEvent) => {
    if (!participatesInAutoHide || pinned || shouldNeverHide) return;
    // Check if focus moved to a child element
    if (panelRef.current?.contains(e.relatedTarget as Node)) return;
    setIsFocused(false);
    hideTimeoutRef.current = setTimeout(() => {
      setIsExpanded(false);
    }, hideDelay);
  }, [participatesInAutoHide, pinned, shouldNeverHide, hideDelay]);

  const handleTogglePin = useCallback(() => {
    togglePin(panelId);
  }, [togglePin, panelId]);

  const expandPanel = useCallback(() => {
    setIsExpanded(true);
  }, []);

  const collapsePanel = useCallback(() => {
    if (!pinned && !shouldNeverHide) {
      setIsExpanded(false);
    }
  }, [pinned, shouldNeverHide]);

  // Keyboard shortcut handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setIsExpanded(prev => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => clearHideTimeout();
  }, [clearHideTimeout]);

  // Check for reduced motion preference
  const prefersReducedMotion = typeof window !== 'undefined' 
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches 
    : false;

  // Touch device detection
  const isTouchDevice = typeof window !== 'undefined' 
    ? 'ontouchstart' in window || navigator.maxTouchPoints > 0
    : false;

  return {
    isVisible,
    isExpanded,
    isPinned: pinned,
    participatesInAutoHide,
    shouldNeverHide,
    prefersReducedMotion,
    isTouchDevice,
    panelRef,
    handlers: {
      onMouseEnter: handleMouseEnter,
      onMouseLeave: handleMouseLeave,
      onFocus: handleFocus,
      onBlur: handleBlur
    },
    actions: {
      togglePin: handleTogglePin,
      expand: expandPanel,
      collapse: collapsePanel
    }
  };
}
