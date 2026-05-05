
import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BarChart3, LineChart, Calendar, Settings } from 'lucide-react';
import { useEnhancedVitals } from '@/hooks/biomarkers/useEnhancedVitals';
import { useAdvancedBiomarkers } from '@/hooks/biomarkers/useAdvancedBiomarkers';
import { useRiskAnalysis } from '@/hooks/biomarkers/useRiskAnalysis';
import { useAuth } from '@/contexts/AuthContext';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

const BiomarkerVisualization: React.FC = () => {
  const { user } = useAuth();
  const { readings: vitalsReadings } = useEnhancedVitals(user?.id);
  const { readings: biomarkersReadings } = useAdvancedBiomarkers(user?.id);
  const { analyses: riskAnalyses } = useRiskAnalysis(user?.id);
  
  const [timePeriod, setTimePeriod] = useState('30'); // days
  const [selectedMetric, setSelectedMetric] = useState('heart_rate');

  // Filter data based on time period
  const filteredData = useMemo(() => {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - parseInt(timePeriod));

    return {
      vitals: vitalsReadings.filter(reading => new Date(reading.reading_date) >= cutoffDate),
      biomarkers: biomarkersReadings.filter(reading => new Date(reading.reading_date) >= cutoffDate),
      risks: riskAnalyses.filter(analysis => new Date(analysis.analysis_date) >= cutoffDate)
    };
  }, [vitalsReadings, biomarkersReadings, riskAnalyses, timePeriod]);

  // Chart data preparation
  const getChartData = (metric: string) => {
    let data: any[] = [];
    let labels: string[] = [];
    let label = '';
    let borderColor = '#3b82f6';

    switch (metric) {
      case 'heart_rate':
        data = filteredData.vitals.map(reading => reading.heart_rate).filter(val => val !== null);
        labels = filteredData.vitals.map(reading => new Date(reading.reading_date).toLocaleDateString());
        label = 'Heart Rate (bpm)';
        borderColor = '#ef4444';
        break;
      case 'blood_pressure':
        data = filteredData.vitals.map(reading => reading.blood_pressure_systolic).filter(val => val !== null);
        labels = filteredData.vitals.map(reading => new Date(reading.reading_date).toLocaleDateString());
        label = 'Systolic BP (mmHg)';
        borderColor = '#dc2626';
        break;
      case 'hemoglobin':
        data = filteredData.biomarkers.map(reading => reading.hemoglobin).filter(val => val !== null);
        labels = filteredData.biomarkers.map(reading => new Date(reading.reading_date).toLocaleDateString());
        label = 'Hemoglobin (g/dL)';
        borderColor = '#7c3aed';
        break;
      case 'hba1c':
        data = filteredData.biomarkers.map(reading => reading.hba1c).filter(val => val !== null);
        labels = filteredData.biomarkers.map(reading => new Date(reading.reading_date).toLocaleDateString());
        label = 'HbA1c (%)';
        borderColor = '#059669';
        break;
      case 'cardiovascular_risk':
        data = filteredData.risks.map(analysis => analysis.cardiovascular_risk_score);
        labels = filteredData.risks.map(analysis => new Date(analysis.analysis_date).toLocaleDateString());
        label = 'Cardiovascular Risk (%)';
        borderColor = '#dc2626';
        break;
      default:
        data = [];
        labels = [];
    }

    return {
      labels,
      datasets: [
        {
          label,
          data,
          borderColor,
          backgroundColor: borderColor + '20',
          tension: 0.4,
          fill: true,
        },
      ],
    };
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top' as const,
      },
      title: {
        display: true,
        text: `${selectedMetric.replace('_', ' ').toUpperCase()} - Last ${timePeriod} Days`,
      },
    },
    scales: {
      y: {
        beginAtZero: false,
      },
    },
  };

  const metrics = [
    { value: 'heart_rate', label: 'Heart Rate', category: 'Vitals' },
    { value: 'blood_pressure', label: 'Blood Pressure', category: 'Vitals' },
    { value: 'oxygen_saturation', label: 'SpO2', category: 'Vitals' },
    { value: 'body_temperature', label: 'Temperature', category: 'Vitals' },
    { value: 'hemoglobin', label: 'Hemoglobin', category: 'Biomarkers' },
    { value: 'hba1c', label: 'HbA1c', category: 'Biomarkers' },
    { value: 'total_cholesterol', label: 'Total Cholesterol', category: 'Biomarkers' },
    { value: 'blood_glucose', label: 'Blood Glucose', category: 'Biomarkers' },
    { value: 'cardiovascular_risk', label: 'Cardiovascular Risk', category: 'Risk Analysis' },
    { value: 'diabetes_risk', label: 'Diabetes Risk', category: 'Risk Analysis' },
  ];

  const currentChartData = getChartData(selectedMetric);
  const hasData = currentChartData.datasets[0].data.length > 0;

  return (
    <div className="space-y-6">
      {/* Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-blue-500" />
            Biomarker Visualization Dashboard
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-gray-500" />
              <Select value={timePeriod} onValueChange={setTimePeriod}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Select period" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">Last 7 days</SelectItem>
                  <SelectItem value="30">Last 30 days</SelectItem>
                  <SelectItem value="90">Last 90 days</SelectItem>
                  <SelectItem value="365">Last year</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex items-center gap-2">
              <Settings className="h-4 w-4 text-gray-500" />
              <Select value={selectedMetric} onValueChange={setSelectedMetric}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Select metric" />
                </SelectTrigger>
                <SelectContent>
                  {metrics.map((metric) => (
                    <SelectItem key={metric.value} value={metric.value}>
                      {metric.label} ({metric.category})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-2">
              <Badge variant="outline" className="text-xs">
                {filteredData.vitals.length} vitals
              </Badge>
              <Badge variant="outline" className="text-xs">
                {filteredData.biomarkers.length} biomarkers
              </Badge>
              <Badge variant="outline" className="text-xs">
                {filteredData.risks.length} risk analyses
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Chart */}
      <Card>
        <CardContent className="p-6">
          {hasData ? (
            <div className="h-96">
              <Line data={currentChartData} options={chartOptions} />
            </div>
          ) : (
            <div className="text-center py-12">
              <LineChart className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 mb-2">No data available for the selected metric and time period</p>
              <p className="text-sm text-gray-400">
                Generate some sample data using the buttons in the other tabs to see visualizations
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Data Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Enhanced Vitals</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{filteredData.vitals.length}</div>
            <p className="text-xs text-gray-600">readings in last {timePeriod} days</p>
            {filteredData.vitals.length > 0 && (
              <p className="text-xs text-gray-500 mt-1">
                Latest: {new Date(filteredData.vitals[0]?.reading_date).toLocaleDateString()}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Advanced Biomarkers</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{filteredData.biomarkers.length}</div>
            <p className="text-xs text-gray-600">readings in last {timePeriod} days</p>
            {filteredData.biomarkers.length > 0 && (
              <p className="text-xs text-gray-500 mt-1">
                Latest: {new Date(filteredData.biomarkers[0]?.reading_date).toLocaleDateString()}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Risk Analyses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">{filteredData.risks.length}</div>
            <p className="text-xs text-gray-600">analyses in last {timePeriod} days</p>
            {filteredData.risks.length > 0 && (
              <p className="text-xs text-gray-500 mt-1">
                Latest: {new Date(filteredData.risks[0]?.analysis_date).toLocaleDateString()}
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default BiomarkerVisualization;
