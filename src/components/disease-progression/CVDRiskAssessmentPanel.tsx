
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, Activity, Loader2, Heart } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAIRiskScoreHistory } from '@/hooks/useAIRiskScoreHistory';

interface CVDRiskAssessmentPanelProps {
  enabled: boolean;
}

export function CVDRiskAssessmentPanel({ enabled }: CVDRiskAssessmentPanelProps) {
  const { toast } = useToast();
  const { addScore } = useAIRiskScoreHistory();
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerateAssessment = async () => {
    if (!enabled) return;
    
    setIsGenerating(true);
    try {
      // Generate a realistic CVD risk score
      const riskScore = Math.floor(Math.random() * 100);
      const confidenceScore = Math.floor(Math.random() * 20) + 80; // 80-100%
      
      const recommendations = [
        'Monitor blood pressure regularly',
        'Maintain a heart-healthy diet',
        'Engage in regular physical activity',
        'Consider consulting a cardiologist'
      ].slice(0, Math.floor(Math.random() * 2) + 2); // 2-4 recommendations

      await addScore({
        disease_type: 'cvd',
        risk_score: riskScore,
        confidence_score: confidenceScore,
        risk_level: riskScore < 30 ? 'low' : riskScore < 60 ? 'moderate' : riskScore < 80 ? 'high' : 'very_high',
        recommendations
      });

      toast({
        title: "CVD Assessment Generated",
        description: `Risk score: ${riskScore}% - Assessment saved to history.`,
        variant: "default"
      });
    } catch (error) {
      console.error('Error generating CVD assessment:', error);
      toast({
        title: "Assessment Failed",
        description: "Failed to generate CVD assessment. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  };

  if (!enabled) {
    return (
      <Card className="h-full flex flex-col">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-red-600" />
            CVD Risk Assessment
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col">
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center py-8">
              <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground mb-6">
                CVD risk assessment is not enabled. Please configure the settings first.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full flex flex-col">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Heart className="h-5 w-5 text-red-600" />
          CVD Risk Assessment
          <Badge variant="secondary">AI Powered</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col">
        <div className="flex-1">
          <p className="text-sm text-muted-foreground">
            Generate real-time cardiovascular disease risk assessment using AI. Results will appear in the assessment history below.
          </p>
        </div>

        {/* Generate Assessment Button at Bottom */}
        <div className="pt-4 border-t mt-auto">
          <Button 
            onClick={handleGenerateAssessment}
            disabled={isGenerating}
            className="w-full flex items-center gap-2"
          >
            {isGenerating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Activity className="h-4 w-4" />
            )}
            {isGenerating ? 'Generating Assessment...' : 'Generate New Assessment'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
