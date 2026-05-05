
import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { 
  MessageCircle, 
  Send, 
  Heart, 
  Shield, 
  Brain, 
  CheckCircle, 
  AlertTriangle,
  Phone,
  Users
} from 'lucide-react';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  technique?: string;
  sentiment?: 'positive' | 'neutral' | 'negative';
  riskLevel?: 'low' | 'medium' | 'high' | 'critical';
}

interface CBTResponse {
  response: string;
  technique: string;
  affirmations: string[];
  actionTasks: string[];
  sentiment: 'positive' | 'neutral' | 'negative';
  interventionLevel: 'low' | 'medium' | 'high';
}

interface SuicideRiskAssessment {
  id: string;
  user_id: string;
  input_text: string;
  risk_level: 'low' | 'medium' | 'high' | 'critical';
  risk_score: number;
  risk_indicators: string[];
  ml_model_version: string;
  confidence_score: number;
  intervention_triggered: boolean;
  source_type: string;
  source_id?: string;
  assessment_date: string;
}

const VirtualTherapyChatbot: React.FC = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentAffirmations, setCurrentAffirmations] = useState<string[]>([]);
  const [currentActionTasks, setCurrentActionTasks] = useState<string[]>([]);
  const [completedTasks, setCompletedTasks] = useState<string[]>([]);
  const [sessionMood, setSessionMood] = useState<number>(5);
  const [riskAssessments, setRiskAssessments] = useState<SuicideRiskAssessment[]>([]);
  const [showCrisisResources, setShowCrisisResources] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (user) {
      initializeSession();
      loadRiskHistory();
    }
  }, [user]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const initializeSession = () => {
    const welcomeMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'assistant',
      content: "Hello! I'm your virtual CBT therapy assistant. I'm here to provide support using evidence-based cognitive behavioral therapy techniques. How are you feeling today?",
      timestamp: new Date(),
      technique: 'Supportive Greeting',
      sentiment: 'positive'
    };
    setMessages([welcomeMessage]);
  };

  const loadRiskHistory = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('get-user-risk-assessments', {
        body: { user_id_param: user?.id }
      });

      if (error) {
        console.error('Error loading risk history:', error);
        return;
      }

      if (data && Array.isArray(data)) {
        setRiskAssessments(data as SuicideRiskAssessment[]);
      }
    } catch (error) {
      console.error('Error loading risk history:', error);
    }
  };

  const assessSuicideRisk = async (text: string, sourceId?: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('suicide-risk-assessment', {
        body: {
          text,
          userId: user?.id,
          sourceType: 'chat',
          sourceId: sourceId
        }
      });

      if (error) {
        console.error('Error assessing suicide risk:', error);
        return null;
      }

      const assessment = data as SuicideRiskAssessment;
      
      // Update local state
      setRiskAssessments(prev => [assessment, ...prev.slice(0, 9)]);
      
      // Show crisis resources for high/critical risk
      if (assessment.risk_level === 'high' || assessment.risk_level === 'critical') {
        setShowCrisisResources(true);
      }

      return assessment;
    } catch (error) {
      console.error('Error in suicide risk assessment:', error);
      return null;
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      // Assess suicide risk for user input
      const riskAssessment = await assessSuicideRisk(input.trim(), userMessage.id);

      // Get therapy response
      const { data: therapyData, error: therapyError } = await supabase.functions.invoke('therapy-chatbot', {
        body: {
          userMessage: input.trim(),
          moodContext: { mood_score: sessionMood },
          sessionHistory: messages.slice(-5),
          currentTechnique: []
        }
      });

      if (therapyError) {
        throw therapyError;
      }

      const response = therapyData as CBTResponse;

      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.response,
        timestamp: new Date(),
        technique: response.technique,
        sentiment: response.sentiment,
        riskLevel: riskAssessment?.risk_level
      };

      setMessages(prev => [...prev, assistantMessage]);
      setCurrentAffirmations(response.affirmations);
      setCurrentActionTasks(response.actionTasks);

      // Save session data
      await saveSessionData(userMessage, assistantMessage, response);

    } catch (error) {
      console.error('Error sending message:', error);
      
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: "I'm here to support you. Sometimes technical issues can interfere, but your feelings and experiences are always valid. How are you feeling right now?",
        timestamp: new Date(),
        technique: 'Error Recovery',
        sentiment: 'neutral'
      };
      
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      setInput('');
    }
  };

  const saveSessionData = async (userMessage: ChatMessage, assistantMessage: ChatMessage, response: CBTResponse) => {
    try {
      const sessionData = {
        user_id: user?.id,
        session_type: 'cbt_chat',
        mood_before: sessionMood,
        cbt_techniques_used: [response.technique],
        session_notes: `User: ${userMessage.content}\nAssistant: ${assistantMessage.content}`,
        affirmations_given: response.affirmations,
        action_tasks: response.actionTasks,
        completed_tasks: completedTasks,
        session_duration_minutes: Math.floor((Date.now() - messages[0]?.timestamp.getTime()) / 60000)
      };

      // Use direct insert since therapy_sessions table is not in types yet
      const { error } = await supabase
        .from('therapy_sessions' as any)
        .insert(sessionData);

      if (error) {
        console.error('Error saving session data:', error);
      }
    } catch (error) {
      console.error('Error in saveSessionData:', error);
    }
  };

  const markTaskComplete = (task: string) => {
    setCompletedTasks(prev => [...prev, task]);
    setCurrentActionTasks(prev => prev.filter(t => t !== task));
  };

  const scrollToBottom = () => {
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight;
      }
    }
  };

  const getRiskBadgeColor = (level?: string) => {
    switch (level) {
      case 'critical': return 'bg-red-600 text-white';
      case 'high': return 'bg-red-500 text-white';
      case 'medium': return 'bg-yellow-500 text-white';
      default: return 'bg-green-500 text-white';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5" />
            Virtual CBT Therapy Assistant
          </CardTitle>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Brain className="h-4 w-4" />
              <span className="text-sm">Session Mood:</span>
              <Badge variant="outline">{sessionMood}/10</Badge>
            </div>
            {riskAssessments.length > 0 && (
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4" />
                <span className="text-sm">Risk Level:</span>
                <Badge className={getRiskBadgeColor(riskAssessments[0]?.risk_level)}>
                  {riskAssessments[0]?.risk_level || 'low'}
                </Badge>
              </div>
            )}
          </div>
        </CardHeader>
      </Card>

      {/* Crisis Resources Alert */}
      {showCrisisResources && (
        <Card className="border-red-200 bg-red-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-800">
              <AlertTriangle className="h-5 w-5" />
              Crisis Support Resources
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-red-700">
              If you're having thoughts of self-harm, please reach out for immediate support:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="flex items-center gap-2 p-3 bg-white rounded border">
                <Phone className="h-4 w-4 text-red-600" />
                <div>
                  <div className="font-medium">Crisis Line</div>
                  <div className="text-sm">988</div>
                </div>
              </div>
              <div className="flex items-center gap-2 p-3 bg-white rounded border">
                <MessageCircle className="h-4 w-4 text-red-600" />
                <div>
                  <div className="font-medium">Text Crisis Line</div>
                  <div className="text-sm">HOME to 741741</div>
                </div>
              </div>
              <div className="flex items-center gap-2 p-3 bg-white rounded border">
                <Users className="h-4 w-4 text-red-600" />
                <div>
                  <div className="font-medium">Emergency</div>
                  <div className="text-sm">911</div>
                </div>
              </div>
            </div>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setShowCrisisResources(false)}
            >
              I understand
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Chat Area */}
        <div className="lg:col-span-2">
          <Card className="h-[600px] flex flex-col">
            <CardHeader>
              <CardTitle className="text-lg">Therapy Session</CardTitle>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col p-0">
              <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
                <div className="space-y-4">
                  {messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[80%] p-3 rounded-lg ${
                          message.role === 'user'
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 text-gray-900'
                        }`}
                      >
                        <p className="text-sm">{message.content}</p>
                        <div className="flex items-center justify-between mt-2 text-xs opacity-70">
                          <span>{message.timestamp.toLocaleTimeString()}</span>
                          {message.technique && (
                            <Badge variant="secondary" className="text-xs">
                              {message.technique}
                            </Badge>
                          )}
                        </div>
                        {message.riskLevel && message.riskLevel !== 'low' && (
                          <Badge className={`mt-1 text-xs ${getRiskBadgeColor(message.riskLevel)}`}>
                            Risk: {message.riskLevel}
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                  {isLoading && (
                    <div className="flex justify-start">
                      <div className="bg-gray-100 p-3 rounded-lg">
                        <div className="flex items-center space-x-2">
                          <div className="animate-bounce w-2 h-2 bg-gray-500 rounded-full"></div>
                          <div className="animate-bounce w-2 h-2 bg-gray-500 rounded-full" style={{ animationDelay: '0.1s' }}></div>
                          <div className="animate-bounce w-2 h-2 bg-gray-500 rounded-full" style={{ animationDelay: '0.2s' }}></div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </ScrollArea>
              
              <Separator />
              
              <div className="p-4">
                <div className="flex gap-2">
                  <Input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Share what's on your mind..."
                    onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                    disabled={isLoading}
                  />
                  <Button onClick={sendMessage} disabled={isLoading || !input.trim()}>
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Mood Tracker */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Mood Check</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <label className="text-sm font-medium">Current Mood (1-10):</label>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={sessionMood}
                  onChange={(e) => setSessionMood(parseInt(e.target.value))}
                  className="w-full"
                />
                <div className="text-center">
                  <Badge variant="outline" className="text-lg">{sessionMood}/10</Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Affirmations */}
          {currentAffirmations.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Heart className="h-4 w-4" />
                  Affirmations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {currentAffirmations.map((affirmation, index) => (
                    <div key={index} className="p-3 bg-pink-50 rounded-lg border border-pink-200">
                      <p className="text-sm text-pink-800">{affirmation}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Action Tasks */}
          {currentActionTasks.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <CheckCircle className="h-4 w-4" />
                  Action Tasks
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {currentActionTasks.map((task, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-200">
                      <p className="text-sm text-blue-800 flex-1">{task}</p>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => markTaskComplete(task)}
                        className="ml-2"
                      >
                        Done
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Completed Tasks */}
          {completedTasks.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  Completed Tasks
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {completedTasks.map((task, index) => (
                    <div key={index} className="p-3 bg-green-50 rounded-lg border border-green-200">
                      <p className="text-sm text-green-800 line-through">{task}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default VirtualTherapyChatbot;
