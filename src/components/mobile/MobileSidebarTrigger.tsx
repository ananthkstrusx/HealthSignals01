
import React from 'react';
import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSidebar } from '@/components/ui/sidebar';
import { useMobileDetection } from '@/hooks/useMobileDetection';
import { useMobileCapacitor } from '@/hooks/useMobileCapacitor';

export const MobileSidebarTrigger: React.FC = () => {
  const { toggleSidebar } = useSidebar();
  const { isMobile, isNative } = useMobileDetection();
  const { triggerHaptic } = useMobileCapacitor();

  const handleToggle = async () => {
    // Trigger haptic feedback for native apps
    if (isNative) {
      await triggerHaptic('light');
    }
    toggleSidebar();
  };

  if (!isMobile) return null;

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={handleToggle}
      className="
        h-11 w-11 
        touch-manipulation
        active:scale-95 
        active:bg-accent/50
        transition-all duration-150
        hover:bg-accent/30
        focus-visible:ring-2 
        focus-visible:ring-ring
        md:hidden
        flex-shrink-0
        border border-border/50
        shadow-sm
        bg-background/80
        backdrop-blur-sm
      "
      style={{
        minHeight: '44px',
        minWidth: '44px'
      }}
      aria-label="Open navigation menu"
    >
      <Menu className="h-6 w-6 text-foreground" />
    </Button>
  );
};
