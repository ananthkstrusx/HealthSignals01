
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Palette, Camera, Zap, Settings } from 'lucide-react';

interface FitzpatrickNormalizerProps {
  onNormalizationComplete?: (result: any) => void;
}

const FitzpatrickAwareNormalizer: React.FC<FitzpatrickNormalizerProps> = ({ 
  onNormalizationComplete 
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [detectedTone, setDetectedTone] = useState<string | null>(null);
  const [normalizationResult, setNormalizationResult] = useState<any>(null);

  const fitzpatrickTypes = [
    { type: 'Type I', description: 'Very pale, always burns', color: '#F7E7CE' },
    { type: 'Type II', description: 'Pale, usually burns', color: '#F1D5AE' },
    { type: 'Type III', description: 'Light brown, sometimes burns', color: '#E8C4A0' },
    { type: 'Type IV', description: 'Moderate brown, rarely burns', color: '#D4A574' },
    { type: 'Type V', description: 'Dark brown, very rarely burns', color: '#C08642' },
    { type: 'Type VI', description: 'Very dark, never burns', color: '#8B4513' }
  ];

  const normalizePerTone = (toneClass: string) => {
    // Simulate the proprietary skin tone normalization algorithm
    if (toneClass === 'Type V' || toneClass === 'Type VI') {
      return {
        method: 'adaptive_equalization_dark',
        brightness_boost: 1.3,
        contrast_enhancement: 1.2,
        gamma_correction: 0.8,
        histogram_equalization: 'CLAHE',
        color_space_conversion: 'LAB'
      };
    }
    return {
      method: 'standard_hist_eq',
      brightness_boost: 1.0,
      contrast_enhancement: 1.0,
      gamma_correction: 1.0,
      histogram_equalization: 'standard',
      color_space_conversion: 'RGB'
    };
  };

  const performSkinToneDetection = async () => {
    setIsProcessing(true);
    
    try {
      // Simulate skin tone detection process
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Randomly select a Fitzpatrick type for demo
      const randomType = fitzpatrickTypes[Math.floor(Math.random() * fitzpatrickTypes.length)];
      setDetectedTone(randomType.type);
      
      // Apply tone-specific normalization
      const normalization = normalizePerTone(randomType.type);
      
      const result = {
        detected_tone: randomType.type,
        confidence: 0.85 + Math.random() * 0.15,
        normalization_applied: normalization,
        processing_metrics: {
          detection_time_ms: 1800 + Math.random() * 400,
          normalization_time_ms: 300 + Math.random() * 100,
          quality_improvement: 0.2 + Math.random() * 0.3
        },
        calibration_factors: {
          melanin_index: Math.random() * 100,
          hemoglobin_correction: Math.random() * 0.5,
          scattering_compensation: Math.random() * 0.8
        }
      };
      
      setNormalizationResult(result);
      onNormalizationComplete?.(result);
      
    } catch (error) {
      console.error('Skin tone normalization failed:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5" />
            Fitzpatrick-Aware Normalizer
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="text-sm text-muted-foreground">
              Automatically detects skin tone and applies optimized preprocessing for accurate biomarker extraction.
            </div>
            
            <div className="grid grid-cols-3 gap-2">
              {fitzpatrickTypes.map((type) => (
                <div
                  key={type.type}
                  className={`p-2 rounded-lg border text-center cursor-pointer transition-all ${
                    detectedTone === type.type ? 'ring-2 ring-blue-500' : ''
                  }`}
                  style={{ backgroundColor: type.color }}
                >
                  <div className="text-xs font-medium text-gray-800">{type.type}</div>
                </div>
              ))}
            </div>
            
            <Button 
              onClick={performSkinToneDetection} 
              disabled={isProcessing}
              className="w-full"
            >
              {isProcessing ? (
                <>
                  <Settings className="h-4 w-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Camera className="h-4 w-4 mr-2" />
                  Detect & Normalize Skin Tone
                </>
              )}
            </Button>
            
            {isProcessing && (
              <div className="space-y-2">
                <Progress value={60} />
                <div className="text-xs text-center text-muted-foreground">
                  Analyzing skin tone characteristics...
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {normalizationResult && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-4 w-4" />
              Normalization Results
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-medium">Detected Type:</span>
                <Badge variant="default">{normalizationResult.detected_tone}</Badge>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="font-medium">Confidence:</span>
                <span>{(normalizationResult.confidence * 100).toFixed(1)}%</span>
              </div>
              
              <div className="space-y-2">
                <span className="font-medium">Applied Normalization:</span>
                <div className="bg-gray-50 p-3 rounded-lg text-sm">
                  <div>Method: <code>{normalizationResult.normalization_applied.method}</code></div>
                  <div>Brightness Boost: {normalizationResult.normalization_applied.brightness_boost}x</div>
                  <div>Contrast Enhancement: {normalizationResult.normalization_applied.contrast_enhancement}x</div>
                  <div>Gamma Correction: {normalizationResult.normalization_applied.gamma_correction}</div>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium">Processing Time:</span>
                  <div>{normalizationResult.processing_metrics.detection_time_ms}ms</div>
                </div>
                <div>
                  <span className="font-medium">Quality Improvement:</span>
                  <div>{(normalizationResult.processing_metrics.quality_improvement * 100).toFixed(1)}%</div>
                </div>
              </div>
              
              <div className="space-y-2">
                <span className="font-medium">Calibration Factors:</span>
                <div className="bg-blue-50 p-3 rounded-lg text-sm">
                  <div>Melanin Index: {normalizationResult.calibration_factors.melanin_index.toFixed(2)}</div>
                  <div>Hemoglobin Correction: {normalizationResult.calibration_factors.hemoglobin_correction.toFixed(3)}</div>
                  <div>Scattering Compensation: {normalizationResult.calibration_factors.scattering_compensation.toFixed(3)}</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default FitzpatrickAwareNormalizer;
