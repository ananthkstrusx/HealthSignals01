
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Brain, Activity, TrendingUp, BarChart3 } from 'lucide-react';
import { EcgAnalysis } from '@/services/aiEcgService';

interface PyTorchEcgResultsProps {
  analysis: EcgAnalysis;
}

const PyTorchEcgResults: React.FC<PyTorchEcgResultsProps> = ({ analysis }) => {
  if (!analysis.pytorch_enhanced) {
    return null;
  }

  const renderFeatureImportance = () => {
    if (!analysis.feature_importance) return null;
    
    const features = Object.entries(analysis.feature_importance)
      .sort(([,a], [,b]) => (b as number) - (a as number))
      .slice(0, 5);

    return (
      <div className="space-y-4">
        <h4 className="font-medium text-gray-900">Top Contributing Features</h4>
        {features.map(([feature, importance]) => (
          <div key={feature} className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="capitalize">{feature.replace(/_/g, ' ')}</span>
              <span className="font-medium">{((importance as number) * 100).toFixed(1)}%</span>
            </div>
            <Progress value={(importance as number) * 100} className="h-2" />
          </div>
        ))}
      </div>
    );
  };

  const renderNeuralCorrelates = () => {
    if (!analysis.neural_correlates) return null;

    return (
      <div className="space-y-4">
        <h4 className="font-medium text-gray-900">Neural Network Analysis</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Object.entries(analysis.neural_correlates).map(([key, value]) => (
            <div key={key} className="bg-blue-50 p-3 rounded-lg">
              <div className="text-sm font-medium text-blue-900 capitalize">
                {key.replace(/_/g, ' ')}
              </div>
              <div className="text-lg font-bold text-blue-600">
                {typeof value === 'number' ? value.toFixed(2) : String(value)}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderAdvancedMetrics = () => {
    if (!analysis.advanced_cardiac_metrics) return null;

    const metrics = analysis.advanced_cardiac_metrics;

    return (
      <div className="space-y-6">
        <h4 className="font-medium text-gray-900">Advanced Cardiac Metrics</h4>
        
        {/* HRV Analysis */}
        {metrics.heart_rate_variability && (
          <div className="bg-green-50 p-4 rounded-lg">
            <h5 className="font-medium text-green-900 mb-3">Heart Rate Variability</h5>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Object.entries(metrics.heart_rate_variability).map(([metric, value]) => (
                <div key={metric} className="text-center">
                  <div className="text-sm text-green-700 capitalize">
                    {metric.replace(/_/g, ' ')}
                  </div>
                  <div className="text-lg font-bold text-green-600">
                    {typeof value === 'number' ? value.toFixed(1) : String(value)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ST Segment Analysis */}
        {metrics.st_segment_analysis && (
          <div className="bg-orange-50 p-4 rounded-lg">
            <h5 className="font-medium text-orange-900 mb-3">ST Segment Analysis</h5>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Object.entries(metrics.st_segment_analysis).map(([metric, value]) => (
                <div key={metric} className="text-center">
                  <div className="text-sm text-orange-700 capitalize">
                    {metric.replace(/_/g, ' ')}
                  </div>
                  <div className="text-lg font-bold text-orange-600">
                    {typeof value === 'number' ? value.toFixed(2) : String(value)}
                    {metric.includes('probability') && '%'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderSignalProcessing = () => {
    if (!analysis.signal_processing_results) return null;

    const signalData = analysis.signal_processing_results;

    return (
      <div className="space-y-4">
        <h4 className="font-medium text-gray-900">Signal Processing Results</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Object.entries(signalData).map(([key, value]) => (
            <div key={key} className="bg-purple-50 p-3 rounded-lg">
              <div className="text-sm font-medium text-purple-900 capitalize">
                {key.replace(/_/g, ' ')}
              </div>
              <div className="text-lg font-bold text-purple-600">
                {typeof value === 'number' ? value.toFixed(2) : String(value)}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="h-5 w-5 text-purple-600" />
          PyTorch-Enhanced ECG Analysis
          <Badge variant="outline" className="bg-purple-50 text-purple-700">
            {analysis.ml_model_version || 'PyTorch v4.1'}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="features" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="features" className="flex items-center gap-1">
              <BarChart3 className="h-4 w-4" />
              Features
            </TabsTrigger>
            <TabsTrigger value="neural" className="flex items-center gap-1">
              <Brain className="h-4 w-4" />
              Neural
            </TabsTrigger>
            <TabsTrigger value="metrics" className="flex items-center gap-1">
              <Activity className="h-4 w-4" />
              Metrics
            </TabsTrigger>
            <TabsTrigger value="signal" className="flex items-center gap-1">
              <TrendingUp className="h-4 w-4" />
              Signal
            </TabsTrigger>
          </TabsList>

          <TabsContent value="features" className="mt-6">
            {renderFeatureImportance()}
          </TabsContent>

          <TabsContent value="neural" className="mt-6">
            {renderNeuralCorrelates()}
          </TabsContent>

          <TabsContent value="metrics" className="mt-6">
            {renderAdvancedMetrics()}
          </TabsContent>

          <TabsContent value="signal" className="mt-6">
            {renderSignalProcessing()}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

export default PyTorchEcgResults;
