import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Settings } from 'lucide-react';

interface CardioBioAgeSettingsProps {
  userId: string;
}

const CardioBioAgeSettings: React.FC<CardioBioAgeSettingsProps> = ({ userId }) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings className="h-5 w-5 text-primary" />
          Model Settings
        </CardTitle>
        <CardDescription>
          Configure model parameters and preferences
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          Settings interface coming soon - will include model version selection,
          threshold adjustments, and report customization options
        </p>
      </CardContent>
    </Card>
  );
};

export default CardioBioAgeSettings;