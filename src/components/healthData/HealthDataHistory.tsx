
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TimeframeFilter } from '@/hooks/health-data/types';

interface HealthDataHistoryProps {
  title: string;
  data: any[];
  renderDetail: (item: any) => React.ReactNode;
  timeframe: TimeframeFilter;
  onTimeframeChange: (timeframe: TimeframeFilter) => void;
}

const HealthDataHistory: React.FC<HealthDataHistoryProps> = ({
  title,
  data,
  renderDetail,
  timeframe,
  onTimeframeChange
}) => {
  return (
    <Card>
      <CardHeader className="px-3 py-4 sm:px-6 sm:py-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-center">
          <div className="space-y-1">
            <CardTitle className="text-base sm:text-lg">{title}</CardTitle>
            <CardDescription className="text-xs sm:text-sm">
              View your historical health data entries
            </CardDescription>
          </div>
          <Select value={timeframe} onValueChange={onTimeframeChange}>
            <SelectTrigger className="w-full sm:w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="week">Week</SelectItem>
              <SelectItem value="month">Month</SelectItem>
              <SelectItem value="quarter">Quarter</SelectItem>
              <SelectItem value="year">Year</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent className="px-3 py-4 sm:px-6 sm:py-6">
        {data.length === 0 ? (
          <div className="text-center py-6 sm:py-8 text-muted-foreground text-sm">
            No historical data available for the selected timeframe.
          </div>
        ) : (
          <div className="space-y-3 sm:space-y-4">
            {data.map((item, index) => (
              <div key={index} className="border rounded-lg p-3 sm:p-4">
                {renderDetail(item)}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default HealthDataHistory;
