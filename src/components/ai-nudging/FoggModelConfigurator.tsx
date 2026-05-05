
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Target } from 'lucide-react';
import { FoggBehaviorModel, BehavioralNudgeGenerator } from '@/services/behavioralEconomicsService';
import QuadrantVisualization from './components/QuadrantVisualization';
import ConfigurationSliders from './components/ConfigurationSliders';
import StrategyRecommendation from './components/StrategyRecommendation';

interface FoggModelConfiguratorProps {
  onConfigChange: (config: {
    motivationScore: number;
    abilityScore: number;
    promptType: 'facilitator' | 'signal' | 'spark';
    strategy: any;
    suggestedMessage: string;
  }) => void;
  actionComplexity: 'low' | 'medium' | 'high';
  nudgeType: string;
}

const FoggModelConfigurator: React.FC<FoggModelConfiguratorProps> = ({
  onConfigChange,
  actionComplexity,
  nudgeType
}) => {
  const [motivationScore, setMotivationScore] = useState([5]);
  const [abilityScore, setAbilityScore] = useState([6]);
  
  // Auto-calculate ability based on action complexity
  useEffect(() => {
    const autoAbility = BehavioralNudgeGenerator.generateAbilityScore(actionComplexity);
    setAbilityScore([autoAbility]);
  }, [actionComplexity]);

  // Auto-calculate motivation based on nudge type
  useEffect(() => {
    const autoMotivation = BehavioralNudgeGenerator.generateMotivationScore({}, nudgeType);
    setMotivationScore([autoMotivation]);
  }, [nudgeType]);

  const currentMotivation = motivationScore[0];
  const currentAbility = abilityScore[0];
  
  // Determine optimal prompt type using Fogg model
  const promptType = FoggBehaviorModel.determineOptimalPromptType(currentMotivation, currentAbility);
  const strategy = FoggBehaviorModel.getPromptStrategy(promptType);
  const behaviorProbability = FoggBehaviorModel.calculateBehaviorProbability(
    currentMotivation,
    currentAbility,
    8 // Default trigger effectiveness
  );

  // Generate suggested message template
  const suggestedMessage = BehavioralNudgeGenerator.generateMessageTemplate(
    promptType,
    'complete your health assessment'
  );

  // Update parent component whenever configuration changes
  useEffect(() => {
    onConfigChange({
      motivationScore: currentMotivation,
      abilityScore: currentAbility,
      promptType,
      strategy,
      suggestedMessage
    });
  }, [currentMotivation, currentAbility, promptType, strategy, suggestedMessage, onConfigChange]);

  return (
    <div className="space-y-6">
      {/* Fogg Model Visualization */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Fogg Behavior Model Analysis
          </CardTitle>
          <CardDescription>
            Configure motivation and ability to determine optimal prompt strategy
          </CardDescription>
        </CardHeader>
        <CardContent>
          <QuadrantVisualization
            motivationScore={currentMotivation}
            abilityScore={currentAbility}
            promptType={promptType}
          />
          
          <ConfigurationSliders
            motivationScore={motivationScore}
            abilityScore={abilityScore}
            setMotivationScore={setMotivationScore}
            setAbilityScore={setAbilityScore}
          />
        </CardContent>
      </Card>

      {/* Recommended Strategy */}
      <StrategyRecommendation
        promptType={promptType}
        strategy={strategy}
        suggestedMessage={suggestedMessage}
        behaviorProbability={behaviorProbability}
      />
    </div>
  );
};

export default FoggModelConfigurator;
