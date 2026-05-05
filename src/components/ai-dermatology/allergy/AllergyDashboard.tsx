import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BarChart3 } from 'lucide-react';

interface AllergyDashboardProps {
  analysisData?: any;
  imageUrl?: string;
}

export const AllergyDashboard: React.FC<AllergyDashboardProps> = ({ analysisData }) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5" />
          Allergy Analysis Dashboard
          <Badge variant="outline">Overview</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p>Comprehensive allergy analysis dashboard with results visualization.</p>
      </CardContent>
    </Card>
  );
};