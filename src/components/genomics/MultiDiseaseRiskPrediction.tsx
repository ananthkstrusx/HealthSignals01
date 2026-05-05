import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Heart, Brain, Target, Activity, TrendingUp, AlertTriangle,
  Shield, Calculator, BarChart3, Users, Microscope
} from 'lucide-react';
import { AIIndicatorBadge, AIDisclaimerBanner } from '@/components/ai';

const MultiDiseaseRiskPrediction: React.FC = () => {
  const [selectedDisease, setSelectedDisease] = useState('cardiovascular');
  
  const diseaseModels = {
    cardiovascular: {
      name: 'Cardiovascular Disease',
      icon: Heart,
      color: 'text-red-600',
      bgColor: 'bg-red-50',
      borderColor: 'border-red-200',
      riskScore: 0.23,
      riskLevel: 'Low',
      confidence: 0.94,
      factors: [
        { name: 'Genetic Variants', weight: 0.35, value: 'APOE ε3/ε3, LDL-R normal' },
        { name: 'Demographics', weight: 0.25, value: 'Age: 45, Male, European' },
        { name: 'Clinical Data', weight: 0.25, value: 'BP: 125/80, Cholesterol: 180' },
        { name: 'Lifestyle', weight: 0.15, value: 'Active, Non-smoker' }
      ],
      recommendations: [
        'Continue regular exercise routine',
        'Monitor cholesterol levels annually',
        'Consider Mediterranean diet',
        'Annual cardiac screening recommended'
      ]
    },
    diabetes: {
      name: 'Type 2 Diabetes',
      icon: Activity,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200',
      riskScore: 0.45,
      riskLevel: 'Moderate',
      confidence: 0.91,
      factors: [
        { name: 'Genetic Variants', weight: 0.30, value: 'TCF7L2 risk variant present' },
        { name: 'Demographics', weight: 0.20, value: 'Family history positive' },
        { name: 'Clinical Data', weight: 0.35, value: 'HbA1c: 5.8%, BMI: 27' },
        { name: 'Lifestyle', weight: 0.15, value: 'Sedentary, High carb diet' }
      ],
      recommendations: [
        'Implement lifestyle modifications',
        'Monitor HbA1c every 6 months',
        'Consider metformin prophylaxis',
        'Nutritionist consultation recommended'
      ]
    },
    cancer: {
      name: 'Cancer Risk',
      icon: Target,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      borderColor: 'border-purple-200',
      riskScore: 0.18,
      riskLevel: 'Low',
      confidence: 0.88,
      factors: [
        { name: 'Genetic Variants', weight: 0.40, value: 'BRCA1/2 normal, TP53 wild-type' },
        { name: 'Demographics', weight: 0.20, value: 'Age: 45, No family history' },
        { name: 'Environmental', weight: 0.25, value: 'Low pollution exposure' },
        { name: 'Lifestyle', weight: 0.15, value: 'Non-smoker, Moderate alcohol' }
      ],
      recommendations: [
        'Standard screening protocols',
        'Annual dermatologic examination',
        'Maintain healthy lifestyle',
        'Consider genetic counseling if family history develops'
      ]
    },
    autism: {
      name: 'Autism Spectrum',
      icon: Brain,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      borderColor: 'border-green-200',
      riskScore: 0.12,
      riskLevel: 'Very Low',
      confidence: 0.85,
      factors: [
        { name: 'Genetic Variants', weight: 0.45, value: 'CNTNAP2, SHANK3 normal' },
        { name: 'Demographics', weight: 0.25, value: 'No family history' },
        { name: 'Prenatal Factors', weight: 0.20, value: 'Normal development' },
        { name: 'Environmental', weight: 0.10, value: 'Low risk exposures' }
      ],
      recommendations: [
        'Standard developmental monitoring',
        'No additional screening needed',
        'Maintain healthy prenatal environment for future pregnancies',
        'Consider assessment if concerns arise'
      ]
    }
  };

  const currentModel = diseaseModels[selectedDisease as keyof typeof diseaseModels];
  const IconComponent = currentModel.icon;

  const getRiskColor = (level: string) => {
    switch (level.toLowerCase()) {
      case 'very low':
      case 'low': return 'text-green-600 dark:text-green-400 bg-green-500/10';
      case 'moderate': return 'text-yellow-600 dark:text-yellow-400 bg-yellow-500/10';
      case 'high': return 'text-orange-600 dark:text-orange-400 bg-orange-500/10';
      case 'very high': return 'text-destructive bg-destructive/10';
      default: return 'text-muted-foreground bg-muted';
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Multi-Disease Risk Prediction Models
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            Comprehensive risk assessment using Forecura's proprietary algorithms integrating genetics, demographics, clinical data, and environmental factors.
          </p>
          
          <Tabs defaultValue="analysis" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="analysis">Risk Analysis</TabsTrigger>
              <TabsTrigger value="models">Disease Models</TabsTrigger>
              <TabsTrigger value="population">Population Data</TabsTrigger>
              <TabsTrigger value="validation">Validation</TabsTrigger>
            </TabsList>
            
            <TabsContent value="analysis" className="space-y-6">
              {/* Disease Selection */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {Object.entries(diseaseModels).map(([key, model]) => {
                  const IconComp = model.icon;
                  return (
                    <Button
                      key={key}
                      variant={selectedDisease === key ? "default" : "outline"}
                      onClick={() => setSelectedDisease(key)}
                      className="h-auto p-3 flex flex-col items-center gap-2"
                    >
                      <IconComp className="h-5 w-5" />
                      <span className="text-xs">{model.name}</span>
                    </Button>
                  );
                })}
              </div>

              {/* Selected Disease Analysis */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className={`${currentModel.borderColor} ${currentModel.bgColor}`}>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <IconComponent className={`h-5 w-5 ${currentModel.color}`} />
                      {currentModel.name} Risk Assessment
                      <AIIndicatorBadge />
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="text-center space-y-2">
                      <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
                        <Shield className="h-3 w-3 text-primary/70" />
                        Estimated Risk Score (AI Indicator)
                      </div>
                      <div className="text-4xl font-bold">{(currentModel.riskScore * 100).toFixed(1)}%</div>
                      <Badge className={getRiskColor(currentModel.riskLevel)}>
                        {currentModel.riskLevel} Risk
                      </Badge>
                      <p className="text-sm text-muted-foreground">
                        Confidence: {(currentModel.confidence * 100).toFixed(1)}%
                      </p>
                    </div>
                    <AIDisclaimerBanner compact />

                    <div className="space-y-3">
                      <h4 className="font-medium">Risk Factors Breakdown</h4>
                      {currentModel.factors.map((factor, index) => (
                        <div key={index} className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-sm font-medium">{factor.name}</span>
                            <span className="text-sm text-muted-foreground">
                              {(factor.weight * 100).toFixed(0)}%
                            </span>
                          </div>
                          <Progress value={factor.weight * 100} className="h-2" />
                          <p className="text-xs text-muted-foreground">{factor.value}</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="h-5 w-5" />
                      Clinical Recommendations
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-3">
                      {currentModel.recommendations.map((recommendation, index) => (
                        <div key={index} className="flex items-start gap-3 p-3 bg-muted rounded-lg">
                          <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                            <span className="text-xs font-medium">{index + 1}</span>
                          </div>
                          <p className="text-sm">{recommendation}</p>
                        </div>
                      ))}
                    </div>

                    <div className="pt-4 border-t">
                      <div className="flex gap-2">
                        <Button size="sm">
                          <Calculator className="w-4 h-4 mr-2" />
                          Recalculate Risk
                        </Button>
                        <Button variant="outline" size="sm">
                          <BarChart3 className="w-4 h-4 mr-2" />
                          View Trends
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="models" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.entries(diseaseModels).map(([key, model]) => {
                  const IconComp = model.icon;
                  return (
                    <Card key={key} className={`${model.borderColor} hover:shadow-md transition-shadow`}>
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3 mb-3">
                          <IconComp className={`h-6 w-6 ${model.color}`} />
                          <div>
                            <h4 className="font-medium">{model.name}</h4>
                            <Badge className={getRiskColor(model.riskLevel)}>
                              {model.riskLevel} Risk
                            </Badge>
                          </div>
                        </div>
                        
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span>Risk Score:</span>
                            <span className="font-medium">{(model.riskScore * 100).toFixed(1)}%</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span>Confidence:</span>
                            <span className="font-medium">{(model.confidence * 100).toFixed(1)}%</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </TabsContent>

            <TabsContent value="population" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Population-Aware Risk Modeling
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <h4 className="font-medium">Ancestry Calibration</h4>
                      <p className="text-sm text-muted-foreground">
                        Risk models calibrated for European ancestry with population-specific allele frequencies and effect sizes.
                      </p>
                    </div>
                    
                    <div className="space-y-2">
                      <h4 className="font-medium">Age Stratification</h4>
                      <p className="text-sm text-muted-foreground">
                        Age-specific risk curves accounting for changing disease prevalence and genetic penetrance over time.
                      </p>
                    </div>
                    
                    <div className="space-y-2">
                      <h4 className="font-medium">Gender Differences</h4>
                      <p className="text-sm text-muted-foreground">
                        Sex-specific genetic effects and hormonal influences integrated into risk calculations.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="validation" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Microscope className="h-5 w-5" />
                    Model Validation & Performance
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <h4 className="font-medium">Internal Validation</h4>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-sm">Cross-validation AUC</span>
                          <span className="font-medium">0.91</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm">Calibration Slope</span>
                          <span className="font-medium">0.98</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm">Net Reclassification</span>
                          <span className="font-medium">0.15</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <h4 className="font-medium">External Validation</h4>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-sm">UK Biobank AUC</span>
                          <span className="font-medium">0.89</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm">All of Us AUC</span>
                          <span className="font-medium">0.87</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm">Real-World Validation</span>
                          <span className="font-medium">0.85</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export { MultiDiseaseRiskPrediction };