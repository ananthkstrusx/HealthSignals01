import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Brain, Heart, Activity, Clock, Calendar } from 'lucide-react';
import { EcgAnalysis } from '@/services/aiEcgService';

interface EcgHistoryCardProps {
  analysis: EcgAnalysis;
  onClick: (analysis: EcgAnalysis) => void;
}

export const EcgHistoryCard: React.FC<EcgHistoryCardProps> = ({ analysis, onClick }) => {
  const formatDate = (dateString?: string) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return null;
    
    return {
      date: date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      }),
      time: date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit'
      }),
      relative: getRelativeTime(date)
    };
  };

  const getRelativeTime = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffHours < 1) {
      const diffMinutes = Math.floor(diffMs / (1000 * 60));
      return `${diffMinutes} min ago`;
    } else if (diffHours < 24) {
      return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    } else if (diffDays < 7) {
      return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  const getRhythmSeverity = (rhythm?: string) => {
    if (!rhythm) return 'secondary';
    const normalRhythms = ['Normal Sinus Rhythm', 'Normal'];
    if (normalRhythms.some(normal => rhythm.includes(normal))) return 'secondary';
    const highRiskRhythms = ['Ventricular', 'Atrial Fibrillation', 'Heart Block'];
    if (highRiskRhythms.some(risk => rhythm.includes(risk))) return 'destructive';
    return 'default';
  };

  const analysisDate = formatDate(analysis.created_at);

  return (
    <Card 
      className="cursor-pointer hover:shadow-md transition-shadow"
      onClick={() => onClick(analysis)}
    >
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between text-lg">
          <div className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-red-600" />
            ECG Analysis
          </div>
          <div className="flex gap-2">
            <Badge variant="outline" className="text-xs">
              {analysis.ecg_type}
            </Badge>
            {analysis.pytorch_enhanced && (
              <Badge variant="outline" className="bg-purple-50 text-purple-700 text-xs flex items-center gap-1">
                <Brain className="h-3 w-3" />
                PyTorch
              </Badge>
            )}
          </div>
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Date and Time Information */}
        <div className="bg-gray-50 p-3 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <Calendar className="h-4 w-4 text-gray-600" />
            <span className="text-sm font-medium text-gray-700">Analysis Date & Time</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
            <div>
              <span className="text-gray-600">Date: </span>
              <span className="font-medium">{analysisDate?.date || 'Unknown'}</span>
            </div>
            <div>
              <span className="text-gray-600">Time: </span>
              <span className="font-medium">{analysisDate?.time || 'Unknown'}</span>
            </div>
          </div>
          <div className="text-xs text-gray-500 mt-1">
            {analysisDate?.relative || 'Unknown'}
          </div>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-blue-600" />
            <div>
              <p className="text-xs text-muted-foreground">Heart Rate</p>
              <p className="font-medium">
                {analysis.heart_rate ? `${analysis.heart_rate} bpm` : 'N/A'}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-purple-600" />
            <div>
              <p className="text-xs text-muted-foreground">QRS Duration</p>
              <p className="font-medium">
                {analysis.qrs_duration ? `${analysis.qrs_duration} ms` : 'N/A'}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <div className="h-4 w-4 rounded-full bg-green-600" />
            <div>
              <p className="text-xs text-muted-foreground">Confidence</p>
              <p className="font-medium">
                {analysis.confidence_score ? `${analysis.confidence_score.toFixed(1)}%` : 'N/A'}
              </p>
            </div>
          </div>
          
          <div>
            <p className="text-xs text-muted-foreground">AI Model</p>
            <p className="font-medium text-xs truncate">
              {analysis.ai_model}
            </p>
          </div>
        </div>
        
        {analysis.rhythm_classification && (
          <div>
            <p className="text-xs text-muted-foreground mb-1">Rhythm</p>
            <Badge variant={getRhythmSeverity(analysis.rhythm_classification)} className="text-sm">
              {analysis.rhythm_classification}
            </Badge>
          </div>
        )}
        
        {analysis.pytorch_enhanced && (
          <div className="bg-purple-50 p-3 rounded-lg">
            <p className="text-xs font-medium text-purple-900 mb-1">PyTorch Enhanced Features</p>
            <div className="flex flex-wrap gap-1">
              {analysis.feature_importance && (
                <Badge variant="outline" className="text-xs bg-white">Feature Analysis</Badge>
              )}
              {analysis.neural_correlates && (
                <Badge variant="outline" className="text-xs bg-white">Neural Correlates</Badge>
              )}
              {analysis.advanced_cardiac_metrics && (
                <Badge variant="outline" className="text-xs bg-white">Advanced Metrics</Badge>
              )}
              {analysis.signal_processing_results && (
                <Badge variant="outline" className="text-xs bg-white">Signal Processing</Badge>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
