import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useSampleDataSeeder } from '@/hooks/useSampleDataSeeder';
import { Users, Database } from 'lucide-react';

export const SampleDataSeeder: React.FC = () => {
  const { createSampleData, loading } = useSampleDataSeeder();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="h-5 w-5" />
          Sample Data
        </CardTitle>
        <CardDescription>
          Create sample physicians, nurses, PAs, and family members for testing
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="p-4 bg-muted/50 rounded-lg">
            <h4 className="font-medium mb-2">This will create:</h4>
            <ul className="text-sm space-y-1 list-disc list-inside text-muted-foreground">
              <li>2 Physicians (Geriatric Medicine & Internal Medicine)</li>
              <li>2 Nurses (Home Health Care & Wound Care)</li>
              <li>2 Physician Assistants (Primary Care & Chronic Disease Management)</li>
              <li>2 Family Members (with appointment booking permissions)</li>
            </ul>
          </div>

          <Button
            onClick={createSampleData}
            disabled={loading}
            className="w-full"
            size="lg"
          >
            <Users className="h-4 w-4 mr-2" />
            {loading ? 'Creating Sample Data...' : 'Create Sample Data'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
