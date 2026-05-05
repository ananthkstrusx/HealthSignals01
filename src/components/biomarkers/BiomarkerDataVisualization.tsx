
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { Heart, Activity, Droplets, Shield, TrendingUp, Calendar } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Skeleton } from '@/components/ui/skeleton';
import { fetchHistoricalReadings, LegacyBiomarkerReading } from '@/utils/acuvitalDataAdapter';

const BiomarkerDataVisualization: React.FC = () => {
  const { user } = useAuth();
  const [readings, setReadings] = useState<LegacyBiomarkerReading[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      loadReadings();
    }
  }, [user?.id]);

  const loadReadings = async () => {
    if (!user?.id) return;

    try {
      // Fetch from acuvital tables (migrated from ai_biomarker_readings)
      const data = await fetchHistoricalReadings(user.id, 100);
      // Sort by date ascending for charts
      setReadings(data.sort((a, b) => new Date(a.scan_date).getTime() - new Date(b.scan_date).getTime()));
    } catch (error) {
      console.error('Error fetching readings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Prepare chart data
  const vitalsChartData = readings.map((reading) => ({
    date: new Date(reading.scan_date).toLocaleDateString(),
    heart_rate: reading.vitals?.heart_rate || 0,
    systolic_bp: reading.vitals?.blood_pressure_systolic || reading.vitals?.systolic_bp || 0,
    diastolic_bp: reading.vitals?.blood_pressure_diastolic || reading.vitals?.diastolic_bp || 0,
    oxygen_saturation: reading.vitals?.oxygen_saturation || 0,
  }));

  const biomarkersChartData = readings.map((reading) => ({
    date: new Date(reading.scan_date).toLocaleDateString(),
    hemoglobin: reading.biomarkers?.hemoglobin || 0,
    hba1c: reading.biomarkers?.hba1c || reading.biomarkers?.hbA1c || 0,
    cholesterol: reading.biomarkers?.total_cholesterol || reading.biomarkers?.cholesterol || 0,
    glucose: reading.biomarkers?.blood_glucose || reading.biomarkers?.glucose || 0,
  }));

  const riskScoresChartData = readings.map((reading) => ({
    date: new Date(reading.scan_date).toLocaleDateString(),
    cardiovascular: reading.risk_scores?.cardiovascular_risk || 0,
    cardiac: reading.risk_scores?.cardiac_risk || 0,
    diabetes: reading.risk_scores?.diabetes_risk || 0,
    metabolic: reading.risk_scores?.metabolic_risk || 0,
  }));

  // Latest risk scores for pie chart
  const latestReading = readings[readings.length - 1];
  const riskPieData = latestReading ? [
    { name: 'Cardiovascular', value: latestReading.risk_scores?.cardiovascular_risk || 0, color: '#ef4444' },
    { name: 'Cardiac', value: latestReading.risk_scores?.cardiac_risk || 0, color: '#f97316' },
    { name: 'Diabetes', value: latestReading.risk_scores?.diabetes_risk || 0, color: '#eab308' },
    { name: 'Metabolic', value: latestReading.risk_scores?.metabolic_risk || 0, color: '#22c55e' },
  ] : [];

  if (isLoading) {
    return (
      <div className="space-y-6">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-6 w-48" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-64 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (readings.length === 0) {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500 text-lg">No biomarker data available</p>
          <p className="text-gray-400 text-sm">Complete a scan to see visualizations</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Readings</p>
                <p className="text-2xl font-bold text-blue-600">{readings.length}</p>
              </div>
              <Activity className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Latest HR</p>
                <p className="text-2xl font-bold text-red-600">
                  {latestReading?.vitals?.heart_rate || '--'} <span className="text-sm">bpm</span>
                </p>
              </div>
              <Heart className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Latest HbA1c</p>
                <p className="text-2xl font-bold text-green-600">
                  {latestReading?.biomarkers?.hba1c || latestReading?.biomarkers?.hbA1c || '--'} <span className="text-sm">%</span>
                </p>
              </div>
              <Droplets className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Avg Risk</p>
                <p className="text-2xl font-bold text-orange-600">
                  {latestReading ? (
                    Math.round(
                      ((latestReading.risk_scores?.cardiovascular_risk || 0) +
                       (latestReading.risk_scores?.cardiac_risk || 0) +
                       (latestReading.risk_scores?.diabetes_risk || 0) +
                       (latestReading.risk_scores?.metabolic_risk || 0)) / 4
                    )
                  ) : '--'} <span className="text-sm">%</span>
                </p>
              </div>
              <Shield className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Vitals Trends */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-red-500" />
            Vitals Trends
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={vitalsChartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="heart_rate" stroke="#ef4444" name="Heart Rate" />
              <Line type="monotone" dataKey="systolic_bp" stroke="#3b82f6" name="Systolic BP" />
              <Line type="monotone" dataKey="oxygen_saturation" stroke="#22c55e" name="SpO2" />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Biomarkers Trends */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Droplets className="h-5 w-5 text-blue-500" />
            Biomarkers Trends
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={biomarkersChartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="hemoglobin" stroke="#dc2626" name="Hemoglobin" />
              <Line type="monotone" dataKey="hba1c" stroke="#2563eb" name="HbA1c" />
              <Line type="monotone" dataKey="cholesterol" stroke="#7c3aed" name="Cholesterol" />
              <Line type="monotone" dataKey="glucose" stroke="#059669" name="Glucose" />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Risk Scores Bar Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-orange-500" />
              Risk Scores Trends
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={riskScoresChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="cardiovascular" fill="#ef4444" name="Cardiovascular" />
                <Bar dataKey="cardiac" fill="#f97316" name="Cardiac" />
                <Bar dataKey="diabetes" fill="#eab308" name="Diabetes" />
                <Bar dataKey="metabolic" fill="#22c55e" name="Metabolic" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Latest Risk Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-purple-500" />
              Current Risk Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            {riskPieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={riskPieData}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    dataKey="value"
                    label={({ name, value }) => `${name}: ${value}%`}
                  >
                    {riskPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-64 text-gray-500">
                No risk data available
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default BiomarkerDataVisualization;
