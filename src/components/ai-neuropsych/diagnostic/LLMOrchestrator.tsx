import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Sparkles, ChevronDown, ChevronUp, FileText, User } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

export const LLMOrchestrator: React.FC = () => {
  const [isProfessionalOpen, setIsProfessionalOpen] = useState(true);
  const [isPatientOpen, setIsPatientOpen] = useState(false);

  const diagnosticSummary = {
    indicators: [
      { condition: 'Mild Cognitive Load Elevation', severity: 'Mild', confidence: 78 },
      { condition: 'Moderate Stress Response', severity: 'Moderate', confidence: 84 },
    ],
    overallConfidence: 84,
    rationale: [
      'EEG shows elevated theta/beta ratio (1.8) indicating attention modulation',
      'Facial analysis reveals sustained stress markers with HRV reduction',
      'Speech coherence remains intact, ruling out severe cognitive impairment',
      'Affective consistency suggests emotional regulation is preserved',
    ],
    recommendations: [
      'Consider cognitive load assessment battery',
      'Recommend stress management intervention',
      'Monitor for 2-week follow-up',
      'Lifestyle counseling for HRV improvement',
    ]
  };

  const patientSummary = `Your assessment shows normal thinking and communication abilities. We noticed some signs that your brain might be working a bit harder than usual, which can happen during stressful periods. Your heart rate patterns suggest you may be experiencing moderate stress. These findings are common and manageable with simple lifestyle adjustments and stress reduction techniques.`;

  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'severe': return 'destructive';
      case 'moderate': return 'default';
      default: return 'secondary';
    }
  };

  return (
    <div className="space-y-4">
      {/* Professional Summary */}
      <Card className="border-primary/20">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                LLM Diagnostic Interpretation
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                AI-generated clinical context and guidance
              </CardDescription>
            </div>
            <Badge variant="outline" className="text-xs">
              GPT-4 Turbo
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <Collapsible open={isProfessionalOpen} onOpenChange={setIsProfessionalOpen}>
            <CollapsibleTrigger asChild>
              <Button variant="outline" className="w-full justify-between text-sm">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Professional Diagnostic Summary
                </div>
                {isProfessionalOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-4 space-y-4">
              {/* Diagnostic Indicators */}
              <div className="space-y-2">
                <h4 className="text-sm font-semibold">Diagnostic Indicators</h4>
                {diagnosticSummary.indicators.map((indicator, idx) => (
                  <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg bg-muted/50">
                    <div className="space-y-1">
                      <p className="text-sm font-medium">{indicator.condition}</p>
                      <div className="flex items-center gap-2">
                        <Badge variant={getSeverityColor(indicator.severity)} className="text-xs">
                          {indicator.severity}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          Confidence: {indicator.confidence}%
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Supporting Rationale */}
              <div className="space-y-2">
                <h4 className="text-sm font-semibold">Supporting Evidence</h4>
                <ul className="space-y-2">
                  {diagnosticSummary.rationale.map((reason, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs sm:text-sm">
                      <span className="text-primary font-bold mt-0.5">•</span>
                      <span className="text-muted-foreground flex-1">{reason}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Recommendations */}
              <div className="space-y-2">
                <h4 className="text-sm font-semibold">Recommended Next Steps</h4>
                <div className="grid grid-cols-1 gap-2">
                  {diagnosticSummary.recommendations.map((rec, idx) => (
                    <div key={idx} className="flex items-start gap-2 p-2 rounded bg-primary/5 text-xs sm:text-sm">
                      <span className="text-primary font-bold">{idx + 1}.</span>
                      <span className="flex-1">{rec}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>
        </CardContent>
      </Card>

      {/* Patient Summary */}
      <Card>
        <CardContent className="p-4">
          <Collapsible open={isPatientOpen} onOpenChange={setIsPatientOpen}>
            <CollapsibleTrigger asChild>
              <Button variant="outline" className="w-full justify-between text-sm">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Patient-Friendly Summary
                </div>
                {isPatientOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-4">
              <div className="p-3 sm:p-4 rounded-lg bg-muted/50">
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {patientSummary}
                </p>
              </div>
              <p className="text-xs text-muted-foreground mt-2 italic">
                * This summary requires clinician approval before sharing with patient
              </p>
            </CollapsibleContent>
          </Collapsible>
        </CardContent>
      </Card>
    </div>
  );
};
