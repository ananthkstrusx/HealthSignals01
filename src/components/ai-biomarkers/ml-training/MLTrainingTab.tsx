import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Lock } from 'lucide-react';
import { useMLAccess } from '@/hooks/useMLAccess';
import { BiomarkerMLTrainingPanel } from './BiomarkerMLTrainingPanel';

const MLTrainingTab: React.FC = () => {
  const { hasMLAccess, loading } = useMLAccess();

  if (loading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="p-8 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4" />
            <p>Loading permissions...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!hasMLAccess) {
    return (
      <div className="space-y-6">
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-8 text-center">
            <Lock className="h-12 w-12 text-red-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-red-900 mb-2">Access Restricted</h3>
            <p className="text-red-700">
              ML Training requires ML Researcher privileges. Contact your administrator for access.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <BiomarkerMLTrainingPanel />
    </div>
  );
};

export default MLTrainingTab;
