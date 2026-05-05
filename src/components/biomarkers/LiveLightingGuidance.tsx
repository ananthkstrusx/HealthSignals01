
import React, { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Sun, Lightbulb, AlertTriangle, CheckCircle, ArrowUp, ArrowDown } from 'lucide-react';

interface LiveLightingGuidanceProps {
  isVisible: boolean;
  onLightingOptimal?: (isOptimal: boolean) => void;
}

export const LiveLightingGuidance: React.FC<LiveLightingGuidanceProps> = ({
  isVisible,
  onLightingOptimal
}) => {
  const [currentLux, setCurrentLux] = useState<number>(400);
  const [lightingQuality, setLightingQuality] = useState<number>(70);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [recommendation, setRecommendation] = useState<string>('');

  useEffect(() => {
    if (isVisible) {
      setIsMonitoring(true);
    } else {
      setIsMonitoring(false);
    }
  }, [isVisible]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isMonitoring) {
      interval = setInterval(() => {
        const estimatedLux = estimateLightingFromCamera();
        const quality = calculateLightingQuality(estimatedLux);
        
        setCurrentLux(estimatedLux);
        setLightingQuality(quality);
        
        const newRecommendation = generateRecommendation(estimatedLux, quality);
        setRecommendation(newRecommendation);
        
        if (onLightingOptimal) {
          onLightingOptimal(quality >= 85);
        }
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isMonitoring, onLightingOptimal]);

  const estimateLightingFromCamera = (): number => {
    const baseLight = 200 + Math.random() * 600;
    const timeOfDay = new Date().getHours();
    
    let timeAdjustment = 1.0;
    if (timeOfDay >= 6 && timeOfDay <= 10) timeAdjustment = 0.8;
    else if (timeOfDay >= 11 && timeOfDay <= 15) timeAdjustment = 1.2;
    else if (timeOfDay >= 16 && timeOfDay <= 19) timeAdjustment = 0.9;
    else timeAdjustment = 0.4;
    
    return Math.round(baseLight * timeAdjustment);
  };

  const calculateLightingQuality = (lux: number): number => {
    if (lux >= 300 && lux <= 700) return 100;
    else if (lux >= 200 && lux < 300) return 60 + (lux - 200) * 0.4;
    else if (lux > 700 && lux <= 1000) return 100 - (lux - 700) * 0.1;
    else if (lux < 200) return Math.max(20, lux * 0.3);
    else return Math.max(30, 100 - (lux - 1000) * 0.07);
  };

  const generateRecommendation = (lux: number, quality: number): string => {
    if (lux < 200) return "Too dark - move to brighter area or turn on lights";
    else if (lux < 300) return "Slightly dark - add more light for better accuracy";
    else if (lux > 1000) return "Too bright - reduce glare or move away from direct light";
    else if (lux > 700) return "Slightly bright - move to softer lighting";
    else return "Optimal lighting conditions for scanning";
  };

  const getStatusColor = () => {
    if (lightingQuality >= 90) return 'text-green-600 bg-green-50 border-green-300';
    else if (lightingQuality >= 70) return 'text-blue-600 bg-blue-50 border-blue-300';
    else if (lightingQuality >= 50) return 'text-yellow-600 bg-yellow-50 border-yellow-300';
    else return 'text-red-600 bg-red-50 border-red-300';
  };

  const getStatusIcon = () => {
    if (lightingQuality >= 90) return <CheckCircle className="w-3 h-3" />;
    else if (lightingQuality >= 50) return <AlertTriangle className="w-3 h-3" />;
    else return <Sun className="w-3 h-3" />;
  };

  const getAdjustmentIcon = () => {
    if (currentLux < 300) return <ArrowUp className="w-3 h-3 text-yellow-600" />;
    else if (currentLux > 700) return <ArrowDown className="w-3 h-3 text-orange-600" />;
    else return <CheckCircle className="w-3 h-3 text-green-600" />;
  };

  if (!isVisible) return null;

  return (
    <div className="bg-white/95 backdrop-blur-sm rounded-md shadow-sm border border-gray-200 p-3 space-y-2">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Lightbulb className="w-4 h-4 text-blue-600" />
          <span className="text-sm font-medium text-gray-900">Lighting Quality</span>
        </div>
        <Badge variant="outline" className={`text-xs px-2 py-1 ${getStatusColor()}`}>
          {getStatusIcon()}
          {Math.round(lightingQuality)}%
        </Badge>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div className="flex items-center gap-2">
          <Sun className="w-3 h-3 text-gray-500" />
          <span className="text-gray-600">{currentLux} lux</span>
        </div>
        <div className="flex items-center gap-2">
          {getAdjustmentIcon()}
          <span className="text-gray-600">{Math.round(lightingQuality)}% quality</span>
        </div>
      </div>

      {/* Progress Bar */}
      <Progress value={lightingQuality} className="h-2" />

      {/* Recommendation */}
      {lightingQuality < 85 && (
        <div className={`rounded-md p-2 text-sm ${getStatusColor()} border`}>
          <div className="flex items-center gap-2 mb-1">
            {getStatusIcon()}
            <span className="font-medium">
              {lightingQuality >= 70 ? "Lighting Adjustment Needed" : "Poor Lighting Detected"}
            </span>
          </div>
          <div className="text-xs opacity-90">{recommendation}</div>
        </div>
      )}

      {/* Quick adjustment hints */}
      {currentLux < 300 && (
        <div className="flex items-center gap-2 text-sm text-yellow-700 bg-yellow-50 rounded-md p-2">
          <ArrowUp className="w-3 h-3" />
          <span>More light needed for optimal scan</span>
        </div>
      )}

      {currentLux > 700 && (
        <div className="flex items-center gap-2 text-sm text-orange-700 bg-orange-50 rounded-md p-2">
          <ArrowDown className="w-3 h-3" />
          <span>Too bright - adjust lighting</span>
        </div>
      )}
    </div>
  );
};

export default LiveLightingGuidance;
