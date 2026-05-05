/**
 * Respiratory-Cardiac Coupling Panel
 * UI for coupling signal training data generation
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Wind, Shield, Activity } from 'lucide-react';

export function RespiratoryCardiacCouplingPanel() {
  const [sampleCount] = useState(0);

  return (
    <div className="space-y-4">
      <Card className="border-[hsl(210,100%,95%)]">
        <CardHeader className="pb-3">
          <CardTitle className="text-[hsl(210,100%,13%)] flex items-center gap-2">
            <Wind className="h-5 w-5 text-[hsl(45,50%,52%)]" />
            Respiratory-Cardiac Coupling
          </CardTitle>
          <CardDescription>
            Generates coupling vectors and stability indicators for respiratory-cardiac phase alignment.
            Phenotype-aware: age reduces coupling strength, BMI affects respiratory amplitude.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-3 bg-[hsl(210,50%,96%)] rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="h-4 w-4 text-green-600" />
              <span className="text-xs font-semibold text-green-700">Training Constraints</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Badge variant="outline" className="text-[10px] border-green-300 text-green-700">✓ Phase alignment detection</Badge>
              <Badge variant="outline" className="text-[10px] border-green-300 text-green-700">✓ Decoupling under stress</Badge>
              <Badge variant="outline" className="text-[10px] border-red-300 text-red-700">✗ No respiratory diagnosis</Badge>
              <Badge variant="outline" className="text-[10px] border-red-300 text-red-700">✗ No pathology prediction</Badge>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 bg-[hsl(210,50%,96%)] rounded-lg text-center">
              <div className="text-lg font-bold text-[hsl(210,100%,13%)]">4</div>
              <div className="text-[10px] text-muted-foreground">Breathing Scenarios</div>
            </div>
            <div className="p-3 bg-[hsl(210,50%,96%)] rounded-lg text-center">
              <div className="text-lg font-bold text-[hsl(210,100%,13%)]">3</div>
              <div className="text-[10px] text-muted-foreground">Stability States</div>
            </div>
            <div className="p-3 bg-[hsl(210,50%,96%)] rounded-lg text-center">
              <Activity className="h-4 w-4 mx-auto mb-1 text-[hsl(210,100%,13%)]" />
              <div className="text-lg font-bold text-[hsl(210,100%,13%)]">{sampleCount}</div>
              <div className="text-[10px] text-muted-foreground">Samples</div>
            </div>
          </div>

          <div className="p-3 bg-amber-50 dark:bg-amber-950/20 rounded-lg border border-amber-200">
            <p className="text-xs text-amber-700">
              Depends on ECG Ground Truth and rPPG Synthesis. Generates respiratory modulation patterns coupled with cardiac signals.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
