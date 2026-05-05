import React from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { History, Download, Eye, Calendar, Heart, AlertTriangle, Clock } from 'lucide-react';
import { useAiEcg } from '@/hooks/useAiEcg';
import { EcgAnalysis } from '@/services/aiEcgService';
import { formatDistanceToNow } from 'date-fns';

// ECG Analysis Results History Component
export const ECGAnalysisResults: React.FC = () => {
  const { analyses, loading, error } = useAiEcg();

  if (loading) {
    return (
      <div className="space-y-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-center">
              <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full"></div>
              <span className="ml-2 text-muted-foreground">Loading analysis results...</span>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center text-destructive">
              <AlertTriangle className="h-5 w-5 mr-2" />
              <span>Error loading analysis results: {error}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Analysis Results History
          </CardTitle>
          <CardDescription>
            View and manage your ECG analysis results from image uploads and live feeds
          </CardDescription>
        </CardHeader>
        <CardContent>
          {analyses.length === 0 ? (
            <div className="text-center py-8">
              <Heart className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
              <h3 className="text-lg font-medium text-muted-foreground mb-2">No Analysis Results</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Upload an ECG image or connect to a live feed to see analysis results here
              </p>
            </div>
          ) : (
            <ScrollArea className="h-[400px]">
              <div className="space-y-3">
                {analyses.map((analysis) => (
                  <AnalysisResultCard key={analysis.id} analysis={analysis} />
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

// Individual Analysis Result Card
interface AnalysisResultCardProps {
  analysis: EcgAnalysis;
}

const AnalysisResultCard: React.FC<AnalysisResultCardProps> = ({ analysis }) => {
  const getRhythmVariant = (rhythm?: string): "default" | "secondary" | "destructive" => {
    if (!rhythm) return "default";
    const abnormal = ['afib', 'vtach', 'vfib', 'bradycardia', 'tachycardia'];
    return abnormal.some(a => rhythm.toLowerCase().includes(a)) ? "destructive" : "secondary";
  };

  const getConfidenceColor = (confidence?: number): string => {
    if (!confidence) return "text-muted-foreground";
    if (confidence >= 90) return "text-green-600";
    if (confidence >= 70) return "text-yellow-600";
    return "text-red-600";
  };

  return (
    <Card className="border-l-4 border-l-primary/20 hover:border-l-primary/40 transition-colors">
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              {analysis.ecg_type || 'Unknown'}
            </Badge>
            <Badge variant={getRhythmVariant(analysis.rhythm_classification)}>
              {analysis.rhythm_classification || 'Unknown'}
            </Badge>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Clock className="h-3 w-3" />
            {analysis.created_at ? formatDistanceToNow(new Date(analysis.created_at), { addSuffix: true }) : 'Unknown time'}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
          <div className="text-center">
            <div className="text-lg font-semibold text-foreground">
              {analysis.heart_rate ? `${analysis.heart_rate}` : '--'}
            </div>
            <div className="text-xs text-muted-foreground">Heart Rate (bpm)</div>
          </div>
          <div className="text-center">
            <div className={`text-lg font-semibold ${getConfidenceColor(analysis.confidence_score)}`}>
              {analysis.confidence_score ? `${Math.round(analysis.confidence_score)}%` : '--'}
            </div>
            <div className="text-xs text-muted-foreground">Confidence</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-foreground">
              {analysis.qt_interval ? `${analysis.qt_interval}` : '--'}
            </div>
            <div className="text-xs text-muted-foreground">QT Interval (ms)</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-semibold text-foreground">
              {analysis.qrs_duration ? `${analysis.qrs_duration}` : '--'}
            </div>
            <div className="text-xs text-muted-foreground">QRS Duration (ms)</div>
          </div>
        </div>

        {analysis.ai_model && (
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-muted-foreground">AI Model:</span>
            <Badge variant="outline" className="text-xs">
              {analysis.ai_model}
            </Badge>
          </div>
        )}

        <div className="flex gap-2">
          <Button size="sm" variant="outline" className="flex-1">
            <Eye className="h-3 w-3 mr-1" />
            View Details
          </Button>
          <Button size="sm" variant="outline" className="flex-1">
            <Download className="h-3 w-3 mr-1" />
            Export
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

// Live Feed Results Component
export const ECGLiveFeedResults: React.FC = () => {
  const { analyses, loading } = useAiEcg();
  
  const liveFeedAnalyses = analyses.filter(analysis => 
    analysis.ai_model?.includes('Live') ||
    analysis.ai_model?.includes('live') ||
    (analysis.created_at && new Date(analysis.created_at) > new Date(Date.now() - 24 * 60 * 60 * 1000)) // Last 24 hours
  );

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="h-5 w-5" />
            Live Feed Analysis Results
          </CardTitle>
          <CardDescription>
            Real-time ECG analysis results from connected devices and live monitoring
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full"></div>
              <span className="ml-2 text-muted-foreground">Loading live feed results...</span>
            </div>
          ) : liveFeedAnalyses.length === 0 ? (
            <div className="text-center py-8">
              <Heart className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
              <h3 className="text-lg font-medium text-muted-foreground mb-2">No Live Feed Results</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Connect to a live ECG feed to see real-time analysis results
              </p>
              <Button variant="outline">
                <Heart className="h-4 w-4 mr-2" />
                Start Live Monitoring
              </Button>
            </div>
          ) : (
            <ScrollArea className="h-[400px]">
              <div className="space-y-3">
                {liveFeedAnalyses.map((analysis) => (
                  <AnalysisResultCard key={analysis.id} analysis={analysis} />
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

// Image Analysis Results Component  
export const ECGImageAnalysisResults: React.FC = () => {
  const { analyses, loading } = useAiEcg();
  
  const imageAnalyses = analyses.filter(analysis => 
    analysis.ecg_type === '12-lead' ||
    analysis.ecg_type === '1-lead' ||
    analysis.ai_model?.includes('Image') ||
    analysis.ai_model?.includes('image')
  );

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5" />
            Image Analysis Results
          </CardTitle>
          <CardDescription>
            ECG analysis results from uploaded images and documents
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full"></div>
              <span className="ml-2 text-muted-foreground">Loading image analysis results...</span>
            </div>
          ) : imageAnalyses.length === 0 ? (
            <div className="text-center py-8">
              <Eye className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
              <h3 className="text-lg font-medium text-muted-foreground mb-2">No Image Analysis Results</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Upload ECG images to see analysis results here
              </p>
              <Button variant="outline">
                <Calendar className="h-4 w-4 mr-2" />
                Upload ECG Image
              </Button>
            </div>
          ) : (
            <ScrollArea className="h-[400px]">
              <div className="space-y-3">
                {imageAnalyses.map((analysis) => (
                  <AnalysisResultCard key={analysis.id} analysis={analysis} />
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  );
};