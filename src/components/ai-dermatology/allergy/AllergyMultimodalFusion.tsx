import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Brain, Zap } from 'lucide-react';

interface AllergyMultimodalFusionProps {
  analysisData?: any;
  onAnalysisComplete?: (analysis: any) => void;
}

export const AllergyMultimodalFusion: React.FC<AllergyMultimodalFusionProps> = ({
  analysisData,
  onAnalysisComplete
}) => {
  const [analyzing, setAnalyzing] = useState(false);

  const runFusion = async () => {
    setAnalyzing(true);
    
    // Simulate multimodal fusion
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const fusionResult = {
      allergyLikelihood: 'high',
      suspectedSubtype: 'contact_dermatitis',
      severity: 'moderate',
      triggers: ['cosmetics', 'fragrances'],
      confidence: 0.89
    };

    onAnalysisComplete?.(fusionResult);
    setAnalyzing(false);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="h-5 w-5" />
          Multimodal AI Fusion
          <Badge variant="outline">LLaMA-3 Enhanced</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Button onClick={runFusion} disabled={analyzing}>
          <Zap className="h-4 w-4 mr-2" />
          {analyzing ? 'Analyzing...' : 'Run AI Fusion'}
        </Button>
      </CardContent>
    </Card>
  );
};