
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { User, Camera, Upload } from 'lucide-react';

interface DermatologyAnalysis {
  id: string;
  image_url: string;
  body_location: string;
  skin_condition: string;
  confidence_score: number;
  created_at: string;
  ai_model: string;
  pytorch_enhanced: boolean;
  ai_diagnoses: Record<string, any>;
}

interface RealDataDermatologyPanelProps {
  onAnalysisComplete?: (analysis: any) => void;
}

const RealDataDermatologyPanel: React.FC<RealDataDermatologyPanelProps> = ({ onAnalysisComplete }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [analyses, setAnalyses] = useState<DermatologyAnalysis[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      fetchRealDermatologyData();
    }
  }, [user?.id]);

  const fetchRealDermatologyData = async () => {
    if (!user?.id) return;

    try {
      const { data, error } = await supabase
        .from('ai_dermatology_analyses')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;

      // Cast the data to match our interface
      const typedAnalyses: DermatologyAnalysis[] = (data || []).map(analysis => ({
        id: analysis.id,
        image_url: analysis.image_url,
        body_location: analysis.body_location,
        skin_condition: analysis.skin_condition || '',
        confidence_score: analysis.confidence_score || 0,
        created_at: analysis.created_at,
        ai_model: analysis.ai_model,
        pytorch_enhanced: analysis.pytorch_enhanced || false,
        ai_diagnoses: (analysis.ai_diagnoses as Record<string, any>) || {}
      }));

      setAnalyses(typedAnalyses);

      // If we have analyses and onAnalysisComplete callback, update with the latest one
      if (typedAnalyses.length > 0 && onAnalysisComplete) {
        console.log('RealDataDermatologyPanel - Calling onAnalysisComplete with latest:', typedAnalyses[0]);
        onAnalysisComplete(typedAnalyses[0]);
      }
    } catch (error) {
      console.error('Error fetching dermatology data:', error);
      toast({
        title: "Error",
        description: "Failed to load dermatology analysis data",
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
            <User className="h-5 w-5" />
            AI Dermatology - Real Data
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
            <User className="h-5 w-5" />
            AI Dermatology - Real Data
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Camera className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Real Data Available</h3>
            <p className="text-gray-600 mb-4">
              No skin analyses have been performed yet. Upload skin images to generate real data.
            </p>
            <Button onClick={() => navigate('/ai/dermatology')}>
              <Upload className="h-4 w-4 mr-2" />
              Upload Skin Images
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
              <User className="h-5 w-5" />
              AI Dermatology - Real Data Only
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
                  <Camera className="h-4 w-4 text-purple-500" />
                  <span className="font-medium">
                    {analysis.body_location}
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
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="font-medium text-gray-900 mb-2">Condition Analysis</h4>
                  <p className="text-gray-700">{analysis.skin_condition || 'No specific condition identified'}</p>
                </div>
                
                {analysis.ai_diagnoses && (
                  <div className="bg-blue-50 rounded-lg p-4">
                    <h4 className="font-medium text-blue-900 mb-2">AI Diagnoses</h4>
                    <div className="space-y-2">
                      {analysis.ai_diagnoses.primary_diagnosis && (
                        <div>
                          <span className="text-sm font-medium text-blue-700">Primary: </span>
                          <span className="text-sm text-blue-800">{analysis.ai_diagnoses.primary_diagnosis}</span>
                        </div>
                      )}
                      {analysis.ai_diagnoses.malignancy_probability && (
                        <div>
                          <span className="text-sm font-medium text-red-700">Malignancy Risk: </span>
                          <span className="text-sm text-red-800">{analysis.ai_diagnoses.malignancy_probability.toFixed(1)}%</span>
                        </div>
                      )}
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

export default RealDataDermatologyPanel;
