
import React, { memo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Calculator, Brain } from 'lucide-react';

const NeuroPsychFormulaeCalculator = () => {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="h-6 w-6" />
            Neuropsychiatric Formulae Calculator
          </CardTitle>
          <CardDescription>
            Advanced calculations and formulae for neuropsychiatric assessments
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Brain className="h-16 w-16 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-medium mb-2">Formulae Calculator</h3>
            <p className="text-muted-foreground">
              Neuropsychiatric calculation tools will be available here.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default NeuroPsychFormulaeCalculator;
