import React from 'react';
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, CheckCircle, Shield } from 'lucide-react';

interface RiskLevelIndicatorProps {
  level: 'Low' | 'Moderate' | 'High';
  size?: 'sm' | 'md' | 'lg';
}

export const RiskLevelIndicator: React.FC<RiskLevelIndicatorProps> = ({ 
  level, 
  size = 'md' 
}) => {
  const getConfig = (level: string) => {
    switch (level) {
      case 'Low':
        return {
          color: 'bg-green-100 text-green-800 border-green-200',
          icon: <CheckCircle className="h-3 w-3" />,
          description: 'Low cardiovascular risk'
        };
      case 'Moderate':
        return {
          color: 'bg-yellow-100 text-yellow-800 border-yellow-200',
          icon: <Shield className="h-3 w-3" />,
          description: 'Moderate cardiovascular risk'
        };
      case 'High':
        return {
          color: 'bg-red-100 text-red-800 border-red-200',
          icon: <AlertTriangle className="h-3 w-3" />,
          description: 'High cardiovascular risk'
        };
      default:
        return {
          color: 'bg-gray-100 text-gray-800 border-gray-200',
          icon: <Shield className="h-3 w-3" />,
          description: 'Unknown risk level'
        };
    }
  };

  const config = getConfig(level);
  
  return (
    <Badge 
      variant="outline" 
      className={`${config.color} flex items-center gap-1 font-semibold`}
    >
      {config.icon}
      {level} Risk
    </Badge>
  );
};