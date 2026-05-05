import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Activity, Database, Brain, Microscope, Clock, Signal, Calendar } from 'lucide-react';
import SpectralAnalysisPanel from '@/components/biomarkers/SpectralAnalysisPanel';
import { ResearchBiomarkersHistoryTab } from '@/components/biomarkers/ResearchBiomarkersHistoryTab';
import { BioResiliencePanel } from '@/components/biomarkers/bioresilience/BioResiliencePanel';
import { ResearchPanel } from '@/pages/ai/biomarkers/panels/ResearchPanel';
import CircadianRhythmDashboard from '@/components/circadian/CircadianRhythmDashboard';
import { useBiomarkerReadings } from '@/hooks/useBiomarkerReadings';
import { useAuth } from '@/contexts/AuthContext';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import { CircadianRhythmProvider, useCircadian } from '@/contexts/CircadianRhythmContext';
import { VFSQIDashboard } from '@/components/acuvital/sqi/VFSQIDashboard';
import { cn } from '@/lib/utils';

type AIBiomarkersPanel = 'scan' | 'bioresilience' | 'circadian' | 'research' | 'vfsqi';

interface PanelConfig {
  id: AIBiomarkersPanel;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  requiresSuperUser?: boolean;
}

interface PanelGroup {
  title: string;
  panels: PanelConfig[];
}

const panelGroups: PanelGroup[] = [
  {
    title: 'Capture & Analysis',
    panels: [
      { id: 'scan', label: 'Live Scan', icon: () => <span className="text-lg">📱</span> },
      { id: 'bioresilience', label: 'Bio-Resilience', icon: Activity },
    ]
  },
  {
    title: 'Monitoring',
    panels: [
      { id: 'circadian', label: 'Circadian', icon: Clock },
    ]
  },
  {
    title: 'Research',
    panels: [
      { id: 'research', label: 'Research Biomarkers', icon: Microscope },
    ]
  },
  {
    title: 'Super User',
    panels: [
      { id: 'vfsqi', label: 'VF-SQI', icon: Signal, badge: 'Restricted', requiresSuperUser: true },
    ]
  },
];

const AIBiomarkersContent: React.FC = () => {
  const { user } = useAuth();
  const { hasRole, loading: rolesLoading } = useSecurePermissions(user?.id);
  const { historicalReadings, isLoading } = useBiomarkerReadings(user?.id);
  const { processRppgData } = useCircadian();
  const isSuperUser = hasRole('super_user');

  const [activePanel, setActivePanel] = useState<AIBiomarkersPanel>('scan');

  // Listen for scan completion to process circadian data
  useEffect(() => {
    const handleScanComplete = (event: CustomEvent) => {
      console.log('🔄 Scan completed, processing circadian data:', event.detail);
      
      if (event.detail && user?.id) {
        const scanResults = event.detail.scanResults || event.detail;
        
        const rppgData = {
          heart_rate: scanResults.vitals?.heartRate || 0,
          hrv: scanResults.vitals?.hrv || 0,
          respiration_rate: scanResults.vitals?.respirationRate || 0,
          systolic_bp: scanResults.vitals?.bloodPressure?.systolic || 0,
          diastolic_bp: scanResults.vitals?.bloodPressure?.diastolic || 0,
          oxygen_saturation: scanResults.vitals?.spO2 || 0,
          temperature: scanResults.vitals?.temperature || 0,
          face_tracking_confidence: 0.8,
          motion_artifacts_score: 0.2,
          light_exposure_level: 50,
          activity_level: 'moderate',
          mood_score: 5,
          scan_timestamp: scanResults.scanDate || new Date().toISOString()
        };
        
        console.log('🚀 Processing circadian data:', rppgData);
        processRppgData(rppgData);
      }
    };

    window.addEventListener('save-scan-results', handleScanComplete as EventListener);
    window.addEventListener('scan-complete', handleScanComplete as EventListener);
    
    return () => {
      window.removeEventListener('save-scan-results', handleScanComplete as EventListener);
      window.removeEventListener('scan-complete', handleScanComplete as EventListener);
    };
  }, [processRppgData, user?.id]);

  if (rolesLoading) {
    return (
      <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  const renderButton = (panel: PanelConfig) => {
    if (panel.requiresSuperUser && !isSuperUser) return null;
    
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
        <span className="hidden sm:inline">{panel.label}</span>
        <span className="sm:hidden">{panel.label.split(' ')[0]}</span>
        {panel.badge && (
          <Badge variant="secondary" className="ml-1 text-xs">
            {panel.badge}
          </Badge>
        )}
      </Button>
    );
  };

  const renderPanelGroup = (group: PanelGroup, index: number) => {
    const visiblePanels = group.panels.filter(p => !p.requiresSuperUser || isSuperUser);
    if (visiblePanels.length === 0) return null;

    return (
      <div 
        key={group.title} 
        className={cn(
          "space-y-2",
          index > 0 && "pt-3 border-t border-border"
        )}
      >
        <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          {group.title}
        </div>
        <div className="flex flex-wrap gap-2">
          {group.panels.map(renderButton)}
        </div>
      </div>
    );
  };

  const renderPanel = () => {
    switch (activePanel) {
      case 'scan':
        return <SpectralAnalysisPanel />;
      case 'bioresilience':
        return <BioResiliencePanel userId={user?.id} />;
      case 'circadian':
        return <CircadianRhythmDashboard />;
      case 'research': {
        const historyContent = isLoading ? (
          <Card>
            <CardContent className="p-8 text-center">
              <div className="flex items-center justify-center gap-2">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
                <p className="text-muted-foreground">Loading research biomarkers history...</p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <ResearchBiomarkersHistoryTab readings={historicalReadings} />
        );

        return (
          <div className="space-y-6">
            <ResearchPanel />
            {historyContent}
          </div>
        );
      }
      case 'vfsqi':
        if (!isSuperUser) return null;
        return <VFSQIDashboard />;
      default:
        return <SpectralAnalysisPanel />;
    }
  };

  return (
    <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">AI Biomarkers & Vitals</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-2">
            Forecura Proprietary Platform - Advanced AI and SpectraSense biomarker analysis with enhanced precision
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="text-lg px-4 py-2">
            <Database className="w-5 h-5 mr-2" />
            Real Data Only
          </Badge>
          <Badge variant="default" className="text-lg px-4 py-2 bg-blue-600">
            <Brain className="w-5 h-5 mr-2" />
            AI-Enhanced
          </Badge>
        </div>
      </div>
      
      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <Activity className="h-6 w-6 text-blue-600" />
            <div>
              <h3 className="font-semibold text-blue-900">Forecura Proprietary Technology</h3>
              <p className="text-sm text-blue-700">
                All numeric values displayed with 2-decimal precision. Risk factors and recommendations powered by advanced AI analysis.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Panel Navigation */}
      <div className="space-y-3">
        {panelGroups.map((group, index) => renderPanelGroup(group, index))}
      </div>

      {/* Active Panel Content */}
      <div className="mt-6">
        {renderPanel()}
      </div>
    </div>
  );
};

const AIBiomarkers: React.FC = () => {
  return (
    <CircadianRhythmProvider>
      <AIBiomarkersContent />
    </CircadianRhythmProvider>
  );
};

export default AIBiomarkers;
