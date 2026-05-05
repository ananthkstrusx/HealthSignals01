import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Heart, Brain, Activity, Waves } from 'lucide-react';
import { EmotionalCardiacCouplingIndex } from './cardioemotive/EmotionalCardiacCouplingIndex';
import { HeartAdaptabilityQuotient } from './cardioemotive/HeartAdaptabilityQuotient';
import { SilentHeartStressSignature } from './cardioemotive/SilentHeartStressSignature';
import { CognitiveSynchronyMetric } from './cardioemotive/CognitiveSynchronyMetric';
import { CardioEmotiveDashboard } from './cardioemotive/CardioEmotiveDashboard';

export const CardioEmotiveIntelligencePanel: React.FC = () => {
  return (
    <div className="space-y-6 pb-6">
      {/* Hero Section */}
      <Card className="border-united-navy/20 bg-gradient-to-br from-united-navy/5 to-background">
        <CardHeader className="text-center space-y-4 pb-8">
          <div className="flex justify-center">
            <div className="relative">
              <Heart className="h-16 w-16 text-united-navy dark:text-united-gold animate-pulse" />
              <Brain className="h-8 w-8 text-secondary absolute -top-2 -right-2" />
            </div>
          </div>
          <div>
            <CardTitle className="text-3xl font-bold bg-gradient-to-r from-united-navy to-united-gold bg-clip-text text-transparent">
              CardioEmotive Intelligence™
            </CardTitle>
            <CardDescription className="text-lg mt-2 max-w-2xl mx-auto">
              Where your heart and emotions meet science
            </CardDescription>
          </div>
          <p className="text-sm text-muted-foreground max-w-3xl mx-auto">
            Forecura's signature AI system that learns how emotional stress, fatigue, and autonomic shifts 
            interact to predict cardiovascular instability before conventional biomarkers change.
          </p>
        </CardHeader>
      </Card>

      {/* Main Dashboard Overview */}
      <CardioEmotiveDashboard />

      {/* Detailed Metrics Tabs */}
      <Tabs defaultValue="ecci" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 lg:grid-cols-4 gap-2">
          <TabsTrigger value="ecci" className="flex items-center gap-2">
            <Heart className="h-4 w-4" />
            <span className="hidden sm:inline">ECCI™</span>
            <span className="sm:hidden">ECCI</span>
          </TabsTrigger>
          <TabsTrigger value="haq" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            <span className="hidden sm:inline">HAQ™</span>
            <span className="sm:hidden">HAQ</span>
          </TabsTrigger>
          <TabsTrigger value="shss" className="flex items-center gap-2">
            <Waves className="h-4 w-4" />
            <span className="hidden sm:inline">SHSS™</span>
            <span className="sm:hidden">SHSS</span>
          </TabsTrigger>
          <TabsTrigger value="csm" className="flex items-center gap-2">
            <Brain className="h-4 w-4" />
            <span className="hidden sm:inline">CSM™</span>
            <span className="sm:hidden">CSM</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="ecci" className="space-y-4">
          <EmotionalCardiacCouplingIndex />
        </TabsContent>

        <TabsContent value="haq" className="space-y-4">
          <HeartAdaptabilityQuotient />
        </TabsContent>

        <TabsContent value="shss" className="space-y-4">
          <SilentHeartStressSignature />
        </TabsContent>

        <TabsContent value="csm" className="space-y-4">
          <CognitiveSynchronyMetric />
        </TabsContent>
      </Tabs>

      {/* Innovation Footer */}
      <Card className="border-united-navy/20">
        <CardContent className="pt-6">
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 rounded-full bg-united-navy/10 flex items-center justify-center">
                <Heart className="h-6 w-6 text-united-navy dark:text-united-gold" />
              </div>
            </div>
            <div className="flex-1 space-y-2">
              <h3 className="font-semibold text-lg">Powered by CardioEmotive Intelligence™</h3>
              <p className="text-sm text-muted-foreground">
                This signature Forecura innovation merges human emotion and physiology into one coherent, 
                context-aware index — predicting cardiac risk through your body's stress response, not just biomarkers.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
