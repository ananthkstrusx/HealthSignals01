import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Heart, TrendingUp, TrendingDown, Activity } from 'lucide-react';

interface CVHealthScoreGaugeProps {
  score: number;
  riskLevel: 'Low' | 'Moderate' | 'High';
  trend: 'improving' | 'stable' | 'deteriorating';
}

export const CVHealthScoreGauge: React.FC<CVHealthScoreGaugeProps> = ({
  score,
  riskLevel,
  trend
}) => {
  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getRiskLevelColor = (level: string) => {
    switch (level) {
      case 'Low':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'Moderate':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'High':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getTrendIcon = () => {
    switch (trend) {
      case 'improving':
        return <TrendingUp className="h-4 w-4 text-green-500" />;
      case 'deteriorating':
        return <TrendingDown className="h-4 w-4 text-red-500" />;
      default:
        return <Activity className="h-4 w-4 text-blue-500" />;
    }
  };

  return (
    <Card>
      <CardHeader className="text-center pb-2">
        <CardTitle className="flex items-center justify-center gap-2">
          <Heart className="h-5 w-5 text-united-navy dark:text-united-gold" />
          Cardiovascular Health Score
        </CardTitle>
      </CardHeader>
      <CardContent className="text-center space-y-4">
        {/* Circular Progress Indicator */}
        <div className="relative w-32 h-32 mx-auto">
          <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 36 36">
            {/* Background circle */}
            <path
              d="M18 2.0845
                a 15.9155 15.9155 0 0 1 0 31.831
                a 15.9155 15.9155 0 0 1 0 -31.831"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="text-muted"
            />
            {/* Progress circle */}
            <path
              d="M18 2.0845
                a 15.9155 15.9155 0 0 1 0 31.831
                a 15.9155 15.9155 0 0 1 0 -31.831"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray={`${score}, 100`}
              className={getScoreColor(score)}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <div className={`text-2xl font-bold ${getScoreColor(score)}`}>
                {score}
              </div>
              <div className="text-xs text-muted-foreground">out of 100</div>
            </div>
          </div>
        </div>

        {/* Risk Level Badge */}
        <Badge 
          variant="outline" 
          className={`${getRiskLevelColor(riskLevel)} font-semibold`}
        >
          {riskLevel} Risk
        </Badge>

        {/* Trend Indicator */}
        <div className="flex items-center justify-center gap-2">
          {getTrendIcon()}
          <span className="text-sm font-medium capitalize">{trend}</span>
        </div>

        {/* Score Interpretation */}
        <div className="text-xs text-muted-foreground">
          {score >= 80 && "Excellent cardiovascular health"}
          {score >= 60 && score < 80 && "Good cardiovascular health with areas for improvement"}
          {score < 60 && "Cardiovascular health needs attention"}
        </div>
      </CardContent>
    </Card>
  );
};