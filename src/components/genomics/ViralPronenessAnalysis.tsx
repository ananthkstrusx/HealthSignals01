import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Bug, Shield, AlertTriangle, Activity, TrendingUp, 
  Microscope, Brain, Heart, Thermometer, Wind
} from 'lucide-react';

const ViralPronenessAnalysis: React.FC = () => {
  const [selectedVirus, setSelectedVirus] = useState('covid19');
  
  const viralModels = {
    covid19: {
      name: 'COVID-19',
      fullName: 'SARS-CoV-2 Susceptibility',
      icon: Bug,
      color: 'text-red-600',
      bgColor: 'bg-red-50',
      borderColor: 'border-red-200',
      susceptibilityScore: 0.34,
      severityRisk: 0.28,
      riskLevel: 'Moderate',
      confidence: 0.92,
      keyVariants: [
        { gene: 'ACE2', variant: 'rs73635825', effect: 'Protective', impact: 'Low binding affinity' },
        { gene: 'TMPRSS2', variant: 'rs12329760', effect: 'Risk', impact: 'Enhanced viral entry' },
        { gene: 'IFITM3', variant: 'rs12252-C', effect: 'Protective', impact: 'Improved antiviral response' },
        { gene: 'OAS1', variant: 'rs10774671', effect: 'Protective', impact: 'Enhanced interferon response' }
      ],
      hlaTypes: [
        { allele: 'HLA-A*02:01', effect: 'Protective', description: 'Strong CD8+ T-cell response' },
        { allele: 'HLA-B*46:01', effect: 'Risk', description: 'Poor viral peptide presentation' },
        { allele: 'HLA-DRB1*04:01', effect: 'Neutral', description: 'Average CD4+ response' }
      ],
      recommendations: [
        'Enhanced vaccination schedule recommended',
        'Consider prophylactic treatments during outbreaks',
        'Monitor for early symptoms and test promptly',
        'Maintain strict hygiene and social distancing measures'
      ]
    },
    influenza: {
      name: 'Influenza',
      fullName: 'Seasonal Influenza Susceptibility',
      icon: Wind,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200',
      susceptibilityScore: 0.42,
      severityRisk: 0.31,
      riskLevel: 'Moderate',
      confidence: 0.88,
      keyVariants: [
        { gene: 'IFITM3', variant: 'rs12252-T', effect: 'Risk', impact: 'Reduced antiviral activity' },
        { gene: 'MX1', variant: 'rs464138', effect: 'Protective', impact: 'Enhanced antiviral response' },
        { gene: 'TLR3', variant: 'rs3775291', effect: 'Risk', impact: 'Impaired viral recognition' },
        { gene: 'IRF7', variant: 'rs1061502', effect: 'Protective', impact: 'Strong interferon response' }
      ],
      hlaTypes: [
        { allele: 'HLA-A*24:02', effect: 'Protective', description: 'Broad influenza recognition' },
        { allele: 'HLA-B*35:01', effect: 'Risk', description: 'Limited cross-strain immunity' },
        { allele: 'HLA-DRB1*07:01', effect: 'Protective', description: 'Strong helper T-cell response' }
      ],
      recommendations: [
        'Annual influenza vaccination strongly recommended',
        'Consider antiviral prophylaxis during high-risk periods',
        'Monitor for complications in respiratory infections',
        'Maintain good respiratory hygiene practices'
      ]
    },
    respiratory: {
      name: 'RSV/Rhinovirus',
      fullName: 'Respiratory Virus Susceptibility',
      icon: Thermometer,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      borderColor: 'border-green-200',
      susceptibilityScore: 0.25,
      severityRisk: 0.18,
      riskLevel: 'Low',
      confidence: 0.85,
      keyVariants: [
        { gene: 'CDHR3', variant: 'rs6967330', effect: 'Risk', impact: 'Enhanced rhinovirus binding' },
        { gene: 'ORMDL3', variant: 'rs7216389', effect: 'Risk', impact: 'Increased airway inflammation' },
        { gene: 'IL13', variant: 'rs20541', effect: 'Risk', impact: 'Enhanced Th2 response' },
        { gene: 'GSDMB', variant: 'rs11078928', effect: 'Neutral', impact: 'Variable response' }
      ],
      hlaTypes: [
        { allele: 'HLA-A*01:01', effect: 'Protective', description: 'Good viral clearance' },
        { allele: 'HLA-B*08:01', effect: 'Neutral', description: 'Average immune response' },
        { allele: 'HLA-DQB1*02:01', effect: 'Risk', description: 'Prolonged viral shedding' }
      ],
      recommendations: [
        'Standard respiratory hygiene measures sufficient',
        'Monitor for asthma exacerbations during viral seasons',
        'Consider early intervention for respiratory symptoms',
        'Maintain good overall respiratory health'
      ]
    },
    hepatitis: {
      name: 'Hepatitis B/C',
      fullName: 'Hepatitis Virus Susceptibility',
      icon: Heart,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-50',
      borderColor: 'border-yellow-200',
      susceptibilityScore: 0.38,
      severityRisk: 0.35,
      riskLevel: 'Moderate',
      confidence: 0.91,
      keyVariants: [
        { gene: 'HLA-DPA1', variant: 'rs3077', effect: 'Protective', impact: 'Enhanced viral clearance' },
        { gene: 'HLA-DPB1', variant: 'rs9277535', effect: 'Risk', impact: 'Poor immune response' },
        { gene: 'IFNL3', variant: 'rs12979860', effect: 'Protective', impact: 'Good treatment response' },
        { gene: 'IFNL4', variant: 'rs368234815', effect: 'Risk', impact: 'Chronic infection risk' }
      ],
      hlaTypes: [
        { allele: 'HLA-A*02:01', effect: 'Protective', description: 'Strong cytotoxic response' },
        { allele: 'HLA-B*44:02', effect: 'Protective', description: 'Effective viral clearance' },
        { allele: 'HLA-DRB1*13:01', effect: 'Risk', description: 'Weak helper T-cell response' }
      ],
      recommendations: [
        'Hepatitis B vaccination strongly recommended',
        'Regular screening for hepatitis C if at risk',
        'Avoid sharing needles or personal items',
        'Consider prophylactic treatment if high exposure risk'
      ]
    }
  };

  const currentModel = viralModels[selectedVirus as keyof typeof viralModels];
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

  const getEffectColor = (effect: string) => {
    switch (effect.toLowerCase()) {
      case 'protective': return 'text-green-600 dark:text-green-400 bg-green-500/10';
      case 'risk': return 'text-destructive bg-destructive/10';
      case 'neutral': return 'text-muted-foreground bg-muted';
      default: return 'text-muted-foreground bg-muted';
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bug className="h-5 w-5" />
            Viral Susceptibility & Proneness Analysis
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            Comprehensive viral susceptibility assessment using host genetics, HLA typing, demographics, and environmental factors including COVID-19, influenza, and other respiratory viruses.
          </p>
          
          <Tabs defaultValue="analysis" className="w-full">
            <div className="relative w-full overflow-hidden">
              <div className="overflow-x-auto scrollbar-hide">
                <TabsList className="inline-flex md:grid md:grid-cols-4 gap-1 h-auto p-1 w-full md:w-auto min-w-full">
                  <TabsTrigger value="analysis" className="px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">Viral Analysis</TabsTrigger>
                  <TabsTrigger value="genetics" className="px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">Host Genetics</TabsTrigger>
                  <TabsTrigger value="immune" className="px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">Immune Profile</TabsTrigger>
                  <TabsTrigger value="monitoring" className="px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">Monitoring</TabsTrigger>
                </TabsList>
              </div>
            </div>
            
            <TabsContent value="analysis" className="space-y-6">
              {/* Virus Selection */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {Object.entries(viralModels).map(([key, model]) => {
                  const IconComp = model.icon;
                  return (
                    <Button
                      key={key}
                      variant={selectedVirus === key ? "default" : "outline"}
                      onClick={() => setSelectedVirus(key)}
                      className="h-auto p-3 flex flex-col items-center gap-2"
                    >
                      <IconComp className="h-5 w-5" />
                      <span className="text-xs">{model.name}</span>
                    </Button>
                  );
                })}
              </div>

              {/* Selected Virus Analysis */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className={`${currentModel.borderColor} ${currentModel.bgColor}`}>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <IconComponent className={`h-5 w-5 ${currentModel.color}`} />
                      {currentModel.fullName}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center space-y-2">
                        <div className="text-2xl font-bold">{(currentModel.susceptibilityScore * 100).toFixed(1)}%</div>
                        <p className="text-sm text-muted-foreground">Susceptibility Risk</p>
                      </div>
                      <div className="text-center space-y-2">
                        <div className="text-2xl font-bold">{(currentModel.severityRisk * 100).toFixed(1)}%</div>
                        <p className="text-sm text-muted-foreground">Severity Risk</p>
                      </div>
                    </div>

                    <div className="text-center">
                      <Badge className={getRiskColor(currentModel.riskLevel)}>
                        {currentModel.riskLevel} Overall Risk
                      </Badge>
                      <p className="text-sm text-muted-foreground mt-2">
                        Model Confidence: {(currentModel.confidence * 100).toFixed(1)}%
                      </p>
                    </div>

                    <div className="space-y-3">
                      <h4 className="font-medium">Key Genetic Variants</h4>
                      {currentModel.keyVariants.slice(0, 3).map((variant, index) => (
                        <div key={index} className="flex items-center justify-between p-2 bg-white rounded border">
                          <div>
                            <p className="text-sm font-medium">{variant.gene}</p>
                            <p className="text-xs text-muted-foreground">{variant.variant}</p>
                          </div>
                          <Badge variant="outline" className={getEffectColor(variant.effect)}>
                            {variant.effect}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Shield className="h-5 w-5" />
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
                          <Microscope className="w-4 h-4 mr-2" />
                          Update Analysis
                        </Button>
                        <Button variant="outline" size="sm">
                          <TrendingUp className="w-4 h-4 mr-2" />
                          View Trends
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="genetics" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Microscope className="h-5 w-5" />
                    Host Genetic Factors - {currentModel.name}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <h4 className="font-medium">Genetic Variants</h4>
                      <div className="space-y-3">
                        {currentModel.keyVariants.map((variant, index) => (
                          <div key={index} className="p-3 border rounded-lg">
                            <div className="flex items-center justify-between mb-2">
                              <span className="font-medium">{variant.gene}</span>
                              <Badge variant="outline" className={getEffectColor(variant.effect)}>
                                {variant.effect}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground mb-1">{variant.variant}</p>
                            <p className="text-xs text-muted-foreground">{variant.impact}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h4 className="font-medium">Polygenic Risk Score</h4>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-sm">Raw PRS</span>
                          <span className="font-medium">2.34</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm">Population Percentile</span>
                          <span className="font-medium">67th</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm">Ancestry-Adjusted</span>
                          <span className="font-medium">1.89</span>
                        </div>
                        <Progress value={67} className="h-2" />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="immune" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Brain className="h-5 w-5" />
                    HLA Typing & Immune Profile
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <h4 className="font-medium">HLA Allotypes</h4>
                      <div className="space-y-3">
                        {currentModel.hlaTypes.map((hla, index) => (
                          <div key={index} className="p-3 border rounded-lg">
                            <div className="flex items-center justify-between mb-2">
                              <span className="font-medium">{hla.allele}</span>
                              <Badge variant="outline" className={getEffectColor(hla.effect)}>
                                {hla.effect}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">{hla.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h4 className="font-medium">Immune Response Profile</h4>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-sm">Innate Immunity</span>
                          <Badge variant="outline" className="text-green-600 bg-green-100">Strong</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm">CD8+ T-cell Response</span>
                          <Badge variant="outline" className="text-yellow-600 bg-yellow-100">Moderate</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm">CD4+ T-cell Response</span>
                          <Badge variant="outline" className="text-green-600 bg-green-100">Strong</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm">Antibody Response</span>
                          <Badge variant="outline" className="text-green-600 bg-green-100">Strong</Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="monitoring" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Activity className="h-5 w-5" />
                    Viral Exposure Monitoring
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <h4 className="font-medium">Current Alerts</h4>
                      <div className="space-y-3">
                        <div className="flex items-center gap-3 p-3 bg-yellow-50 border-yellow-200 border rounded-lg">
                          <AlertTriangle className="h-5 w-5 text-yellow-600" />
                          <div>
                            <p className="text-sm font-medium">Seasonal Flu Activity High</p>
                            <p className="text-xs text-muted-foreground">Consider enhanced precautions</p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-3 p-3 bg-blue-50 border-blue-200 border rounded-lg">
                          <Activity className="h-5 w-5 text-blue-600" />
                          <div>
                            <p className="text-sm font-medium">COVID-19 Variant Monitoring</p>
                            <p className="text-xs text-muted-foreground">New variant detected in region</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h4 className="font-medium">Preventive Measures</h4>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-sm">Last Influenza Vaccination</span>
                          <span className="text-sm text-muted-foreground">2024-09-15</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm">COVID-19 Booster Status</span>
                          <Badge variant="outline" className="text-green-600 bg-green-100">Up to Date</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm">Hepatitis B Vaccination</span>
                          <Badge variant="outline" className="text-green-600 bg-green-100">Complete</Badge>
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

export { ViralPronenessAnalysis };