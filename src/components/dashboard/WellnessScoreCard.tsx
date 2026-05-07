
import React, { memo } from 'react';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';

interface WellnessScoreCardProps {
  score: number | null;
  isLoading: boolean;
}

const WellnessScoreCard = ({ score, isLoading }: WellnessScoreCardProps) => {
  // Function to determine color based on score
  const getScoreColor = (score: number) => {
    if (score >= 80) return 'bg-green-500';
    if (score >= 60) return 'bg-amber-500';
    return 'bg-red-500';
  };

  // Function to generate a message based on score
  const getScoreMessage = (score: number) => {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    return 'Needs improvement';
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-12 rounded-full" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-2 w-full" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    );
  }

  if (score === null) {
    return (
      <div className="text-center py-4">
        <p className="text-muted-foreground">No wellness data available</p>
      </div>
    );
  }

  return (
    <div className="text-center">
      <div className="inline-flex items-center justify-center rounded-full p-4 bg-muted">
        <div className={`text-2xl font-bold rounded-full h-16 w-16 flex items-center justify-center ${getScoreColor(score)}`}>
          {score}
        </div>
      </div>
      <h4 className="mt-2 font-medium">{getScoreMessage(score)}</h4>
      <Progress value={score} className="mt-2 h-2" />
      <p className="mt-2 text-sm text-muted-foreground">
        Based on your latest scan
      </p>
    </div>
  );
};

export default WellnessScoreCard;
