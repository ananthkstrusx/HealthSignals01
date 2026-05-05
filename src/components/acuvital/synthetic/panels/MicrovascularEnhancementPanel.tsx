/**
 * Microvascular Signal Enhancement Panel
 * UI for SNR improvement training data generation
 * United Airlines themed, consistent with existing panels
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Waves, Shield, Activity, Eye } from 'lucide-react';

export function MicrovascularEnhancementPanel() {
  const [sampleCount] = useState(0);

  return (
    <div className="space-y-4">
      <Card className="border-[hsl(210,100%,95%)]">
        <CardHeader className="pb-3">
          <CardTitle className="text-[hsl(210,100%,13%)] flex items-center gap-2">
            <Waves className="h-5 w-5 text-[hsl(45,50%,52%)]" />
            Microvascular Signal Enhancement
          </CardTitle>
          <CardDescription>
            PRIMARY TRAINING TARGET. Generates noisy/clean signal pairs for denoising model training.
            Covers Fitzpatrick I-VI, lighting 25-1200 lux, motion scenarios, camera quality variance.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Training Constraints */}
          <div className="p-3 bg-[hsl(210,50%,96%)] rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="h-4 w-4 text-green-600" />
              <span className="text-xs font-semibold text-green-700">Training Constraints</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Badge variant="outline" className="text-[10px] border-green-300 text-green-700">✓ Phase accuracy over amplitude</Badge>
              <Badge variant="outline" className="text-[10px] border-green-300 text-green-700">✓ Phenotype-aware noise</Badge>
              <Badge variant="outline" className="text-[10px] border-red-300 text-red-700">✗ No disease labels</Badge>
              <Badge variant="outline" className="text-[10px] border-red-300 text-red-700">✗ No diagnostic outputs</Badge>
            </div>
          </div>

          {/* Coverage Grid */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 bg-[hsl(210,50%,96%)] rounded-lg text-center">
              <Activity className="h-4 w-4 mx-auto mb-1 text-[hsl(210,100%,13%)]" />
              <div className="text-lg font-bold text-[hsl(210,100%,13%)]">6</div>
              <div className="text-[10px] text-muted-foreground">Skin Tones</div>
            </div>
            <div className="p-3 bg-[hsl(210,50%,96%)] rounded-lg text-center">
              <Eye className="h-4 w-4 mx-auto mb-1 text-[hsl(210,100%,13%)]" />
              <div className="text-lg font-bold text-[hsl(210,100%,13%)]">4</div>
              <div className="text-[10px] text-muted-foreground">Lighting Conditions</div>
            </div>
            <div className="p-3 bg-[hsl(210,50%,96%)] rounded-lg text-center">
              <Waves className="h-4 w-4 mx-auto mb-1 text-[hsl(210,100%,13%)]" />
              <div className="text-lg font-bold text-[hsl(210,100%,13%)]">4</div>
              <div className="text-[10px] text-muted-foreground">Motion Scenarios</div>
            </div>
          </div>

          {/* Status */}
          <div className="p-3 bg-amber-50 dark:bg-amber-950/20 rounded-lg border border-amber-200">
            <p className="text-xs text-amber-700">
              Depends on rPPG Synthesis completion. Generate rPPG signals first, then run microvascular enhancement to create degraded/clean training pairs.
            </p>
          </div>

          <div className="text-center text-xs text-muted-foreground">
            {sampleCount > 0 ? `${sampleCount.toLocaleString()} training pairs generated` : 'Ready to generate when rPPG data available'}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
