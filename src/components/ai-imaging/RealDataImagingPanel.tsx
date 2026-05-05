
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { Eye, FileImage, Upload } from 'lucide-react';

interface ImagingAnalysis {
  id: string;
  image_url: string;
  image_type: string;
  body_part: string;
  findings: string;
  confidence_score: number;
  created_at: string;
  ai_model: string;
  normal_probability: number;
}

const RealDataImagingPanel: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [analyses, setAnalyses] = useState<ImagingAnalysis[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      fetchRealImagingData();
    }
  }, [user?.id]);

  const fetchRealImagingData = async () => {
    if (!user?.id) return;

    try {
      const { data, error } = await supabase
        .from('ai_imaging_analyses')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;

      setAnalyses(data || []);
    } catch (error) {
      console.error('Error fetching imaging data:', error);
      toast({
        title: "Error",
        description: "Failed to load imaging analysis data",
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
            <Eye className="h-5 w-5" />
            AI Imaging - Real Data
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
            <Eye className="h-5 w-5" />
            AI Imaging - Real Data
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <FileImage className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Real Data Available</h3>
            <p className="text-gray-600 mb-4">
              No imaging analyses have been performed yet. Upload medical images to generate real data.
            </p>
            <Button onClick={() => navigate('/ai/imaging')}>
              <Upload className="h-4 w-4 mr-2" />
              Upload Medical Images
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
              <Eye className="h-5 w-5" />
              AI Imaging - Real Data Only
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
                  <FileImage className="h-4 w-4 text-blue-500" />
                  <span className="font-medium">
                    {analysis.image_type} - {analysis.body_part}
                  </span>
                </div>
                <div className="flex items-center gap-2">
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
                  <h4 className="font-medium text-gray-900 mb-2">Findings</h4>
                  <p className="text-gray-700">{analysis.findings || 'No specific findings reported'}</p>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-green-50 rounded-lg p-3">
                    <div className="text-sm font-medium text-green-700">Normal Probability</div>
                    <div className="text-xl font-bold text-green-800">
                      {analysis.normal_probability?.toFixed(1) || 'N/A'}%
                    </div>
                  </div>
                  <div className="bg-blue-50 rounded-lg p-3">
                    <div className="text-sm font-medium text-blue-700">Analysis Date</div>
                    <div className="text-sm font-semibold text-blue-800">
                      {new Date(analysis.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default RealDataImagingPanel;
