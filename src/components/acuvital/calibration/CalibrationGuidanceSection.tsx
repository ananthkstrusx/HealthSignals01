/**
 * CalibrationGuidanceSection
 * 
 * Provides step-by-step guidance for users before they calibrate.
 * Explains why calibration matters and how to do it effectively.
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Info, 
  CheckCircle2, 
  Beaker, 
  Palette, 
  Camera, 
  TrendingUp,
  ArrowRight,
  Lightbulb,
  Target
} from 'lucide-react';

interface CalibrationGuidanceSectionProps {
  hasAnchors: boolean;
  calibrationDepth?: number;
}

export function CalibrationGuidanceSection({ 
  hasAnchors, 
  calibrationDepth = 0 
}: CalibrationGuidanceSectionProps) {
  const steps = [
    {
      step: 1,
      title: 'Clinical Calibration',
      description: 'Enter lab test results (e.g., HbA1c, cholesterol) to anchor AI estimates to your actual values.',
      icon: Beaker,
      importance: 'Most impactful for accuracy',
      recommended: true
    },
    {
      step: 2,
      title: 'Skin Type Selection',
      description: 'Select your Fitzpatrick skin type for optical normalization of rPPG signals.',
      icon: Palette,
      importance: 'Improves signal detection',
      recommended: true
    },
    {
      step: 3,
      title: 'Device Calibration',
      description: 'Camera and sensor quality metrics are monitored automatically during scans.',
      icon: Camera,
      importance: 'Automatic optimization',
      recommended: false
    },
    {
      step: 4,
      title: 'Passive Learning',
      description: 'Over time, the system learns from your scan history to improve personalization.',
      icon: TrendingUp,
      importance: 'Continuous improvement',
      recommended: false
    }
  ];

  return (
    <Card className="border-united-gold/30 bg-gradient-to-br from-united-blue-muted/30 to-white">
      <CardHeader className="pb-3">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-united-gold/20">
            <Lightbulb className="h-6 w-6 text-united-gold" />
          </div>
          <div className="flex-1">
            <CardTitle className="text-lg text-united-navy flex items-center gap-2">
              Getting Started with Calibration
              {hasAnchors && (
                <Badge className="bg-green-100 text-green-800 border-green-300">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  Calibrated
                </Badge>
              )}
            </CardTitle>
            <CardDescription className="mt-1">
              Calibration helps AcuVital provide personalized, accurate health estimates based on your unique physiology.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Why Calibrate */}
        <div className="p-3 rounded-lg bg-united-navy/5 border border-united-navy/10">
          <div className="flex items-start gap-2">
            <Target className="h-4 w-4 text-united-gold mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-united-navy">Why Calibrate?</p>
              <p className="text-xs text-muted-foreground mt-1">
                Without calibration, estimates use population-level baselines. With calibration, 
                the system learns YOUR specific values and can provide personalized risk assessments 
                aligned with clinical gold standards.
              </p>
            </div>
          </div>
        </div>

        {/* Calibration Steps */}
        <div className="space-y-2">
          <p className="text-sm font-medium text-united-navy">Calibration Steps:</p>
          <div className="grid gap-2">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              return (
                <div 
                  key={step.step}
                  className={`flex items-center gap-3 p-2.5 rounded-lg border transition-all ${
                    step.recommended 
                      ? 'border-united-gold/40 bg-united-gold/5' 
                      : 'border-muted bg-muted/20'
                  }`}
                >
                  <div className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold ${
                    step.recommended 
                      ? 'bg-united-gold text-united-navy' 
                      : 'bg-muted text-muted-foreground'
                  }`}>
                    {step.step}
                  </div>
                  <Icon className={`h-4 w-4 flex-shrink-0 ${
                    step.recommended ? 'text-united-gold' : 'text-muted-foreground'
                  }`} />
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium ${
                      step.recommended ? 'text-united-navy' : 'text-muted-foreground'
                    }`}>
                      {step.title}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {step.description}
                    </p>
                  </div>
                  {step.recommended && (
                    <Badge variant="outline" className="text-[10px] bg-united-gold/10 text-united-gold border-united-gold/30 flex-shrink-0">
                      Start Here
                    </Badge>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick Tip */}
        <div className="flex items-start gap-2 p-2 rounded-lg bg-blue-50 border border-blue-200">
          <Info className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
          <p className="text-xs text-blue-800">
            <span className="font-medium">Tip:</span> Start with Clinical Calibration using your most recent lab results. 
            Even a few anchor values significantly improve personalization.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export default CalibrationGuidanceSection;
