
import React, { memo,  useState  } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Brain, Settings, Activity, Zap, MessageCircle, Eye } from 'lucide-react';
import MedAlpacaConfig from './llm-tuning/MedAlpacaConfig';
import Phi4Config from './llm-tuning/Phi4Config';
import GemmaConfig from './llm-tuning/GemmaConfig';
import MedFlamingoConfig from './llm-tuning/MedFlamingoConfig';
import OrchestrationEngine from './llm-tuning/OrchestrationEngine';

const LLMTuningDashboard = () => {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-6 w-6" />
            Neuropsychiatry LLM Orchestration & Interpretation
          </CardTitle>
          <CardDescription>
            Configure and fine-tune the 4-model orchestration system for empathetic neuropsychiatric analysis
          </CardDescription>
        </CardHeader>
      </Card>

      <Tabs defaultValue="medalpaca" className="w-full">
        <TabsList className="flex flex-wrap items-start justify-start gap-2">
          <TabsTrigger value="medalpaca" className="flex-shrink-0 min-h-[40px] flex items-center gap-2">
            <Brain className="h-4 w-4" />
            MedAlpaca Core
          </TabsTrigger>
          <TabsTrigger value="phi4" className="flex-shrink-0 min-h-[40px] flex items-center gap-2">
            <Zap className="h-4 w-4" />
            Phi-4 Reasoning
          </TabsTrigger>
          <TabsTrigger value="gemma" className="flex-shrink-0 min-h-[40px] flex items-center gap-2">
            <MessageCircle className="h-4 w-4" />
            Gemma Flash
          </TabsTrigger>
          <TabsTrigger value="medflamingo" className="flex-shrink-0 min-h-[40px] flex items-center gap-2">
            <Eye className="h-4 w-4" />
            Med-Flamingo
          </TabsTrigger>
          <TabsTrigger value="orchestration" className="flex-shrink-0 min-h-[40px] flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Orchestration
          </TabsTrigger>
        </TabsList>

        <TabsContent value="medalpaca" className="space-y-4">
          <MedAlpacaConfig />
        </TabsContent>

        <TabsContent value="phi4" className="space-y-4">
          <Phi4Config />
        </TabsContent>

        <TabsContent value="gemma" className="space-y-4">
          <GemmaConfig />
        </TabsContent>

        <TabsContent value="medflamingo" className="space-y-4">
          <MedFlamingoConfig />
        </TabsContent>

        <TabsContent value="orchestration" className="space-y-4">
          <OrchestrationEngine />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default LLMTuningDashboard;
