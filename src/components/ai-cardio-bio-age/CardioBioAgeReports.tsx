import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText } from 'lucide-react';

interface CardioBioAgeReportsProps {
  userId: string;
}

const CardioBioAgeReports: React.FC<CardioBioAgeReportsProps> = ({ userId }) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-primary" />
          Clinical Reports
        </CardTitle>
        <CardDescription>
          Generate and view patient-facing and clinician reports
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          PDF report generation coming soon - will include Forecura Cardio-Biological Age Report
          with detailed explanations, SHAP visualizations, and clinical recommendations
        </p>
      </CardContent>
    </Card>
  );
};

export default CardioBioAgeReports;