
import React from 'react';
import { AlertCircle, CheckCircle, InfoIcon } from 'lucide-react';

interface BiomarkerInterpretationProps {
  name: string;
  value: number;
  unit: string;
  minValue: number;
  maxValue: number;
  interpretation: string;
}

export const BiomarkerInterpretation: React.FC<BiomarkerInterpretationProps> = ({
  name,
  value,
  unit,
  minValue,
  maxValue,
  interpretation
}) => {
  // Determine if value is out of normal range
  const isLow = value < minValue;
  const isHigh = value > maxValue;
  const isNormal = !isLow && !isHigh;
  
  return (
    <div className={`border rounded-lg p-4 mb-3 ${isNormal ? 'border-gray-200' : 'border-red-300 bg-red-50'}`}>
      <div className="flex justify-between items-center mb-2">
        <div className="flex items-center">
          <h4 className="font-medium">{name}</h4>
          <span className="ml-2 text-sm text-gray-500">
            ({minValue}-{maxValue} {unit})
          </span>
        </div>
        <div className="flex items-center">
          <span className={`font-bold ${isLow || isHigh ? 'text-red-500' : 'text-green-600'}`}>
            {value} {unit}
          </span>
          <span className="ml-2">
            {isNormal && <CheckCircle className="h-5 w-5 text-green-500" />}
            {(isLow || isHigh) && <AlertCircle className="h-5 w-5 text-red-500" />}
          </span>
        </div>
      </div>
      <div className="relative pt-1">
        <div className="overflow-hidden h-2 text-xs flex rounded bg-gray-200">
          {/* Create a gradient bar representing range */}
          <div className="w-full h-full bg-gradient-to-r from-blue-500 via-green-500 to-red-500"></div>
        </div>
        {/* Indicator showing where on the spectrum the value is */}
        <div 
          className={`absolute bottom-0 transform -translate-x-1/2 ${isLow || isHigh ? 'text-red-500' : 'text-green-500'}`}
          style={{ 
            left: `${Math.max(0, Math.min(100, ((value - minValue) / (maxValue - minValue)) * 100))}%`, 
            marginBottom: '4px' 
          }}
        >
          <div className="w-2 h-3 bg-current transform rotate-45"></div>
        </div>
      </div>
      <p className={`text-sm mt-2 ${isNormal ? 'text-gray-700' : 'text-red-700'}`}>
        <InfoIcon className={`inline h-4 w-4 mr-1 ${isNormal ? '' : 'text-red-500'}`} />
        {interpretation}
      </p>
    </div>
  );
};
