import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { 
  Calculator, TrendingUp, AlertTriangle, CheckCircle, 
  Clock, RefreshCw, BarChart3, Target, Shield, Globe 
} from 'lucide-react';

interface FormulaResult {
  id: string;
  name: string;
  score: number;
  riskLevel: 'low' | 'moderate' | 'high' | 'critical';
  confidence: number;
  lastUpdated: string;
  components: {
    name: string;
    value: number;
    weight: number;
  }[];
}

export const FormulaOutputs: React.FC = () => {
  const [isCalculating, setIsCalculating] = useState(false);
  
  const formulaResults: FormulaResult[] = [
    {
      id: 'crsf_cardiac',
      name: 'CRSF - Cardiac Risk',
      score: 72.3,
      riskLevel: 'moderate',
      confidence: 89.5,
      lastUpdated: '2024-01-15 14:32:00',
      components: [
        { name: 'PRS (Polygenic)', value: 68.2, weight: 0.25 },
        { name: 'CCF (Clinical)', value: 75.8, weight: 0.20 },
        { name: 'BMF (Biomarkers)', value: 71.3, weight: 0.20 },
        { name: 'ENV (Environmental)', value: 69.7, weight: 0.15 },
        { name: 'DEM (Demographics)', value: 78.1, weight: 0.15 },
        { name: 'AI_cross (Cross-Val)', value: 73.9, weight: 0.05 }
      ]
    },
    {
      id: 'vppi',
      name: 'VPPI - Viral Susceptibility',
      score: 45.7,
      riskLevel: 'low',
      confidence: 92.3,
      lastUpdated: '2024-01-15 14:31:45',
      components: [
        { name: 'HGI (Host Genomic)', value: 42.1, weight: 0.35 },
        { name: 'IMM (Immune Markers)', value: 48.9, weight: 0.30 },
        { name: 'ENV (Exposure)', value: 46.3, weight: 0.25 },
        { name: 'DEM (Demographics)', value: 47.2, weight: 0.10 }
      ]
    },
    {
      id: 'esrs',
      name: 'ESRS - Environmental Sensitivity',
      score: 58.4,
      riskLevel: 'moderate',
      confidence: 87.1,
      lastUpdated: '2024-01-15 14:30:22',
      components: [
        { name: 'GEN (Genetic Variants)', value: 55.7, weight: 0.30 },
        { name: 'GEO (Geographic)', value: 62.1, weight: 0.25 },
        { name: 'LIFE (Lifestyle)', value: 59.8, weight: 0.25 },
        { name: 'AI_long (Longitudinal)', value: 56.3, weight: 0.20 }
      ]
    },
    {
      id: 'mdrf',
      name: 'MDRF - Multi-Dimensional Fusion',
      score: 61.8,
      riskLevel: 'moderate',
      confidence: 94.7,
      lastUpdated: '2024-01-15 14:33:12',
      components: [
        { name: 'Cardiac Risk', value: 72.3, weight: 0.25 },
        { name: 'Cancer Risk', value: 54.2, weight: 0.25 },
        { name: 'Diabetes Risk', value: 67.9, weight: 0.20 },
        { name: 'VPPI Score', value: 45.7, weight: 0.15 },
        { name: 'ESRS Score', value: 58.4, weight: 0.15 }
      ]
    }
  ];

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'low': return 'text-green-600 bg-green-100';
      case 'moderate': return 'text-amber-600 bg-amber-100';
      case 'high': return 'text-orange-600 bg-orange-100';
      case 'critical': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getProgressColor = (level: string) => {
    switch (level) {
      case 'low': return 'bg-green-500';
      case 'moderate': return 'bg-amber-500';
      case 'high': return 'bg-orange-500';
      case 'critical': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const handleRecalculate = async () => {
    setIsCalculating(true);
    // Simulate calculation time
    await new Promise(resolve => setTimeout(resolve, 3000));
    setIsCalculating(false);
  };

  return (
    <div className="space-y-6">
      <Card className="border-gradient bg-gradient-to-r from-green-50 to-blue-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-green-600" />
              Proprietary Formula Outputs
            </div>
            <Button 
              onClick={handleRecalculate}
              disabled={isCalculating}
              variant="outline"
              size="sm"
            >
              {isCalculating ? (
                <>
                  <RefreshCw className="h-3 w-3 mr-1 animate-spin" />
                  Calculating...
                </>
              ) : (
                <>
                  <RefreshCw className="h-3 w-3 mr-1" />
                  Recalculate
                </>
              )}
            </Button>
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Real-time results from Forecura proprietary genomic risk assessment algorithms
          </p>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-1">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <span>All formulas active</span>
            </div>
            <div className="flex items-center gap-1">
              <Clock className="h-4 w-4 text-blue-600" />
              <span>Last sync: 2 min ago</span>
            </div>
            <div className="flex items-center gap-1">
              <Target className="h-4 w-4 text-purple-600" />
              <span>Cross-validation: 94.2%</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {formulaResults.map((result) => (
          <Card key={result.id} className="border-2">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {result.id.includes('crsf') && <Calculator className="h-4 w-4 text-blue-600" />}
                  {result.id.includes('vppi') && <Shield className="h-4 w-4 text-red-600" />}
                  {result.id.includes('esrs') && <Globe className="h-4 w-4 text-green-600" />}
                  {result.id.includes('mdrf') && <TrendingUp className="h-4 w-4 text-purple-600" />}
                  <span className="text-base">{result.name}</span>
                </div>
                <Badge className={getRiskColor(result.riskLevel)} variant="secondary">
                  {result.riskLevel.toUpperCase()}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Risk Score</span>
                  <span className="text-lg font-bold">{result.score.toFixed(1)}</span>
                </div>
                <Progress 
                  value={result.score} 
                  className="h-3"
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>0 (Low Risk)</span>
                  <span>100 (High Risk)</span>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Confidence</span>
                  <span className="text-sm">{result.confidence.toFixed(1)}%</span>
                </div>
                <Progress value={result.confidence} className="h-2" />
              </div>

              <Separator />

              <div className="space-y-3">
                <h5 className="text-sm font-medium">Component Breakdown</h5>
                {result.components.map((component, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-medium">{component.name}</span>
                      <div className="flex items-center gap-2">
                        <span>w: {component.weight}</span>
                        <span className="font-medium">{component.value.toFixed(1)}</span>
                      </div>
                    </div>
                    <Progress value={component.value} className="h-1" />
                  </div>
                ))}
              </div>

              <Separator />

              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Updated: {result.lastUpdated}</span>
                <Badge variant="outline" className="text-xs">
                  Live
                </Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-2 border-dashed border-amber-300 bg-amber-50/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-amber-800">
            <AlertTriangle className="h-5 w-5" />
            Clinical Interpretation Guidelines
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-amber-700">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h5 className="font-medium mb-2">Risk Levels</h5>
              <ul className="space-y-1 text-xs">
                <li><strong>Low (0-40):</strong> Standard monitoring recommended</li>
                <li><strong>Moderate (41-70):</strong> Enhanced screening protocols</li>
                <li><strong>High (71-85):</strong> Intensive monitoring required</li>
                <li><strong>Critical (86-100):</strong> Immediate clinical evaluation</li>
              </ul>
            </div>
            <div>
              <h5 className="font-medium mb-2">Confidence Thresholds</h5>
              <ul className="space-y-1 text-xs">
                <li><strong>&gt;90%:</strong> High confidence, actionable results</li>
                <li><strong>80-90%:</strong> Moderate confidence, consider additional testing</li>
                <li><strong>&lt;80%:</strong> Low confidence, require clinical correlation</li>
              </ul>
            </div>
          </div>
          <p className="text-xs mt-3 p-2 bg-amber-100 rounded">
            <strong>Note:</strong> These scores are for research and clinical decision support only. 
            Always correlate with clinical presentation and additional diagnostic testing.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};