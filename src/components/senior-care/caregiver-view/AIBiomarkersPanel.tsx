import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Droplet, Activity, Zap, TrendingUp, Atom } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const getStatusColor = (status: string) => {
  switch (status) {
    case 'normal':
      return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300';
    case 'warning':
      return 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300';
    case 'critical':
      return 'bg-rose-100 text-rose-700 dark:bg-rose-900 dark:text-rose-300';
    default:
      return 'bg-muted text-muted-foreground';
  }
};

interface AIBiomarkersPanelProps {
  patientId: string;
}

export const AIBiomarkersPanel: React.FC<AIBiomarkersPanelProps> = ({ patientId }) => {
  // Legacy VitalFusion history removed — data now sourced from AcuVital pipeline
  const history: any[] = [];
  const isLoading = false;
  const latestResult = history[0];
  
  if (!patientId) {
    return (
      <Card className="border-2">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg md:text-xl flex items-center gap-2">
            <Zap className="h-5 w-5 text-primary" />
            AI Biomarkers
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Select a patient to view biomarker data</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-2">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg md:text-xl flex items-center gap-2">
          <Zap className="h-5 w-5 text-primary" />
          AI Biomarkers
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          Biomarker data is now sourced from AcuVital One scans. Complete a scan to view results.
        </p>
      </CardContent>
    </Card>
  );
};
