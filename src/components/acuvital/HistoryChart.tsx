import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';
import { format, subDays, subMonths, subYears } from 'date-fns';

interface HistoryDataPoint {
  timestamp: string;
  value: number;
}

interface HistoryChartProps {
  title: string;
  data: HistoryDataPoint[];
  color?: string;
  unit?: string;
  icon?: React.ReactNode;
}

export const HistoryChart: React.FC<HistoryChartProps> = ({ 
  title, 
  data, 
  color = '#8884d8',
  unit = '',
  icon
}) => {
  const [timeRange, setTimeRange] = React.useState<'week' | 'month' | 'year'>('week');

  const filterDataByTimeRange = (range: 'week' | 'month' | 'year') => {
    const now = new Date();
    let cutoffDate: Date;

    switch (range) {
      case 'week':
        cutoffDate = subDays(now, 7);
        break;
      case 'month':
        cutoffDate = subMonths(now, 1);
        break;
      case 'year':
        cutoffDate = subYears(now, 1);
        break;
    }

    return data
      .filter(d => new Date(d.timestamp) >= cutoffDate)
      .map(d => ({
        ...d,
        formattedDate: format(new Date(d.timestamp), range === 'week' ? 'MMM dd' : 'MMM dd, yyyy')
      }))
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  };

  const filteredData = filterDataByTimeRange(timeRange);

  if (filteredData.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            {icon}
            {title} History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-8">
            No historical data available for this time period
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            {icon}
            {title} History
          </CardTitle>
          <Tabs value={timeRange} onValueChange={(v) => setTimeRange(v as any)}>
            <TabsList className="h-8">
              <TabsTrigger value="week" className="text-xs px-2">Week</TabsTrigger>
              <TabsTrigger value="month" className="text-xs px-2">Month</TabsTrigger>
              <TabsTrigger value="year" className="text-xs px-2">Year</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={250}>
          <AreaChart data={filteredData}>
            <defs>
              <linearGradient id={`color${title.replace(/\s/g, '')}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.3}/>
                <stop offset="95%" stopColor={color} stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
            <XAxis 
              dataKey="formattedDate" 
              tick={{ fontSize: 11 }}
              angle={-45}
              textAnchor="end"
              height={60}
            />
            <YAxis 
              tick={{ fontSize: 11 }}
              label={{ value: unit, angle: -90, position: 'insideLeft', style: { fontSize: 11 } }}
            />
            <Tooltip 
              contentStyle={{ fontSize: 12 }}
              formatter={(value: number) => [value.toFixed(1) + ' ' + unit, title]}
            />
            <Area 
              type="monotone" 
              dataKey="value" 
              stroke={color} 
              fillOpacity={1} 
              fill={`url(#color${title.replace(/\s/g, '')})`}
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
};
