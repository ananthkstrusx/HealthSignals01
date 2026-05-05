import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Activity, Droplet, Microscope, Pill, TrendingUp } from 'lucide-react';
import VitalSignsTab from '@/components/healthData/tabs/VitalSignsTab';
import MeasurementsTab from '@/components/healthData/tabs/MeasurementsTab';
import BloodWorkTab from '@/components/healthData/tabs/BloodWorkTab';
import { MedicationsManagementTab } from './MedicationsManagementTab';
import ComprehensiveHistoryTab from '@/components/healthData/tabs/ComprehensiveHistoryTab';
import { TimeframeFilter } from '@/hooks/health-data/types';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { InfoIcon } from 'lucide-react';

interface SeniorHealthDataManagerProps {
  seniorId: string;
  seniorName?: string;
}

export const SeniorHealthDataManager: React.FC<SeniorHealthDataManagerProps> = ({ 
  seniorId, 
  seniorName 
}) => {
  const [timeframe, setTimeframe] = useState<TimeframeFilter>('month');
  
  if (!seniorId) {
    return (
      <Card>
        <CardContent className="pt-6">
          <Alert>
            <InfoIcon className="h-4 w-4" />
            <AlertDescription>
              Please select a senior from the dropdown above to manage their health data.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          Health Data Management
          {seniorName && <span className="text-muted-foreground text-base font-normal">- {seniorName}</span>}
        </CardTitle>
        <CardDescription>
          Record and track comprehensive health metrics for the senior
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="vitals" className="w-full">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="vitals" className="flex items-center gap-1">
              <Activity className="h-3 w-3" />
              <span className="hidden sm:inline">Vitals</span>
            </TabsTrigger>
            <TabsTrigger value="measurements" className="flex items-center gap-1">
              <TrendingUp className="h-3 w-3" />
              <span className="hidden sm:inline">Measurements</span>
            </TabsTrigger>
            <TabsTrigger value="bloodwork" className="flex items-center gap-1">
              <Droplet className="h-3 w-3" />
              <span className="hidden sm:inline">Blood Work</span>
            </TabsTrigger>
            <TabsTrigger value="medications" className="flex items-center gap-1">
              <Pill className="h-3 w-3" />
              <span className="hidden sm:inline">Medications</span>
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-1">
              <Microscope className="h-3 w-3" />
              <span className="hidden sm:inline">History</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="vitals" className="mt-4">
            <VitalSignsTab userId={seniorId} />
          </TabsContent>

          <TabsContent value="measurements" className="mt-4">
            <MeasurementsTab userId={seniorId} />
          </TabsContent>

          <TabsContent value="bloodwork" className="mt-4">
            <BloodWorkTab userId={seniorId} />
          </TabsContent>

          <TabsContent value="medications" className="mt-4">
            <MedicationsManagementTab seniorId={seniorId} seniorName={seniorName} />
          </TabsContent>

          <TabsContent value="history" className="mt-4">
            <ComprehensiveHistoryTab 
              timeframe={timeframe}
              onTimeframeChange={setTimeframe}
              userId={seniorId}
            />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};
