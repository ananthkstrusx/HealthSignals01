import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  TreePine, MapPin, Factory, Sun, Wind, Droplets, 
  Mountain, Car, Home, Briefcase, Cigarette, Wine
} from 'lucide-react';

interface EnvironmentalData {
  esrsScore: number;
  pollutionExposure: number;
  climateRisk: number;
  occupationalRisk: number;
  lifestyleRisk: number;
  geospatialRisk: number;
}

interface ExposureAnalysis {
  category: string;
  icon: React.ElementType;
  riskLevel: 'Low' | 'Moderate' | 'High' | 'Critical';
  exposureScore: number;
  geneticSusceptibility: number;
  combinedRisk: number;
  keyFactors: string[];
  recommendations: string[];
}

export const EnvironmentalFactors: React.FC = () => {
  const [environmentalData, setEnvironmentalData] = useState<EnvironmentalData>({
    esrsScore: 0,
    pollutionExposure: 0,
    climateRisk: 0,
    occupationalRisk: 0,
    lifestyleRisk: 0,
    geospatialRisk: 0
  });

  const [exposureAnalyses, setExposureAnalyses] = useState<ExposureAnalysis[]>([]);

  useEffect(() => {
    // Simulate Environmental Sensitivity Risk Score (ESRS) calculation
    const calculateESRS = () => {
      // Simulate environmental exposure data
      const pollution = Math.random() * 100;
      const climate = Math.random() * 100;
      const occupational = Math.random() * 100;
      const lifestyle = Math.random() * 100;
      const geospatial = Math.random() * 100;
      
      // Proprietary ESRS calculation with weighted coefficients κ-τ
      const κ = 0.28; // Pollution weight
      const λ = 0.22; // Climate weight
      const μ = 0.20; // Occupational weight
      const ν = 0.18; // Lifestyle weight
      const τ = 0.12; // Geospatial weight
      
      const esrs = (κ * pollution) + (λ * climate) + (μ * occupational) + (ν * lifestyle) + (τ * geospatial);
      
      setEnvironmentalData({
        esrsScore: esrs,
        pollutionExposure: pollution,
        climateRisk: climate,
        occupationalRisk: occupational,
        lifestyleRisk: lifestyle,
        geospatialRisk: geospatial
      });

      // Generate exposure-specific analyses
      const analyses: ExposureAnalysis[] = [
        {
          category: 'Air Quality & Pollution',
          icon: Car,
          riskLevel: pollution > 75 ? 'High' : pollution > 50 ? 'Moderate' : 'Low',
          exposureScore: pollution,
          geneticSusceptibility: 65 + Math.random() * 20,
          combinedRisk: (pollution * 0.6) + (65 + Math.random() * 20) * 0.4,
          keyFactors: ['PM2.5: 15.3 μg/m³', 'PM10: 28.7 μg/m³', 'O3: 95 ppb', 'NO2: 42 ppb'],
          recommendations: [
            'Use N95 masks during high pollution days',
            'Consider HEPA air purifiers indoors',
            'Avoid outdoor exercise during peak pollution hours',
            'Monitor daily AQI reports'
          ]
        },
        {
          category: 'Climate & UV Exposure',
          icon: Sun,
          riskLevel: climate > 70 ? 'High' : climate > 45 ? 'Moderate' : 'Low',
          exposureScore: climate,
          geneticSusceptibility: 58 + Math.random() * 25,
          combinedRisk: (climate * 0.7) + (58 + Math.random() * 25) * 0.3,
          keyFactors: ['UV Index: 8.2', 'Temperature: 32°C', 'Humidity: 78%', 'Altitude: 245m'],
          recommendations: [
            'Use broad-spectrum SPF 30+ sunscreen',
            'Seek shade during 10AM-4PM',
            'Wear protective clothing and hats',
            'Stay hydrated in high temperatures'
          ]
        },
        {
          category: 'Occupational Exposures',
          icon: Briefcase,
          riskLevel: occupational > 80 ? 'Critical' : occupational > 60 ? 'High' : occupational > 35 ? 'Moderate' : 'Low',
          exposureScore: occupational,
          geneticSusceptibility: 42 + Math.random() * 30,
          combinedRisk: (occupational * 0.8) + (42 + Math.random() * 30) * 0.2,
          keyFactors: ['Chemical exposure', 'Radiation levels', 'Dust particulates', 'Ergonomic stress'],
          recommendations: [
            'Use appropriate PPE consistently',
            'Follow workplace safety protocols',
            'Regular occupational health screenings',
            'Consider job rotation if possible'
          ]
        },
        {
          category: 'Lifestyle Factors',
          icon: Cigarette,
          riskLevel: lifestyle > 65 ? 'High' : lifestyle > 40 ? 'Moderate' : 'Low',
          exposureScore: lifestyle,
          geneticSusceptibility: 73 + Math.random() * 15,
          combinedRisk: (lifestyle * 0.5) + (73 + Math.random() * 15) * 0.5,
          keyFactors: ['Smoking status', 'Alcohol consumption', 'Diet quality', 'Physical activity'],
          recommendations: [
            'Smoking cessation programs available',
            'Moderate alcohol consumption guidelines',
            'Mediterranean diet recommended',
            'Regular physical activity (150min/week)'
          ]
        },
        {
          category: 'Geospatial Risks',
          icon: MapPin,
          riskLevel: geospatial > 60 ? 'High' : geospatial > 40 ? 'Moderate' : 'Low',
          exposureScore: geospatial,
          geneticSusceptibility: 51 + Math.random() * 20,
          combinedRisk: (geospatial * 0.6) + (51 + Math.random() * 20) * 0.4,
          keyFactors: ['Regional allergens', 'Endemic pathogens', 'Natural hazards', 'Water quality'],
          recommendations: [
            'Allergy testing and management',
            'Water filtration systems',
            'Emergency preparedness planning',
            'Regional health surveillance'
          ]
        }
      ];

      setExposureAnalyses(analyses);
    };

    calculateESRS();
    const interval = setInterval(calculateESRS, 40000); // Update every 40 seconds

    return () => clearInterval(interval);
  }, []);

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'Low': return 'text-green-600 dark:text-green-400 bg-green-500/10';
      case 'Moderate': return 'text-yellow-600 dark:text-yellow-400 bg-yellow-500/10';
      case 'High': return 'text-orange-600 dark:text-orange-400 bg-orange-500/10';
      case 'Critical': return 'text-destructive bg-destructive/10';
      default: return 'text-muted-foreground bg-muted';
    }
  };

  const getProgressColor = (score: number) => {
    if (score < 30) return 'bg-green-500 dark:bg-green-400';
    if (score < 60) return 'bg-yellow-500 dark:bg-yellow-400';
    if (score < 80) return 'bg-orange-500 dark:bg-orange-400';
    return 'bg-destructive';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="border-gradient bg-gradient-to-r from-green-50 to-blue-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <TreePine className="h-6 w-6 text-green-600" />
            Environmental Sensitivity Analysis
            <Badge variant="outline" className="ml-auto">
              ESRS Engine
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            Integration of genomic susceptibility with environmental exposures using 
            Environmental Sensitivity Risk Score (ESRS) for personalized environmental health assessment.
          </p>
          
          {/* ESRS Summary */}
          <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">{environmentalData.pollutionExposure.toFixed(1)}</div>
              <div className="text-sm text-muted-foreground">Pollution</div>
              <div className="text-xs text-gray-500">Air Quality Index</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">{environmentalData.climateRisk.toFixed(1)}</div>
              <div className="text-sm text-muted-foreground">Climate</div>
              <div className="text-xs text-gray-500">UV & Temperature</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">{environmentalData.occupationalRisk.toFixed(1)}</div>
              <div className="text-sm text-muted-foreground">Occupational</div>
              <div className="text-xs text-gray-500">Workplace Hazards</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{environmentalData.lifestyleRisk.toFixed(1)}</div>
              <div className="text-sm text-muted-foreground">Lifestyle</div>
              <div className="text-xs text-gray-500">Behavioral Factors</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">{environmentalData.geospatialRisk.toFixed(1)}</div>
              <div className="text-sm text-muted-foreground">Geospatial</div>
              <div className="text-xs text-gray-500">Regional Risks</div>
            </div>
            <div className="text-center border-l-2 border-green-200 pl-4">
              <div className="text-3xl font-bold text-green-600">{environmentalData.esrsScore.toFixed(1)}</div>
              <div className="text-sm font-semibold text-green-700">ESRS Score</div>
              <div className="text-xs text-gray-500">Environmental Sensitivity</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Genetic Susceptibility Loci */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Factory className="h-5 w-5 text-blue-600" />
            Genetic Susceptibility Loci
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <h4 className="font-semibold mb-3 text-blue-700">Detoxification Genes</h4>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm">GSTM1 (null)</span>
                  <Badge variant="outline" className="text-red-600 bg-red-50">High Risk</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">GSTT1 (present)</span>
                  <Badge variant="outline" className="text-green-600 bg-green-50">Protected</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">GSTP1 (Ile105Val)</span>
                  <Badge variant="outline" className="text-yellow-600 bg-yellow-50">Moderate</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">CYP1A1 (Ile462Val)</span>
                  <Badge variant="outline" className="text-orange-600 bg-orange-50">Risk</Badge>
                </div>
              </div>
            </div>
            
            <div>
              <h4 className="font-semibold mb-3 text-blue-700">Drug Metabolism</h4>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm">CYP2D6 (*4/*4)</span>
                  <Badge variant="outline" className="text-red-600 bg-red-50">Poor Metabolizer</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">CYP2C19 (*1/*2)</span>
                  <Badge variant="outline" className="text-yellow-600 bg-yellow-50">Intermediate</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">CYP3A4 (normal)</span>
                  <Badge variant="outline" className="text-green-600 bg-green-50">Normal</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">NAT2 (slow)</span>
                  <Badge variant="outline" className="text-orange-600 bg-orange-50">Slow Acetylator</Badge>
                </div>
              </div>
            </div>
            
            <div>
              <h4 className="font-semibold mb-3 text-blue-700">UV Sensitivity</h4>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm">MC1R (R151C)</span>
                  <Badge variant="outline" className="text-red-600 bg-red-50">High UV Risk</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">ASIP (8818A&gt;G)</span>
                  <Badge variant="outline" className="text-yellow-600 bg-yellow-50">Moderate Risk</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">TYR (R402Q)</span>
                  <Badge variant="outline" className="text-green-600 bg-green-50">Protected</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">OCA2 (His615Arg)</span>
                  <Badge variant="outline" className="text-blue-600 bg-blue-50">Normal</Badge>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Environmental Exposure Analyses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {exposureAnalyses.map((analysis, index) => {
          const IconComponent = analysis.icon;
          return (
            <Card key={index}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <IconComponent className="h-5 w-5 text-blue-600" />
                    {analysis.category}
                  </div>
                  <Badge variant="outline" className={getRiskColor(analysis.riskLevel)}>
                    {analysis.riskLevel}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div>
                      <div className="text-lg font-bold text-blue-600">{analysis.exposureScore.toFixed(1)}</div>
                      <div className="text-xs text-muted-foreground">Exposure</div>
                    </div>
                    <div>
                      <div className="text-lg font-bold text-purple-600">{analysis.geneticSusceptibility.toFixed(1)}</div>
                      <div className="text-xs text-muted-foreground">Genetic Risk</div>
                    </div>
                    <div>
                      <div className="text-lg font-bold text-red-600">{analysis.combinedRisk.toFixed(1)}</div>
                      <div className="text-xs text-muted-foreground">Combined</div>
                    </div>
                  </div>
                  
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-medium">Combined Risk Score</span>
                      <span className="text-sm font-bold">{analysis.combinedRisk.toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full ${getProgressColor(analysis.combinedRisk)}`}
                        style={{ width: `${Math.min(100, analysis.combinedRisk)}%` }}
                      />
                    </div>
                  </div>
                  
                  <div>
                    <h5 className="font-semibold text-sm mb-2">Key Exposure Factors:</h5>
                    <div className="space-y-1">
                      {analysis.keyFactors.map((factor, fIndex) => (
                        <div key={fIndex} className="text-xs bg-gray-50 px-2 py-1 rounded">
                          {factor}
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <div>
                    <h5 className="font-semibold text-sm mb-2">Recommendations:</h5>
                    <ul className="text-xs space-y-1">
                      {analysis.recommendations.map((rec, rIndex) => (
                        <li key={rIndex} className="flex items-start gap-2">
                          <div className="w-1.5 h-1.5 bg-green-400 rounded-full mt-1.5 flex-shrink-0" />
                          {rec}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Longitudinal Tracking */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mountain className="h-5 w-5 text-purple-600" />
            Forecura Longitudinal Tracking
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div>
              <h4 className="font-semibold mb-3 text-purple-700">Seasonal Adjustments</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm">Spring Allergens</span>
                  <span className="text-sm font-semibold text-yellow-600">+15%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Summer UV</span>
                  <span className="text-sm font-semibold text-red-600">+25%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Winter Air Quality</span>
                  <span className="text-sm font-semibold text-orange-600">+12%</span>
                </div>
              </div>
            </div>
            
            <div>
              <h4 className="font-semibold mb-3 text-purple-700">Trend Analysis</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm">6-Month Trend</span>
                  <span className="text-sm font-semibold text-green-600">Improving</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Risk Velocity</span>
                  <span className="text-sm font-semibold text-blue-600">-2.3%/month</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Intervention Impact</span>
                  <span className="text-sm font-semibold text-green-600">+18%</span>
                </div>
              </div>
            </div>
            
            <div>
              <h4 className="font-semibold mb-3 text-purple-700">Predictive Modeling</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm">3-Month Forecast</span>
                  <span className="text-sm font-semibold text-yellow-600">Stable</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Risk Probability</span>
                  <span className="text-sm font-semibold text-orange-600">23.4%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Confidence Interval</span>
                  <span className="text-sm font-semibold text-blue-600">±4.2%</span>
                </div>
              </div>
            </div>
            
            <div>
              <h4 className="font-semibold mb-3 text-purple-700">Calibration Status</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm">Last Update</span>
                  <span className="text-sm font-semibold">Jan 15, 2024</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Model Version</span>
                  <span className="text-sm font-semibold">ESRS-v2.1</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Accuracy</span>
                  <span className="text-sm font-semibold text-green-600">94.2%</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ESRS Alert */}
      <Alert>
        <TreePine className="h-4 w-4" />
        <AlertDescription>
          <strong>ESRS Alert:</strong> Current Environmental Sensitivity Risk Score of {environmentalData.esrsScore.toFixed(1)} indicates 
          {environmentalData.esrsScore > 70 ? ' elevated environmental sensitivity. Enhanced protective measures and monitoring recommended.' :
           environmentalData.esrsScore > 40 ? ' moderate environmental sensitivity. Standard precautions with targeted interventions advised.' :
           ' low environmental sensitivity. Continue routine environmental health practices.'}
        </AlertDescription>
      </Alert>
    </div>
  );
};