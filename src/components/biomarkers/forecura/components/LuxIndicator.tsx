import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Sun, AlertTriangle, CheckCircle } from 'lucide-react';
import { LuxQuality } from '@/utils/luxEstimation';

interface LuxIndicatorProps {
  luxQuality: LuxQuality | null;
  isMonitoring: boolean;
}

export const LuxIndicator: React.FC<LuxIndicatorProps> = ({ luxQuality, isMonitoring }) => {
  if (!isMonitoring || !luxQuality) {
    return null;
  }

  const getIcon = () => {
    if (luxQuality.quality === 'poor' || luxQuality.quality === 'too-bright') {
      return <AlertTriangle className="w-3 h-3 mr-1" />;
    } else if (luxQuality.quality === 'very-good' || luxQuality.quality === 'excellent') {
      return <CheckCircle className="w-3 h-3 mr-1" />;
    }
    return <Sun className="w-3 h-3 mr-1" />;
  };

  const getBadgeColor = () => {
    switch (luxQuality.quality) {
      case 'poor':
      case 'too-bright':
        return 'bg-red-600';
      case 'low':
        return 'bg-orange-600';
      case 'moderate':
        return 'bg-yellow-600';
      case 'good':
        return 'bg-lime-600';
      case 'very-good':
        return 'bg-green-600';
      case 'excellent':
        return 'bg-emerald-700';
      default:
        return 'bg-gray-600';
    }
  };

  return (
    <div className="space-y-1">
      <Badge 
        variant="default" 
        className={`${getBadgeColor()} text-white text-xs px-2 py-0.5`}
      >
        {getIcon()}
        {luxQuality.lux} LUX
      </Badge>
      
      {/* Detailed info tooltip on hover */}
      <div className="hidden group-hover:block absolute top-full right-0 mt-1 w-48 bg-gray-900/95 text-white text-xs p-2 rounded shadow-lg z-50">
        <div className="font-semibold mb-1">Signal Quality: {luxQuality.signalQuality}</div>
        <div className="text-gray-300">{luxQuality.recommendation}</div>
      </div>
    </div>
  );
};
