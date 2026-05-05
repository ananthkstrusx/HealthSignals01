
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Brain, Heart, Eye, Activity, AlertCircle, TrendingUp, 
  RotateCcw, Download, Share2, Zap, Target, Waves 
} from 'lucide-react';

interface MultimodalResultsDisplayProps {
  results: any;
  onReset: () => void;
}

const MultimodalResultsDisplay: React.FC<MultimodalResultsDisplayProps> = ({ results, onReset }) => {
  const generateSampleData = () => {
    return {
      confidence_score: 92.4,
      rppg_features: {
        heart_rate: 72.3,
        hrv_rmssd: 45.2,
        stress_index: 0.34,
        blood_pressure_estimate: { systolic: 118, diastolic: 76 },
        respiratory_rate: 16.8,
        spectral_power: {
          lf: 0.42,
          hf: 0.58,
          lf_hf_ratio: 0.72
        }
      },
      eye_features: {
        pupil_diameter: 4.2,
        saccade_velocity: 420.5,
        blink_rate: 18.3,
        fixation_stability: 0.87,
        retinal_vessel_width: 0.23,
        optic_disc_cup_ratio: 0.35
      },
      fused_representation: {
        cardiovascular_stress: 0.28,
        neurological_load: 0.45,
        fatigue_index: 0.31,
        attention_score: 0.82,
        overall_health_score: 0.76
      },
      diagnosis: {
        primary_findings: [
          "Normal cardiovascular function with slight stress indicators",
          "Retinal vessels show normal caliber and reflexes",
          "Eye movement patterns indicate good neurological function"
        ],
        recommendations: [
          "Continue regular monitoring",
          "Consider stress reduction techniques",
          "Follow-up retinal screening in 6 months"
        ],
        risk_stratification: {
          cardiovascular: "Low",
          neurological: "Very Low", 
          ophthalmological: "Low"
        }
      },
      attention_map: {
        regions: [
          { x: 100, y: 50, width: 200, height: 150, intensity: 0.9, region_name: "Foveal Region" },
          { x: 300, y: 200, width: 150, height: 100, intensity: 0.7, region_name: "Optic Disc" },
          { x: 50, y: 300, width: 180, height: 120, intensity: 0.6, region_name: "Peripheral Vessels" }
        ],
        saliency_score: 0.84
      },
      gaze_direction: {
        x_angle: 2.3,
        y_angle: -1.8,
        confidence: 0.91,
        fixation_duration: 250
      },
      processing_metadata: {
        model_version: "PyTorch-Multimodal-v2.1",
        processing_time_ms: 1247,
        image_quality_score: 0.89,
        video_quality_score: 0.93
      }
    };
  };

  const displayResults = results || generateSampleData();

  const getRiskColor = (risk: string) => {
    switch (risk.toLowerCase()) {
      case 'high': return 'text-red-600';
      case 'moderate': return 'text-yellow-600';
      case 'low': return 'text-green-600';
      case 'very low': return 'text-green-700';
      default: return 'text-gray-600';
    }
  };

  const getRiskBadge = (risk: string) => {
    switch (risk.toLowerCase()) {
      case 'high': return { variant: 'destructive' as const, text: risk };
      case 'moderate': return { variant: 'secondary' as const, text: risk };
      default: return { variant: 'default' as const, text: risk };
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header with overall confidence */}
      <Card className="border-green-200 bg-green-50">
        <CardContent className="p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Brain className="w-6 h-6 sm:w-8 sm:h-8 text-green-600" />
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-green-900">
                  Analysis Complete
                </h2>
                <p className="text-sm text-green-700">
                  Multimodal SpectraSense + Eye Analysis Results
                </p>
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl sm:text-3xl font-bold text-green-600">
                {displayResults.confidence_score}%
              </div>
              <div className="text-sm text-green-700">Confidence Score</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 h-auto">
          <TabsTrigger value="overview" className="text-xs sm:text-sm p-2 sm:p-3">
            <Activity className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="rppg" className="text-xs sm:text-sm p-2 sm:p-3">
            <Heart className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
            SpectraSense
          </TabsTrigger>
          <TabsTrigger value="eye" className="text-xs sm:text-sm p-2 sm:p-3">
            <Eye className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
            Eye Analysis
          </TabsTrigger>
          <TabsTrigger value="fusion" className="text-xs sm:text-sm p-2 sm:p-3">
            <Zap className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
            Fusion
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm sm:text-base flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  Primary Findings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {displayResults.diagnosis.primary_findings.map((finding: string, index: number) => (
                  <div key={index} className="flex items-start gap-2 p-2 bg-gray-50 rounded">
                    <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                    <p className="text-xs sm:text-sm text-gray-700">{finding}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm sm:text-base flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  Risk Stratification
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {Object.entries(displayResults.diagnosis.risk_stratification).map(([category, risk]: [string, any]) => (
                  <div key={category} className="flex justify-between items-center">
                    <span className="text-xs sm:text-sm capitalize">{category}</span>
                    <Badge variant={getRiskBadge(risk).variant}>
                      {getRiskBadge(risk).text}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm sm:text-base">Recommendations</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {displayResults.diagnosis.recommendations.map((rec: string, index: number) => (
                  <div key={index} className="flex items-start gap-2">
                    <div className="w-4 h-4 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-xs font-medium text-blue-600">{index + 1}</span>
                    </div>
                    <p className="text-xs sm:text-sm text-gray-700">{rec}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="rppg" className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Heart className="w-4 h-4 text-red-500" />
                  Cardiovascular
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span>Heart Rate</span>
                    <span className="font-medium">{displayResults.rppg_features.heart_rate} BPM</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span>HRV (RMSSD)</span>
                    <span className="font-medium">{displayResults.rppg_features.hrv_rmssd} ms</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span>Stress Index</span>
                    <span className="font-medium">{(displayResults.rppg_features.stress_index * 100).toFixed(1)}%</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Activity className="w-4 h-4 text-blue-500" />
                  Blood Pressure
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="text-center">
                  <div className="text-lg font-bold text-blue-600">
                    {displayResults.rppg_features.blood_pressure_estimate.systolic}/
                    {displayResults.rppg_features.blood_pressure_estimate.diastolic}
                  </div>
                  <div className="text-xs text-gray-600">mmHg</div>
                </div>
                <div className="flex justify-between text-xs">
                  <span>Respiratory Rate</span>
                  <span className="font-medium">{displayResults.rppg_features.respiratory_rate} /min</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Waves className="w-4 h-4 text-purple-500" />
                  Spectral Analysis
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span>LF Power</span>
                    <span className="font-medium">{(displayResults.rppg_features.spectral_power.lf * 100).toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span>HF Power</span>
                    <span className="font-medium">{(displayResults.rppg_features.spectral_power.hf * 100).toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span>LF/HF Ratio</span>
                    <span className="font-medium">{displayResults.rppg_features.spectral_power.lf_hf_ratio}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="eye" className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Eye className="w-4 h-4 text-indigo-500" />
                  Pupil & Movement
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span>Pupil Diameter</span>
                    <span className="font-medium">{displayResults.eye_features.pupil_diameter} mm</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span>Saccade Velocity</span>
                    <span className="font-medium">{displayResults.eye_features.saccade_velocity} °/s</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span>Blink Rate</span>
                    <span className="font-medium">{displayResults.eye_features.blink_rate} /min</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Target className="w-4 h-4 text-green-500" />
                  Gaze Analysis
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span>Fixation Stability</span>
                    <span className="font-medium">{(displayResults.eye_features.fixation_stability * 100).toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span>Gaze Direction X</span>
                    <span className="font-medium">{displayResults.gaze_direction.x_angle}°</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span>Gaze Direction Y</span>
                    <span className="font-medium">{displayResults.gaze_direction.y_angle}°</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Activity className="w-4 h-4 text-orange-500" />
                  Retinal Features
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span>Vessel Width</span>
                    <span className="font-medium">{displayResults.eye_features.retinal_vessel_width}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span>Cup/Disc Ratio</span>
                    <span className="font-medium">{displayResults.eye_features.optic_disc_cup_ratio}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span>Attention Score</span>
                    <span className="font-medium">{(displayResults.attention_map.saliency_score * 100).toFixed(1)}%</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Attention Heatmap Regions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {displayResults.attention_map.regions.map((region: any, index: number) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <span className="text-xs font-medium">{region.region_name}</span>
                    <div className="flex items-center gap-2">
                      <Progress value={region.intensity * 100} className="w-16 h-2" />
                      <span className="text-xs">{(region.intensity * 100).toFixed(1)}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="fusion" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm sm:text-base flex items-center gap-2">
                <Zap className="w-4 h-4" />
                Fused Multimodal Representation
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Object.entries(displayResults.fused_representation).map(([key, value]: [string, any]) => (
                  <div key={key} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs sm:text-sm capitalize">
                        {key.replace(/_/g, ' ')}
                      </span>
                      <span className="text-xs font-medium">
                        {typeof value === 'number' ? (value * 100).toFixed(1) + '%' : value}
                      </span>
                    </div>
                    <Progress value={typeof value === 'number' ? value * 100 : 0} className="h-2" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Processing Metadata</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                <div className="text-center">
                  <div className="font-medium text-blue-600">
                    {displayResults.processing_metadata.model_version}
                  </div>
                  <div className="text-gray-600">Model Version</div>
                </div>
                <div className="text-center">
                  <div className="font-medium text-purple-600">
                    {displayResults.processing_metadata.processing_time_ms}ms
                  </div>
                  <div className="text-gray-600">Processing Time</div>
                </div>
                <div className="text-center">
                  <div className="font-medium text-green-600">
                    {(displayResults.processing_metadata.image_quality_score * 100).toFixed(1)}%
                  </div>
                  <div className="text-gray-600">Image Quality</div>
                </div>
                <div className="text-center">
                  <div className="font-medium text-orange-600">
                    {(displayResults.processing_metadata.video_quality_score * 100).toFixed(1)}%
                  </div>
                  <div className="text-gray-600">Video Quality</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="flex flex-col sm:flex-row gap-2 sm:gap-4">
        <Button onClick={onReset} variant="outline" className="flex-1 sm:flex-initial">
          <RotateCcw className="w-4 h-4 mr-2" />
          New Analysis
        </Button>
        <Button variant="outline" className="flex-1 sm:flex-initial">
          <Download className="w-4 h-4 mr-2" />
          Export Report
        </Button>
        <Button variant="outline" className="flex-1 sm:flex-initial">
          <Share2 className="w-4 h-4 mr-2" />
          Share Results
        </Button>
      </div>
    </div>
  );
};

export default MultimodalResultsDisplay;
