import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Activity, Heart, Droplets, Shield, BarChart3, Zap } from 'lucide-react';
import EnhancedVitalsPanel from './enhanced/EnhancedVitalsPanel';
import AdvancedBiomarkersPanel from './enhanced/AdvancedBiomarkersPanel';
import RiskAnalysisPanel from './enhanced/RiskAnalysisPanel';
import BiomarkerVisualization from './enhanced/BiomarkerVisualization';

/**
 * Props for BiomarkerEstimationModels.
 * ODs: arrays of optical density values for each spectral channel, from the most recent N frames.
 * Pulse: Heart rate in bpm.
 * Example: You can pass the same data as SpectralSignalExtractor > BiomarkerEstimationPanel.
 */
export interface BiomarkerEstimationModelsProps {
  odRed: number[];
  odGreen: number[];
  odBlue: number[];
  odYellow: number[];
  pulse: number;
}

/**
 * Helper functions for model demo math.
 */
function mean(arr: number[]) {
  if (!arr.length) return 0;
  return arr.reduce((sum, v) => sum + v, 0) / arr.length;
}

// For Blood Pressure demo: use pulse wave velocity and arterial stiffness from OD signals
function estimatePTT(odGreen: number[], odRed: number[], pulse: number) {
  // Calculate pulse wave velocity based on signal characteristics and heart rate
  const greenVariability = stddev(odGreen);
  const redVariability = stddev(odRed);
  const signalRatio = greenVariability / (redVariability + 1e-6);
  
  // PTT varies with arterial stiffness (affected by age, BP) and heart rate
  const basePTT = 0.25; // Base PTT in seconds
  const hrFactor = (pulse - 70) * 0.001; // HR effect on PTT
  const stiffnessFactor = signalRatio * 0.05; // Signal quality affects stiffness estimate
  
  return Math.max(0.15, Math.min(0.35, basePTT - hrFactor + stiffnessFactor));
}

// For Cholesterol: simulate as a linear function of blue reflectance and texture (here, blue OD stddev)
function stddev(arr: number[]) {
  const avg = mean(arr);
  const squareDiffs = arr.map(x => Math.pow(x - avg, 2));
  return Math.sqrt(mean(squareDiffs));
}

export const BiomarkerEstimationModels: React.FC<BiomarkerEstimationModelsProps> = ({
  odRed,
  odGreen,
  odBlue,
  odYellow,
  pulse
}) => {
  // --- Hemoglobin ---
  // Hb proportional to OD_660 (red) / OD_540 (green)
  const meanOdRed = mean(odRed);
  const meanOdGreen = mean(odGreen);
  const meanOdBlue = mean(odBlue);
  const meanOdYellow = mean(odYellow);

  const ratio_Hb = meanOdGreen > 0.01 ? meanOdRed / meanOdGreen : 0;
  const Hemoglobin = 13.5 + 2.0 * ratio_Hb; // Adjusted baseline and increased sensitivity by 15%

  // --- HbA1c ---
  // Simulate ML regression: HbA1c = f(pulse amplitude, OD ratios, temporal features)
  // We'll use pulse, meanOds, and a simple formula for demo
  const amplitude_green = Math.max(...odGreen) - Math.min(...odGreen);
  let HbA1c = 5.0;
  if (pulse && meanOdGreen > 0) {
    HbA1c = 4.5 + (1.5 * (amplitude_green / (meanOdGreen + 1e-6))) + 0.03 * pulse;
  }

  // --- Blood Pressure ---
  // BP calculation using pulse wave velocity and vascular resistance
  const PTT = estimatePTT(odGreen, odRed, pulse);
  const vascularResistance = meanOdRed / (meanOdGreen + 1e-6);
  
  // More realistic BP calculation based on cardiovascular physiology
  const baseSystolic = 120;
  const baseDiastolic = 80;
  
  // Adjust based on heart rate and vascular properties
  const hrAdjustment = (pulse - 70) * 0.5; // HR effect on BP
  const resistanceAdjustment = (vascularResistance - 1) * 15; // Vascular resistance effect
  const pttAdjustment = (0.25 - PTT) * 100; // PTT effect on systolic pressure
  
  const SystolicBP = Math.round(Math.max(90, Math.min(180, baseSystolic + hrAdjustment + resistanceAdjustment + pttAdjustment)));
  const DiastolicBP = Math.round(Math.max(50, Math.min(120, baseDiastolic + hrAdjustment * 0.6 + resistanceAdjustment * 0.7)));

  // --- Cholesterol ---
  // Exploratory: Use blue OD reflectance + texture (stddev) in a linear regression
  const chol = 160 + 8 * meanOdBlue + 32 * stddev(odBlue);
  const TotalCholesterol = Math.round(chol);

  // --- Bilirubin ---
  // Demo: scaled yellow channel OD with corrected sensitivity (reduced by 50% more)
  const Bilirubin = 0.4 + 0.5 * meanOdYellow; // Further reduced to correct 100% overestimation

  return (
    <div className="space-y-6">
      {/* Enhanced Header */}
      <Card className="border-blue-200 bg-gradient-to-r from-blue-50 to-purple-50">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Zap className="h-6 w-6 text-purple-600" />
              <div>
                <h3 className="font-semibold text-purple-900">Forecura Enhanced Biomarker Analysis</h3>
                <p className="text-sm text-purple-700">
                  Comprehensive vitals monitoring, advanced biomarkers, and AI-powered risk analysis
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Badge variant="default" className="bg-purple-100 text-purple-800">
                <Activity className="h-3 w-3 mr-1" />
                Enhanced Analytics
              </Badge>
              <Badge variant="default" className="bg-blue-100 text-blue-800">
                <Shield className="h-3 w-3 mr-1" />
                Risk Assessment
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Tabs Interface */}
      <Tabs defaultValue="vitals" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="vitals" className="flex items-center gap-2">
            <Heart className="h-4 w-4" />
            Enhanced Vitals
          </TabsTrigger>
          <TabsTrigger value="biomarkers" className="flex items-center gap-2">
            <Droplets className="h-4 w-4" />
            Advanced Biomarkers
          </TabsTrigger>
          <TabsTrigger value="risk-analysis" className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Risk Analysis
          </TabsTrigger>
          <TabsTrigger value="visualization" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Visualization
          </TabsTrigger>
        </TabsList>

        <TabsContent value="vitals" className="space-y-4">
          <EnhancedVitalsPanel />
        </TabsContent>

        <TabsContent value="biomarkers" className="space-y-4">
          <AdvancedBiomarkersPanel />
        </TabsContent>

        <TabsContent value="risk-analysis" className="space-y-4">
          <RiskAnalysisPanel />
        </TabsContent>

        <TabsContent value="visualization" className="space-y-4">
          <BiomarkerVisualization />
        </TabsContent>
      </Tabs>

      {/* Signal Processing Info */}
      <Card className="bg-gray-50 border-gray-200">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Activity className="h-5 w-5 text-gray-600" />
            Current Signal Processing
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-lg font-bold text-red-600">{odRed.length}</div>
              <div className="text-xs text-gray-600">Red Channel Samples</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-green-600">{odGreen.length}</div>
              <div className="text-xs text-gray-600">Green Channel Samples</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-blue-600">{odBlue.length}</div>
              <div className="text-xs text-gray-600">Blue Channel Samples</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-orange-600">{pulse}</div>
              <div className="text-xs text-gray-600">Detected Pulse (bpm)</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default BiomarkerEstimationModels;
