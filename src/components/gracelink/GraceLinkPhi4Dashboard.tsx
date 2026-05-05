
import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from '@/components/ui/badge';
import { Brain, TestTube } from 'lucide-react';
import GraceLinkAIFinetuning from './GraceLinkAIFinetuning';
import GraceLinkAgentTester from './GraceLinkAgentTester';

const GraceLinkPhi4Dashboard: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">GraceLink AI Finetuning</h1>
          <p className="text-gray-600 mt-2">
            Phi-4 Reasoning Plus for Anticipatory Nudging with Cultural & Faith Sensitivity
          </p>
        </div>
        <div className="flex gap-2">
          <Badge variant="outline" className="text-lg px-4 py-2 bg-purple-50 text-purple-700 border-purple-200">
            <Brain className="w-5 h-5 mr-2" />
            Phi-4 LLM
          </Badge>
          <Badge variant="outline" className="text-lg px-4 py-2 bg-blue-50 text-blue-700 border-blue-200">
            <TestTube className="w-5 h-5 mr-2" />
            14B Parameters
          </Badge>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="phi4-finetuning" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-8">
          <TabsTrigger value="phi4-finetuning" className="flex items-center gap-2">
            <Brain className="h-4 w-4" />
            Phi-4 LLM Finetuning
          </TabsTrigger>
          <TabsTrigger value="agent-tester" className="flex items-center gap-2">
            <TestTube className="h-4 w-4" />
            Agent Tester
          </TabsTrigger>
        </TabsList>

        <TabsContent value="phi4-finetuning" className="space-y-4">
          <GraceLinkAIFinetuning />
        </TabsContent>

        <TabsContent value="agent-tester" className="space-y-4">
          <GraceLinkAgentTester />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default GraceLinkPhi4Dashboard;
