
import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Gift, Zap } from 'lucide-react';
import { createTeamReward } from '@/services/behavioralEconomicsService';

interface BehavioralRewardCreatorProps {
  onRewardCreated: () => void;
}

type RewardType = 'badge' | 'credit' | 'financial' | 'educational' | 'recognition';
type MotivationType = 'intrinsic' | 'extrinsic' | 'mixed';
type RewardFrequency = 'fixed' | 'variable' | 'intermittent';
type TriggerType = 'achievement' | 'milestone' | 'social_proof' | 'competition';
type Timing = 'immediate' | 'delayed' | 'variable';

interface FormData {
  title: string;
  description: string;
  reward_type: RewardType;
  value: number;
  motivation_type: MotivationType;
  reward_frequency: RewardFrequency;
  trigger_type: TriggerType;
  timing: Timing;
  social_proof: boolean;
  engagement_score: number;
  completion_rate: number;
}

const BehavioralRewardCreator: React.FC<BehavioralRewardCreatorProps> = ({ onRewardCreated }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isCreating, setIsCreating] = useState(false);
  
  const [formData, setFormData] = useState<FormData>({
    title: '',
    description: '',
    reward_type: 'badge',
    value: 0,
    motivation_type: 'mixed',
    reward_frequency: 'fixed',
    trigger_type: 'achievement',
    timing: 'immediate',
    social_proof: false,
    engagement_score: 8,
    completion_rate: 0.75,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast({
        variant: 'destructive',
        title: 'Authentication Error',
        description: 'You must be logged in to create rewards',
      });
      return;
    }

    if (!formData.title || !formData.description) {
      toast({
        variant: 'destructive',
        title: 'Validation Error',
        description: 'Title and description are required',
      });
      return;
    }

    setIsCreating(true);
    try {
      const rewardData = {
        organization_id: '', // This will be set by the service
        title: formData.title,
        description: formData.description,
        reward_type: formData.reward_type,
        value: formData.value,
        behavioral_trigger: {
          type: formData.trigger_type,
          timing: formData.timing,
          social_proof: formData.social_proof,
        },
        motivation_type: formData.motivation_type,
        reward_frequency: formData.reward_frequency,
        effectiveness_metrics: {
          engagement_score: formData.engagement_score,
          completion_rate: formData.completion_rate,
        },
      };

      console.log('Creating team reward with data:', rewardData);
      const result = await createTeamReward(rewardData);

      if (result) {
        toast({
          title: 'Team Reward Created',
          description: `${formData.reward_type.toUpperCase()} reward "${formData.title}" has been created successfully`,
        });
        
        // Reset form
        setFormData({
          title: '',
          description: '',
          reward_type: 'badge',
          value: 0,
          motivation_type: 'mixed',
          reward_frequency: 'fixed',
          trigger_type: 'achievement',
          timing: 'immediate',
          social_proof: false,
          engagement_score: 8,
          completion_rate: 0.75,
        });
        
        onRewardCreated();
      }
    } catch (error: any) {
      console.error('Error creating team reward:', error);
      toast({
        variant: 'destructive',
        title: 'Error Creating Reward',
        description: error.message || 'Failed to create team reward. Please try again.',
      });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Gift className="h-5 w-5" />
          Team Reward Creator
        </CardTitle>
        <CardDescription>
          Design evidence-based team rewards using behavioral economics principles
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="title">Reward Title</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                placeholder="e.g., Compliance Champion Badge"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="reward_type">Reward Type</Label>
              <Select value={formData.reward_type} onValueChange={(value: RewardType) => setFormData(prev => ({ ...prev, reward_type: value }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="badge">Badge</SelectItem>
                  <SelectItem value="credit">Credit Points</SelectItem>
                  <SelectItem value="financial">Financial Incentive</SelectItem>
                  <SelectItem value="educational">Educational Resource</SelectItem>
                  <SelectItem value="recognition">Public Recognition</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Describe the reward and its purpose..."
              rows={3}
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="motivation_type">Motivation Type</Label>
              <Select value={formData.motivation_type} onValueChange={(value: MotivationType) => setFormData(prev => ({ ...prev, motivation_type: value }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="intrinsic">Intrinsic</SelectItem>
                  <SelectItem value="extrinsic">Extrinsic</SelectItem>
                  <SelectItem value="mixed">Mixed</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="trigger_type">Trigger Type</Label>
              <Select value={formData.trigger_type} onValueChange={(value: TriggerType) => setFormData(prev => ({ ...prev, trigger_type: value }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="achievement">Achievement</SelectItem>
                  <SelectItem value="milestone">Milestone</SelectItem>
                  <SelectItem value="social_proof">Social Proof</SelectItem>
                  <SelectItem value="competition">Competition</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="timing">Timing</Label>
              <Select value={formData.timing} onValueChange={(value: Timing) => setFormData(prev => ({ ...prev, timing: value }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="immediate">Immediate</SelectItem>
                  <SelectItem value="delayed">Delayed</SelectItem>
                  <SelectItem value="variable">Variable</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {(formData.reward_type === 'financial' || formData.reward_type === 'credit') && (
            <div className="space-y-2">
              <Label htmlFor="value">Value {formData.reward_type === 'financial' ? '($)' : '(Points)'}</Label>
              <Input
                id="value"
                type="number"
                min="0"
                step={formData.reward_type === 'financial' ? '0.01' : '1'}
                value={formData.value}
                onChange={(e) => setFormData(prev => ({ ...prev, value: parseFloat(e.target.value) || 0 }))}
                placeholder={formData.reward_type === 'financial' ? '25.00' : '100'}
              />
            </div>
          )}

          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-medium mb-3 flex items-center gap-2">
              <Zap className="h-4 w-4" />
              Effectiveness Prediction
            </h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium">Engagement Score:</span>
                <div className="text-lg font-bold text-blue-600">{formData.engagement_score}/10</div>
              </div>
              <div>
                <span className="font-medium">Expected Completion:</span>
                <div className="text-lg font-bold text-green-600">{(formData.completion_rate * 100).toFixed(0)}%</div>
              </div>
            </div>
          </div>

          <Button type="submit" disabled={isCreating} className="w-full">
            {isCreating ? 'Creating Reward...' : 'Create Team Reward'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default BehavioralRewardCreator;
