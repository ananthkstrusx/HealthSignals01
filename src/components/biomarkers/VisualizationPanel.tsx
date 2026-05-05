
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { Calendar, TrendingUp, Heart, Activity, Droplets, AlertTriangle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { format, subDays, subWeeks, subMonths } from 'date-fns';

interface ChartData {
  date: string;
  value: number;
  formattedDate: string;
}

interface BiomarkerReading {
  id: string;
  scan_date: string;
  vitals: any;
  biomarkers: any;
  risk_scores: any;
}

const VITALS_CONFIG = [
  { key: 'heart_rate', label: 'Heart Rate', unit: 'bpm', color: '#ef4444', path: 'vitals.heart_rate' },
  { key: 'respiration_rate', label: 'Respiration Rate', unit: 'rpm', color: '#06b6d4', path: 'vitals.respiration_rate' },
  { key: 'oxygen_saturation', label: 'SpO2', unit: '%', color: '#3b82f6', path: 'vitals.oxygen_saturation' },
  { key: 'temperature', label: 'Temperature', unit: '°F', color: '#f59e0b', path: 'vitals.temperature' },
  { key: 'systolic_bp', label: 'Systolic BP', unit: 'mmHg', color: '#dc2626', path: 'vitals.systolic_bp' },
  { key: 'diastolic_bp', label: 'Diastolic BP', unit: 'mmHg', color: '#b91c1c', path: 'vitals.diastolic_bp' },
  { key: 'hydration_percentage', label: 'Hydration', unit: '%', color: '#0ea5e9', path: 'vitals.hydration_percentage' },
  { key: 'hrv', label: 'HRV', unit: 'ms', color: '#8b5cf6', path: 'vitals.hrv' }
];

const BIOMARKERS_CONFIG = [
  { key: 'hemoglobin', label: 'Hemoglobin', unit: 'g/dL', color: '#dc2626', path: 'biomarkers.hemoglobin' },
  { key: 'hbA1c', label: 'HbA1c', unit: '%', color: '#7c3aed', path: 'biomarkers.hbA1c' },
  { key: 'total_cholesterol', label: 'Total Cholesterol', unit: 'mg/dL', color: '#059669', path: 'biomarkers.total_cholesterol' },
  { key: 'blood_glucose', label: 'Blood Glucose', unit: 'mg/dL', color: '#d97706', path: 'biomarkers.blood_glucose' },
  { key: 'bilirubin', label: 'Bilirubin', unit: 'mg/dL', color: '#eab308', path: 'biomarkers.bilirubin' }
];

const RISK_SCORES_CONFIG = [
  { key: 'cardiac_risk', label: 'Cardiac Risk', unit: '%', color: '#dc2626', path: 'risk_scores.cardiac_risk' },
  { key: 'cardiovascular', label: 'Cardiovascular Risk', unit: '%', color: '#991b1b', path: 'risk_scores.cardiovascular' },
  { key: 'diabetes', label: 'Diabetes Risk', unit: '%', color: '#7c2d12', path: 'risk_scores.diabetes' },
  { key: 'metabolic_risk', label: 'Metabolic Risk', unit: '%', color: '#a16207', path: 'risk_scores.metabolic_risk' },
  { key: 'overall', label: 'Overall Risk', unit: '%', color: '#374151', path: 'risk_scores.overall' }
];

export const VisualizationPanel: React.FC = () => {
  const [readings, setReadings] = useState<BiomarkerReading[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState('30d');
  const [selectedCategory, setSelectedCategory] = useState('vitals');
  const [selectedMetric, setSelectedMetric] = useState('heart_rate');
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      fetchBiomarkerReadings();
    }
  }, [user, selectedPeriod]);

  const fetchBiomarkerReadings = async () => {
    if (!user) return;

    try {
      let fromDate;
      switch (selectedPeriod) {
        case '7d':
          fromDate = subDays(new Date(), 7);
          break;
        case '30d':
          fromDate = subDays(new Date(), 30);
          break;
        case '3m':
          fromDate = subMonths(new Date(), 3);
          break;
        case '6m':
          fromDate = subMonths(new Date(), 6);
          break;
        case '1y':
          fromDate = subMonths(new Date(), 12);
          break;
        default:
          fromDate = subDays(new Date(), 30);
      }

      const { data, error } = await supabase
        .from('ai_biomarker_readings')
        .select('*')
        .eq('user_id', user.id)
        .gte('scan_date', fromDate.toISOString())
        .order('scan_date', { ascending: true });

      if (error) {
        console.error('Error fetching biomarker readings:', error);
        return;
      }

      setReadings(data || []);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const getValueFromPath = (obj: any, path: string): number | null => {
    const keys = path.split('.');
    let value = obj;
    for (const key of keys) {
      value = value?.[key];
    }
    return typeof value === 'number' ? value : null;
  };

  const prepareChartData = (): ChartData[] => {
    const config = getCurrentConfig();
    if (!config) return [];

    return readings
      .map(reading => {
        const value = getValueFromPath(reading, config.path);
        if (value === null) return null;

        return {
          date: reading.scan_date,
          value,
          formattedDate: format(new Date(reading.scan_date), 'MMM dd')
        };
      })
      .filter(Boolean) as ChartData[];
  };

  const getCurrentConfig = () => {
    switch (selectedCategory) {
      case 'vitals':
        return VITALS_CONFIG.find(c => c.key === selectedMetric);
      case 'biomarkers':
        return BIOMARKERS_CONFIG.find(c => c.key === selectedMetric);
      case 'risk_scores':
        return RISK_SCORES_CONFIG.find(c => c.key === selectedMetric);
      default:
        return null;
    }
  };

  const getMetricOptions = () => {
    switch (selectedCategory) {
      case 'vitals':
        return VITALS_CONFIG;
      case 'biomarkers':
        return BIOMARKERS_CONFIG;
      case 'risk_scores':
        return RISK_SCORES_CONFIG;
      default:
        return [];
    }
  };

  const chartData = prepareChartData();
  const config = getCurrentConfig();

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">Loading visualization data...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Biomarker Trends & Analysis
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4 mb-6">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium">Time Period</label>
              <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7d">Last 7 days</SelectItem>
                  <SelectItem value="30d">Last 30 days</SelectItem>
                  <SelectItem value="3m">Last 3 months</SelectItem>
                  <SelectItem value="6m">Last 6 months</SelectItem>
                  <SelectItem value="1y">Last year</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium">Category</label>
              <Select 
                value={selectedCategory} 
                onValueChange={(value) => {
                  setSelectedCategory(value);
                  // Reset metric when category changes
                  const options = value === 'vitals' ? VITALS_CONFIG : 
                                 value === 'biomarkers' ? BIOMARKERS_CONFIG : 
                                 RISK_SCORES_CONFIG;
                  setSelectedMetric(options[0]?.key || '');
                }}
              >
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="vitals">
                    <div className="flex items-center gap-2">
                      <Heart className="h-4 w-4" />
                      Vitals
                    </div>
                  </SelectItem>
                  <SelectItem value="biomarkers">
                    <div className="flex items-center gap-2">
                      <Droplets className="h-4 w-4" />
                      Biomarkers
                    </div>
                  </SelectItem>
                  <SelectItem value="risk_scores">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4" />
                      Risk Scores
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium">Metric</label>
              <Select value={selectedMetric} onValueChange={setSelectedMetric}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {getMetricOptions().map(option => (
                    <SelectItem key={option.key} value={option.key}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {chartData.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Calendar className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>No data available for the selected period and metric.</p>
              <p className="text-sm mt-2">Complete more spectral scans to see trends.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="formattedDate" 
                      tick={{ fontSize: 12 }}
                    />
                    <YAxis 
                      tick={{ fontSize: 12 }}
                      label={{ 
                        value: config?.unit || '', 
                        angle: -90, 
                        position: 'insideLeft' 
                      }}
                    />
                    <Tooltip 
                      labelFormatter={(label, payload) => {
                        if (payload && payload[0]) {
                          const date = payload[0].payload.date;
                          return format(new Date(date), 'MMM dd, yyyy h:mm a');
                        }
                        return label;
                      }}
                      formatter={(value: any) => [
                        `${value} ${config?.unit || ''}`, 
                        config?.label || ''
                      ]}
                    />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke={config?.color || '#3b82f6'}
                      fill={config?.color || '#3b82f6'}
                      fillOpacity={0.1}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Summary Statistics */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t">
                <div className="text-center">
                  <div className="text-2xl font-bold" style={{ color: config?.color }}>
                    {chartData.length}
                  </div>
                  <div className="text-sm text-gray-500">Data Points</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold" style={{ color: config?.color }}>
                    {Math.max(...chartData.map(d => d.value)).toFixed(1)}
                  </div>
                  <div className="text-sm text-gray-500">Highest</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold" style={{ color: config?.color }}>
                    {Math.min(...chartData.map(d => d.value)).toFixed(1)}
                  </div>
                  <div className="text-sm text-gray-500">Lowest</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold" style={{ color: config?.color }}>
                    {(chartData.reduce((sum, d) => sum + d.value, 0) / chartData.length).toFixed(1)}
                  </div>
                  <div className="text-sm text-gray-500">Average</div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default VisualizationPanel;
