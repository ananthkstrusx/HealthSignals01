
import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface RedFlagIndicatorProps {
  isFlagged: boolean;
  flagReason?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const RedFlagIndicator: React.FC<RedFlagIndicatorProps> = ({
  isFlagged,
  flagReason,
  className,
  size = 'sm'
}) => {
  if (!isFlagged) return null;

  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-5 w-5', 
    lg: 'h-6 w-6'
  };

  return (
    <div className={cn('inline-flex items-center', className)} title={flagReason}>
      <AlertTriangle 
        className={cn(
          'text-red-500 animate-pulse',
          sizeClasses[size]
        )}
      />
    </div>
  );
};
