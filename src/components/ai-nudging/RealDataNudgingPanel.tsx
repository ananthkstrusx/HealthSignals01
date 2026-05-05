
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { Zap, Target, TrendingUp } from 'lucide-react';

interface NudgeData {
  id: string;
  title: string;
  message: string;
  nudge_type: string;
  status: string;
  created_at: string;
  effectiveness_score: number;
  fogg_prompt_type: string;
  behavioral_model: Record<string, any>;
}

const RealDataNudgingPanel: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [nudges, setNudges] = useState<NudgeData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      fetchRealNudgingData();
    }
  }, [user?.id]);

  const fetchRealNudgingData = async () => {
    if (!user?.id) return;

    try {
      // Fetch nudges only (removing ai_rewards reference)
      const { data: nudgesData, error: nudgesError } = await supabase
        .from('ai_nudges')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);

      if (nudgesError) throw nudgesError;

      // Cast the data to match our interface
      const typedNudges: NudgeData[] = (nudgesData || []).map(nudge => ({
        id: nudge.id,
        title: nudge.title,
        message: nudge.message,
        nudge_type: nudge.nudge_type || '',
        status: nudge.status || 'pending',
        created_at: nudge.created_at,
        effectiveness_score: nudge.effectiveness_score || 0,
        fogg_prompt_type: nudge.fogg_prompt_type || '',
        behavioral_model: (nudge.behavioral_model as Record<string, any>) || {}
      }));

      setNudges(typedNudges);
    } catch (error) {
      console.error('Error fetching nudging data:', error);
      toast({
        title: "Error",
        description: "Failed to load nudging data",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            AI Nudging - Real Data
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (nudges.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            AI Nudging - Real Data
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Target className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Real Data Available</h3>
            <p className="text-gray-600 mb-4">
              No nudges have been created yet. Start behavioral interventions to generate real data.
            </p>
            <Button onClick={() => navigate('/ai/nudging-rewards')}>
              <Target className="h-4 w-4 mr-2" />
              Create Nudges
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5" />
              AI Nudging - Real Data Only
            </div>
            <Badge variant="default" className="bg-blue-100 text-blue-800">
              {nudges.length} Nudges
            </Badge>
          </CardTitle>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-4 w-4" />
            Real Nudges Data
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {nudges.map((nudge) => (
              <div key={nudge.id} className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium">{nudge.title}</h4>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{nudge.nudge_type}</Badge>
                    <Badge variant={nudge.status === 'completed' ? 'default' : 'secondary'}>
                      {nudge.status}
                    </Badge>
                  </div>
                </div>
                <p className="text-sm text-gray-600 mb-3">{nudge.message}</p>
                <div className="flex items-center justify-between">
                  <div className="text-xs text-gray-500">
                    {new Date(nudge.created_at).toLocaleDateString()}
                  </div>
                  {nudge.effectiveness_score > 0 && (
                    <div className="text-xs font-medium text-green-600">
                      Effectiveness: {nudge.effectiveness_score.toFixed(1)}%
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default RealDataNudgingPanel;
