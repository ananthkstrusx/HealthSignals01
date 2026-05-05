import React from 'react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Activity, Heart, Thermometer, Wind } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface VitalSignsAccordionProps {
  patientId: string | null;
}

export const VitalSignsAccordion: React.FC<VitalSignsAccordionProps> = ({ patientId }) => {
  // Legacy VitalFusion history removed — data now sourced from AcuVital pipeline

  if (!patientId) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-primary" />
            Vital Signs History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Select a patient to view vital signs</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary" />
          Vital Signs History
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          Vital signs data is now sourced from AcuVital One scans. Complete a scan to view history.
        </p>
      </CardContent>
    </Card>
  );
};
