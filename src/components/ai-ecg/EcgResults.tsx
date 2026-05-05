
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Heart, Activity, Clock, TrendingUp, AlertTriangle, CheckCircle, Calendar } from 'lucide-react';
import { EcgAnalysis } from '@/services/aiEcgService';
import { EcgGraph } from './EcgGraph';

interface EcgResultsProps {
  analysis: EcgAnalysis;
}

const EcgResults: React.FC<EcgResultsProps> = ({ analysis }) => {
  const getSeverityColor = (heartRate?: number) => {
    if (!heartRate) return 'text-gray-600';
    if (heartRate < 60) return 'text-blue-600';
    if (heartRate > 100) return 'text-red-600';
    return 'text-green-600';
  };

  const getSeverityIcon = (heartRate?: number) => {
    if (!heartRate) return <Activity className="h-5 w-5 text-gray-600" />;
    if (heartRate < 60 || heartRate > 100) return <AlertTriangle className="h-5 w-5" />;
    return <CheckCircle className="h-5 w-5 text-green-600" />;
  };

  const getRhythmSeverity = (rhythm?: string) => {
    if (!rhythm) return 'secondary';
    const normalRhythms = ['Normal Sinus Rhythm', 'Normal'];
    if (normalRhythms.some(normal => rhythm.includes(normal))) return 'secondary';
    const highRiskRhythms = ['Ventricular', 'Atrial Fibrillation', 'Heart Block'];
    if (highRiskRhythms.some(risk => rhythm.includes(risk))) return 'destructive';
    return 'default';
  };

  const formatDateTime = (dateString?: string) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return null;
    
    return {
      date: date.toLocaleDateString(),
      time: date.toLocaleTimeString(),
      full: date.toLocaleString()
    };
  };

  const analysisDateTime = formatDateTime(analysis.created_at);

  return (
    <div className="space-y-6">
      {/* Analysis Header with Timestamp */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Heart className="h-6 w-6 text-red-600" />
              ECG Analysis Results
            </div>
            <div className="flex gap-2">
              <Badge variant="outline">{analysis.ecg_type}</Badge>
              <Badge variant="outline">{analysis.ai_model}</Badge>
              {analysis.pytorch_enhanced && (
                <Badge variant="outline" className="bg-purple-50 text-purple-700">
                  PyTorch Enhanced
                </Badge>
              )}
            </div>
          </CardTitle>
          
          {/* Timestamp Information */}
          <div className="flex items-center gap-4 mt-4 p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-gray-600" />
              <span className="text-sm font-medium text-gray-700">Analysis Date & Time:</span>
            </div>
            <div className="text-sm text-gray-600">
              <span className="font-medium">{analysisDateTime?.date || 'N/A'}</span>
              {' at '}
              <span className="font-medium">{analysisDateTime?.time || 'N/A'}</span>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Heart Rate</p>
                <p className={`text-2xl font-bold ${getSeverityColor(analysis.heart_rate)}`}>
                  {analysis.heart_rate ? `${analysis.heart_rate} bpm` : 'N/A'}
                </p>
              </div>
              {getSeverityIcon(analysis.heart_rate)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">QRS Duration</p>
                <p className="text-2xl font-bold text-blue-600">
                  {analysis.qrs_duration ? `${analysis.qrs_duration} ms` : 'N/A'}
                </p>
              </div>
              <Clock className="h-5 w-5 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">QT Interval</p>
                <p className="text-2xl font-bold text-purple-600">
                  {analysis.qt_interval ? `${analysis.qt_interval} ms` : 'N/A'}
                </p>
              </div>
              <TrendingUp className="h-5 w-5 text-purple-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Confidence</p>
                <p className="text-2xl font-bold text-green-600">
                  {analysis.confidence_score ? `${analysis.confidence_score.toFixed(1)}%` : 'N/A'}
                </p>
              </div>
              <CheckCircle className="h-5 w-5 text-green-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Rhythm Classification */}
      {analysis.rhythm_classification && (
        <Card>
          <CardHeader>
            <CardTitle>Rhythm Classification</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge variant={getRhythmSeverity(analysis.rhythm_classification)} className="text-lg px-4 py-2">
              {analysis.rhythm_classification}
            </Badge>
          </CardContent>
        </Card>
      )}

      {/* ECG Waveform */}
      {analysis.ecg_data && (
        <Card>
          <CardHeader>
            <CardTitle>ECG Waveform</CardTitle>
          </CardHeader>
          <CardContent>
            <EcgGraph data={analysis.ecg_data} type={analysis.ecg_type} />
          </CardContent>
        </Card>
      )}

      {/* Detailed Analysis */}
      {analysis.detailed_analysis && (
        <Card>
          <CardHeader>
            <CardTitle>Detailed Analysis</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-700 leading-relaxed">{analysis.detailed_analysis}</p>
          </CardContent>
        </Card>
      )}

      {/* Recommendations */}
      {analysis.recommendations && analysis.recommendations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recommendations</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {analysis.recommendations.map((recommendation, index) => (
                <li key={index} className="flex items-start gap-2">
                  <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700">{recommendation}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Anomalies */}
      {analysis.anomalies && Object.keys(analysis.anomalies).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Detected Anomalies</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(analysis.anomalies).map(([anomaly, detected]) => (
                <Alert key={anomaly} variant={detected ? "destructive" : "default"}>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <span className="font-medium capitalize">
                      {anomaly.replace(/_/g, ' ')}:
                    </span>{' '}
                    {typeof detected === 'boolean' 
                      ? (detected ? 'Detected' : 'Not detected')
                      : String(detected)
                    }
                  </AlertDescription>
                </Alert>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Analysis Metadata */}
      <Card>
        <CardHeader>
          <CardTitle>Analysis Information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="font-medium text-gray-700">Analysis ID</p>
              <p className="text-gray-600 font-mono text-xs">{analysis.id}</p>
            </div>
            <div>
              <p className="font-medium text-gray-700">Model Version</p>
              <p className="text-gray-600">{analysis.ml_model_version || analysis.ai_model}</p>
            </div>
            <div>
              <p className="font-medium text-gray-700">Created</p>
              <p className="text-gray-600">{analysisDateTime?.full || 'N/A'}</p>
            </div>
            {analysis.updated_at && analysis.updated_at !== analysis.created_at && (
              <div>
                <p className="font-medium text-gray-700">Last Updated</p>
                <p className="text-gray-600">{formatDateTime(analysis.updated_at)?.full || 'N/A'}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default EcgResults;
