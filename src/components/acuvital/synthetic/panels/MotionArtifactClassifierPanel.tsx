/**
 * Motion Artifact Classifier Panel
 * UI for motion vs physiology disambiguation training data
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Move, Shield } from 'lucide-react';

export function MotionArtifactClassifierPanel() {
  const [sampleCount] = useState(0);

  return (
    <div className="space-y-4">
      <Card className="border-[hsl(210,100%,95%)]">
        <CardHeader className="pb-3">
          <CardTitle className="text-[hsl(210,100%,13%)] flex items-center gap-2">
            <Move className="h-5 w-5 text-[hsl(45,50%,52%)]" />
            Motion Artifact Classifier
          </CardTitle>
          <CardDescription>
            Generates labeled data for motion vs physiology disambiguation.
            Three labels only: motion_present, motion_absent, ambiguous.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-3 bg-[hsl(210,50%,96%)] rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="h-4 w-4 text-green-600" />
              <span className="text-xs font-semibold text-green-700">Training Constraints</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Badge variant="outline" className="text-[10px] border-green-300 text-green-700">✓ Suppress without flattening</Badge>
              <Badge variant="outline" className="text-[10px] border-green-300 text-green-700">✓ Preserve physio dynamics</Badge>
              <Badge variant="outline" className="text-[10px] border-red-300 text-red-700">✗ No health state labels</Badge>
              <Badge variant="outline" className="text-[10px] border-red-300 text-red-700">✗ No medical conditions</Badge>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {['motion_present', 'motion_absent', 'ambiguous'].map(label => (
              <div key={label} className="p-3 bg-[hsl(210,50%,96%)] rounded-lg text-center">
                <div className="text-xs font-semibold text-[hsl(210,100%,13%)]">{label.replace('_', ' ')}</div>
                <div className="text-[10px] text-muted-foreground mt-1">Class label</div>
              </div>
            ))}
          </div>

          <div className="p-3 bg-amber-50 dark:bg-amber-950/20 rounded-lg border border-amber-200">
            <p className="text-xs text-amber-700">
              Depends on Video Domain data. Uses blink, sway, and speech artifact metadata to create artifact-injected signal pairs.
            </p>
          </div>

          <div className="text-center text-xs text-muted-foreground">
            {sampleCount > 0 ? `${sampleCount.toLocaleString()} labeled segments generated` : 'Ready when video domain data available'}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
