import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Brain, Activity, VideoIcon, Mic, Stethoscope, FileText, Users, TrendingUp, Settings, Zap } from 'lucide-react';
import ConsentCapture from './components/ConsentCapture';
import SessionSetup from './components/SessionSetup';
import MultimodalCapture from './components/MultimodalCapture';
import FusionResults from './components/FusionResults';
import ReportsView from './components/ReportsView';
import MLFineTuning from './components/MLFineTuning';

const ASD360Page: React.FC = () => {
  const [activeSession, setActiveSession] = useState<string | null>(null);
  const [sessionStatus, setSessionStatus] = useState<'setup' | 'consent' | 'assessment' | 'completed'>('setup');
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);

  const handleSessionCreated = (sessionId: string) => {
    setActiveSession(sessionId);
    setSessionStatus('consent');
  };

  const handleConsentCompleted = () => {
    setSessionStatus('assessment');
    setCompletedSteps(['consent']);
  };

  const handleCaptureCompleted = () => {
    setCompletedSteps(prev => [...prev, 'multimodal_capture']);
    setSessionStatus('completed');
  };

  const handleStepCompleted = (step: string) => {
    setCompletedSteps(prev => [...prev, step]);
  };

  const tabsData = [
    {
      id: 'overview',
      label: 'Overview',
      icon: Brain,
      content: <OverviewTab />
    },
    {
      id: 'session-setup',
      label: 'Session Setup',
      icon: Activity,
      content: (
        <SessionSetup 
          onSessionCreated={handleSessionCreated}
          sessionStatus={sessionStatus}
        />
      )
    },
    {
      id: 'consent',
      label: 'Consent & Privacy',
      icon: FileText,
      content: (
        <ConsentCapture 
          sessionId={activeSession}
          onConsentCompleted={handleConsentCompleted}
          disabled={!activeSession}
        />
      )
    },
    {
      id: 'multimodal-capture',
      label: 'Multimodal Capture',
      icon: VideoIcon,
      content: (
        <MultimodalCapture 
          sessionId={activeSession}
          onCaptureCompleted={handleCaptureCompleted}
          disabled={sessionStatus !== 'assessment'}
        />
      )
    },
    {
      id: 'ai-analysis',
      label: 'AI Analysis',
      icon: Brain,
      content: (
        <FusionResults 
          sessionId={activeSession}
          disabled={!completedSteps.includes('multimodal_capture')}
        />
      )
    },
    {
      id: 'reports',
      label: 'Reports',
      icon: TrendingUp,
      content: (
        <ReportsView 
          sessionId={activeSession}
          disabled={!completedSteps.includes('multimodal_capture')}
        />
      )
    },
    {
      id: 'ml-finetuning',
      label: 'ML Fine-tuning',
      icon: Settings,
      content: (
        <MLFineTuning 
          sessionId={activeSession}
          disabled={!completedSteps.includes('multimodal_capture')}
        />
      )
    }
  ];

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <Brain className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-3xl font-bold text-foreground">AI ASD 360° Screening</h1>
          <p className="text-muted-foreground">Comprehensive multimodal autism spectrum disorder screening platform</p>
        </div>
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="!grid grid-cols-4 lg:grid-cols-7 w-full gap-1 text-xs h-auto p-1 !overflow-x-visible !overflow-y-visible">
          {tabsData.map((tab) => {
            const Icon = tab.icon;
            return (
              <TabsTrigger 
                key={tab.id} 
                value={tab.id}
                className="flex flex-col items-center justify-center gap-1 p-2 text-xs min-h-[3rem] h-auto w-full !min-w-0"
              >
                <Icon className="h-3 w-3 lg:h-4 lg:w-4" />
                <span className="text-[10px] lg:text-xs leading-tight text-center truncate">{tab.label}</span>
              </TabsTrigger>
            );
          })}
        </TabsList>

        {tabsData.map((tab) => (
          <TabsContent key={tab.id} value={tab.id} className="mt-6">
            {tab.content}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
};

const OverviewTab: React.FC = () => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            Multimodal AI Analysis
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Advanced AI fusion combining video analysis, audio processing, physiological monitoring, 
            and behavioral questionnaires for comprehensive ASD screening.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Regulatory Compliance
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            HIPAA-compliant platform with comprehensive consent management, 
            audit trails, and privacy controls for clinical validation studies.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Stethoscope className="h-5 w-5" />
            Clinical Integration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Generates structured reports for clinicians, empathetic summaries for caregivers, 
            and triage guidance for healthcare teams.
          </p>
        </CardContent>
      </Card>

      <Card className="md:col-span-2 lg:col-span-3">
        <CardHeader>
          <CardTitle>Assessment Workflow</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="flex flex-col items-center text-center space-y-2">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                  <FileText className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold">Consent & Setup</h3>
                <p className="text-xs text-muted-foreground">Digital consent with privacy options</p>
              </div>
              
              <div className="flex flex-col items-center text-center space-y-2">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                  <VideoIcon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold">Multimodal Capture</h3>
                <p className="text-xs text-muted-foreground">Video, audio, and physiological data</p>
              </div>
              
              <div className="flex flex-col items-center text-center space-y-2">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                  <Brain className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold">AI Fusion</h3>
                <p className="text-xs text-muted-foreground">Explainable multimodal analysis</p>
              </div>
              
              <div className="flex flex-col items-center text-center space-y-2">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                  <TrendingUp className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold">Clinical Reports</h3>
                <p className="text-xs text-muted-foreground">Structured findings and recommendations</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ASD360Page;