/**
 * Cross-System Load Panel
 * UI for cross-domain co-movement training data (OPTIONAL, ADVANCED)
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeftRight, Shield } from 'lucide-react';

export function CrossSystemLoadPanel() {
  const [sampleCount] = useState(0);

  return (
    <div className="space-y-4">
      <Card className="border-[hsl(210,100%,95%)]">
        <CardHeader className="pb-3">
          <CardTitle className="text-[hsl(210,100%,13%)] flex items-center gap-2">
            <ArrowLeftRight className="h-5 w-5 text-[hsl(45,50%,52%)]" />
            Cross-System Load Translation
            <Badge variant="outline" className="text-[10px]">Advanced</Badge>
          </CardTitle>
          <CardDescription>
            Generates longitudinal multi-signal sequences showing co-movement across cardiovascular,
            autonomic, and metabolic signal clusters over 24-72h windows.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-3 bg-[hsl(210,50%,96%)] rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="h-4 w-4 text-green-600" />
              <span className="text-xs font-semibold text-green-700">Training Constraints</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Badge variant="outline" className="text-[10px] border-green-300 text-green-700">✓ Directional load vectors</Badge>
              <Badge variant="outline" className="text-[10px] border-green-300 text-green-700">✓ Co-movement persistence</Badge>
              <Badge variant="outline" className="text-[10px] border-red-300 text-red-700">✗ No organ-level inference</Badge>
              <Badge variant="outline" className="text-[10px] border-red-300 text-red-700">✗ No causality claims</Badge>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {['Cardiovascular', 'Autonomic', 'Metabolic'].map(domain => (
              <div key={domain} className="p-3 bg-[hsl(210,50%,96%)] rounded-lg text-center">
                <div className="text-xs font-semibold text-[hsl(210,100%,13%)]">{domain}</div>
                <div className="text-[10px] text-muted-foreground mt-1">Signal domain</div>
              </div>
            ))}
          </div>

          <div className="p-3 bg-amber-50 dark:bg-amber-950/20 rounded-lg border border-amber-200">
            <p className="text-xs text-amber-700">
              Depends on Circadian Time Series data. Uses existing circadian patterns to derive cross-domain correlation patterns.
            </p>
          </div>

          <div className="text-center text-xs text-muted-foreground">
            {sampleCount > 0 ? `${sampleCount.toLocaleString()} load translation records` : 'Ready when circadian data available'}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
