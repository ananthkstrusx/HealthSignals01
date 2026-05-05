
import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from '@/components/ui/badge';
import { Eye, Database, Brain } from 'lucide-react';
import RealDataImagingPanel from '@/components/ai-imaging/RealDataImagingPanel';
import PyTorchImagingEngine from '@/components/ai-imaging/PyTorchImagingEngine';
import MLImagingTrainingTab from '@/components/ai-imaging/MLImagingTrainingTab';
import { useAiImaging } from '@/hooks/useAiImaging';
import { useAuth } from '@/contexts/AuthContext';
import { useProprietaryAccess } from '@/hooks/useProprietaryAccess';

const AIImaging: React.FC = () => {
  const { handleImageUpload, handleImageAnalysis, uploading, analyzing } = useAiImaging();
  const { user } = useAuth();

  // SECURITY FIX: Use server-validated access control
  const { hasFullAccess: isSuperUser } = useProprietaryAccess();

  return (
    <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">AI Medical Imaging</h1>
          <p className="text-sm sm:text-base text-gray-600 mt-2">
            PyTorch-powered medical imaging analysis with MONAI, DenseNet, and SwinUNETR architectures
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="text-sm sm:text-base px-3 py-2 sm:px-4">
            <Database className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
            Real Data Only
          </Badge>
          <Badge variant="default" className="text-sm sm:text-base px-3 py-2 sm:px-4 bg-purple-600">
            <Brain className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
            PyTorch Enhanced
          </Badge>
        </div>
      </div>
      
      <Tabs defaultValue="pytorch-engine" className="w-full">
        <div className="relative w-full overflow-hidden">
          <div className="overflow-x-auto scrollbar-hide">
            <TabsList className="inline-flex md:grid md:grid-cols-3 gap-1 h-auto p-1 w-full md:w-auto min-w-full">
              <TabsTrigger value="pytorch-engine" className="px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">PyTorch Engine</TabsTrigger>
              <TabsTrigger value="real-data" className="px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">Analysis History</TabsTrigger>
              {isSuperUser && (
                <TabsTrigger value="ml-training" className="px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 flex items-center gap-2">
                  <Brain className="h-4 w-4" />
                  <span className="hidden sm:inline">ML Training</span>
                  <span className="sm:hidden">Training</span>
                </TabsTrigger>
              )}
            </TabsList>
          </div>
        </div>
        
        <TabsContent value="pytorch-engine">
          <PyTorchImagingEngine />
        </TabsContent>
        
        <TabsContent value="real-data">
          <RealDataImagingPanel />
        </TabsContent>
        
        {isSuperUser && (
          <TabsContent value="ml-training">
            <MLImagingTrainingTab />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
};

export default AIImaging;
