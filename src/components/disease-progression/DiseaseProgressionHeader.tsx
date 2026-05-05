import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function DiseaseProgressionHeader() {
  return (
    <Card className="mb-4 sm:mb-6">
      <CardHeader className="pb-3 sm:pb-4">
        <CardTitle className="text-xl sm:text-2xl font-bold">Disease Progression Risk Assessment</CardTitle>
      </CardHeader>
      <CardContent className="pb-3 sm:pb-4">
        <p className="text-sm sm:text-base text-muted-foreground">
          Monitor your risk for chronic disease progression based on your health data. Our AI models assess your risk factors and provide personalized recommendations to improve your health outcomes.
        </p>
      </CardContent>
    </Card>
  );
}
