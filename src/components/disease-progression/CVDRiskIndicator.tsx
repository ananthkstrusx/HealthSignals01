
import React from 'react';
import { CVDRiskAssessmentPanel } from './CVDRiskAssessmentPanel';

interface CVDRiskIndicatorProps {
  enabled: boolean;
  latestRiskScore?: number;
  riskLevel?: string;
  lastSync?: string;
}

export function CVDRiskIndicator({ enabled, latestRiskScore, riskLevel, lastSync }: CVDRiskIndicatorProps) {
  return <CVDRiskAssessmentPanel enabled={enabled} />;
}
