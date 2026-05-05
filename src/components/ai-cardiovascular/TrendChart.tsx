import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const mockData = [
  { date: '2024-01-01', healthScore: 75, riskScore: 25 },
  { date: '2024-01-08', healthScore: 77, riskScore: 23 },
  { date: '2024-01-15', healthScore: 74, riskScore: 26 },
  { date: '2024-01-22', healthScore: 78, riskScore: 22 },
  { date: '2024-01-29', healthScore: 80, riskScore: 20 },
  { date: '2024-02-05', healthScore: 78, riskScore: 22 },
  { date: '2024-02-12', healthScore: 76, riskScore: 24 },
];

export const TrendChart: React.FC = () => {
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={mockData}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
          <XAxis 
            dataKey="date" 
            tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            className="text-xs"
          />
          <YAxis className="text-xs" />
          <Tooltip 
            labelFormatter={(value) => new Date(value).toLocaleDateString()}
            contentStyle={{
              backgroundColor: 'hsl(var(--card))',
              border: '1px solid hsl(var(--border))',
              borderRadius: '6px'
            }}
          />
          <Line 
            type="monotone" 
            dataKey="healthScore" 
            stroke="hsl(var(--primary))" 
            strokeWidth={2}
            name="Health Score"
            dot={{ fill: 'hsl(var(--primary))', strokeWidth: 2, r: 4 }}
          />
          <Line 
            type="monotone" 
            dataKey="riskScore" 
            stroke="hsl(var(--destructive))" 
            strokeWidth={2}
            name="Risk Score"
            dot={{ fill: 'hsl(var(--destructive))', strokeWidth: 2, r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};