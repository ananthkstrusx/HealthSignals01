import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  AlertTriangle, 
  Heart, 
  Calculator,
  TrendingUp,
  Shield,
  Activity
} from 'lucide-react';

interface RiskFactors {
  age: number;
  gender: 'male' | 'female';
  smoking: boolean;
  diabetes: boolean;
  hypertension: boolean;
  familyHistory: boolean;
  bmi: number;
}

interface RiskScores {
  overallRisk: number;
  miRisk: number;
  strokeRisk: number;
  heartFailureRisk: number;
  riskLevel: 'Low' | 'Moderate' | 'High';
  recommendations: string[];
}

export const RiskAssessmentPanel: React.FC = () => {
  const [riskFactors, setRiskFactors] = useState<RiskFactors>({
    age: 45,
    gender: 'male',
    smoking: false,
    diabetes: false,
    hypertension: false,
    familyHistory: false,
    bmi: 24.5
  });
  
  const [riskScores, setRiskScores] = useState<RiskScores | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  const calculateRisk = async () => {
    setIsCalculating(true);
    
    // Simulate risk calculation
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Mock risk calculation based on factors
    let baseRisk = 15;
    
    if (riskFactors.age > 65) baseRisk += 20;
    else if (riskFactors.age > 55) baseRisk += 10;
    
    if (riskFactors.gender === 'male') baseRisk += 5;
    if (riskFactors.smoking) baseRisk += 15;
    if (riskFactors.diabetes) baseRisk += 20;
    if (riskFactors.hypertension) baseRisk += 15;
    if (riskFactors.familyHistory) baseRisk += 10;
    if (riskFactors.bmi > 30) baseRisk += 10;
    else if (riskFactors.bmi > 25) baseRisk += 5;

    const overallRisk = Math.min(baseRisk, 95);
    
    setRiskScores({
      overallRisk,
      miRisk: Math.max(overallRisk - 5, 5),
      strokeRisk: Math.max(overallRisk - 8, 3),
      heartFailureRisk: Math.max(overallRisk - 10, 2),
      riskLevel: overallRisk < 20 ? 'Low' : overallRisk < 40 ? 'Moderate' : 'High',
      recommendations: [
        'Regular cardiovascular exercise (30 min, 5x/week)',
        'Mediterranean-style diet with reduced sodium',
        'Regular blood pressure monitoring',
        'Annual cardiac screening',
        'Stress management techniques'
      ]
    });
    
    setIsCalculating(false);
  };

  const getRiskColor = (risk: number) => {
    if (risk < 20) return 'text-green-600';
    if (risk < 40) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getRiskLevelColor = (level: string) => {
    switch (level) {
      case 'Low':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'Moderate':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'High':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Risk Factors Input */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-united-navy dark:text-united-gold" />
            Cardiovascular Risk Assessment
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="age">Age</Label>
              <Input
                id="age"
                type="number"
                value={riskFactors.age}
                onChange={(e) => setRiskFactors(prev => ({ ...prev, age: parseInt(e.target.value) || 0 }))}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="gender">Gender</Label>
              <Select 
                value={riskFactors.gender} 
                onValueChange={(value: 'male' | 'female') => 
                  setRiskFactors(prev => ({ ...prev, gender: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="bmi">BMI</Label>
              <Input
                id="bmi"
                type="number"
                step="0.1"
                value={riskFactors.bmi}
                onChange={(e) => setRiskFactors(prev => ({ ...prev, bmi: parseFloat(e.target.value) || 0 }))}
              />
            </div>
          </div>

          <div className="space-y-3">
            <Label>Risk Factors</Label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { key: 'smoking', label: 'Current Smoker' },
                { key: 'diabetes', label: 'Diabetes' },
                { key: 'hypertension', label: 'Hypertension' },
                { key: 'familyHistory', label: 'Family History of CVD' }
              ].map(factor => (
                <label key={factor.key} className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={riskFactors[factor.key as keyof RiskFactors] as boolean}
                    onChange={(e) => setRiskFactors(prev => ({ 
                      ...prev, 
                      [factor.key]: e.target.checked 
                    }))}
                    className="rounded border-gray-300"
                  />
                  <span className="text-sm">{factor.label}</span>
                </label>
              ))}
            </div>
          </div>

          <Button onClick={calculateRisk} disabled={isCalculating} className="w-full">
            {isCalculating ? 'Calculating Risk...' : 'Calculate Cardiovascular Risk'}
          </Button>
        </CardContent>
      </Card>

      {/* Risk Results */}
      {riskScores && (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Heart className="h-5 w-5 text-united-navy dark:text-united-gold" />
                  Risk Assessment Results
                </span>
                <Badge 
                  variant="outline" 
                  className={getRiskLevelColor(riskScores.riskLevel)}
                >
                  {riskScores.riskLevel} Risk
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Overall Risk Score */}
              <div className="text-center space-y-2">
                <div className={`text-4xl font-bold ${getRiskColor(riskScores.overallRisk)}`}>
                  {riskScores.overallRisk}%
                </div>
                <div className="text-muted-foreground">
                  10-Year Cardiovascular Event Risk
                </div>
                <Progress value={riskScores.overallRisk} className="w-full" />
              </div>

              {/* Specific Risk Scores */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="border rounded-lg p-3 text-center">
                  <div className={`text-2xl font-bold ${getRiskColor(riskScores.miRisk)}`}>
                    {riskScores.miRisk}%
                  </div>
                  <div className="text-sm text-muted-foreground">MI Risk</div>
                </div>
                
                <div className="border rounded-lg p-3 text-center">
                  <div className={`text-2xl font-bold ${getRiskColor(riskScores.strokeRisk)}`}>
                    {riskScores.strokeRisk}%
                  </div>
                  <div className="text-sm text-muted-foreground">Stroke Risk</div>
                </div>
                
                <div className="border rounded-lg p-3 text-center">
                  <div className={`text-2xl font-bold ${getRiskColor(riskScores.heartFailureRisk)}`}>
                    {riskScores.heartFailureRisk}%
                  </div>
                  <div className="text-sm text-muted-foreground">Heart Failure Risk</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Recommendations */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-united-navy dark:text-united-gold" />
                Personalized Recommendations
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {riskScores.recommendations.map((recommendation, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 border rounded-lg">
                    <Activity className="h-4 w-4 text-united-navy dark:text-united-gold mt-0.5 flex-shrink-0" />
                    <span className="text-sm">{recommendation}</span>
                  </div>
                ))}
              </div>
              
              <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h4 className="font-medium text-blue-900 mb-2">Next Steps</h4>
                <p className="text-sm text-blue-800">
                  Based on your {riskScores.riskLevel.toLowerCase()} cardiovascular risk profile, 
                  we recommend discussing these results with your healthcare provider and 
                  implementing the suggested lifestyle modifications.
                </p>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};