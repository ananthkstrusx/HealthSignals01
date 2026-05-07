
import React, { memo,  useState  } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Brain, FileText, Upload, Zap, Cpu, Database } from 'lucide-react';
import { usePageRegistration } from '@/utils/pageRegistration';
import DocumentUploadForm from '@/components/ai-document-intelligence/DocumentUploadForm';
import ProcessingResults from '@/components/ai-document-intelligence/ProcessingResults';
import DocumentHistory from '@/components/ai-document-intelligence/DocumentHistory';
import PyTorchDocumentEngine from '@/components/ai-document-intelligence/PyTorchDocumentEngine';
import MLDocumentTrainingTab from '@/components/ai-document-intelligence/MLDocumentTrainingTab';
import { useDocumentIntelligence } from '@/hooks/useDocumentIntelligence';
import { useAuth } from '@/contexts/AuthContext';
import { useProprietaryAccess } from '@/hooks/useProprietaryAccess';

const AIDocumentIntelligence = () => {
  const [activeTab, setActiveTab] = useState('pytorch-engine');
  const { user } = useAuth();
  const {
    documents,
    isProcessing,
    uploadDocument,
    extractedData,
    isLoading,
    loadDocuments
  } = useDocumentIntelligence();

  // Register page for consent management
  usePageRegistration({
    pageKey: 'ai-document-intelligence',
    pageName: 'AI Document Intelligence',
    category: 'AI Services',
    pageDescription: 'AI-powered document analysis and data extraction'
  });

  // Load documents on component mount
  React.useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  // SECURITY FIX: Use server-validated access control
  const { hasFullAccess: isSuperUser } = useProprietaryAccess();

  return (
    <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <div className="p-2 bg-primary/10 rounded-lg">
          <Brain className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">AI Document Intelligence</h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Advanced PyTorch-powered document analysis with CRNNs, Transformers, and layout-aware models
          </p>
        </div>
      </div>

      {/* Enhanced Feature Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Brain className="h-4 w-4 text-purple-500" />
              PyTorch CRNNs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription>
              Advanced CRNN models with CTC loss for noisy medical documents and complex layouts.
            </CardDescription>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Zap className="h-4 w-4 text-green-500" />
              ViTSTR Transformers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription>
              Vision Transformer models for superior text recognition with attention mechanisms.
            </CardDescription>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="h-4 w-4 text-blue-500" />
              LayoutLMv3
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription>
              Layout-aware models for intelligent parsing of forms, prescriptions, and structured documents.
            </CardDescription>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Cpu className="h-4 w-4 text-orange-500" />
              Edge Optimization
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription>
              ONNX-optimized models with quantization for real-time inference on edge devices.
            </CardDescription>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="relative w-full overflow-hidden">
          <div className="overflow-x-auto scrollbar-hide">
            <TabsList className="inline-flex md:grid md:grid-cols-5 gap-1 h-auto p-1 w-full md:w-auto min-w-full">
              <TabsTrigger value="pytorch-engine" className="px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">PyTorch Engine</TabsTrigger>
              <TabsTrigger value="upload" className="px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">Standard Upload</TabsTrigger>
              <TabsTrigger value="results" className="px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">Processing Results</TabsTrigger>
              <TabsTrigger value="history" className="px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">Document History</TabsTrigger>
              {isSuperUser && (
                <TabsTrigger value="ml-training" className="px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 flex items-center gap-2">
                  <Database className="h-4 w-4" />
                  <span className="hidden sm:inline">ML Training</span>
                  <span className="sm:hidden">Training</span>
                </TabsTrigger>
              )}
            </TabsList>
          </div>
        </div>

        <TabsContent value="pytorch-engine" className="space-y-6">
          <PyTorchDocumentEngine />
        </TabsContent>

        <TabsContent value="upload" className="space-y-6">
          <DocumentUploadForm 
            onUpload={uploadDocument}
            isProcessing={isProcessing}
          />
        </TabsContent>

        <TabsContent value="results" className="space-y-6">
          <ProcessingResults 
            extractedData={extractedData}
            isLoading={isLoading}
          />
        </TabsContent>

        <TabsContent value="history" className="space-y-6">
          <DocumentHistory documents={documents} />
        </TabsContent>

        {isSuperUser && (
          <TabsContent value="ml-training" className="space-y-6">
            <MLDocumentTrainingTab />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
};

export default AIDocumentIntelligence;
