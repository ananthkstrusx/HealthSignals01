/**
 * TwinPulseIndicator Component
 * Shows the twin is alive, even when stable
 * Green = data fresh, Grey = waiting for new data
 * No numbers, no alerts - purely visual heartbeat
 */

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface TwinPulseIndicatorProps {
  isFresh: boolean;
  className?: string;
}

export const TwinPulseIndicator = ({ isFresh, className }: TwinPulseIndicatorProps) => {
  return (
    <div className={cn("relative flex items-center justify-center", className)}>
      {/* Outer pulse ring - only animates when fresh */}
      {isFresh && (
        <motion.div
          className="absolute w-3 h-3 rounded-full bg-success/30"
          animate={{
            scale: [1, 1.8, 1],
            opacity: [0.6, 0, 0.6],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      )}
      
      {/* Core dot */}
      <motion.div
        className={cn(
          "w-2 h-2 rounded-full",
          isFresh ? "bg-success" : "bg-muted-foreground/40"
        )}
        animate={isFresh ? {
          scale: [1, 1.1, 1],
        } : {}}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />
    </div>
  );
};

export default TwinPulseIndicator;
