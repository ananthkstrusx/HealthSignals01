import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Brain, Smile, Focus, TrendingUp, AlertTriangle } from 'lucide-react';

const getStatusColor = (status: string) => {
  switch (status) {
    case 'good':
      return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300';
    case 'fair':
      return 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300';
    case 'concern':
      return 'bg-rose-100 text-rose-700 dark:bg-rose-900 dark:text-rose-300';
    default:
      return 'bg-muted text-muted-foreground';
  }
};

interface CognitiveNeuroHealthProps {
  patientId?: string;
}

export const CognitiveNeuroHealth: React.FC<CognitiveNeuroHealthProps> = ({ patientId }) => {
  // Legacy VitalFusion history removed — data now sourced from AcuVital pipeline

  if (!patientId) {
    return (
      <Card className="border-2">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg md:text-xl flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary" />
            Cognitive & Neuro Health
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Select a patient to view cognitive health data</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-2">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg md:text-xl flex items-center gap-2">
          <Brain className="h-5 w-5 text-primary" />
          Cognitive & Neuro Health
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          Cognitive health data is now sourced from AcuVital One scans. Complete a scan to view results.
        </p>
      </CardContent>
    </Card>
  );
};
