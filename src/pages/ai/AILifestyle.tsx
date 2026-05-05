
import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from '@/components/ui/badge';
import { Database, Zap, Activity, Heart, Smartphone } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import RealDataLifestylePanel from '@/components/ai-lifestyle/RealDataLifestylePanel';
import ProprietaryFormulaePanel from '@/components/ai-lifestyle/ProprietaryFormulaePanel';
import { SyntheticLifestyleDataManager } from '@/components/ai-lifestyle/SyntheticLifestyleDataManager';
import { useProprietaryAccess } from '@/hooks/useProprietaryAccess';

const AILifestyle: React.FC = () => {
  const { user } = useAuth();
  
  // SECURITY FIX: Use server-validated access control
  const { hasFullAccess: isSuperUser } = useProprietaryAccess();

  return (
    <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">AI Lifestyle Recommendations</h1>
          <p className="text-sm sm:text-base text-gray-600 mt-2">
            Personalized lifestyle recommendations based on health data analysis
          </p>
        </div>
        <Badge variant="outline" className="text-sm sm:text-base px-3 py-2 sm:px-4">
          <Database className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
          Real Data Analysis
        </Badge>
      </div>
      
      <Tabs defaultValue="real-data" className="w-full">
        <div className="relative w-full overflow-hidden">
          <div className="overflow-x-auto scrollbar-hide">
            <TabsList className="inline-flex md:grid md:grid-cols-2 gap-1 h-auto p-1 w-full md:w-auto min-w-full">
              <TabsTrigger value="real-data" className="px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">Real Data Analysis</TabsTrigger>
              {isSuperUser && (
                <TabsTrigger value="ml-training" className="px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0 flex items-center gap-2">
                  <Database className="h-4 w-4" />
                  <span className="hidden sm:inline">ML Training</span>
                  <span className="sm:hidden">Training</span>
                  <Badge variant="outline" className="text-xs px-1 ml-1">
                    Super User
                  </Badge>
                </TabsTrigger>
              )}
            </TabsList>
          </div>
        </div>
        
        <TabsContent value="real-data">
          <RealDataLifestylePanel />
        </TabsContent>
        
        {isSuperUser && (
          <TabsContent value="ml-training">
            <SyntheticLifestyleDataManager />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
};

export default AILifestyle;
