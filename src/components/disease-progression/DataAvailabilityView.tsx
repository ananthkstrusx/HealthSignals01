
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2 } from 'lucide-react';

interface DataAvailabilityViewProps {
  availableBloodWork: string[];
  availableVitalSigns: string[];
  availableBiometrics: string[];
  timeframe: string;
  setTimeframe: (timeframe: string) => void;
  copdData: any;
  copdLoading: boolean;
  isDataLoading: boolean;
  onEnableAll: () => Promise<void>;
}

const DataAvailabilityView: React.FC<DataAvailabilityViewProps> = ({
  availableBloodWork,
  availableVitalSigns,
  availableBiometrics,
  timeframe,
  setTimeframe,
  copdData,
  copdLoading,
  isDataLoading,
  onEnableAll
}) => {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Data Availability Overview</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <label className="text-sm font-medium">Timeframe</label>
              <Select value={timeframe} onValueChange={setTimeframe}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Select timeframe" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Time</SelectItem>
                  <SelectItem value="year">Last Year</SelectItem>
                  <SelectItem value="month">Last Month</SelectItem>
                  <SelectItem value="week">Last Week</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <Button onClick={onEnableAll} disabled={isDataLoading}>
              {isDataLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Enable All Diseases'}
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <h4 className="font-medium">Blood Work Data</h4>
              <p className="text-sm text-muted-foreground">
                {availableBloodWork.length} parameters available
              </p>
            </div>
            
            <div className="space-y-2">
              <h4 className="font-medium">Vital Signs Data</h4>
              <p className="text-sm text-muted-foreground">
                {availableVitalSigns.length} parameters available
              </p>
            </div>
            
            <div className="space-y-2">
              <h4 className="font-medium">Biometric Data</h4>
              <p className="text-sm text-muted-foreground">
                {availableBiometrics.length} parameters available
              </p>
            </div>
          </div>

          {copdLoading && (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="h-6 w-6 animate-spin" />
              <span className="ml-2">Loading COPD data...</span>
            </div>
          )}

          {copdData && (
            <div className="space-y-2">
              <h4 className="font-medium">COPD Data</h4>
              <p className="text-sm text-muted-foreground">
                Data available for analysis
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default DataAvailabilityView;
