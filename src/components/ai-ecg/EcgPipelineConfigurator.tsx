
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Settings, Database, Brain, BarChart3 } from 'lucide-react';
import { MLTrainingPanel } from './MLTrainingPanel';

export function EcgPipelineConfigurator() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-6 w-6" />
            ECG Pipeline Configuration
            <Badge variant="outline">PyTorch Enhanced</Badge>
          </CardTitle>
          <CardDescription>
            Configure and manage the PyTorch-based ECG analysis pipeline with MIT-BIH datasets
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="flex items-center gap-3 p-4 border rounded-lg">
              <Database className="h-8 w-8 text-blue-500" />
              <div>
                <h3 className="font-semibold">MIT-BIH Database</h3>
                <p className="text-sm text-muted-foreground">48 records, 30min each</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 border rounded-lg">
              <Brain className="h-8 w-8 text-purple-500" />
              <div>
                <h3 className="font-semibold">PyTorch Models</h3>
                <p className="text-sm text-muted-foreground">4 architectures ready</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 border rounded-lg">
              <BarChart3 className="h-8 w-8 text-green-500" />
              <div>
                <h3 className="font-semibold">Performance</h3>
                <p className="text-sm text-muted-foreground">94.2% accuracy</p>
              </div>
            </div>
          </div>

          <MLTrainingPanel />
        </CardContent>
      </Card>
    </div>
  );
}
