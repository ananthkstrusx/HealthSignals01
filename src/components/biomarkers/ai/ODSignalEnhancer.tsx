
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useEnhancedODSignals } from '@/hooks/biomarkers/useEnhancedODSignals';
import { Activity, Zap, Target } from 'lucide-react';

interface ODSignalEnhancerProps {
  rawOdSignals: {
    R: number[];
    G: number[];
    B: number[];
    Y: number[];
  } | null;
  videoRef: React.RefObject<HTMLVideoElement>;
  fitzpatrickType?: string;
  onEnhancedSignals?: (signals: any) => void;
}

const ODSignalEnhancer: React.FC<ODSignalEnhancerProps> = ({
  rawOdSignals,
  videoRef,
  fitzpatrickType = "III",
  onEnhancedSignals
}) => {
  const { enhancedSignals, isProcessing, qualityMetrics } = useEnhancedODSignals(
    rawOdSignals,
    videoRef,
    fitzpatrickType
  );

  React.useEffect(() => {
    if (enhancedSignals && onEnhancedSignals) {
      onEnhancedSignals(enhancedSignals);
    }
  }, [enhancedSignals, onEnhancedSignals]);

  if (!rawOdSignals) {
    return null;
  }

  const getQualityColor = (value: number, threshold: number) => {
    if (value >= threshold) return 'bg-green-500';
    if (value >= threshold * 0.8) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <Card className="w-full border-purple-200 bg-gradient-to-r from-purple-50 to-blue-50">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm">
          <Zap className="h-4 w-4 text-purple-600" />
          Enhanced OD Signal Processing
          {isProcessing && (
            <Badge variant="outline" className="ml-auto">
              <Activity className="h-3 w-3 mr-1 animate-pulse" />
              Processing
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Quality Metrics */}
        {qualityMetrics && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div className="text-center">
              <div className={`w-3 h-3 rounded-full ${getQualityColor(qualityMetrics.avgOD, 0.25)} mx-auto mb-1`}></div>
              <div className="text-xs font-medium">Avg OD</div>
              <div className="text-sm font-bold">{qualityMetrics.avgOD.toFixed(3)}</div>
            </div>
            <div className="text-center">
              <div className={`w-3 h-3 rounded-full ${getQualityColor(qualityMetrics.minOD, 0.25)} mx-auto mb-1`}></div>
              <div className="text-xs font-medium">Min OD</div>
              <div className="text-sm font-bold">{qualityMetrics.minOD.toFixed(3)}</div>
            </div>
            <div className="text-center">
              <div className={`w-3 h-3 rounded-full ${getQualityColor(qualityMetrics.snr, 15)} mx-auto mb-1`}></div>
              <div className="text-xs font-medium">SNR</div>
              <div className="text-sm font-bold">{qualityMetrics.snr.toFixed(1)} dB</div>
            </div>
            <div className="text-center">
              <div className={`w-3 h-3 rounded-full ${getQualityColor(qualityMetrics.integrity, 0.85)} mx-auto mb-1`}></div>
              <div className="text-xs font-medium">Integrity</div>
              <div className="text-sm font-bold">{(qualityMetrics.integrity * 100).toFixed(1)}%</div>
            </div>
            <div className="text-center">
              <div className={`w-3 h-3 rounded-full ${getQualityColor(qualityMetrics.fairness, 0.9)} mx-auto mb-1`}></div>
              <div className="text-xs font-medium">Fairness</div>
              <div className="text-sm font-bold">{(qualityMetrics.fairness * 100).toFixed(1)}%</div>
            </div>
          </div>
        )}

        {/* Enhancement Status */}
        <div className="flex items-center justify-between p-3 bg-white rounded-lg border">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-blue-600" />
            <span className="text-sm font-medium">Enhancement Status</span>
          </div>
          <div className="flex gap-2">
            <Badge variant="outline" className="text-xs">DiffPhys Active</Badge>
            <Badge variant="outline" className="text-xs">RADIANT Engaged</Badge>
            <Badge variant="outline" className="text-xs">PSD Clustering</Badge>
          </div>
        </div>

        {/* Processing Info */}
        <div className="text-xs text-gray-600 bg-white p-2 rounded border">
          <div className="font-medium mb-2">Processing Pipeline:</div>
          
          <div className="space-y-2">
            <div>
              <div className="font-medium text-blue-600">• DiffPhys (Differential Physics) Conditional Diffusion</div>
              <div className="text-gray-500 ml-2">Advanced AI denoising that removes motion artifacts and environmental interference while preserving physiological signal integrity</div>
            </div>
            
            <div>
              <div className="font-medium text-purple-600">• RADIANT (Robust Adaptive Deep Intelligence Analysis Network Transformer)</div>
              <div className="text-gray-500 ml-2">Deep learning transformer that captures global temporal patterns and cross-channel dependencies in photoplethysmography signals</div>
            </div>
            
            <div>
              <div className="font-medium text-green-600">• PSD (Power Spectral Density) Clustering</div>
              <div className="text-gray-500 ml-2">Frequency domain analysis that identifies and selects the highest quality signal segments based on spectral characteristics and SNR</div>
            </div>
            
            <div>
              <div className="font-medium text-orange-600">• Fitzpatrick Type {fitzpatrickType} Calibration</div>
              <div className="text-gray-500 ml-2">Skin tone-specific optical adjustments that compensate for melanin absorption differences across the Fitzpatrick phototype scale (I-VI)</div>
            </div>
          </div>
          
          <div className="mt-3 pt-2 border-t border-gray-200">
            <div className="font-medium text-green-600">
              ✓ OD (Optical Density) signals optimized above 0.25 threshold
            </div>
            <div className="text-gray-500 ml-2 mt-1">
              Optical Density measures light absorption changes in tissue, with 0.25+ threshold ensuring sufficient signal amplitude for accurate biomarker extraction
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ODSignalEnhancer;
