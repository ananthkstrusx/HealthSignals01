
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Lightbulb, Target, Zap, ArrowRight } from 'lucide-react';

interface StrategyRecommendationProps {
  promptType: 'facilitator' | 'signal' | 'spark';
  strategy: {
    strategy: string;
    messageGuidelines: string[];
    timingRecommendation: string;
  };
  suggestedMessage: string;
  behaviorProbability: number;
}

const StrategyRecommendation: React.FC<StrategyRecommendationProps> = ({
  promptType,
  strategy,
  suggestedMessage,
  behaviorProbability
}) => {
  const getPromptTypeIcon = (type: string) => {
    switch (type) {
      case 'facilitator': return <Target className="h-4 w-4" />;
      case 'spark': return <Zap className="h-4 w-4" />;
      case 'signal': return <ArrowRight className="h-4 w-4" />;
      default: return <Target className="h-4 w-4" />;
    }
  };

  const getPromptTypeColor = (type: string) => {
    switch (type) {
      case 'facilitator': return 'bg-blue-500';
      case 'spark': return 'bg-orange-500';
      case 'signal': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {getPromptTypeIcon(promptType)}
          Recommended Strategy: <Badge variant="outline" className={`text-white ${getPromptTypeColor(promptType)}`}>
            {promptType.toUpperCase()}
          </Badge>
        </CardTitle>
        <CardDescription>
          Based on your motivation/ability configuration
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert>
          <Lightbulb className="h-4 w-4" />
          <AlertDescription>
            <strong>{strategy.strategy}</strong>
            <div className="mt-2">
              <strong>Timing:</strong> {strategy.timingRecommendation}
            </div>
          </AlertDescription>
        </Alert>

        <div>
          <Label className="text-sm font-medium">Message Guidelines:</Label>
          <ul className="mt-2 space-y-1">
            {strategy.messageGuidelines.map((guideline, index) => (
              <li key={index} className="text-sm text-muted-foreground flex items-center gap-2">
                <div className="w-1 h-1 bg-gray-400 rounded-full" />
                {guideline}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <Label className="text-sm font-medium">Suggested Message Template:</Label>
          <Textarea
            value={suggestedMessage}
            readOnly
            className="mt-2 bg-muted"
            rows={2}
          />
        </div>

        <div className="flex items-center justify-between pt-4 border-t">
          <div className="text-sm">
            <strong>Predicted Success Rate:</strong>
          </div>
          <Badge variant={behaviorProbability > 50 ? "default" : "secondary"}>
            {behaviorProbability.toFixed(1)}%
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
};

export default StrategyRecommendation;
