
import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Brain } from 'lucide-react';
import { 
  BehavioralNudgeGenerator, 
  FoggBehaviorModel, 
  createBehavioralNudge 
} from '@/services/behavioralEconomicsService';
import NudgeFormFields from './components/NudgeFormFields';
import FoggModelAnalysis from './components/FoggModelAnalysis';

interface BehavioralNudgeCreatorProps {
  onNudgeCreated: () => void;
}

const BehavioralNudgeCreator: React.FC<BehavioralNudgeCreatorProps> = ({ onNudgeCreated }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isCreating, setIsCreating] = useState(false);
  
  const [formData, setFormData] = useState({
    title: '',
    message: '',
    nudge_type: 'reminder' as const,
    target_user_id: '',
    action_complexity: 'medium' as 'low' | 'medium' | 'high',
    personalization_level: 5,
    timing_preference: 'optimal',
  });

  // Auto-calculated scores based on behavioral model
  const motivationScore = BehavioralNudgeGenerator.generateMotivationScore(
    {}, // User profile would go here
    formData.nudge_type
  );
  
  const abilityScore = BehavioralNudgeGenerator.generateAbilityScore(formData.action_complexity);
  
  const triggerScore = BehavioralNudgeGenerator.generateTriggerEffectiveness(
    'push_notification',
    formData.timing_preference
  );

  // Determine the optimal Fogg prompt type
  const foggPromptType = FoggBehaviorModel.determineOptimalPromptType(motivationScore, abilityScore);

  const behaviorProbability = FoggBehaviorModel.calculateBehaviorProbability(
    motivationScore,
    abilityScore,
    triggerScore
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast({
        variant: 'destructive',
        title: 'Authentication Error',
        description: 'You must be logged in to create nudges',
      });
      return;
    }

    if (!formData.title || !formData.message) {
      toast({
        variant: 'destructive',
        title: 'Validation Error',
        description: 'Title and message are required',
      });
      return;
    }

    setIsCreating(true);
    try {
      const nudgeData = {
        user_id: formData.target_user_id || user.id,
        title: formData.title,
        message: formData.message,
        nudge_type: formData.nudge_type,
        fogg_prompt_type: foggPromptType as 'facilitator' | 'signal' | 'spark',
        motivation_score: motivationScore,
        ability_score: abilityScore,
        trigger_effectiveness: triggerScore,
        behavioral_model: {
          model: 'fogg' as const,
          parameters: {
            timing: formData.timing_preference,
            personalization: formData.personalization_level > 5,
          },
        },
        status: 'pending' as const,
      };

      console.log('Creating nudge with data:', nudgeData);
      const result = await createBehavioralNudge(nudgeData);

      if (result) {
        toast({
          title: 'Behavioral Nudge Created',
          description: `Nudge created with ${behaviorProbability.toFixed(1)}% predicted effectiveness`,
        });
        
        // Reset form
        setFormData({
          title: '',
          message: '',
          nudge_type: 'reminder',
          target_user_id: '',
          action_complexity: 'medium',
          personalization_level: 5,
          timing_preference: 'optimal',
        });
        
        onNudgeCreated();
      } else {
        throw new Error('Failed to create nudge');
      }
    } catch (error: any) {
      console.error('Error creating nudge:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'Failed to create behavioral nudge',
      });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="h-5 w-5" />
          Behavioral Nudge Creator
        </CardTitle>
        <CardDescription>
          Create evidence-based nudges using the Fogg Behavior Model (B = M × A × T)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <NudgeFormFields formData={formData} setFormData={setFormData} />

          <FoggModelAnalysis
            motivationScore={motivationScore}
            abilityScore={abilityScore}
            triggerScore={triggerScore}
            foggPromptType={foggPromptType}
            behaviorProbability={behaviorProbability}
          />

          <Button type="submit" disabled={isCreating} className="w-full">
            {isCreating ? 'Creating Nudge...' : 'Create Behavioral Nudge'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default BehavioralNudgeCreator;
