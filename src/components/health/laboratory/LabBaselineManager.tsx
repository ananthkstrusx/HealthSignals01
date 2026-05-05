/**
 * Lab Baseline Manager - Simplified Stub
 * Redirects to AcuVital One Calibration Center
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { Settings, ArrowRight, FlaskConical } from 'lucide-react';

export function LabBaselineManager() {
  const navigate = useNavigate();

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FlaskConical className="h-5 w-5" />
          Lab Baseline Manager
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Lab baseline management has been integrated into the AcuVital One Calibration Center 
          for a unified calibration experience.
        </p>
        <Button onClick={() => navigate('/vital-signals/acuvital-one')} className="w-full">
          Go to Calibration Center
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </CardContent>
    </Card>
  );
}

export default LabBaselineManager;
