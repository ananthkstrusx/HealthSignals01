
import React from 'react';
import { CorrelationWeightedCalculator } from './CorrelationWeightedCalculator';

interface WellBeingCalculatorProps {
  userId: string;
}

const WellBeingScoreCalculator: React.FC<WellBeingCalculatorProps> = ({ userId }) => {

  // Use the new Correlation-Weighted Ensemble Calculator

  return <CorrelationWeightedCalculator userId={userId} />;
};

export default WellBeingScoreCalculator;
