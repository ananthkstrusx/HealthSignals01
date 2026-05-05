import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Wind, Activity } from 'lucide-react';
import { RespiratoryProvider } from '@/pages/ai/respiratory-dynamics/context/RespiratoryContext';
import { RespiratoryPanelNavigator } from '@/pages/ai/respiratory-dynamics/layouts/RespiratoryPanelNavigator';
import { RespiratoryPanelLayout } from '@/pages/ai/respiratory-dynamics/layouts/RespiratoryPanelLayout';

const AIRespiratoryDynamics: React.FC = () => {
  return (
    <RespiratoryProvider>
      <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Wind className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold">AI Respiratory Dynamics</h1>
                <p className="text-sm text-muted-foreground">
                  FRDE™ Respiratory Analysis Engine
                </p>
              </div>
            </div>
          </div>
          <Badge variant="outline" className="w-fit">
            <Activity className="h-3 w-3 mr-1" />
            HIPAA & PDPA Compliant
          </Badge>
        </div>

        {/* Panel Navigator */}
        <RespiratoryPanelNavigator />

        {/* Panel Content */}
        <RespiratoryPanelLayout />
      </div>
    </RespiratoryProvider>
  );
};

export default AIRespiratoryDynamics;
