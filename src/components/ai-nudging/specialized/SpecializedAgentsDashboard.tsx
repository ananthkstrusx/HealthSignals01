import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/components/ui/use-toast';
import { SpecializedAgentsService } from '@/services/specializedAgentsService';
import { createBehavioralNudge, recordBehavioralResponse } from '@/services/behavioralEconomicsService';
import { useAuth } from '@/contexts/AuthContext';
import { AgenticSenderDialog } from './AgenticSenderDialog';
import type { SpecializedAgent } from '@/types/specializedAgents';
import { Bot, Shield, Heart, Brain, Globe, Users, Play, Settings, Pill, Send, AlertCircle } from 'lucide-react';

const categoryIcons = {
  safety_monitor: Shield,
  behavioral_activator: Play,
  mental_wellness_companion: Heart,
  cultural_nudge_engine: Globe,
  ux_personalizer: Settings,
  engagement_relay: Users
};

const categoryColors = {
  safety_monitor: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border-red-200 dark:border-red-800',
  behavioral_activator: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400 border-purple-200 dark:border-purple-800',
  mental_wellness_companion: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-green-200 dark:border-green-800',
  cultural_nudge_engine: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 border-blue-200 dark:border-blue-800',
  ux_personalizer: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 border-orange-200 dark:border-orange-800',
  engagement_relay: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400 border-cyan-200 dark:border-cyan-800'
};

const safetyLevelColors = {
  critical: 'bg-red-500 text-white',
  high: 'bg-orange-500 text-white',
  medium: 'bg-yellow-500 text-black',
  low: 'bg-green-500 text-white'
};

const SpecializedAgentsDashboard: React.FC = () => {
  const [agents, setAgents] = useState<SpecializedAgent[]>([]);
  const [loading, setLoading] = useState(true);
  const [testingAgent, setTestingAgent] = useState<string | null>(null);
  const [creatingMedReminder, setCreatingMedReminder] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<SpecializedAgent | null>(null);
  const [senderDialogOpen, setSenderDialogOpen] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  useEffect(() => {
    loadAgents();
  }, []);

  const loadAgents = async () => {
    try {
      const activeAgents = await SpecializedAgentsService.getActiveAgents();
      setAgents(activeAgents);
    } catch (error) {
      console.error('Error loading agents:', error);
      toast({
        title: "Error",
        description: "Failed to load specialized agents",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const createMedicationReminderTest = async () => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please log in to create a medication reminder",
        variant: "destructive",
      });
      return;
    }

    setCreatingMedReminder(true);
    try {
      const nudgeData = {
        user_id: user.id,
        title: "Medication Reminder - Morning Pills",
        message: "🔔 It's time to take your morning medication. Please take your prescribed pills with water and mark as completed when done.",
        nudge_type: 'reminder' as const,
        fogg_prompt_type: 'signal' as const,
        motivation_score: 7,
        ability_score: 9,
        trigger_effectiveness: 8,
        behavioral_model: {
          model: 'fogg' as const,
          parameters: {
            timing: 'morning',
            frequency: 'daily',
            personalization: true,
            prompt_strategy: 'gentle_reminder',
            complexity: 'low'
          }
        },
        status: 'delivered' as const,
        action_required: 'take_medication'
      };

      const result = await createBehavioralNudge(nudgeData);
      
      if (result) {
        toast({
          title: "Medication Reminder Created",
          description: "Test medication reminder nudge has been sent",
          duration: 5000,
        });
        
        setTimeout(() => {
          simulatePatientResponse(result.id);
        }, 2000);
      } else {
        throw new Error('Failed to create nudge');
      }
    } catch (error) {
      console.error('Error creating medication reminder:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create medication reminder",
        variant: "destructive",
      });
    } finally {
      setCreatingMedReminder(false);
    }
  };

  const simulatePatientResponse = async (nudgeId: string) => {
    try {
      const responseData = {
        nudge_id: nudgeId,
        user_id: user!.id,
        response_type: 'completed' as const,
        motivation_level: 8,
        ability_level: 9,
        response_time_seconds: 45,
        behavioral_context: {
          time_of_day: 'morning',
          medication_type: 'daily_pills',
          reminder_method: 'app_notification',
          compliance_history: 'good'
        }
      };

      const responseResult = await recordBehavioralResponse(responseData);
      
      if (responseResult) {
        toast({
          title: "Patient Response Recorded",
          description: "✅ Patient marked medication as taken.",
          duration: 4000,
        });
      }
    } catch (error) {
      console.error('Error recording patient response:', error);
    }
  };

  const createTestNudge = async (agent: SpecializedAgent) => {
    setTestingAgent(agent.id);
    try {
      const testContext = getTestContext(agent.id);
      const nudge = await SpecializedAgentsService.createSpecializedNudge(
        agent.id,
        testContext
      );
      
      if (nudge) {
        toast({
          title: "Test Nudge Created",
          description: `${agent.name} nudge created successfully`,
        });
      }
    } catch (error) {
      console.error('Error creating test nudge:', error);
      toast({
        title: "Test Failed",
        description: error instanceof Error ? error.message : "Failed to create test nudge",
        variant: "destructive",
      });
    } finally {
      setTestingAgent(null);
    }
  };

  const getTestContext = (agentId: string): string => {
    const contexts = {
      'fall-sentinel': 'unusual gait pattern detected',
      'medi-track': 'missed morning medication',
      'mind-bloom': 'declining cognitive scores',
      'noor-guide': 'prayer time reminder needed',
      'lingua-care': 'language preference update',
      'care-circle': 'family notification required'
    };
    return contexts[agentId as keyof typeof contexts] || 'general health monitoring';
  };

  const toggleAgent = async (agentId: string, enabled: boolean) => {
    toast({
      title: enabled ? "Agent Activated" : "Agent Deactivated",
      description: `Agent has been ${enabled ? 'activated' : 'deactivated'}`,
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Bot className="h-6 w-6 text-primary" />
            </div>
            <h1 className="text-2xl font-bold">Specialized AI Agents</h1>
          </div>
          <p className="text-muted-foreground">
            Manage and test specialized agents for personalized healthcare interventions
          </p>
        </div>
        <Badge variant="outline" className="px-3 py-1.5">
          <Bot className="w-4 h-4 mr-2" />
          {agents.length} Active Agents
        </Badge>
      </div>

      {/* Quick Action Card */}
      <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-primary/10">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Pill className="h-5 w-5 text-primary" />
            Quick Test: Medication Reminder
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              Send a test medication reminder nudge and simulate patient response
            </p>
            <Button
              onClick={createMedicationReminderTest}
              disabled={creatingMedReminder}
              size="sm"
            >
              {creatingMedReminder ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                  Creating...
                </>
              ) : (
                <>
                  <Pill className="h-4 w-4 mr-2" />
                  Send Test Reminder
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Agents Grid - Improved Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {agents.map((agent) => {
          const IconComponent = categoryIcons[agent.category] || Bot;
          const colorClass = categoryColors[agent.category] || 'bg-muted text-muted-foreground';
          const safetyColor = safetyLevelColors[agent.safetyLevel as keyof typeof safetyLevelColors] || 'bg-gray-500 text-white';

          return (
            <Card 
              key={agent.id} 
              className="flex flex-col h-full border-2 hover:border-primary/30 transition-all duration-200 hover:shadow-md"
            >
              {/* Agent Header */}
              <CardHeader className="pb-3 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div className={`p-2.5 rounded-xl border ${colorClass} flex-shrink-0`}>
                      <IconComponent className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <CardTitle className="text-base font-semibold leading-tight">
                        {agent.name}
                      </CardTitle>
                      <Badge variant="secondary" className="text-xs font-normal">
                        {agent.category.replace(/_/g, ' ')}
                      </Badge>
                    </div>
                  </div>
                  <Switch
                    checked={agent.isActive}
                    onCheckedChange={(enabled) => toggleAgent(agent.id, enabled)}
                    className="flex-shrink-0"
                  />
                </div>
              </CardHeader>
              
              <CardContent className="flex-1 flex flex-col pt-0">
                {/* Description */}
                <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                  {agent.description}
                </p>

                {/* Agent Attributes */}
                <div className="space-y-2.5 py-3 border-t border-b mb-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Safety Level</span>
                    <Badge className={`text-xs ${safetyColor}`}>
                      {agent.safetyLevel}
                    </Badge>
                  </div>
                  
                  {agent.languages && agent.languages.length > 0 && (
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">Languages</span>
                      <span className="text-xs font-medium">
                        {agent.languages.slice(0, 2).join(', ')}
                        {agent.languages.length > 2 && (
                          <span className="text-muted-foreground"> +{agent.languages.length - 2}</span>
                        )}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Family Engagement</span>
                    <Badge variant={agent.familyEngagement ? 'default' : 'secondary'} className="text-xs">
                      {agent.familyEngagement ? 'Enabled' : 'Disabled'}
                    </Badge>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 mt-auto">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSelectedAgent(agent);
                      setSenderDialogOpen(true);
                    }}
                    className="flex-1"
                  >
                    <Send className="h-3.5 w-3.5 mr-1.5" />
                    Send Nudges
                  </Button>
                  <Button
                    onClick={() => createTestNudge(agent)}
                    disabled={testingAgent === agent.id}
                    size="sm"
                    className="flex-1"
                  >
                    {testingAgent === agent.id ? (
                      <>
                        <div className="animate-spin rounded-full h-3.5 w-3.5 border-b-2 border-white mr-1.5" />
                        Testing...
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5 mr-1.5" />
                        Test
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Empty State */}
      {agents.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="p-3 rounded-full bg-muted mb-4">
              <AlertCircle className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium mb-2">No Active Agents</h3>
            <p className="text-sm text-muted-foreground text-center max-w-md">
              No specialized agents are currently active. Contact your administrator to enable agents.
            </p>
          </CardContent>
        </Card>
      )}
      
      {/* Agentic Sender Dialog */}
      {selectedAgent && (
        <AgenticSenderDialog
          open={senderDialogOpen}
          onOpenChange={setSenderDialogOpen}
          agent={selectedAgent}
        />
      )}
    </div>
  );
};

export default SpecializedAgentsDashboard;
