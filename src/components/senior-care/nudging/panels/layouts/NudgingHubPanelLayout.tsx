import { Database } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Navigate } from 'react-router-dom';
import { NudgingHubProvider } from '../context/NudgingHubContext';
import { NudgingHubPanelNavigator } from './NudgingHubPanelNavigator';
import { useNudgingHubPanels } from '../context/useNudgingHubPanels';

// Import existing panel components
import SeniorNudgesDashboard from '@/components/senior-care/nudging/SeniorNudgesDashboard';
import SeniorRewardsDashboard from '@/components/senior-care/nudging/SeniorRewardsDashboard';
import SeniorComplianceMetrics from '@/components/senior-care/nudging/SeniorComplianceMetrics';
import HistoryDashboard from '@/components/ai-nudging/HistoryDashboard';
import RealDataNudgingPanel from '@/components/ai-nudging/RealDataNudgingPanel';
import PyTorchNudgingDashboard from '@/components/ai-nudging/pytorch/PyTorchNudgingDashboard';
import FoggBehavioralEconomicsDashboard from '@/components/ai-nudging/fogg/FoggBehavioralEconomicsDashboard';
import FWPRAdvancedNudgingDashboard from '@/components/ai-nudging/fwpr/FWPRAdvancedNudgingDashboard';
import SpecializedAgentsDashboard from '@/components/ai-nudging/specialized/SpecializedAgentsDashboard';
import AgentPromptTester from '@/components/ai-nudging/specialized/AgentPromptTester';
import GraceLinkPhi4Dashboard from '@/components/gracelink/GraceLinkPhi4Dashboard';

function PanelContent() {
  const { activePanel, isSuperUser, isCareTeamMember, isBlockedRole, loading } = useNudgingHubPanels();

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Deny access if not care team or if blocked role
  if (!isCareTeamMember || isBlockedRole) {
    return <Navigate to="/unauthorized" replace />;
  }

  const renderPanel = () => {
    switch (activePanel) {
      case 'gracelink':
        return isSuperUser ? <GraceLinkPhi4Dashboard /> : <SpecializedAgentsDashboard />;
      case 'specialized':
        return <SpecializedAgentsDashboard />;
      case 'agent-tester':
        return <AgentPromptTester />;
      case 'real-data':
        return <RealDataNudgingPanel />;
      case 'compliance':
        return <SeniorComplianceMetrics />;
      case 'nudges':
        return <SeniorNudgesDashboard />;
      case 'history':
        return <HistoryDashboard />;
      case 'pytorch':
        return isSuperUser ? <PyTorchNudgingDashboard /> : null;
      case 'fogg':
        return isSuperUser ? <FoggBehavioralEconomicsDashboard /> : null;
      case 'fwpr':
        return isSuperUser ? <FWPRAdvancedNudgingDashboard /> : null;
      case 'rewards':
        return isSuperUser ? <SeniorRewardsDashboard /> : null;
      default:
        return <SpecializedAgentsDashboard />;
    }
  };

  return (
    <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Senior Care AI Nudging Hub
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-2">
            Behavioral interventions and reward systems for senior health outcomes
          </p>
        </div>
        <Badge variant="outline" className="text-sm sm:text-base px-3 py-2 sm:px-4">
          <Database className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
          Care Team Access
        </Badge>
      </div>

      {/* Panel Navigator */}
      <NudgingHubPanelNavigator />

      {/* Panel Content */}
      <div className="min-h-[400px]">
        {renderPanel()}
      </div>
    </div>
  );
}

export function NudgingHubPanelLayout() {
  return (
    <NudgingHubProvider>
      <PanelContent />
    </NudgingHubProvider>
  );
}

export default NudgingHubPanelLayout;
