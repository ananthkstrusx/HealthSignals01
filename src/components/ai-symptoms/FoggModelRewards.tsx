import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Brain, Gift, Target, TrendingUp, Star, Award, Zap } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface UserActivity {
  id: string;
  activity_type: string;
  description: string;
  metadata: any;
  created_at: string;
}

interface Nudge {
  id: string;
  title: string;
  message: string;
  nudge_type: string;
  status: string;
  effectiveness_score: number;
  created_at: string;
}

const FoggModelRewards: React.FC = () => {
  const { user } = useAuth();
  const [rewards, setRewards] = useState<UserActivity[]>([]);
  const [nudges, setNudges] = useState<Nudge[]>([]);
  const [totalPoints, setTotalPoints] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchRewardsAndNudges();
    }
  }, [user]);

  const fetchRewardsAndNudges = async () => {
    if (!user) return;

    try {
      setIsLoading(true);

      // Fetch user's rewards from user_activities where activity_type is 'health_reward'
      const { data: rewardsData, error: rewardsError } = await supabase
        .from('user_activities')
        .select('*')
        .eq('user_id', user.id)
        .eq('activity_type', 'health_reward')
        .order('created_at', { ascending: false })
        .limit(10);

      if (rewardsError) throw rewardsError;

      // Fetch user's nudges
      const { data: nudgesData, error: nudgesError } = await supabase
        .from('ai_nudges')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);

      if (nudgesError) throw nudgesError;

      setRewards(rewardsData || []);
      setNudges(nudgesData || []);

      // Calculate total points from rewards metadata
      const points = rewardsData
        ?.filter(reward => reward.metadata && typeof reward.metadata === 'object' && 'points' in reward.metadata)
        .reduce((sum, reward) => {
          const metadata = reward.metadata as { points?: number };
          return sum + (metadata.points || 0);
        }, 0) || 0;
      
      setTotalPoints(points);

    } catch (error) {
      console.error('Error fetching rewards and nudges:', error);
      toast.error('Failed to load rewards and nudges');
    } finally {
      setIsLoading(false);
    }
  };

  const acknowledgeNudge = async (nudgeId: string) => {
    try {
      const { error } = await supabase
        .from('ai_nudges')
        .update({ 
          status: 'acknowledged',
          acknowledged_at: new Date().toISOString()
        })
        .eq('id', nudgeId)
        .eq('user_id', user?.id);

      if (error) throw error;

      toast.success('Nudge acknowledged!');
      fetchRewardsAndNudges();
    } catch (error) {
      console.error('Error acknowledging nudge:', error);
      toast.error('Failed to acknowledge nudge');
    }
  };

  const getRewardIcon = (type: string) => {
    switch (type) {
      case 'health_reward': return <Star className="h-4 w-4" />;
      case 'badge': return <Award className="h-4 w-4" />;
      case 'achievement': return <Target className="h-4 w-4" />;
      default: return <Gift className="h-4 w-4" />;
    }
  };

  const getNudgeIcon = (type: string) => {
    switch (type) {
      case 'health_follow_up': return <Brain className="h-4 w-4" />;
      case 'self_care': return <Zap className="h-4 w-4" />;
      default: return <TrendingUp className="h-4 w-4" />;
    }
  };

  if (!user) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-center text-muted-foreground">Please sign in to view your rewards and nudges.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Health Points Summary */}
      <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Star className="h-5 w-5 text-yellow-500" />
            Your Health Points
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-blue-600">{totalPoints}</div>
          <p className="text-sm text-muted-foreground">Earned from symptom analysis and health activities</p>
        </CardContent>
      </Card>

      {/* Available Rewards */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Gift className="h-5 w-5" />
            Health Rewards
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-4">Loading rewards...</div>
          ) : rewards.length === 0 ? (
            <div className="text-center py-4 text-muted-foreground">
              No rewards available. Complete symptom analyses to earn rewards!
            </div>
          ) : (
            <div className="space-y-3">
              {rewards.map((reward) => {
                const metadata = reward.metadata && typeof reward.metadata === 'object' ? reward.metadata as { title?: string; points?: number } : {};
                
                return (
                  <div key={reward.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      {getRewardIcon(reward.activity_type)}
                      <div>
                        <h4 className="font-medium">{metadata.title || 'Health Reward'}</h4>
                        <p className="text-sm text-muted-foreground">{reward.description || 'Health activity completed'}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline">
                            {metadata.points || 0} points
                          </Badge>
                          <Badge variant="secondary">
                            earned
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Active Nudges */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            Health Nudges
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-4">Loading nudges...</div>
          ) : nudges.length === 0 ? (
            <div className="text-center py-4 text-muted-foreground">
              No active nudges. Complete a symptom analysis to receive personalized health guidance!
            </div>
          ) : (
            <div className="space-y-3">
              {nudges.map((nudge) => (
                <div key={nudge.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    {getNudgeIcon(nudge.nudge_type)}
                    <div>
                      <h4 className="font-medium">{nudge.title}</h4>
                      <p className="text-sm text-muted-foreground">{nudge.message}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline">{nudge.nudge_type}</Badge>
                        <Badge variant={nudge.status === 'pending' ? 'default' : 'secondary'}>
                          {nudge.status}
                        </Badge>
                        {nudge.effectiveness_score > 0 && (
                          <Badge variant="outline">
                            {nudge.effectiveness_score.toFixed(1)}% effective
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  {nudge.status === 'pending' && (
                    <Button size="sm" variant="outline" onClick={() => acknowledgeNudge(nudge.id)}>
                      Acknowledge
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Fogg Model Information */}
      <Card className="bg-green-50 border-green-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-green-600" />
            About Fogg Model Behavioral Design
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-green-700 mb-3">
            Our nudging system uses the Fogg Behavior Model (B = MAP) to help you maintain healthy habits:
          </p>
          <ul className="text-sm text-green-700 space-y-1">
            <li><strong>Motivation:</strong> Rewards and points keep you engaged</li>
            <li><strong>Ability:</strong> Simple, actionable health recommendations</li>
            <li><strong>Prompt:</strong> Timely nudges when you need them most</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
};

export default FoggModelRewards;
