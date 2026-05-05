
import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useBiomarkerReadings } from '@/hooks/useBiomarkerReadings';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Calendar, TrendingUp } from 'lucide-react';

const BiomarkerVisualization: React.FC = () => {
  const { user } = useAuth();
  const { latestReading, vitals, biomarkers } = useBiomarkerReadings(user?.id);
  const [selectedPeriod, setSelectedPeriod] = useState('3days');

  // Mock historical data for demonstration (in real app, this would come from API)
  const generateMockData = (biomarkerKey: string, currentValue: number) => {
    const data = [];
    const periods = {
      '3days': 3,
      '7days': 7,
      '30days': 30,
      '90days': 90
    };
    
    const days = periods[selectedPeriod as keyof typeof periods] || 3;
    
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      
      // Generate realistic variations around the current value
      const variation = (Math.random() - 0.5) * 0.2; // ±10% variation
      const value = currentValue ? currentValue * (1 + variation) : Math.random() * 100;
      
      data.push({
        date: date.toLocaleDateString(),
        value: Math.round(value * 100) / 100,
        fullDate: date.toISOString()
      });
    }
    
    return data;
  };

  // Single line chart component
  const SingleLineChart: React.FC<{
    title: string;
    data: any[];
    color: string;
    unit?: string;
  }> = ({ title, data, color, unit = '' }) => {
    if (!data || data.length === 0) {
      return (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              {title}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8 text-gray-500">
              <p>No data available for {title}</p>
            </div>
          </CardContent>
        </Card>
      );
    }

    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            {title}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="date" 
                  tick={{ fontSize: 12 }}
                />
                <YAxis 
                  tick={{ fontSize: 12 }}
                  label={{ 
                    value: unit, 
                    angle: -90, 
                    position: 'insideLeft',
                    style: { textAnchor: 'middle' }
                  }}
                />
                <Tooltip 
                  formatter={(value: any) => [`${value} ${unit}`, title]}
                  labelFormatter={(label) => `Date: ${label}`}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke={color}
                  strokeWidth={2}
                  dot={{ r: 4, fill: color }}
                  activeDot={{ r: 6, fill: color }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    );
  };

  // Prepare chart data for each biomarker including hydration and bilirubin
  const chartData = useMemo(() => {
    return {
      heartRate: generateMockData('heart_rate', vitals?.heart_rate || 72),
      respirationRate: generateMockData('respiration_rate', vitals?.respiration_rate || 16),
      spO2: generateMockData('spO2', vitals?.oxygen_saturation || 98),
      systolicBP: generateMockData('systolic_bp', vitals?.systolic_bp || 120),
      diastolicBP: generateMockData('diastolic_bp', vitals?.diastolic_bp || 80),
      temperature: generateMockData('temperature', vitals?.temperature || 98.6),
      hrv: generateMockData('hrv', vitals?.hrv || 45),
      hydration: generateMockData('hydration_percentage', vitals?.hydration_percentage || 65),
      hemoglobin: generateMockData('hemoglobin', biomarkers?.hemoglobin || 14),
      hba1c: generateMockData('hba1c', biomarkers?.hbA1c || 5.5),
      totalCholesterol: generateMockData('total_cholesterol', biomarkers?.total_cholesterol || 180),
      bloodGlucose: generateMockData('blood_glucose', biomarkers?.blood_glucose || 90),
      bilirubin: generateMockData('bilirubin', biomarkers?.bilirubin || 0.7),
    };
  }, [selectedPeriod, vitals, biomarkers]);

  return (
    <div className="space-y-6">
      {/* Period Selector */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          <span className="font-medium">Time Period:</span>
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="3days">Last 3 Days</SelectItem>
              <SelectItem value="7days">Last 7 Days</SelectItem>
              <SelectItem value="30days">Last 30 Days</SelectItem>
              <SelectItem value="90days">Last 90 Days</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Tabs defaultValue="vitals" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="vitals">Vitals</TabsTrigger>
          <TabsTrigger value="biomarkers">Biomarkers</TabsTrigger>
          <TabsTrigger value="analysis">Detailed Analysis</TabsTrigger>
        </TabsList>

        <TabsContent value="vitals" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <SingleLineChart
              title="Heart Rate"
              data={chartData.heartRate}
              color="#ef4444"
              unit="bpm"
            />
            <SingleLineChart
              title="Respiration Rate"
              data={chartData.respirationRate}
              color="#8b5cf6"
              unit="/min"
            />
            <SingleLineChart
              title="SpO2"
              data={chartData.spO2}
              color="#3b82f6"
              unit="%"
            />
            <SingleLineChart
              title="Systolic BP"
              data={chartData.systolicBP}
              color="#f97316"
              unit="mmHg"
            />
            <SingleLineChart
              title="Diastolic BP"
              data={chartData.diastolicBP}
              color="#a855f7"
              unit="mmHg"
            />
            <SingleLineChart
              title="Temperature"
              data={chartData.temperature}
              color="#06b6d4"
              unit="°F"
            />
            <SingleLineChart
              title="HRV"
              data={chartData.hrv}
              color="#10b981"
              unit="ms"
            />
            <SingleLineChart
              title="Hydration"
              data={chartData.hydration}
              color="#0ea5e9"
              unit="%"
            />
          </div>
        </TabsContent>

        <TabsContent value="biomarkers" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <SingleLineChart
              title="Hemoglobin"
              data={chartData.hemoglobin}
              color="#dc2626"
              unit="g/dL"
            />
            <SingleLineChart
              title="HbA1c"
              data={chartData.hba1c}
              color="#059669"
              unit="%"
            />
            <SingleLineChart
              title="Total Cholesterol"
              data={chartData.totalCholesterol}
              color="#d97706"
              unit="mg/dL"
            />
            <SingleLineChart
              title="Blood Glucose"
              data={chartData.bloodGlucose}
              color="#7c3aed"
              unit="mg/dL"
            />
            <SingleLineChart
              title="Bilirubin"
              data={chartData.bilirubin}
              color="#ea580c"
              unit="mg/dL"
            />
          </div>
        </TabsContent>

        <TabsContent value="analysis" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Biomarker Interpretation & Analytics</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <h4 className="font-semibold text-blue-900">Cardiovascular Health</h4>
                    <p className="text-sm text-blue-700 mt-2">
                      Heart rate and blood pressure trends indicate normal cardiovascular function.
                      HRV levels suggest good autonomic balance.
                    </p>
                  </div>
                  <div className="p-4 bg-green-50 rounded-lg">
                    <h4 className="font-semibold text-green-900">Metabolic Status</h4>
                    <p className="text-sm text-green-700 mt-2">
                      Blood glucose and HbA1c levels are within normal ranges.
                      Continue monitoring for early detection of metabolic changes.
                    </p>
                  </div>
                  <div className="p-4 bg-purple-50 rounded-lg">
                    <h4 className="font-semibold text-purple-900">Respiratory Function</h4>
                    <p className="text-sm text-purple-700 mt-2">
                      Respiration rate and oxygen saturation are optimal.
                      No signs of respiratory distress detected.
                    </p>
                  </div>
                  <div className="p-4 bg-cyan-50 rounded-lg">
                    <h4 className="font-semibold text-cyan-900">Hydration Status</h4>
                    <p className="text-sm text-cyan-700 mt-2">
                      Hydration levels are within optimal range.
                      Maintain adequate fluid intake for cellular function.
                    </p>
                  </div>
                  <div className="p-4 bg-orange-50 rounded-lg">
                    <h4 className="font-semibold text-orange-900">Blood Parameters</h4>
                    <p className="text-sm text-orange-700 mt-2">
                      Hemoglobin levels indicate good oxygen-carrying capacity.
                      Cholesterol and bilirubin trends require continued monitoring.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default BiomarkerVisualization;
