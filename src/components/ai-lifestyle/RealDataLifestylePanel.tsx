
import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Database, Brain, Zap } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useProprietaryAccess } from '@/hooks/useProprietaryAccess';
import PyTorchLifestylePanel from './PyTorchLifestylePanel';
import ProprietaryFormulaePanel from './ProprietaryFormulaePanel';
import EnhancedLifestyleRecommendations from './EnhancedLifestyleRecommendations';
import { SyntheticLifestyleDataManager } from './SyntheticLifestyleDataManager';

const RealDataLifestylePanel: React.FC = () => {
  const { user } = useAuth();
  
  // SECURITY FIX: Use server-validated access control
  const { hasFullAccess: isSuperUser } = useProprietaryAccess();

  return (
    <div className="space-y-6">
      <Card className="border-green-200 bg-gradient-to-r from-green-50 to-emerald-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-green-700">
            <Database className="h-6 w-6" />
            Real Data Lifestyle Analysis
          </CardTitle>
          <CardDescription>
            PyTorch-powered lifestyle recommendations using real biomarker data and user patterns
          </CardDescription>
        </CardHeader>
      </Card>

      <Tabs defaultValue="recommendations" className="w-full">
        <TabsList className="grid grid-cols-2 gap-2 p-2">
          <TabsTrigger value="recommendations" className="flex items-center justify-center gap-2 px-3 py-3 text-sm min-h-[48px]">
            <Brain className="h-4 w-4 flex-shrink-0" />
            <span className="text-center">Enhanced Recommendations</span>
          </TabsTrigger>
          <TabsTrigger value="pytorch" className="flex items-center justify-center gap-2 px-3 py-3 text-sm min-h-[48px]">
            <Zap className="h-4 w-4 flex-shrink-0" />
            <span className="text-center">PyTorch Analysis</span>
          </TabsTrigger>
          <TabsTrigger value="proprietary" className="flex items-center justify-center gap-2 px-3 py-3 text-sm min-h-[48px]">
            <span className="text-center">Proprietary Formulae</span>
          </TabsTrigger>
          <TabsTrigger value="ml-training" className="flex items-center justify-center gap-2 px-3 py-3 text-sm min-h-[48px]">
            <Database className="h-4 w-4 flex-shrink-0" />
            <span className="text-center">ML Training</span>
            {isSuperUser && (
              <Badge variant="outline" className="text-xs px-1 ml-1 flex-shrink-0">
                Super User
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="recommendations">
          <EnhancedLifestyleRecommendations />
        </TabsContent>

        <TabsContent value="pytorch">
          <PyTorchLifestylePanel />
        </TabsContent>

        <TabsContent value="proprietary">
          <ProprietaryFormulaePanel />
        </TabsContent>

        <TabsContent value="ml-training">
          {isSuperUser ? (
            <SyntheticLifestyleDataManager />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-orange-600">
                  <Database className="h-5 w-5" />
                  ML Training - Restricted Access
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                  <p className="text-sm text-orange-800">
                    <strong>Super User Access Required:</strong> The ML Training functionality is restricted to Super Users only. This includes synthetic data generation, model training, and advanced ML operations for lifestyle recommendations.
                  </p>
                  <p className="text-sm text-orange-700 mt-2">
                    Please contact your system administrator if you need access to these features.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default RealDataLifestylePanel;
