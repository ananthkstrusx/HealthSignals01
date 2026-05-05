
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { 
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  Eye,
  Pill,
  Bell,
  Award,
  History,
  RefreshCw,
  ListOrdered,
  GitMerge,
  LucideIcon
} from 'lucide-react';

interface NudgeHistoryItem {
  id: string;
  title: string;
  message: string;
  nudge_type: string;
  fogg_prompt_type: string;
  status: string;
  created_at: string;
  effectiveness_score?: number;
  action_required?: string;
  behavioral_model?: any;
}

interface ResponseHistoryItem {
  id: string;
  nudge_id: string;
  response_type: string;
  motivation_level: number;
  ability_level: number;
  response_time_seconds?: number;
  behavioral_context?: any;
  created_at: string;
}

type HistoryPanel = 'nudges' | 'responses' | 'combined';

interface PanelConfig {
  id: HistoryPanel;
  label: string;
  icon: LucideIcon;
}

const panels: PanelConfig[] = [
  { id: 'nudges', label: 'Nudge History', icon: Bell },
  { id: 'responses', label: 'Response History', icon: CheckCircle },
  { id: 'combined', label: 'Combined View', icon: GitMerge },
];

const HistoryDashboard: React.FC = () => {
  const [nudgeHistory, setNudgeHistory] = useState<NudgeHistoryItem[]>([]);
  const [responseHistory, setResponseHistory] = useState<ResponseHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activePanel, setActivePanel] = useState<HistoryPanel>('nudges');
  const { toast } = useToast();
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      loadHistoryData();
    }
  }, [user]);

  const loadHistoryData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        loadNudgeHistory(),
        loadResponseHistory()
      ]);
    } catch (error) {
      console.error('Error loading history data:', error);
      toast({
        title: "Error",
        description: "Failed to load history data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const loadNudgeHistory = async () => {
    try {
      const { data, error } = await supabase
        .from('ai_nudges')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) {
        console.error('Error loading nudge history:', error);
        return;
      }

      setNudgeHistory(data || []);
    } catch (error) {
      console.error('Error in loadNudgeHistory:', error);
    }
  };

  const loadResponseHistory = async () => {
    try {
      const { data, error } = await supabase
        .from('behavioral_nudge_responses')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) {
        console.error('Error loading response history:', error);
        return;
      }

      setResponseHistory(data || []);
    } catch (error) {
      console.error('Error in loadResponseHistory:', error);
    }
  };

  const refreshHistory = async () => {
    setRefreshing(true);
    await loadHistoryData();
    setRefreshing(false);
    toast({
      title: "History Refreshed",
      description: "Latest nudges and responses have been loaded",
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'acknowledged':
        return <Eye className="h-4 w-4 text-blue-600" />;
      case 'delivered':
        return <Bell className="h-4 w-4 text-orange-600" />;
      case 'ignored':
        return <XCircle className="h-4 w-4 text-red-600" />;
      default:
        return <Clock className="h-4 w-4 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'acknowledged':
        return 'bg-blue-100 text-blue-800';
      case 'delivered':
        return 'bg-orange-100 text-orange-800';
      case 'ignored':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getNudgeTypeIcon = (nudgeType: string) => {
    switch (nudgeType) {
      case 'reminder':
        return <Bell className="h-4 w-4" />;
      case 'encouragement':
        return <Award className="h-4 w-4" />;
      case 'milestone':
        return <CheckCircle className="h-4 w-4" />;
      default:
        return <AlertTriangle className="h-4 w-4" />;
    }
  };

  const getResponseTypeColor = (responseType: string) => {
    switch (responseType) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'acknowledged':
        return 'bg-blue-100 text-blue-800';
      case 'dismissed':
        return 'bg-yellow-100 text-yellow-800';
      case 'ignored':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  const getResponsesForNudge = (nudgeId: string) => {
    return responseHistory.filter(response => response.nudge_id === nudgeId);
  };

  const renderButton = (panel: PanelConfig) => {
    const Icon = panel.icon;
    const isActive = activePanel === panel.id;

    return (
      <Button
        key={panel.id}
        variant={isActive ? "default" : "outline"}
        size="sm"
        onClick={() => setActivePanel(panel.id)}
        className={cn(
          "flex items-center gap-2 whitespace-nowrap",
          isActive && "bg-primary text-primary-foreground"
        )}
      >
        <Icon className="h-4 w-4" />
        <span>{panel.label}</span>
      </Button>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const renderPanel = () => {
    switch (activePanel) {
      case 'nudges':
        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                Nudges Sent ({nudgeHistory.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {nudgeHistory.length === 0 ? (
                <div className="text-center py-8">
                  <Bell className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No nudges sent yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {nudgeHistory.map((nudge) => (
                    <div key={nudge.id} className="border rounded-lg p-4 hover:bg-gray-50">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3">
                          <div className="mt-1">
                            {nudge.title.includes('Medication') ? (
                              <Pill className="h-5 w-5 text-blue-600" />
                            ) : (
                              getNudgeTypeIcon(nudge.nudge_type)
                            )}
                          </div>
                          <div className="flex-1">
                            <h3 className="font-medium text-gray-900">{nudge.title}</h3>
                            <p className="text-sm text-gray-600 mt-1">{nudge.message}</p>
                            <div className="flex items-center gap-2 mt-2">
                              <Badge variant="outline" className="text-xs">
                                {nudge.nudge_type}
                              </Badge>
                              <Badge variant="outline" className="text-xs">
                                {nudge.fogg_prompt_type}
                              </Badge>
                              {nudge.effectiveness_score && (
                                <Badge variant="outline" className="text-xs">
                                  {nudge.effectiveness_score}% effective
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge className={getStatusColor(nudge.status)}>
                            {getStatusIcon(nudge.status)}
                            <span className="ml-1">{nudge.status}</span>
                          </Badge>
                          <span className="text-xs text-gray-500">
                            {formatDateTime(nudge.created_at)}
                          </span>
                        </div>
                      </div>
                      
                      {getResponsesForNudge(nudge.id).length > 0 && (
                        <div className="mt-4 pl-8 border-l-2 border-gray-200">
                          <h4 className="text-sm font-medium text-gray-700 mb-2">Patient Responses:</h4>
                          {getResponsesForNudge(nudge.id).map((response) => (
                            <div key={response.id} className="text-sm bg-gray-50 p-2 rounded mb-2">
                              <div className="flex items-center justify-between">
                                <Badge className={getResponseTypeColor(response.response_type)}>
                                  {response.response_type}
                                </Badge>
                                <span className="text-xs text-gray-500">
                                  {formatDateTime(response.created_at)}
                                </span>
                              </div>
                              <div className="mt-1 text-xs text-gray-600">
                                Motivation: {response.motivation_level}/10, 
                                Ability: {response.ability_level}/10
                                {response.response_time_seconds && (
                                  <>, Response time: {response.response_time_seconds}s</>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        );

      case 'responses':
        return (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5" />
                Patient Responses ({responseHistory.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {responseHistory.length === 0 ? (
                <div className="text-center py-8">
                  <CheckCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No responses recorded yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {responseHistory.map((response) => (
                    <div key={response.id} className="border rounded-lg p-4 hover:bg-gray-50">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Badge className={getResponseTypeColor(response.response_type)}>
                            {response.response_type}
                          </Badge>
                          <div className="text-sm">
                            <div className="font-medium">
                              Motivation: {response.motivation_level}/10, 
                              Ability: {response.ability_level}/10
                            </div>
                            {response.response_time_seconds && (
                              <div className="text-gray-600">
                                Response time: {response.response_time_seconds} seconds
                              </div>
                            )}
                          </div>
                        </div>
                        <span className="text-xs text-gray-500">
                          {formatDateTime(response.created_at)}
                        </span>
                      </div>
                      
                      {response.behavioral_context && (
                        <div className="mt-2 text-xs text-gray-600 bg-gray-50 p-2 rounded">
                          <strong>Context:</strong> {JSON.stringify(response.behavioral_context, null, 2)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        );

      case 'combined':
        return (
          <Card>
            <CardHeader>
              <CardTitle>Combined Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8">
                <History className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">
                  Combined timeline view showing nudges and responses in chronological order
                </p>
                <p className="text-sm text-gray-400 mt-2">
                  Total nudges: {nudgeHistory.length}, Total responses: {responseHistory.length}
                </p>
              </div>
            </CardContent>
          </Card>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Nudging & Response History</h2>
          <p className="text-gray-600 mt-1">
            Track all nudges sent and patient responses over time
          </p>
        </div>
        <Button 
          onClick={refreshHistory}
          disabled={refreshing}
          variant="outline"
          size="sm"
        >
          {refreshing ? (
            <div className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4 animate-spin" />
              Refreshing...
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4" />
              Refresh
            </div>
          )}
        </Button>
      </div>

      {/* Panel Navigator */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground uppercase tracking-wide">
          <History className="h-3 w-3" />
          View
        </div>
        <div className="flex flex-wrap gap-2">
          {panels.map(renderButton)}
        </div>
      </div>

      {/* Panel Content */}
      <div className="min-h-[300px]">
        {renderPanel()}
      </div>
    </div>
  );
};

export default HistoryDashboard;
