import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

interface AutoHidePanelSettings {
  compactMode: boolean;
  setCompactMode: (enabled: boolean) => void;
  pinnedPanels: Set<string>;
  pinPanel: (panelId: string) => void;
  unpinPanel: (panelId: string) => void;
  togglePin: (panelId: string) => void;
  isPinned: (panelId: string) => boolean;
}

const AutoHidePanelContext = createContext<AutoHidePanelSettings | undefined>(undefined);

const STORAGE_KEY = 'forecura-compact-mode';
const PINNED_PANELS_KEY = 'forecura-pinned-panels';

export function AutoHidePanelProvider({ children }: { children: React.ReactNode }) {
  const [compactMode, setCompactModeState] = useState(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === 'true';
  });

  const [pinnedPanels, setPinnedPanels] = useState<Set<string>>(() => {
    const stored = localStorage.getItem(PINNED_PANELS_KEY);
    return stored ? new Set(JSON.parse(stored)) : new Set();
  });

  const setCompactMode = useCallback((enabled: boolean) => {
    setCompactModeState(enabled);
    localStorage.setItem(STORAGE_KEY, String(enabled));
  }, []);

  const pinPanel = useCallback((panelId: string) => {
    setPinnedPanels(prev => {
      const next = new Set(prev);
      next.add(panelId);
      localStorage.setItem(PINNED_PANELS_KEY, JSON.stringify([...next]));
      return next;
    });
  }, []);

  const unpinPanel = useCallback((panelId: string) => {
    setPinnedPanels(prev => {
      const next = new Set(prev);
      next.delete(panelId);
      localStorage.setItem(PINNED_PANELS_KEY, JSON.stringify([...next]));
      return next;
    });
  }, []);

  const togglePin = useCallback((panelId: string) => {
    setPinnedPanels(prev => {
      const next = new Set(prev);
      if (next.has(panelId)) {
        next.delete(panelId);
      } else {
        next.add(panelId);
      }
      localStorage.setItem(PINNED_PANELS_KEY, JSON.stringify([...next]));
      return next;
    });
  }, []);

  const isPinned = useCallback((panelId: string) => {
    return pinnedPanels.has(panelId);
  }, [pinnedPanels]);

  return (
    <AutoHidePanelContext.Provider value={{
      compactMode,
      setCompactMode,
      pinnedPanels,
      pinPanel,
      unpinPanel,
      togglePin,
      isPinned
    }}>
      {children}
    </AutoHidePanelContext.Provider>
  );
}

export function useAutoHidePanelSettings() {
  const context = useContext(AutoHidePanelContext);
  if (!context) {
    // Return safe defaults if provider not available
    return {
      compactMode: false,
      setCompactMode: () => {},
      pinnedPanels: new Set<string>(),
      pinPanel: () => {},
      unpinPanel: () => {},
      togglePin: () => {},
      isPinned: () => false
    };
  }
  return context;
}
