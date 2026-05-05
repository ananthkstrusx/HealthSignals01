import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Zap } from 'lucide-react';

interface AllergyLLMInterpretationTabProps {
  analysisData?: any;
  onInterpretationComplete?: (interpretation: any) => void;
}

export const AllergyLLMInterpretationTab: React.FC<AllergyLLMInterpretationTabProps> = () => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Zap className="h-5 w-5" />
          LLM Clinical Interpretation
          <Badge variant="outline">LLaMA-3 8B</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p>LLaMA-3 powered clinical interpretation.</p>
      </CardContent>
    </Card>
  );
};