
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Target, TrendingUp } from 'lucide-react';

interface FoggModelAnalysisProps {
  motivationScore: number;
  abilityScore: number;
  triggerScore: number;
  foggPromptType: string;
  behaviorProbability: number;
}

const FoggModelAnalysis: React.FC<FoggModelAnalysisProps> = ({
  motivationScore,
  abilityScore,
  triggerScore,
  foggPromptType,
  behaviorProbability
}) => {
  return (
    <div className="bg-blue-50 p-4 rounded-lg space-y-3">
      <h4 className="font-semibold flex items-center gap-2">
        <Target className="h-4 w-4" />
        Fogg Model Analysis
      </h4>
      
      <div className="grid grid-cols-4 gap-4 text-sm">
        <div className="text-center">
          <div className="font-medium">Motivation</div>
          <Badge variant="outline" className="mt-1">
            {motivationScore}/10
          </Badge>
        </div>
        <div className="text-center">
          <div className="font-medium">Ability</div>
          <Badge variant="outline" className="mt-1">
            {abilityScore}/10
          </Badge>
        </div>
        <div className="text-center">
          <div className="font-medium">Trigger</div>
          <Badge variant="outline" className="mt-1">
            {triggerScore}/10
          </Badge>
        </div>
        <div className="text-center">
          <div className="font-medium">Prompt Type</div>
          <Badge variant="default" className="mt-1">
            {foggPromptType.toUpperCase()}
          </Badge>
        </div>
      </div>

      <div className="text-center pt-2 border-t">
        <div className="flex items-center justify-center gap-2">
          <TrendingUp className="h-4 w-4 text-green-600" />
          <span className="font-medium">Predicted Success Rate:</span>
          <Badge variant={behaviorProbability > 50 ? "default" : "secondary"}>
            {behaviorProbability.toFixed(1)}%
          </Badge>
        </div>
      </div>
    </div>
  );
};

export default FoggModelAnalysis;
