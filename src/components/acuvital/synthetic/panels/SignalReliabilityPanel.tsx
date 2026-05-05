/**
 * Signal Reliability Panel
 * UI for signal trustworthiness training data (SAFETY LAYER)
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ShieldCheck, Shield, AlertTriangle } from 'lucide-react';

export function SignalReliabilityPanel() {
  const [sampleCount] = useState(0);

  return (
    <div className="space-y-4">
      <Card className="border-[hsl(210,100%,95%)]">
        <CardHeader className="pb-3">
          <CardTitle className="text-[hsl(210,100%,13%)] flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[hsl(45,50%,52%)]" />
            Signal Reliability Estimation
            <Badge className="text-[10px] bg-blue-600 text-white">Safety Layer</Badge>
          </CardTitle>
          <CardDescription>
            Critical safety layer. Generates training data for signal trustworthiness classification.
            Outputs: reliability states (High/Moderate/Low) and interpretation caution levels.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-3 bg-[hsl(210,50%,96%)] rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="h-4 w-4 text-green-600" />
              <span className="text-xs font-semibold text-green-700">Training Constraints</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Badge variant="outline" className="text-[10px] border-green-300 text-green-700">✓ Qualitative states only</Badge>
              <Badge variant="outline" className="text-[10px] border-green-300 text-green-700">✓ Caution level output</Badge>
              <Badge variant="outline" className="text-[10px] border-red-300 text-red-700">✗ No quantitative scores</Badge>
              <Badge variant="outline" className="text-[10px] border-red-300 text-red-700">✗ No health implications</Badge>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {[
              { state: 'High', color: 'text-green-600', caution: 'None' },
              { state: 'Moderate', color: 'text-amber-600', caution: 'Advisory' },
              { state: 'Low', color: 'text-red-600', caution: 'Elevated' },
            ].map(({ state, color, caution }) => (
              <div key={state} className="p-3 bg-[hsl(210,50%,96%)] rounded-lg text-center">
                <div className={`text-sm font-bold ${color}`}>{state}</div>
                <div className="text-[10px] text-muted-foreground">Caution: {caution}</div>
              </div>
            ))}
          </div>

          {/* Input Features */}
          <div className="p-3 bg-[hsl(210,50%,96%)] rounded-lg">
            <div className="text-xs font-semibold text-[hsl(210,100%,13%)] mb-2">Input Features Evaluated</div>
            <div className="flex flex-wrap gap-1">
              {['Signal Consistency', 'Environmental Stability', 'Motion Artifacts', 'Historical Stability', 'SNR', 'SQI', 'Lux Level'].map(f => (
                <Badge key={f} variant="outline" className="text-[10px]">{f}</Badge>
              ))}
            </div>
          </div>

          <div className="p-3 bg-amber-50 dark:bg-amber-950/20 rounded-lg border border-amber-200">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5" />
              <p className="text-xs text-amber-700">
                Depends on rPPG Synthesis and Video Domain data. Evaluates signal trustworthiness using SQI, SNR, motion scores, and environmental conditions.
              </p>
            </div>
          </div>

          <div className="text-center text-xs text-muted-foreground">
            {sampleCount > 0 ? `${sampleCount.toLocaleString()} reliability records` : 'Ready when rPPG and video data available'}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
