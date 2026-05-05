
import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from '@/contexts/AuthContext';
import { useProprietaryAccess } from '@/hooks/useProprietaryAccess';
import { Navigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Database, Zap, Users, Brain, TestTube } from 'lucide-react';
import NudgesDashboard from '@/components/ai-nudging/NudgesDashboard';
import RewardsDashboard from '@/components/ai-nudging/RewardsDashboard';
import ComplianceMetrics from '@/components/ai-nudging/ComplianceMetrics';
import HistoryDashboard from '@/components/ai-nudging/HistoryDashboard';
import RealDataNudgingPanel from '@/components/ai-nudging/RealDataNudgingPanel';
import PyTorchNudgingDashboard from '@/components/ai-nudging/pytorch/PyTorchNudgingDashboard';
import FoggBehavioralEconomicsDashboard from '@/components/ai-nudging/fogg/FoggBehavioralEconomicsDashboard';
import FWPRAdvancedNudgingDashboard from '@/components/ai-nudging/fwpr/FWPRAdvancedNudgingDashboard';
import SpecializedAgentsDashboard from '@/components/ai-nudging/specialized/SpecializedAgentsDashboard';
import AgentPromptTester from '@/components/ai-nudging/specialized/AgentPromptTester';
import GraceLinkPhi4Dashboard from '@/components/gracelink/GraceLinkPhi4Dashboard';
import { UserRole } from '@/types/user';

const AINudgingRewards: React.FC = () => {
  const { hasPermission, user } = useAuth();
  
  // SECURITY FIX: Use server-validated access control
  const { hasFullAccess, isAdmin } = useProprietaryAccess();
  
  // SECURITY FIX: Use only server-validated permissions, removed hardcoded email checks
  const isAdminUser = hasPermission(['super_user', 'org_admin' as UserRole]);
  
  // SECURITY: Advanced AI tabs are super_user only
  const isSuperUser = hasPermission(['super_user']);
  
  // Allow access for admins or users with full access
  if (!isAdminUser && !hasFullAccess) {
    return <Navigate to="/unauthorized" replace />;
  }

  // Determine which tabs to show based on user permissions
  const showAllTabs = isAdminUser || hasFullAccess;

  return (
    <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">AI Nudging & Rewards (GraceLink)</h1>
          <p className="text-sm sm:text-base text-gray-600 mt-2">
            Behavioral interventions and reward systems for improved health outcomes
          </p>
        </div>
        <Badge variant="outline" className="text-sm sm:text-base px-3 py-2 sm:px-4">
          <Database className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
          Real Data Only
        </Badge>
      </div>
      
      <Tabs defaultValue={isSuperUser ? "gracelink" : "specialized"} className="w-full">
        <TabsList className="w-full mb-8">
          
          {/* GraceLink Tab - Super user only */}
          {isSuperUser && (
            <TabsTrigger value="gracelink" className="flex items-center gap-2">
              <Brain className="h-4 w-4" />
              GraceLink AI Finetuning
            </TabsTrigger>
          )}
          
          {showAllTabs && (
            <>
              <TabsTrigger value="specialized">Specialized Agents</TabsTrigger>
              <TabsTrigger value="agent-tester">Agent Tester</TabsTrigger>
              <TabsTrigger value="real-data">Real Data</TabsTrigger>
              {/* PyTorch, Fogg, FWPR - Super user only */}
              {isSuperUser && (
                <>
                  <TabsTrigger value="pytorch">PyTorch AI</TabsTrigger>
                  <TabsTrigger value="fogg">Fogg Model</TabsTrigger>
                  <TabsTrigger value="fwpr">FWPR Advanced</TabsTrigger>
                </>
              )}
              <TabsTrigger value="compliance">Compliance Metrics</TabsTrigger>
            </>
          )}
          <TabsTrigger value="nudges">Patient Nudges</TabsTrigger>
          {/* Team Rewards - Super user only */}
          {isSuperUser && (
            <TabsTrigger value="rewards">Team Rewards</TabsTrigger>
          )}
          {showAllTabs && (
            <TabsTrigger value="history">History</TabsTrigger>
          )}
        </TabsList>
        
        {/* GraceLink Tab Content - Super user only */}
        {isSuperUser && (
          <TabsContent value="gracelink">
            <GraceLinkPhi4Dashboard />
          </TabsContent>
        )}
        
        {showAllTabs && (
          <>
            <TabsContent value="specialized">
              <SpecializedAgentsDashboard />
            </TabsContent>
            
            <TabsContent value="agent-tester">
              <AgentPromptTester />
            </TabsContent>
            
            <TabsContent value="real-data">
              <RealDataNudgingPanel />
            </TabsContent>
            
            {/* PyTorch, Fogg, FWPR Content - Super user only */}
            {isSuperUser && (
              <>
                <TabsContent value="pytorch">
                  <PyTorchNudgingDashboard />
                </TabsContent>
                
                <TabsContent value="fogg">
                  <FoggBehavioralEconomicsDashboard />
                </TabsContent>
                
                <TabsContent value="fwpr">
                  <FWPRAdvancedNudgingDashboard />
                </TabsContent>
              </>
            )}
            
            <TabsContent value="compliance">
              <ComplianceMetrics />
            </TabsContent>
          </>
        )}
        
        <TabsContent value="nudges">
          <NudgesDashboard />
        </TabsContent>
        
        {/* Team Rewards Content - Super user only */}
        {isSuperUser && (
          <TabsContent value="rewards">
            <RewardsDashboard />
          </TabsContent>
        )}
        
        {showAllTabs && (
          <TabsContent value="history">
            <HistoryDashboard />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
};

export default AINudgingRewards;
