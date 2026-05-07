import React, { memo,  useState, useEffect  } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, ScatterChart, Scatter } from 'recharts';
import { BarChart3, RefreshCw, AlertTriangle, TrendingUp } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

interface RAIDataPoint {
  date: string;
  day: string;
  predictedRAI: number;
  subjectiveFatigue: number | null;
  actualRAI: number | null;
  deviation: number | null;
  isErrorPoint: boolean;
}

const HistoricalRAIReview: React.FC = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  
  const [isRefitting, setIsRefitting] = useState(false);
  const [timeRange, setTimeRange] = useState<'7d' | '14d' | '30d'>('7d');
  
  // Mock historical data
  const [historicalData, setHistoricalData] = useState<RAIDataPoint[]>([
    {
      date: '2024-01-10',
      day: 'Wed',
      predictedRAI: 75.2,
      subjectiveFatigue: 4,
      actualRAI: 60,
      deviation: -15.2,
      isErrorPoint: true
    },
    {
      date: '2024-01-11',
      day: 'Thu',
      predictedRAI: 68.5,
      subjectiveFatigue: 6,
      actualRAI: 40,
      deviation: -28.5,
      isErrorPoint: true
    },
    {
      date: '2024-01-12',
      day: 'Fri',
      predictedRAI: 82.1,
      subjectiveFatigue: 3,
      actualRAI: 70,
      deviation: -12.1,
      isErrorPoint: false
    },
    {
      date: '2024-01-13',
      day: 'Sat',
      predictedRAI: 79.3,
      subjectiveFatigue: 2,
      actualRAI: 80,
      deviation: 0.7,
      isErrorPoint: false
    },
    {
      date: '2024-01-14',
      day: 'Sun',
      predictedRAI: 71.8,
      subjectiveFatigue: 5,
      actualRAI: 50,
      deviation: -21.8,
      isErrorPoint: true
    },
    {
      date: '2024-01-15',
      day: 'Mon',
      predictedRAI: 77.4,
      subjectiveFatigue: 4,
      actualRAI: 60,
      deviation: -17.4,
      isErrorPoint: false
    },
    {
      date: '2024-01-16',
      day: 'Tue',
      predictedRAI: 73.9,
      subjectiveFatigue: 3,
      actualRAI: 70,
      deviation: -3.9,
      isErrorPoint: false
    }
  ]);

  const errorPoints = historicalData.filter(point => point.isErrorPoint && Math.abs(point.deviation || 0) > 20);
  const averageDeviation = historicalData.reduce((sum, point) => sum + Math.abs(point.deviation || 0), 0) / historicalData.length;
  const accuracyRate = ((historicalData.length - errorPoints.length) / historicalData.length * 100);

  const handleRefitModel = async () => {
    if (!user?.id) return;
    
    setIsRefitting(true);
    try {
      // Simulate API call to refit model
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // Mock POST to /v1/rai/refit
      console.log('Refitting RAI model:', {
        subject_id: user.id,
        historical_data: historicalData,
        error_points: errorPoints.length
      });
      
      toast({
        title: "Model Refit Complete",
        description: `RAI model updated using ${historicalData.length} data points. Expected accuracy improvement: +15%`});
    } catch (error) {
      toast({
        title: "Refit Failed",
        description: "Failed to refit the model. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsRefitting(false);
    }
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-background border rounded-lg p-3 shadow-lg">
          <p className="font-medium">{`${data.day}, ${data.date}`}</p>
          <p className="text-primary">{`Predicted RAI: ${data.predictedRAI}`}</p>
          {data.actualRAI && (
            <p className="text-secondary">{`Actual RAI: ${data.actualRAI}`}</p>
          )}
          {data.subjectiveFatigue && (
            <p className="text-muted-foreground">{`Fatigue Level: ${data.subjectiveFatigue}/10`}</p>
          )}
          {data.deviation && (
            <p className={`${data.deviation > 0 ? 'text-green-600' : 'text-red-600'}`}>
              {`Deviation: ${data.deviation > 0 ? '+' : ''}${data.deviation.toFixed(1)}`}
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center space-y-1">
              <div className="text-2xl font-bold">{historicalData.length}</div>
              <div className="text-xs text-muted-foreground">Data Points</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center space-y-1">
              <div className="text-2xl font-bold text-red-600">{errorPoints.length}</div>
              <div className="text-xs text-muted-foreground">Error Points</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center space-y-1">
              <div className="text-2xl font-bold">{averageDeviation.toFixed(1)}</div>
              <div className="text-xs text-muted-foreground">Avg Deviation</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center space-y-1">
              <div className="text-2xl font-bold text-green-600">{accuracyRate.toFixed(0)}%</div>
              <div className="text-xs text-muted-foreground">Accuracy</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Timeline Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              RAI vs Pilot Feedback Timeline
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={errorPoints.length > 2 ? "destructive" : "secondary"}>
                {errorPoints.length} Error Points
              </Badge>
            </div>
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Compare predicted RAI with actual pilot feedback over the last 7 days
          </p>
        </CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={historicalData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="day" 
                  tick={{ fontSize: 12 }}
                />
                <YAxis 
                  domain={[0, 100]}
                  tick={{ fontSize: 12 }}
                />
                <Tooltip content={<CustomTooltip />} />
                
                {/* Error band reference lines */}
                <ReferenceLine y={80} stroke="#ef4444" strokeDasharray="2 2" opacity={0.3} />
                <ReferenceLine y={20} stroke="#ef4444" strokeDasharray="2 2" opacity={0.3} />
                
                {/* Predicted RAI line */}
                <Line 
                  type="monotone" 
                  dataKey="predictedRAI" 
                  stroke="hsl(var(--primary))" 
                  strokeWidth={2}
                  name="Predicted RAI"
                  dot={{ fill: 'hsl(var(--primary))', strokeWidth: 2, r: 4 }}
                />
                
                {/* Actual RAI line */}
                <Line 
                  type="monotone" 
                  dataKey="actualRAI" 
                  stroke="hsl(var(--secondary))" 
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  name="Actual RAI"
                  dot={{ fill: 'hsl(var(--secondary))', strokeWidth: 2, r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Error Analysis */}
      <Card className="border-red-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-red-500" />
            Error Band Analysis
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Points where predicted RAI deviated {'>'}20 points from reported fatigue
          </p>
        </CardHeader>
        <CardContent>
          {errorPoints.length > 0 ? (
            <div className="space-y-3">
              {errorPoints.map((point, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-200">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="h-4 w-4 text-red-500" />
                    <div>
                      <div className="font-medium">{point.day}, {point.date}</div>
                      <div className="text-sm text-muted-foreground">
                        Predicted: {point.predictedRAI} | Actual: {point.actualRAI}
                      </div>
                    </div>
                  </div>
                  <Badge variant="destructive">
                    {point.deviation && point.deviation > 0 ? '+' : ''}{point.deviation?.toFixed(1)}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <TrendingUp className="h-12 w-12 mx-auto mb-4 text-green-500" />
              <p>No significant prediction errors detected</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Refit Model Button */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium">Model Retraining</h3>
              <p className="text-sm text-muted-foreground">
                Use historical feedback to improve RAI prediction accuracy
              </p>
            </div>
            <Button 
              onClick={handleRefitModel}
              disabled={isRefitting}
              className="flex items-center gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${isRefitting ? 'animate-spin' : ''}`} />
              {isRefitting ? 'Refitting Model...' : 'Refit Model'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default HistoricalRAIReview;