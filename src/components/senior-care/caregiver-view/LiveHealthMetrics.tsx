import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Heart, Activity, Wind, Thermometer } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { formatDistanceToNow } from 'date-fns';

interface LiveHealthMetricsProps {
  patientId: string;
}

export const LiveHealthMetrics: React.FC<LiveHealthMetricsProps> = ({ patientId }) => {
  // Legacy VitalFusion history removed — data now sourced from AcuVital pipeline

  return (
    <Card className="border-2">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg md:text-xl flex items-center gap-2">
          <Heart className="h-5 w-5 text-primary" />
          Live Health Metrics
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          Health metrics are now sourced from AcuVital One scans. Complete a scan to view live results.
        </p>
      </CardContent>
    </Card>
  );
};
