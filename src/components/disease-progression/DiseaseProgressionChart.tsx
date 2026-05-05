
import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export interface DiseaseProgressionChartProps {
  data: { date: string; score: number }[];
  title: string;
  height?: number; // Make height optional with a default value
  isLoading?: boolean;
}

export function DiseaseProgressionChart({ 
  data, 
  title, 
  height = 300,
  isLoading = false 
}: DiseaseProgressionChartProps) {
  // Format date for display, ensuring proper timezone handling
  const formattedData = data.map(item => {
    // Parse the ISO date string and format for local display
    const dateObj = new Date(item.date);
    // Use toLocaleDateString with specific options to ensure consistent formatting
    const displayDate = dateObj.toLocaleDateString('en-US', {
      month: 'numeric',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC' // Use UTC to prevent timezone shift issues
    });
    
    return {
      ...item,
      displayDate
    };
  });

  return (
    <div className="w-full">
      <h3 className="text-sm font-medium mb-2">{title}</h3>
      <div style={{ width: '100%', height: `${height}px` }}>
        <ResponsiveContainer>
          <LineChart
            data={formattedData}
            margin={{
              top: 5,
              right: 30,
              left: 20,
              bottom: 5,
            }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="displayDate" />
            <YAxis 
              domain={[0, 100]}
              label={{ value: 'Risk Score', angle: -90, position: 'insideLeft' }}
            />
            <Tooltip 
              formatter={(value) => [`${value}`, 'Risk Score']}
              labelFormatter={(label) => `Date: ${label}`}
            />
            <Legend />
            <Line 
              type="monotone" 
              dataKey="score" 
              stroke="#8884d8" 
              name="Risk Score" 
              activeDot={{ r: 8 }} 
              strokeWidth={2}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default DiseaseProgressionChart;
