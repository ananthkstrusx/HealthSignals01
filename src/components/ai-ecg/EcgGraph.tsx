
import React from 'react';
import { Line, LineChart, ResponsiveContainer, YAxis } from 'recharts';

interface EcgGraphProps {
  data: Record<string, number[]>;
  type: '1-lead' | '12-lead';
}

interface ChartDataPoint {
  index: number;
  [key: string]: number;
}

const ECG_COLORS = [
  '#4285F4', // blue
  '#EA4335', // red
  '#34A853', // green
  '#FBBC05', // yellow
  '#9C27B0', // purple
  '#00ACC1', // cyan
  '#FF9800', // orange
  '#795548', // brown
  '#607D8B', // blue-grey
  '#E91E63', // pink
  '#673AB7', // deep purple
  '#3F51B5', // indigo
];

export const EcgGraph: React.FC<EcgGraphProps> = ({ data, type }) => {
  // Convert the data to the format expected by Recharts
  const formattedData: ChartDataPoint[] = [];
  
  // Determine how many leads we have
  const leadKeys = Object.keys(data);
  
  // For each time point
  const dataLength = data[leadKeys[0]]?.length || 0;
  for (let i = 0; i < dataLength; i++) {
    const dataPoint: ChartDataPoint = { index: i };
    
    // Add values for each lead
    leadKeys.forEach(leadKey => {
      dataPoint[leadKey] = data[leadKey][i];
    });
    
    formattedData.push(dataPoint);
  }
  
  if (type === '1-lead') {
    return (
      <div className="h-40">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={formattedData} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
            <YAxis domain={[-1.5, 1.5]} hide />
            <Line 
              type="monotone" 
              dataKey={leadKeys[0]} 
              stroke={ECG_COLORS[0]} 
              dot={false} 
              strokeWidth={1.5} 
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }
  
  // For 12-lead, show multiple mini charts in a grid
  return (
    <div className="grid grid-cols-3 gap-2">
      {leadKeys.map((leadKey, idx) => (
        <div className="h-24" key={leadKey}>
          <div className="text-xs font-medium text-center mb-1">{`Lead ${idx + 1}`}</div>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={formattedData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
              <YAxis domain={[-1.5, 1.5]} hide />
              <Line 
                type="monotone" 
                dataKey={leadKey} 
                stroke={ECG_COLORS[idx % ECG_COLORS.length]} 
                dot={false} 
                strokeWidth={1.5} 
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ))}
    </div>
  );
};
