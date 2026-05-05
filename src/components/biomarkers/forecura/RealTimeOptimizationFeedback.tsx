
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Activity, Zap, Target, Clock, CheckCircle, AlertTriangle, Cpu, Gauge, Workflow } from 'lucide-react';

interface SignalQualityMetrics {
  snr: number;
  motionScore: number;
  illuminationStability: number;
  overallQuality: number;
  grade: 'excellent' | 'good' | 'fair' | 'poor';
}

interface OptimizationMetrics {
  roiLockTimeMs: number;
  dynamicSamplingEnabled: boolean;
  earlyTerminationTriggered: boolean;
  actualScanDurationMs: number;
  signalAcquisitionTimeMs: number;
  modelInferenceTimeMs: number;
  confidenceThresholdMet: boolean;
  ensembleAgreementScore: number;
  adaptiveFrameSamplingActive: boolean;
  parallelChannelExtractionEnabled: boolean;
  quantizedInferenceActive: boolean;
  asynchronousPipelineActive: boolean;
}

interface RealTimeOptimizationFeedbackProps {
  signalQuality: SignalQualityMetrics;
  optimizationMetrics: OptimizationMetrics;
  isROILocked: boolean;
  canTerminateEarly: boolean;
  scanDuration: number;
}

const RealTimeOptimizationFeedback: React.FC<RealTimeOptimizationFeedbackProps> = ({
  signalQuality,
  optimizationMetrics,
  isROILocked,
  canTerminateEarly,
  scanDuration
}) => {
  const getQualityColor = (grade: string) => {
    switch (grade) {
      case 'excellent': return 'text-green-600 bg-green-50';
      case 'good': return 'text-blue-600 bg-blue-50';
      case 'fair': return 'text-yellow-600 bg-yellow-50';
      case 'poor': return 'text-red-600 bg-red-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getAccelerationFeatures = () => {
    const features = [
      { 
        name: 'Dynamic ROI Lock', 
        active: isROILocked, 
        time: optimizationMetrics.roiLockTimeMs,
        icon: Target,
        description: 'Early-frame stabilization'
      },
      { 
        name: 'Adaptive Sampling', 
        active: optimizationMetrics.adaptiveFrameSamplingActive,
        icon: Gauge,
        description: 'Quality-based frame rate'
      },
      { 
        name: 'Parallel Extraction', 
        active: optimizationMetrics.parallelChannelExtractionEnabled,
        icon: Workflow,
        description: 'RGBY channels in parallel'
      },
      { 
        name: 'Quantized Inference', 
        active: optimizationMetrics.quantizedInferenceActive,
        icon: Cpu,
        description: 'INT8 model optimization'
      },
      { 
        name: 'Async Pipeline', 
        active: optimizationMetrics.asynchronousPipelineActive,
        icon: Zap,
        description: 'Overlapped processing'
      },
      { 
        name: 'Smart Termination', 
        active: canTerminateEarly,
        icon: CheckCircle,
        description: 'Confidence-gated completion'
      }
    ];

    return features;
  };

  const calculateAccelerationScore = () => {
    const features = getAccelerationFeatures();
    const activeFeatures = features.filter(f => f.active).length;
    const totalFeatures = features.length;
    return Math.round((activeFeatures / totalFeatures) * 100);
  };

  return (
    <div className="space-y-4">
      {/* Signal Quality Indicator */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Activity className="h-4 w-4 text-blue-600" />
            Real-Time Signal Quality
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Overall Quality</span>
              <Badge className={getQualityColor(signalQuality.grade)}>
                {signalQuality.grade.toUpperCase()}
              </Badge>
            </div>
            
            <Progress value={signalQuality.overallQuality} className="h-2" />
            
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="text-center">
                <div className="font-medium text-gray-600">SNR</div>
                <div className="text-lg font-bold text-blue-600">
                  {signalQuality.snr.toFixed(1)}dB
                </div>
              </div>
              <div className="text-center">
                <div className="font-medium text-gray-600">Motion</div>
                <div className="text-lg font-bold text-green-600">
                  {signalQuality.motionScore.toFixed(0)}%
                </div>
              </div>
              <div className="text-center">
                <div className="font-medium text-gray-600">Light</div>
                <div className="text-lg font-bold text-purple-600">
                  {signalQuality.illuminationStability.toFixed(0)}%
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Acceleration Features */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Zap className="h-4 w-4 text-yellow-600" />
            Acceleration Features
            <Badge variant="outline" className="ml-auto">
              {calculateAccelerationScore()}% Active
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {getAccelerationFeatures().map((feature, index) => {
              const IconComponent = feature.icon;
              return (
                <div key={index} className="flex items-center justify-between py-1">
                  <div className="flex items-center gap-2">
                    {feature.active ? (
                      <IconComponent className="h-3 w-3 text-green-500" />
                    ) : (
                      <div className="h-3 w-3 rounded-full border border-gray-300" />
                    )}
                    <div>
                      <span className="text-xs font-medium">{feature.name}</span>
                      <div className="text-xs text-gray-500">{feature.description}</div>
                    </div>
                  </div>
                  {feature.time && (
                    <span className="text-xs text-gray-500">
                      {feature.time < 1000 ? `${feature.time}ms` : `${(feature.time/1000).toFixed(1)}s`}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Performance Metrics */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Target className="h-4 w-4 text-purple-600" />
            Performance Metrics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <div className="font-medium text-gray-600">Scan Duration</div>
              <div className="text-sm font-bold">
                {(scanDuration / 1000).toFixed(1)}s
              </div>
            </div>
            <div>
              <div className="font-medium text-gray-600">ROI Lock Time</div>
              <div className="text-sm font-bold text-green-600">
                {optimizationMetrics.roiLockTimeMs < 1000 ? 
                  `${optimizationMetrics.roiLockTimeMs}ms` : 
                  `${(optimizationMetrics.roiLockTimeMs/1000).toFixed(1)}s`}
              </div>
            </div>
            <div>
              <div className="font-medium text-gray-600">Signal Acquisition</div>
              <div className="text-sm font-bold text-blue-600">
                {optimizationMetrics.signalAcquisitionTimeMs.toFixed(0)}ms
              </div>
            </div>
            <div>
              <div className="font-medium text-gray-600">Model Inference</div>
              <div className="text-sm font-bold text-purple-600">
                {optimizationMetrics.modelInferenceTimeMs.toFixed(0)}ms
              </div>
            </div>
            <div>
              <div className="font-medium text-gray-600">Ensemble Agreement</div>
              <div className="text-sm font-bold">
                {(optimizationMetrics.ensembleAgreementScore * 100).toFixed(0)}%
              </div>
            </div>
            <div>
              <div className="font-medium text-gray-600">Acceleration Score</div>
              <div className="text-sm font-bold text-green-600">
                {calculateAccelerationScore()}%
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Early Termination Alert */}
      {canTerminateEarly && (
        <Card className="border-green-200 bg-green-50">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <span className="text-sm font-medium text-green-800">
                Ready for Early Termination
              </span>
            </div>
            <p className="text-xs text-green-700 mt-1">
              Biomarker stability and ensemble confidence thresholds met. Scan can complete early with high accuracy.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Quality Improvement Suggestions */}
      {signalQuality.grade === 'poor' && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-yellow-600" />
              <span className="text-sm font-medium text-yellow-800">
                Optimization Suggestions
              </span>
            </div>
            <div className="text-xs text-yellow-700 mt-1 space-y-1">
              {signalQuality.snr < 20 && <p>• Reduce noise: Stay still and steady for better ROI lock</p>}
              {signalQuality.motionScore < 70 && <p>• Minimize movement to enable adaptive sampling</p>}
              {signalQuality.illuminationStability < 70 && <p>• Ensure consistent lighting for parallel extraction</p>}
              {!isROILocked && <p>• Allow camera to stabilize for dynamic ROI locking</p>}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Live System Status */}
      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="pt-4">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-blue-600" />
            <span className="text-sm font-medium text-blue-800">
              System Acceleration Status
            </span>
          </div>
          <div className="text-xs text-blue-700 mt-1 space-y-1">
            <p>• Parallel processing: {optimizationMetrics.parallelChannelExtractionEnabled ? 'Active' : 'Inactive'}</p>
            <p>• Quantized inference: {optimizationMetrics.quantizedInferenceActive ? 'Running INT8' : 'Standard'}</p>
            <p>• Async pipeline: {optimizationMetrics.asynchronousPipelineActive ? 'Overlapped processing' : 'Sequential'}</p>
            <p>• Target completion: {canTerminateEarly ? 'Early (~40-60s)' : 'Standard (120s)'}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default RealTimeOptimizationFeedback;
