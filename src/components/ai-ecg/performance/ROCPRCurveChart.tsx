import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Scatter, ScatterChart, ReferenceLine } from 'recharts';
import { Badge } from '@/components/ui/badge';

interface CurvePoint {
  threshold: number;
  fpr?: number;
  tpr?: number;
  precision?: number;
  recall?: number;
}

interface MarkedPoint {
  name: string;
  threshold: number;
  sens: number;
  spec: number;
}

interface ROCPRCurveChartProps {
  condition: string;
  rocCurvePoints: CurvePoint[];
  prCurvePoints: CurvePoint[];
  markedPoints: MarkedPoint[];
  rocAUC: number;
  prAUC: number;
}

export const ROCPRCurveChart: React.FC<ROCPRCurveChartProps> = ({
  condition,
  rocCurvePoints,
  prCurvePoints,
  markedPoints,
  rocAUC,
  prAUC
}) => {
  const [activeTab, setActiveTab] = React.useState<'roc' | 'pr'>('roc');

  // Format ROC curve data
  const rocData = rocCurvePoints.map(point => ({
    fpr: point.fpr ? point.fpr * 100 : 0,
    tpr: point.tpr ? point.tpr * 100 : 0,
    threshold: point.threshold
  }));

  // Format PR curve data
  const prData = prCurvePoints.map(point => ({
    recall: point.recall ? point.recall * 100 : 0,
    precision: point.precision ? point.precision * 100 : 0,
    threshold: point.threshold
  }));

  // Format marked operating points for ROC
  const markedROCPoints = markedPoints.map(point => ({
    fpr: (1 - point.spec) * 100,
    tpr: point.sens * 100,
    name: point.name
  }));

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Performance Curves - {condition}</CardTitle>
            <CardDescription>ROC and Precision-Recall curves with operating points</CardDescription>
          </div>
          <div className="flex gap-2">
            <Badge variant={activeTab === 'roc' ? 'default' : 'outline'} 
                   className="cursor-pointer" 
                   onClick={() => setActiveTab('roc')}>
              ROC (AUC: {rocAUC.toFixed(3)})
            </Badge>
            <Badge variant={activeTab === 'pr' ? 'default' : 'outline'} 
                   className="cursor-pointer" 
                   onClick={() => setActiveTab('pr')}>
              PR (AUC: {prAUC.toFixed(3)})
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {activeTab === 'roc' ? (
          <div className="space-y-4">
            <ResponsiveContainer width="100%" height={350}>
              <ScatterChart margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  type="number" 
                  dataKey="fpr" 
                  name="False Positive Rate (%)" 
                  domain={[0, 100]}
                  label={{ value: 'False Positive Rate (%)', position: 'insideBottom', offset: -5 }}
                />
                <YAxis 
                  type="number" 
                  dataKey="tpr" 
                  name="True Positive Rate (%)" 
                  domain={[0, 100]}
                  label={{ value: 'Sensitivity (%)', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip 
                  cursor={{ strokeDasharray: '3 3' }}
                  formatter={(value: number) => `${value.toFixed(1)}%`}
                />
                <Legend />
                <ReferenceLine 
                  segment={[{ x: 0, y: 0 }, { x: 100, y: 100 }]} 
                  stroke="#ccc" 
                  strokeDasharray="5 5" 
                  label="Chance"
                />
                {/* ROC Curve */}
                <Scatter name="ROC Curve" data={rocData} fill="#8884d8" line shape="circle" />
                {/* Marked Operating Points */}
                <Scatter 
                  name="Operating Points" 
                  data={markedROCPoints} 
                  fill="#ff7300" 
                  shape="star"
                  legendType="star"
                />
              </ScatterChart>
            </ResponsiveContainer>

            {/* Operating Points Table */}
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-muted">
                  <tr>
                    <th className="p-2 text-left">Operating Point</th>
                    <th className="p-2 text-right">Threshold</th>
                    <th className="p-2 text-right">Sensitivity</th>
                    <th className="p-2 text-right">Specificity</th>
                  </tr>
                </thead>
                <tbody>
                  {markedPoints.map((point, idx) => (
                    <tr key={idx} className="border-t">
                      <td className="p-2 font-medium">{point.name}</td>
                      <td className="p-2 text-right">{point.threshold.toFixed(2)}</td>
                      <td className="p-2 text-right">{(point.sens * 100).toFixed(1)}%</td>
                      <td className="p-2 text-right">{(point.spec * 100).toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={350}>
            <ScatterChart margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                type="number" 
                dataKey="recall" 
                name="Recall (%)" 
                domain={[0, 100]}
                label={{ value: 'Recall (Sensitivity) (%)', position: 'insideBottom', offset: -5 }}
              />
              <YAxis 
                type="number" 
                dataKey="precision" 
                name="Precision (%)" 
                domain={[0, 100]}
                label={{ value: 'Precision (PPV) (%)', angle: -90, position: 'insideLeft' }}
              />
              <Tooltip 
                cursor={{ strokeDasharray: '3 3' }}
                formatter={(value: number) => `${value.toFixed(1)}%`}
              />
              <Legend />
              <Scatter name="PR Curve" data={prData} fill="#82ca9d" line shape="circle" />
            </ScatterChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
};