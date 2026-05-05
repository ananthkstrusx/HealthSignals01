import React from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PhysicianRatingDisplayProps {
  averageRating: number;
  totalRatings: number;
  size?: 'sm' | 'md' | 'lg';
  showCount?: boolean;
}

export const PhysicianRatingDisplay: React.FC<PhysicianRatingDisplayProps> = ({
  averageRating,
  totalRatings,
  size = 'md',
  showCount = true,
}) => {
  const sizeClasses = {
    sm: 'h-3 w-3',
    md: 'h-4 w-4',
    lg: 'h-5 w-5',
  };

  const textSizeClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base',
  };

  const renderStars = () => {
    const stars = [];
    const fullStars = Math.floor(averageRating);
    const hasHalfStar = averageRating % 1 >= 0.5;

    for (let i = 1; i <= 5; i++) {
      if (i <= fullStars) {
        stars.push(
          <Star
            key={i}
            className={cn(sizeClasses[size], 'fill-yellow-400 text-yellow-400')}
          />
        );
      } else if (i === fullStars + 1 && hasHalfStar) {
        stars.push(
          <div key={i} className="relative">
            <Star className={cn(sizeClasses[size], 'text-muted-foreground')} />
            <div className="absolute inset-0 overflow-hidden" style={{ width: '50%' }}>
              <Star className={cn(sizeClasses[size], 'fill-yellow-400 text-yellow-400')} />
            </div>
          </div>
        );
      } else {
        stars.push(
          <Star key={i} className={cn(sizeClasses[size], 'text-muted-foreground')} />
        );
      }
    }

    return stars;
  };

  if (totalRatings === 0) {
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} className={cn(sizeClasses[size], 'text-muted-foreground')} />
        ))}
        {showCount && (
          <span className={cn(textSizeClasses[size], 'text-muted-foreground ml-1')}>
            No ratings yet
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1">
      {renderStars()}
      <span className={cn(textSizeClasses[size], 'font-medium ml-1')}>
        {averageRating.toFixed(1)}
      </span>
      {showCount && (
        <span className={cn(textSizeClasses[size], 'text-muted-foreground')}>
          ({totalRatings})
        </span>
      )}
    </div>
  );
};
