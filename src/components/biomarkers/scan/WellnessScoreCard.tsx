
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Shield, AlertTriangle } from 'lucide-react';
import { AIIndicatorBadge, AIDisclaimerBanner } from '@/components/ai';

interface WellnessScoreCardProps {
  score: number;
}

export const WellnessScoreCard: React.FC<WellnessScoreCardProps> = ({ score }) => {
  return (
    <Card className="mb-6">
      <CardContent className="pt-6">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-lg font-semibold flex items-center gap-2">
              Wellness Score
              <AIIndicatorBadge />
            </h3>
            <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
              <Shield className="h-3 w-3 text-primary/70" />
              Estimated Wellness Score (AI Indicator)
            </div>
            <p className="text-muted-foreground mt-1">Overall health assessment based on your biomarkers</p>
          </div>
          <div className="text-4xl font-bold">{score}/100</div>
        </div>
        <AIDisclaimerBanner compact className="mt-3" />
      </CardContent>
    </Card>
  );
};
