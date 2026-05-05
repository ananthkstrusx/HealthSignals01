
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface IndividualBiomarkerChartProps {
  title: string;
  data: any[];
  dataKey: string;
  color: string;
  unit?: string;
}

export const IndividualBiomarkerChart: React.FC<IndividualBiomarkerChartProps> = ({
  title,
  data,
  dataKey,
  color,
  unit = ''
}) => {
  // Filter data to only include entries with valid values for this biomarker
  const filteredData = data.filter(item => {
    const value = item[dataKey];
    return value && value > 0 && isFinite(value);
  });

  if (filteredData.length === 0) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="text-lg">{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">
            <p>No data available for {title}</p>
            <p className="text-xs mt-1">Generate synthetic data to see charts</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Calculate some basic stats
  const values = filteredData.map(item => item[dataKey]);
  const avgValue = values.reduce((a, b) => a + b, 0) / values.length;
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-lg flex items-center justify-between">
          {title}
          <span className="text-sm font-normal text-gray-500">
            Avg: {avgValue.toFixed(2)} {unit}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="w-full h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={filteredData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="date" 
                tick={{ fontSize: 11 }}
                angle={-45}
                textAnchor="end"
                height={60}
                interval={0}
              />
              <YAxis 
                tick={{ fontSize: 12 }}
                domain={['dataMin - 5', 'dataMax + 5']}
                label={{ 
                  value: unit, 
                  angle: -90, 
                  position: 'insideLeft',
                  style: { textAnchor: 'middle' }
                }}
                tickFormatter={(value) => parseFloat(value).toFixed(2)}
              />
              <Tooltip 
                labelFormatter={(label, payload) => {
                  if (payload && payload[0]) {
                    const fullDate = payload[0].payload?.fullDate;
                    if (fullDate) {
                      return new Date(fullDate).toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      });
                    }
                  }
                  return label;
                }}
                formatter={(value: any) => [`${parseFloat(value).toFixed(2)} ${unit}`, title]}
              />
              <Line
                type="monotone"
                dataKey={dataKey}
                stroke={color}
                strokeWidth={3}
                dot={{ r: 5, fill: color, strokeWidth: 2, stroke: '#fff' }}
                activeDot={{ r: 7, fill: color }}
                connectNulls={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="flex justify-between text-xs text-gray-500 mt-4 pt-2 border-t">
          <span>Min: {minValue.toFixed(2)} {unit}</span>
          <span>Max: {maxValue.toFixed(2)} {unit}</span>
          <span>{filteredData.length} data points</span>
        </div>
      </CardContent>
    </Card>
  );
};
