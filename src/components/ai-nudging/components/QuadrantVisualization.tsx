
import React from 'react';

interface QuadrantVisualizationProps {
  motivationScore: number;
  abilityScore: number;
  promptType: 'facilitator' | 'signal' | 'spark';
}

const QuadrantVisualization: React.FC<QuadrantVisualizationProps> = ({
  motivationScore,
  abilityScore,
  promptType
}) => {
  const getPromptTypeColor = (type: string) => {
    switch (type) {
      case 'facilitator': return 'bg-blue-500';
      case 'spark': return 'bg-orange-500';
      case 'signal': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  const getQuadrantPosition = () => {
    const x = (abilityScore / 10) * 100;
    const y = 100 - (motivationScore / 10) * 100;
    return { x, y };
  };

  const position = getQuadrantPosition();

  return (
    <div className="relative w-full h-64 border-2 border-gray-300 rounded-lg mb-6 bg-gradient-to-tr from-red-50 via-yellow-50 to-green-50">
      {/* Axes Labels */}
      <div className="absolute -left-16 top-1/2 -rotate-90 text-sm font-medium text-gray-600">
        High Motivation
      </div>
      <div className="absolute -left-16 bottom-4 -rotate-90 text-sm font-medium text-gray-600">
        Low Motivation
      </div>
      <div className="absolute bottom-2 left-4 text-sm font-medium text-gray-600">
        Low Ability
      </div>
      <div className="absolute bottom-2 right-4 text-sm font-medium text-gray-600">
        High Ability
      </div>
      
      {/* Quadrant Labels */}
      <div className="absolute top-4 left-4 text-xs font-semibold text-blue-700">
        1. FACILITATOR
        <div className="text-xs text-blue-600">High Motivation</div>
        <div className="text-xs text-blue-600">Low Ability</div>
      </div>
      <div className="absolute bottom-4 left-4 text-xs font-semibold text-orange-700">
        2. SPARK
        <div className="text-xs text-orange-600">Low Motivation</div>
        <div className="text-xs text-orange-600">Low Ability</div>
      </div>
      <div className="absolute top-4 right-4 text-xs font-semibold text-green-700">
        3. SIGNAL
        <div className="text-xs text-green-600">High Motivation</div>
        <div className="text-xs text-green-600">High Ability</div>
      </div>
      
      {/* Current Position Indicator */}
      <div
        className={`absolute w-4 h-4 rounded-full ${getPromptTypeColor(promptType)} border-2 border-white shadow-lg transform -translate-x-2 -translate-y-2 z-10`}
        style={{ left: `${position.x}%`, top: `${position.y}%` }}
      />
    </div>
  );
};

export default QuadrantVisualization;
