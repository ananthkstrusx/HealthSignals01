/**
 * Context Anchoring Panel
 * UI for context alignment training data (OPTIONAL, LOW RISK)
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Compass, Shield } from 'lucide-react';

export function ContextAnchoringPanel() {
  const [sampleCount] = useState(0);

  return (
    <div className="space-y-4">
      <Card className="border-[hsl(210,100%,95%)]">
        <CardHeader className="pb-3">
          <CardTitle className="text-[hsl(210,100%,13%)] flex items-center gap-2">
            <Compass className="h-5 w-5 text-[hsl(45,50%,52%)]" />
            Context Anchoring
            <Badge variant="outline" className="text-[10px]">Low Risk</Badge>
          </CardTitle>
          <CardDescription>
            Generates context-aligned physiological adaptation patterns.
            Scenarios: timezone shifts, travel fatigue, schedule disruption, seasonal changes.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-3 bg-[hsl(210,50%,96%)] rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="h-4 w-4 text-green-600" />
              <span className="text-xs font-semibold text-green-700">Training Constraints</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Badge variant="outline" className="text-[10px] border-green-300 text-green-700">✓ Narrative anchoring</Badge>
              <Badge variant="outline" className="text-[10px] border-green-300 text-green-700">✓ Reduce misinterpretation</Badge>
              <Badge variant="outline" className="text-[10px] border-red-300 text-red-700">✗ No outcome prediction</Badge>
              <Badge variant="outline" className="text-[10px] border-red-300 text-red-700">✗ No blame attribution</Badge>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {['Timezone Shift', 'Travel Fatigue', 'Schedule Disruption', 'Seasonal Change'].map(ctx => (
              <div key={ctx} className="p-3 bg-[hsl(210,50%,96%)] rounded-lg text-center">
                <div className="text-xs font-semibold text-[hsl(210,100%,13%)]">{ctx}</div>
                <div className="text-[10px] text-muted-foreground mt-1">Context scenario</div>
              </div>
            ))}
          </div>

          <div className="p-3 bg-amber-50 dark:bg-amber-950/20 rounded-lg border border-amber-200">
            <p className="text-xs text-amber-700">
              Depends on Circadian Time Series data. Aligns contextual signals with physiological adaptation patterns.
            </p>
          </div>

          <div className="text-center text-xs text-muted-foreground">
            {sampleCount > 0 ? `${sampleCount.toLocaleString()} context records` : 'Ready when circadian data available'}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
