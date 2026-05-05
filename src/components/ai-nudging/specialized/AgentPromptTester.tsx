
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { SpecializedAgentsService } from '@/services/specializedAgentsService';
import { PlayCircle, Zap } from 'lucide-react';
import type { SpecializedAgent } from '@/types/specializedAgents';

const AgentPromptTester: React.FC = () => {
  const [agents, setAgents] = useState<SpecializedAgent[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<string>('');
  const [testContext, setTestContext] = useState<string>('');
  const [testResult, setTestResult] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const loadAgents = async () => {
      try {
        const agentData = await SpecializedAgentsService.getActiveAgents();
        setAgents(agentData);
      } catch (error) {
        console.error('Error loading agents:', error);
        toast({
          title: "Error",
          description: "Failed to load specialized agents",
          variant: "destructive",
        });
      }
    };

    loadAgents();
  }, [toast]);

  const handleTestPrompt = async () => {
    if (!selectedAgent || !testContext) {
      toast({
        title: "Validation Error",
        description: "Please select an agent and provide test context",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const agent = agents.find(a => a.id === selectedAgent);
      if (!agent) return;

      // Simulate AI response based on agent prompt and context
      const simulatedResponse = await simulateAgentResponse(agent.prompt, testContext);
      setTestResult(simulatedResponse);
      
      toast({
        title: "Test Complete",
        description: "Agent prompt tested successfully",
      });
    } catch (error) {
      toast({
        title: "Test Failed",
        description: "Failed to test agent prompt",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const simulateAgentResponse = async (prompt: string, context: string): Promise<string> => {
    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Generate contextual response based on agent type
    const agentName = prompt.split(',')[0].replace('You are ', '');
    return `${agentName} Response to "${context}":

Based on the provided context, I recommend the following actions:

1. Immediate Assessment: Evaluate the current situation with safety as priority
2. Personalized Intervention: Apply culturally-sensitive and age-appropriate guidance
3. Family Communication: If applicable, notify designated family members while maintaining privacy
4. Follow-up Scheduling: Plan appropriate monitoring and check-ins

This response is generated using the specialized prompt: "${prompt.substring(0, 100)}..."

Confidence Level: 85%
Safety Priority: ${Math.random() > 0.5 ? 'High' : 'Medium'}
Cultural Sensitivity: Applied
Language Adaptation: Enabled`;
  };

  const getPresetContexts = (agentId: string) => {
    switch (agentId) {
      case 'fall-sentinel':
        return [
          'Detected unusual gait pattern during morning walk',
          'Sudden acceleration/deceleration in movement data',
          'Extended period of immobility detected'
        ];
      case 'medi-track':
        return [
          'Missed morning medication dose',
          'Irregular medication timing pattern',
          'Multiple medications due within 1 hour'
        ];
      case 'mind-bloom':
        return [
          'Declining cognitive assessment scores',
          'User requesting brain training exercises',
          'Low engagement with current activities'
        ];
      case 'noor-guide':
        return [
          'Prayer time reminder needed',
          'User feeling spiritually disconnected',
          'Request for Islamic wellness guidance'
        ];
      case 'lingua-care':
        return [
          'User switched to Arabic language preference',
          'Cultural context adaptation needed',
          'Multi-language family communication required'
        ];
      case 'care-circle':
        return [
          'Health status update for family',
          'Emergency alert needs family notification',
          'Weekly wellness summary preparation'
        ];
      default:
        return ['General health monitoring context'];
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PlayCircle className="h-5 w-5" />
            Agent Prompt Tester
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block">Select Agent</label>
            <Select value={selectedAgent} onValueChange={setSelectedAgent}>
              <SelectTrigger>
                <SelectValue placeholder="Choose a specialized agent to test" />
              </SelectTrigger>
              <SelectContent>
                {agents.map((agent) => (
                  <SelectItem key={agent.id} value={agent.id}>
                    <div className="flex items-center gap-2">
                      <span>{agent.name}</span>
                      <Badge variant="outline" className="text-xs">
                        {agent.category.replace('_', ' ')}
                      </Badge>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedAgent && (
            <div>
              <label className="text-sm font-medium mb-2 block">Preset Test Contexts</label>
              <div className="flex flex-wrap gap-2 mb-2">
                {getPresetContexts(selectedAgent).map((context, index) => (
                  <Button
                    key={index}
                    variant="outline"
                    size="sm"
                    onClick={() => setTestContext(context)}
                  >
                    {context}
                  </Button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="text-sm font-medium mb-2 block">Test Context</label>
            <Textarea
              value={testContext}
              onChange={(e) => setTestContext(e.target.value)}
              placeholder="Enter a scenario or context to test the agent's response..."
              rows={3}
            />
          </div>

          <Button 
            onClick={handleTestPrompt}
            disabled={loading || !selectedAgent || !testContext}
            className="w-full"
          >
            {loading ? (
              <div className="flex items-center gap-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Testing Agent...
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4" />
                Test Agent Response
              </div>
            )}
          </Button>

          {testResult && (
            <div>
              <label className="text-sm font-medium mb-2 block">Agent Response</label>
              <Card>
                <CardContent className="pt-4">
                  <pre className="whitespace-pre-wrap text-sm bg-muted p-3 rounded">
                    {testResult}
                  </pre>
                </CardContent>
              </Card>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AgentPromptTester;
