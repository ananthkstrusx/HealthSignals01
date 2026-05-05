
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { Heart, Activity, Upload } from 'lucide-react';

interface ECGAnalysis {
  id: string;
  ecg_type: string;
  heart_rate: number;
  rhythm_classification: string;
  confidence_score: number;
  created_at: string;
  ai_model: string;
  pytorch_enhanced: boolean;
  pr_interval: number;
  qrs_duration: number;
  qt_interval: number;
  anomalies: Record<string, any>;
}

const RealDataECGPanel: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [analyses, setAnalyses] = useState<ECGAnalysis[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      fetchRealECGData();
    }
  }, [user?.id]);

  const fetchRealECGData = async () => {
    if (!user?.id) return;

    try {
      const { data, error } = await supabase
        .from('ai_ecg_analyses')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;

      // Cast the data to match our interface
      const typedAnalyses: ECGAnalysis[] = (data || []).map(analysis => ({
        id: analysis.id,
        ecg_type: analysis.ecg_type,
        heart_rate: analysis.heart_rate || 0,
        rhythm_classification: analysis.rhythm_classification || '',
        confidence_score: analysis.confidence_score || 0,
        created_at: analysis.created_at,
        ai_model: analysis.ai_model,
        pytorch_enhanced: analysis.pytorch_enhanced || false,
        pr_interval: analysis.pr_interval || 0,
        qrs_duration: analysis.qrs_duration || 0,
        qt_interval: analysis.qt_interval || 0,
        anomalies: (analysis.anomalies as Record<string, any>) || {}
      }));

      setAnalyses(typedAnalyses);
    } catch (error) {
      console.error('Error fetching ECG data:', error);
      toast({
        title: "Error",
        description: "Failed to load ECG analysis data",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="h-5 w-5" />
            AI ECG - Real Data
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (analyses.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="h-5 w-5" />
            AI ECG - Real Data
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Real Data Available</h3>
            <p className="text-gray-600 mb-4">
              No ECG analyses have been performed yet. Upload ECG data to generate real analyses.
            </p>
            <Button onClick={() => navigate('/ai/ecg')}>
              <Upload className="h-4 w-4 mr-2" />
              Upload ECG Data
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Heart className="h-5 w-5" />
              AI ECG - Real Data Only
            </div>
            <Badge variant="default" className="bg-green-100 text-green-800">
              {analyses.length} Real Analyses
            </Badge>
          </CardTitle>
        </CardHeader>
      </Card>

      <div className="grid gap-4">
        {analyses.map((analysis) => (
          <Card key={analysis.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Heart className="h-4 w-4 text-red-500" />
                  <span className="font-medium">
                    {analysis.ecg_type} ECG
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {analysis.pytorch_enhanced && (
                    <Badge variant="default" className="bg-purple-100 text-purple-800">
                      PyTorch Enhanced
                    </Badge>
                  )}
                  <Badge variant="outline">{analysis.ai_model}</Badge>
                  <Badge variant="secondary">
                    {analysis.confidence_score?.toFixed(1)}% Confidence
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-red-50 rounded-lg p-3">
                    <div className="text-sm font-medium text-red-700">Heart Rate</div>
                    <div className="text-xl font-bold text-red-800">
                      {analysis.heart_rate} BPM
                    </div>
                  </div>
                  <div className="bg-blue-50 rounded-lg p-3">
                    <div className="text-sm font-medium text-blue-700">Rhythm</div>
                    <div className="text-sm font-semibold text-blue-800">
                      {analysis.rhythm_classification || 'Normal'}
                    </div>
                  </div>
                  <div className="bg-green-50 rounded-lg p-3">
                    <div className="text-sm font-medium text-green-700">PR Interval</div>
                    <div className="text-sm font-semibold text-green-800">
                      {analysis.pr_interval || 'N/A'} ms
                    </div>
                  </div>
                  <div className="bg-yellow-50 rounded-lg p-3">
                    <div className="text-sm font-medium text-yellow-700">QRS Duration</div>
                    <div className="text-sm font-semibold text-yellow-800">
                      {analysis.qrs_duration || 'N/A'} ms
                    </div>
                  </div>
                </div>
                
                {analysis.anomalies && Object.keys(analysis.anomalies).length > 0 && (
                  <div className="bg-orange-50 rounded-lg p-4">
                    <h4 className="font-medium text-orange-900 mb-2">Detected Anomalies</h4>
                    <div className="text-sm text-orange-800">
                      {JSON.stringify(analysis.anomalies, null, 2)}
                    </div>
                  </div>
                )}
                
                <div className="text-xs text-gray-500">
                  Analyzed on {new Date(analysis.created_at).toLocaleDateString()}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default RealDataECGPanel;
