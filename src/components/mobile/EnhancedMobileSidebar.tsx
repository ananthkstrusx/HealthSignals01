
import React, { useEffect, useRef } from 'react';
import { Sheet, SheetContent, SheetOverlay, SheetPortal } from '@/components/ui/sheet';
import { useSidebar } from '@/components/ui/sidebar';
import { useMobileDetection } from '@/hooks/useMobileDetection';
import { useMobileCapacitor } from '@/hooks/useMobileCapacitor';
import { useMobileGestures } from '@/hooks/useMobileGestures';

interface EnhancedMobileSidebarProps {
  children: React.ReactNode;
}

export const EnhancedMobileSidebar: React.FC<EnhancedMobileSidebarProps> = ({ children }) => {
  const { open, setOpen } = useSidebar();
  const { isMobile, isNative, deviceType } = useMobileDetection();
  const { triggerHaptic } = useMobileCapacitor();

  // Use the mobile gestures hook for edge swipe functionality
  useMobileGestures({
    onEdgeSwipeRight: () => {
      if (!open) {
        setOpen(true);
        if (isNative) {
          triggerHaptic('medium');
        }
      }
    },
    onSwipeLeft: () => {
      if (open) {
        setOpen(false);
        if (isNative) {
          triggerHaptic('light');
        }
      }
    },
    enabled: isMobile
  });

  const handleOpenChange = async (newOpen: boolean) => {
    if (isNative && !newOpen) {
      await triggerHaptic('light');
    }
    setOpen(newOpen);
  };

  if (!isMobile) {
    return <>{children}</>;
  }

  // Determine width based on device type - make it wider for better UX
  const sidebarWidth = deviceType === 'mobile' ? 'w-[85vw] max-w-[320px]' : 'w-[360px]';

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetPortal>
        <SheetOverlay className="bg-black/60 backdrop-blur-sm z-[9998] fixed inset-0" />
        <SheetContent 
          side="left" 
          className={`
            ${sidebarWidth} p-0 
            mobile-menu
            border-r border-border
            shadow-xl
            z-[9999]
            fixed
            top-0
            left-0
            h-full
            bg-white
            transition-transform duration-300 ease-out
            data-[state=open]:translate-x-0
            data-[state=closed]:-translate-x-full
            overflow-hidden
            flex flex-col
          `}
          style={{
            backgroundColor: '#ffffff',
            color: '#000000',
            zIndex: 9999,
            position: 'fixed',
            top: 0,
            left: 0,
            height: '100vh',
            transform: open ? 'translateX(0)' : 'translateX(-100%)',
            paddingTop: 'env(safe-area-inset-top, 0px)',
            paddingBottom: 'env(safe-area-inset-bottom, 0px)'
          }}
        >
          {/* Mobile-friendly header with close action - extra top margin for notch/status bar */}
          <div className="flex items-center justify-between p-4 pt-6 border-b border-gray-200 bg-white min-h-[60px]">
            <h2 className="text-lg font-semibold text-black">Menu</h2>
            <button
              onClick={() => setOpen(false)}
              className="p-2 rounded-md hover:bg-gray-100 transition-colors"
              aria-label="Close menu"
            >
              <svg className="h-5 w-5 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div 
            className="
              flex-1 overflow-y-auto touch-pan-y p-0
              mobile-menu mobile-sidebar-content
              bg-white
              scrollbar-thin scrollbar-thumb-gray-400 scrollbar-track-transparent
            "
            style={{
              overflowY: 'auto',
              backgroundColor: '#ffffff'
            }}
          >
            {children}
          </div>
        </SheetContent>
      </SheetPortal>
    </Sheet>
  );
};
