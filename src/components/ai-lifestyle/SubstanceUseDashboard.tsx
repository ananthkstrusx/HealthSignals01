
import React, { memo } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Cigarette, AlertCircle } from 'lucide-react';

const SubstanceUseDashboard = () => {
  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Cigarette className="h-5 w-5 text-primary" />
          <CardTitle>Substance Use</CardTitle>
        </div>
        <CardDescription>
          Monitor and manage substance usage and addiction recovery
        </CardDescription>
      </CardHeader>
      <CardContent className="py-10 text-center">
        <div className="max-w-md mx-auto">
          <AlertCircle className="h-12 w-12 mx-auto text-amber-500 mb-4" />
          <h3 className="text-lg font-medium mb-2">Privacy-Protected Section</h3>
          <p className="text-muted-foreground mb-6">
            This feature is available in your social history section. Substance use data is treated with the highest level of privacy and security.
          </p>
          <p className="text-sm text-muted-foreground">
            You can manage tobacco, alcohol, and other substance use tracking through your social history page. All information is encrypted and access-controlled.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default SubstanceUseDashboard;
