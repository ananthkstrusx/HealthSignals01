
import React, { memo,  useState, useEffect  } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Activity, Heart, Droplets, Thermometer, Brain, Zap } from 'lucide-react';

interface BiomarkerReading {
  id: string;
  scan_date: string;
  biomarkers: any;
  vitals: any;
  confidence_score: number;
  scan_type: string;
  scan_duration: number;
}

interface BiomarkerConfig {
  key: string;
  label: string;
  unit: string;
  color: string;
  icon: React.ReactNode;
  category: 'cardiovascular' | 'respiratory' | 'metabolic' | 'neurological';
  normalRange?: [number, number];
}

const BIOMARKER_CONFIGS: BiomarkerConfig[] = [
  // Cardiovascular
  { key: 'heart_rate', label: 'Heart Rate', unit: 'bpm', color: '#ef4444', icon: <Heart className="h-4 w-4" />, category: 'cardiovascular', normalRange: [60, 100] },
  { key: 'pulse', label: 'Pulse Rate', unit: 'bpm', color: '#dc2626', icon: <Activity className="h-4 w-4" />, category: 'cardiovascular', normalRange: [60, 100] },
  { key: 'systolic_bp', label: 'Systolic BP', unit: 'mmHg', color: '#b91c1c', icon: <Activity className="h-4 w-4" />, category: 'cardiovascular', normalRange: [90, 120] },
  { key: 'diastolic_bp', label: 'Diastolic BP', unit: 'mmHg', color: '#991b1b', icon: <Activity className="h-4 w-4" />, category: 'cardiovascular', normalRange: [60, 80] },
  { key: 'hrv', label: 'Heart Rate Variability', unit: 'ms', color: '#7c2d12', icon: <Zap className="h-4 w-4" />, category: 'cardiovascular', normalRange: [30, 100] },
  
  // Respiratory
  { key: 'respiration_rate', label: 'Respiration Rate', unit: 'rpm', color: '#0ea5e9', icon: <Activity className="h-4 w-4" />, category: 'respiratory', normalRange: [12, 20] },
  { key: 'respiration', label: 'Respiration', unit: 'rpm', color: '#0284c7', icon: <Activity className="h-4 w-4" />, category: 'respiratory', normalRange: [12, 20] },
  { key: 'spO2', label: 'Blood Oxygen', unit: '%', color: '#0369a1', icon: <Droplets className="h-4 w-4" />, category: 'respiratory', normalRange: [95, 100] },
  
  // Metabolic
  { key: 'hemoglobin', label: 'Hemoglobin', unit: 'g/dL', color: '#dc2626', icon: <Droplets className="h-4 w-4" />, category: 'metabolic', normalRange: [12, 17] },
  { key: 'hbA1c', label: 'HbA1c', unit: '%', color: '#b91c1c', icon: <Droplets className="h-4 w-4" />, category: 'metabolic', normalRange: [4, 5.7] },
  { key: 'stpi', label: 'STPI Index', unit: '', color: '#991b1b', icon: <Brain className="h-4 w-4" />, category: 'metabolic', normalRange: [0.5, 0.7] },
  { key: 'blood_glucose', label: 'Blood Glucose', unit: 'mg/dL', color: '#7c2d12', icon: <Droplets className="h-4 w-4" />, category: 'metabolic', normalRange: [70, 99] },
  { key: 'total_cholesterol', label: 'Total Cholesterol', unit: 'mg/dL', color: '#78350f', icon: <Droplets className="h-4 w-4" />, category: 'metabolic', normalRange: [125, 200] },
  
  // Neurological
  { key: 'stress_level', label: 'Stress Level', unit: '%', color: '#7c3aed', icon: <Brain className="h-4 w-4" />, category: 'neurological', normalRange: [0, 30] },
];

const HistoricalBiomarkerVisualizer: React.FC = () => {
  const { user } = useAuth();
  const [readings, setReadings] = useState<BiomarkerReading[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [timeRange, setTimeRange] = useState<string>('30days');

  useEffect(() => {
    if (user) {
      fetchHistoricalData();
    }
  }, [user, timeRange]);

  const fetchHistoricalData = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      // Calculate date range
      const now = new Date();
      const daysBack = timeRange === '7days' ? 7 : timeRange === '30days' ? 30 : timeRange === '90days' ? 90 : 365;
      const startDate = new Date(now.getTime() - (daysBack * 24 * 60 * 60 * 1000));

      const { data, error } = await supabase
        .from('ai_biomarker_readings')
        .select('*')
        .eq('user_id', user.id)
        .gte('scan_date', startDate.toISOString())
        .neq('scan_type', 'synthetic_fitzpatrick') // Exclude synthetic data
        .not('notes', 'ilike', '%synthetic%') // Exclude readings with "synthetic" in notes
        .not('notes', 'ilike', '%demo%') // Exclude demo data
        .order('scan_date', { ascending: true });

      if (error) throw error;

      // Filter for real spectral scan data - only include readings with actual OD values
      const realSpectralData = (data || []).filter(reading => {
        const hasOdValues = reading.od_values && 
          typeof reading.od_values === 'object' && 
          Object.keys(reading.od_values).length > 0;
        
        const hasValidBiomarkers = reading.biomarkers && 
          typeof reading.biomarkers === 'object' && 
          Object.keys(reading.biomarkers).length > 0;
        
        // Must have both OD values (spectral data) and confidence score > 80
        return hasOdValues && hasValidBiomarkers && (reading.confidence_score || 0) > 80;
      });

      setReadings(realSpectralData);
    } catch (error) {
      console.error('Error fetching historical biomarker data:', error);
    } finally {
      setLoading(false);
    }
  };

  const prepareChartData = (biomarkerKey: string) => {
    return readings.map(reading => {
      const date = new Date(reading.scan_date);
      let value = null;
      
      // Try to get value from biomarkers first, then vitals
      if (reading.biomarkers && reading.biomarkers[biomarkerKey] !== undefined) {
        value = reading.biomarkers[biomarkerKey];
      } else if (reading.vitals && reading.vitals[biomarkerKey] !== undefined) {
        value = reading.vitals[biomarkerKey];
      }
      
      return {
        date: date.toLocaleDateString(),
        timestamp: date.getTime(),
        value: typeof value === 'number' ? value : null,
        confidence: reading.confidence_score || 0
      };
    }).filter(item => item.value !== null);
  };

  const getFilteredBiomarkers = () => {
    if (selectedCategory === 'all') {
      return BIOMARKER_CONFIGS;
    }
    return BIOMARKER_CONFIGS.filter(config => config.category === selectedCategory);
  };

  const CategoryIcon = ({ category }: { category: string }) => {
    switch (category) {
      case 'cardiovascular': return <Heart className="h-5 w-5 text-red-500" />;
      case 'respiratory': return <Activity className="h-5 w-5 text-blue-500" />;
      case 'metabolic': return <Droplets className="h-5 w-5 text-green-500" />;
      case 'neurological': return <Brain className="h-5 w-5 text-purple-500" />;
      default: return <Activity className="h-5 w-5" />;
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Loading Historical Biomarker Data...</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
        </CardContent>
      </Card>
    );
  }

  if (readings.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Historical Biomarker Trends
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-muted-foreground mb-2">No real spectral scan data available</p>
            <p className="text-sm text-muted-foreground">
              Complete biomarker scans with SpectraSense to see historical trends here.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Historical Biomarker Trends
              <Badge variant="secondary">{readings.length} Real Scans</Badge>
            </CardTitle>
            <div className="flex gap-2">
              <Select value={timeRange} onValueChange={setTimeRange}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7days">7 Days</SelectItem>
                  <SelectItem value="30days">30 Days</SelectItem>
                  <SelectItem value="90days">90 Days</SelectItem>
                  <SelectItem value="1year">1 Year</SelectItem>
                </SelectContent>
              </Select>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="cardiovascular">Cardiovascular</SelectItem>
                  <SelectItem value="respiratory">Respiratory</SelectItem>
                  <SelectItem value="metabolic">Metabolic</SelectItem>
                  <SelectItem value="neurological">Neurological</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
      </Card>

      <Tabs defaultValue="cardiovascular" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="cardiovascular" className="flex items-center gap-2">
            <Heart className="h-4 w-4" />
            Cardiovascular
          </TabsTrigger>
          <TabsTrigger value="respiratory" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Respiratory
          </TabsTrigger>
          <TabsTrigger value="metabolic" className="flex items-center gap-2">
            <Droplets className="h-4 w-4" />
            Metabolic
          </TabsTrigger>
          <TabsTrigger value="neurological" className="flex items-center gap-2">
            <Brain className="h-4 w-4" />
            Neurological
          </TabsTrigger>
        </TabsList>

        {['cardiovascular', 'respiratory', 'metabolic', 'neurological'].map(category => (
          <TabsContent key={category} value={category} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              {BIOMARKER_CONFIGS
                .filter(config => config.category === category)
                .map(config => {
                  const chartData = prepareChartData(config.key);
                  
                  if (chartData.length === 0) {
                    return (
                      <Card key={config.key}>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm flex items-center gap-2">
                            {config.icon}
                            {config.label}
                            <Badge variant="outline" className="text-xs">No Data</Badge>
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-xs text-muted-foreground">No spectral scan data available</p>
                        </CardContent>
                      </Card>
                    );
                  }

                  const latestValue = chartData[chartData.length - 1]?.value;
                  const isInNormalRange = config.normalRange && latestValue ? 
                    latestValue >= config.normalRange[0] && latestValue <= config.normalRange[1] : null;

                  return (
                    <Card key={config.key}>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm flex items-center gap-2">
                          {config.icon}
                          {config.label}
                          <Badge variant={isInNormalRange === null ? "secondary" : isInNormalRange ? "default" : "destructive"} className="text-xs">
                            {latestValue?.toFixed(1)} {config.unit}
                          </Badge>
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div style={{ width: '100%', height: 200 }}>
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={chartData}>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis 
                                dataKey="date" 
                                tick={{ fontSize: 10 }}
                                angle={-45}
                                textAnchor="end"
                                height={60}
                              />
                              <YAxis 
                                tick={{ fontSize: 10 }}
                                label={{
                                  value: config.unit,
                                  angle: -90,
                                  position: 'insideLeft',
                                  style: { textAnchor: 'middle', fontSize: '10px' }
                                }}
                              />
                              <Tooltip 
                                formatter={(value: any) => [`${value} ${config.unit}`, config.label]}
                                labelFormatter={(label) => `Date: ${label}`}
                              />
                              <Line
                                type="monotone"
                                dataKey="value"
                                stroke={config.color}
                                strokeWidth={2}
                                dot={{ r: 3, fill: config.color }}
                                connectNulls={false}
                              />
                              {config.normalRange && (
                                <>
                                  <Line
                                    type="monotone"
                                    dataKey={() => config.normalRange![0]}
                                    stroke="#22c55e"
                                    strokeDasharray="5 5"
                                    dot={false}
                                    strokeWidth={1}
                                  />
                                  <Line
                                    type="monotone"
                                    dataKey={() => config.normalRange![1]}
                                    stroke="#22c55e"
                                    strokeDasharray="5 5"
                                    dot={false}
                                    strokeWidth={1}
                                  />
                                </>
                              )}
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                        <div className="mt-2 text-xs text-muted-foreground">
                          {chartData.length} data points • Avg confidence: {Math.round(chartData.reduce((sum, item) => sum + item.confidence, 0) / chartData.length)}%
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
            </div>
          </TabsContent>
        ))}
      </Tabs>

      {readings.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Recent Real Spectral Scans</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {readings.slice(-5).reverse().map(reading => (
                <div key={reading.id} className="flex items-center justify-between p-2 bg-gray-50 rounded text-sm">
                  <div>
                    <span className="font-medium">{new Date(reading.scan_date).toLocaleString()}</span>
                    <span className="text-muted-foreground ml-2">
                      {reading.scan_duration}s scan
                    </span>
                  </div>
                  <Badge variant={reading.confidence_score >= 90 ? "default" : "secondary"}>
                    {reading.confidence_score}% confidence
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default HistoricalBiomarkerVisualizer;
