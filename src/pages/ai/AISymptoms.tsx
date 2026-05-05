
import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Stethoscope, History, AlertTriangle, TrendingUp, Brain, Database, Bot } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useProprietaryAccess } from '@/hooks/useProprietaryAccess';
import SymptomCheckerForm from '@/components/ai-symptoms/SymptomCheckerForm';
import SymptomHistory from '@/components/ai-symptoms/SymptomHistory';
import SymptomTrendsChart from '@/components/ai-symptoms/SymptomTrendsChart';
import FoggModelRewards from '@/components/ai-symptoms/FoggModelRewards';
import { SyntheticSymptomDataManager } from '@/components/ai-symptoms/SyntheticSymptomDataManager';
import { AgenticSymptomAnalysisPanel } from '@/components/ai-symptoms/AgenticSymptomAnalysisPanel';
import { AgenticSymptomWorkflowManager } from '@/components/ai-symptoms/AgenticSymptomWorkflowManager';
import { SymptomsOrchestratorPanel } from '@/components/ai-symptoms/SymptomsOrchestratorPanel';

const AISymptoms: React.FC = () => {
  const { user, hasPermission } = useAuth();
  const [activeTab, setActiveTab] = React.useState('checker');
  const [currentSymptoms, setCurrentSymptoms] = React.useState<string[]>([]);
  
  // SECURITY FIX: Use server-validated access control
  const { hasFullAccess: isSuperUser } = useProprietaryAccess();

  const handleSymptomsUpdate = (symptoms: string[]) => {
    setCurrentSymptoms(symptoms);
  };

  if (!user) {
    return (
      <Card className="border-red-200">
        <CardHeader>
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-red-500" />
            <CardTitle>Authentication Required</CardTitle>
          </div>
          <CardDescription>
            You need to be logged in to use the AI Symptom Checker.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
        <h1 className="text-xl sm:text-2xl font-bold">AI Symptom Analysis</h1>
      </div>

      <Card className="mb-4 sm:mb-6">
        <CardHeader className="p-4 sm:p-6">
          <CardTitle className="text-base sm:text-lg">AI-Powered Health Assessment</CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Advanced AI analyzes your symptoms using medical knowledge bases, agentic reasoning, 
            and PyTorch fusion models. Track trends, get differential diagnoses, and receive 
            personalized health recommendations with behavior-based rewards.
          </CardDescription>
        </CardHeader>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <div className="relative w-full overflow-hidden mb-4 sm:mb-6">
          <div className="overflow-x-auto scrollbar-hide">
            <TabsList className="inline-flex gap-1 h-auto p-1 min-w-full">
              <TabsTrigger value="checker" className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 text-xs sm:text-sm whitespace-nowrap min-h-[44px]">
                <Stethoscope className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                <span className="hidden xs:inline">AI Analysis</span>
                <span className="xs:hidden">Analysis</span>
              </TabsTrigger>
              <TabsTrigger value="agentic-ai" className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 text-xs sm:text-sm whitespace-nowrap min-h-[44px]">
                <Bot className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                <span className="hidden sm:inline">Agentic AI</span>
                <span className="sm:hidden">Agentic</span>
              </TabsTrigger>
              <TabsTrigger value="agentic-results" className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 text-xs sm:text-sm whitespace-nowrap min-h-[44px]">
                <Brain className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                <span className="hidden sm:inline">AI Results</span>
                <span className="sm:hidden">Results</span>
              </TabsTrigger>
              <TabsTrigger value="trends" className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 text-xs sm:text-sm whitespace-nowrap min-h-[44px]">
                <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                <span>Trends</span>
              </TabsTrigger>
              <TabsTrigger value="rewards" className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 text-xs sm:text-sm whitespace-nowrap min-h-[44px]">
                <Brain className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                <span className="hidden sm:inline">Fogg Rewards</span>
                <span className="sm:hidden">Rewards</span>
              </TabsTrigger>
              <TabsTrigger value="history" className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 text-xs sm:text-sm whitespace-nowrap min-h-[44px]">
                <History className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                <span>History</span>
              </TabsTrigger>
              {isSuperUser && (
                <TabsTrigger value="ml-training" className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 text-xs sm:text-sm whitespace-nowrap min-h-[44px]">
                  <Database className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                  <span className="hidden sm:inline">ML Training</span>
                  <span className="sm:hidden">Training</span>
                </TabsTrigger>
              )}
              {isSuperUser && (
                <TabsTrigger value="orchestrator" className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 text-xs sm:text-sm whitespace-nowrap min-h-[44px]">
                  <Bot className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                  <span className="hidden sm:inline">Orchestrator</span>
                  <span className="sm:hidden">Orch</span>
                </TabsTrigger>
              )}
            </TabsList>
          </div>
        </div>
        
        <TabsContent value="checker">
          <SymptomCheckerForm onSymptomsUpdate={handleSymptomsUpdate} />
        </TabsContent>
        
        <TabsContent value="agentic-ai">
          <AgenticSymptomAnalysisPanel 
            symptoms={currentSymptoms}
            onAnalysisComplete={(analysis) => {
              console.log('Agentic analysis completed:', analysis);
            }}
          />
        </TabsContent>
        
        <TabsContent value="agentic-results">
          <AgenticSymptomWorkflowManager />
        </TabsContent>
        
        <TabsContent value="trends">
          <SymptomTrendsChart />
        </TabsContent>
        
        <TabsContent value="rewards">
          <FoggModelRewards />
        </TabsContent>
        
        <TabsContent value="history">
          <SymptomHistory />
        </TabsContent>
        
        {isSuperUser && (
          <TabsContent value="ml-training">
            <SyntheticSymptomDataManager />
          </TabsContent>
        )}

        {isSuperUser && (
          <TabsContent value="orchestrator">
            <SymptomsOrchestratorPanel symptoms={currentSymptoms} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
};

export default AISymptoms;
