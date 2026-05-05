
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Line } from 'react-chartjs-2';

interface BiomarkerChartProps {
  title: string;
  chartData: {
    labels: string[];
    datasets: {
      label: string;
      data: number[];
      borderColor: string;
      backgroundColor: string;
    }[];
  };
  chartOptions: any;
  height?: number;
}

const BiomarkerChart: React.FC<BiomarkerChartProps> = ({ 
  title, 
  chartData, 
  chartOptions,
  height = 200 
}) => {
  // Skip rendering if no data
  if (chartData.datasets[0].data.length === 0) {
    return null;
  }
  
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div style={{ height: `${height}px` }}>
          <Line data={chartData} options={chartOptions} />
        </div>
      </CardContent>
    </Card>
  );
};

export default BiomarkerChart;
