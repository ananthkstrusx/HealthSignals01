import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Users, Globe, TrendingUp, BarChart3, Target, 
  Heart, Brain, Shield, Activity, CheckCircle
} from 'lucide-react';

interface PopulationData {
  ethnicity: string;
  ageGroup: string;
  fwcScore: number;
  equityMetrics: {
    auroc: number;
    ppv: number;
    npv: number;
    sensitivity: number;
    specificity: number;
  };
  representationScore: number;
}

interface EthnicityAnalysis {
  code: string;
  name: string;
  sampleSize: number;
  representationLevel: 'Excellent' | 'Good' | 'Fair' | 'Poor';
  performanceScore: number;
  keyVariants: string[];
  specificRisks: string[];
}

export const PopulationFactors: React.FC = () => {
  const [populationData, setPopulationData] = useState<PopulationData>({
    ethnicity: 'Mixed',
    ageGroup: 'Young Adult',
    fwcScore: 0,
    equityMetrics: {
      auroc: 0,
      ppv: 0,
      npv: 0,
      sensitivity: 0,
      specificity: 0
    },
    representationScore: 0
  });

  const [ethnicityAnalyses, setEthnicityAnalyses] = useState<EthnicityAnalysis[]>([]);

  useEffect(() => {
    // Simulate population-aware modeling with FWC calculation
    const calculateFWC = () => {
      // Simulate Fairness Weighting Coefficients calculation
      const baseMetrics = {
        auroc: 0.85 + Math.random() * 0.1,
        ppv: 0.78 + Math.random() * 0.15,
        npv: 0.82 + Math.random() * 0.12,
        sensitivity: 0.80 + Math.random() * 0.15,
        specificity: 0.83 + Math.random() * 0.12
      };

      // FWC Score: Weighted combination of equity metrics
      const fwc = (
        baseMetrics.auroc * 0.25 +
        baseMetrics.ppv * 0.20 +
        baseMetrics.npv * 0.20 +
        baseMetrics.sensitivity * 0.175 +
        baseMetrics.specificity * 0.175
      ) * 100;

      const representation = 75 + Math.random() * 20;

      setPopulationData({
        ethnicity: ['EUR', 'AFR', 'EAS', 'SAS', 'MENA', 'AMR', 'Indigenous', 'Admixed'][Math.floor(Math.random() * 8)],
        ageGroup: ['Pediatric', 'Adolescent', 'Young Adult', 'Middle Age', 'Senior', 'Elderly'][Math.floor(Math.random() * 6)],
        fwcScore: fwc,
        equityMetrics: baseMetrics,
        representationScore: representation
      });

      // Generate ethnicity-specific analyses
      const ethnicities: EthnicityAnalysis[] = [
        {
          code: 'EUR',
          name: 'European',
          sampleSize: 45000,
          representationLevel: 'Excellent',
          performanceScore: 87.2,
          keyVariants: ['APOE4', 'BRCA1/2', 'LDLR', 'CFTR'],
          specificRisks: ['Cardiovascular disease', 'Breast cancer', 'Cystic fibrosis']
        },
        {
          code: 'AFR',
          name: 'African',
          sampleSize: 28000,
          representationLevel: 'Good',
          performanceScore: 84.8,
          keyVariants: ['HbS', 'APOL1', 'G6PD', 'DARC'],
          specificRisks: ['Sickle cell disease', 'Kidney disease', 'Malaria resistance']
        },
        {
          code: 'EAS',
          name: 'East Asian',
          sampleSize: 32000,
          representationLevel: 'Good',
          performanceScore: 85.9,
          keyVariants: ['ALDH2', 'CYP2D6', 'HLA-B*5801', 'ABCB1'],
          specificRisks: ['Alcohol sensitivity', 'Drug metabolism', 'Stevens-Johnson syndrome']
        },
        {
          code: 'SAS',
          name: 'South Asian',
          sampleSize: 18000,
          representationLevel: 'Fair',
          performanceScore: 81.4,
          keyVariants: ['LDLR', 'GCK-MODY', 'CYP2C19', 'TPMT'],
          specificRisks: ['Diabetes', 'Cardiovascular disease', 'Drug response']
        },
        {
          code: 'MENA',
          name: 'Middle Eastern/North African',
          sampleSize: 12000,
          representationLevel: 'Fair',
          performanceScore: 79.7,
          keyVariants: ['FMF', 'G6PD', 'Beta-thalassemia', 'CYP2D6'],
          specificRisks: ['Familial Mediterranean fever', 'Thalassemia', 'G6PD deficiency']
        },
        {
          code: 'AMR',
          name: 'Latino/Hispanic',
          sampleSize: 22000,
          representationLevel: 'Good',
          performanceScore: 83.1,
          keyVariants: ['CYP2D6', 'TPMT', 'VKORC1', 'DPYD'],
          specificRisks: ['Drug metabolism', 'Warfarin sensitivity', '5-FU toxicity']
        },
        {
          code: 'Indigenous',
          name: 'Indigenous/Native',
          sampleSize: 8000,
          representationLevel: 'Poor',
          performanceScore: 76.3,
          keyVariants: ['CPT1A', 'ALDH2', 'CYP2A6', 'GSTM1'],
          specificRisks: ['Cold adaptation', 'Alcohol metabolism', 'Smoking response']
        },
        {
          code: 'Admixed',
          name: 'Admixed Populations',
          sampleSize: 15000,
          representationLevel: 'Fair',
          performanceScore: 80.6,
          keyVariants: ['Complex ancestry markers', 'Population-specific variants'],
          specificRisks: ['Admixture-specific disease patterns', 'Population stratification effects']
        }
      ];

      setEthnicityAnalyses(ethnicities);
    };

    calculateFWC();
    const interval = setInterval(calculateFWC, 45000); // Update every 45 seconds

    return () => clearInterval(interval);
  }, []);

  const getRepresentationColor = (level: string) => {
    switch (level) {
      case 'Excellent': return 'text-green-600 dark:text-green-400 bg-green-500/10';
      case 'Good': return 'text-blue-600 dark:text-blue-400 bg-blue-500/10';
      case 'Fair': return 'text-yellow-600 dark:text-yellow-400 bg-yellow-500/10';
      case 'Poor': return 'text-red-600 dark:text-red-400 bg-red-500/10';
      default: return 'text-muted-foreground bg-muted';
    }
  };

  const getPerformanceColor = (score: number) => {
    if (score >= 85) return 'text-green-600';
    if (score >= 80) return 'text-blue-600';
    if (score >= 75) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-purple-500/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <Users className="h-6 w-6 text-blue-600" />
            Population Factors & Equity Analysis
            <Badge variant="outline" className="ml-auto">
              FWC Engine
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            Ensuring equitable genomic predictions across global populations and age groups using 
            Fairness Weighting Coefficients (FWC) for optimal performance across all demographics.
          </p>
          
          {/* FWC Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-600">{populationData.fwcScore.toFixed(1)}</div>
              <div className="text-sm font-semibold text-blue-700">FWC Score</div>
              <div className="text-xs text-gray-500">Fairness Weighting Coefficient</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">{populationData.representationScore.toFixed(1)}%</div>
              <div className="text-sm font-semibold text-purple-700">Representation</div>
              <div className="text-xs text-gray-500">Population Coverage</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-green-600">{populationData.ethnicity}</div>
              <div className="text-sm font-semibold text-green-700">Current Ancestry</div>
              <div className="text-xs text-gray-500">{populationData.ageGroup} Group</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Equity Metrics Dashboard */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5 text-green-600" />
            Fairness & Equity Metrics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
            <div>
              <div className="text-center mb-3">
                <div className="text-2xl font-bold text-blue-600">
                  {(populationData.equityMetrics.auroc * 100).toFixed(1)}%
                </div>
                <div className="text-sm font-semibold">AUROC</div>
                <div className="text-xs text-gray-500">Area Under ROC</div>
              </div>
              <Progress value={populationData.equityMetrics.auroc * 100} className="h-2" />
            </div>
            
            <div>
              <div className="text-center mb-3">
                <div className="text-2xl font-bold text-purple-600">
                  {(populationData.equityMetrics.ppv * 100).toFixed(1)}%
                </div>
                <div className="text-sm font-semibold">PPV</div>
                <div className="text-xs text-gray-500">Positive Predictive</div>
              </div>
              <Progress value={populationData.equityMetrics.ppv * 100} className="h-2" />
            </div>
            
            <div>
              <div className="text-center mb-3">
                <div className="text-2xl font-bold text-green-600">
                  {(populationData.equityMetrics.npv * 100).toFixed(1)}%
                </div>
                <div className="text-sm font-semibold">NPV</div>
                <div className="text-xs text-gray-500">Negative Predictive</div>
              </div>
              <Progress value={populationData.equityMetrics.npv * 100} className="h-2" />
            </div>
            
            <div>
              <div className="text-center mb-3">
                <div className="text-2xl font-bold text-orange-600">
                  {(populationData.equityMetrics.sensitivity * 100).toFixed(1)}%
                </div>
                <div className="text-sm font-semibold">Sensitivity</div>
                <div className="text-xs text-gray-500">True Positive Rate</div>
              </div>
              <Progress value={populationData.equityMetrics.sensitivity * 100} className="h-2" />
            </div>
            
            <div>
              <div className="text-center mb-3">
                <div className="text-2xl font-bold text-red-600">
                  {(populationData.equityMetrics.specificity * 100).toFixed(1)}%
                </div>
                <div className="text-sm font-semibold">Specificity</div>
                <div className="text-xs text-gray-500">True Negative Rate</div>
              </div>
              <Progress value={populationData.equityMetrics.specificity * 100} className="h-2" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Ethnicity Coverage Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {ethnicityAnalyses.map((ethnicity, index) => (
          <Card key={index}>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Globe className="h-5 w-5 text-blue-600" />
                  {ethnicity.name} ({ethnicity.code})
                </div>
                <Badge variant="outline" className={getRepresentationColor(ethnicity.representationLevel)}>
                  {ethnicity.representationLevel}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-lg font-bold text-blue-600">{ethnicity.sampleSize.toLocaleString()}</div>
                    <div className="text-sm text-muted-foreground">Sample Size</div>
                  </div>
                  <div>
                    <div className={`text-lg font-bold ${getPerformanceColor(ethnicity.performanceScore)}`}>
                      {ethnicity.performanceScore}%
                    </div>
                    <div className="text-sm text-muted-foreground">Performance Score</div>
                  </div>
                </div>
                
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium">Model Performance</span>
                    <span className="text-sm font-bold">{ethnicity.performanceScore}%</span>
                  </div>
                  <Progress value={ethnicity.performanceScore} className="h-2" />
                </div>
                
                <div>
                  <h5 className="font-semibold text-sm mb-2">Key Variants:</h5>
                  <div className="flex flex-wrap gap-1">
                    {ethnicity.keyVariants.map((variant, vIndex) => (
                      <Badge key={vIndex} variant="outline" className="text-xs">
                        {variant}
                      </Badge>
                    ))}
                  </div>
                </div>
                
                <div>
                  <h5 className="font-semibold text-sm mb-2">Population-Specific Risks:</h5>
                  <ul className="text-xs space-y-1">
                    {ethnicity.specificRisks.map((risk, rIndex) => (
                      <li key={rIndex} className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 bg-red-400 rounded-full mt-1.5 flex-shrink-0" />
                        {risk}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Age Stratification Analysis */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-purple-600" />
            Age Stratification Performance
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
            <div className="text-center">
              <div className="text-lg font-bold text-blue-600">92.3%</div>
              <div className="text-sm font-semibold">Pediatric</div>
              <div className="text-xs text-gray-500">0-12 years</div>
              <div className="text-xs mt-1">Rare diseases, congenital</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-purple-600">88.7%</div>
              <div className="text-sm font-semibold">Adolescent</div>
              <div className="text-xs text-gray-500">13-18 years</div>
              <div className="text-xs mt-1">Neuropsychiatric, immune</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-green-600">86.1%</div>
              <div className="text-sm font-semibold">Young Adult</div>
              <div className="text-xs text-gray-500">19-35 years</div>
              <div className="text-xs mt-1">Lifestyle interactions</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-orange-600">84.5%</div>
              <div className="text-sm font-semibold">Middle Age</div>
              <div className="text-xs text-gray-500">36-55 years</div>
              <div className="text-xs mt-1">Chronic disease onset</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-red-600">82.9%</div>
              <div className="text-sm font-semibold">Senior</div>
              <div className="text-xs text-gray-500">56-75 years</div>
              <div className="text-xs mt-1">Multi-comorbidity</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-gray-600">79.4%</div>
              <div className="text-sm font-semibold">Elderly</div>
              <div className="text-xs text-gray-500">75+ years</div>
              <div className="text-xs mt-1">Immune decline</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bias Monitoring */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-green-600" />
            Bias Monitoring & Correction
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <h4 className="font-semibold mb-3 text-green-700">Fairness Thresholds</h4>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm">AUROC Threshold</span>
                  <Badge variant="outline" className="text-green-600 bg-green-50">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    ≥80%
                  </Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">PPV Threshold</span>
                  <Badge variant="outline" className="text-green-600 bg-green-50">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    ≥75%
                  </Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">NPV Threshold</span>
                  <Badge variant="outline" className="text-green-600 bg-green-50">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    ≥75%
                  </Badge>
                </div>
              </div>
            </div>
            
            <div>
              <h4 className="font-semibold mb-3 text-green-700">Recent Adjustments</h4>
              <div className="space-y-2">
                <div className="text-sm">
                  <div className="font-medium">SAS Population Boost</div>
                  <div className="text-xs text-gray-500">Coefficient adjustment: +0.15</div>
                </div>
                <div className="text-sm">
                  <div className="font-medium">MENA Representation</div>
                  <div className="text-xs text-gray-500">Sample weight: +0.22</div>
                </div>
                <div className="text-sm">
                  <div className="font-medium">Indigenous Calibration</div>
                  <div className="text-xs text-gray-500">Model recalibration: +0.18</div>
                </div>
              </div>
            </div>
            
            <div>
              <h4 className="font-semibold mb-3 text-green-700">Audit Trail</h4>
              <div className="space-y-2">
                <div className="text-sm">
                  <div className="font-medium">Last Bias Check</div>
                  <div className="text-xs text-gray-500">2024-01-15 14:30:00</div>
                </div>
                <div className="text-sm">
                  <div className="font-medium">Adjustments Made</div>
                  <div className="text-xs text-gray-500">3 coefficient updates</div>
                </div>
                <div className="text-sm">
                  <div className="font-medium">Performance Delta</div>
                  <div className="text-xs text-gray-500">+2.4% overall equity</div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* FWC Status Alert */}
      <Alert>
        <TrendingUp className="h-4 w-4" />
        <AlertDescription>
          <strong>FWC Status:</strong> Current Fairness Weighting Coefficient of {populationData.fwcScore.toFixed(1)} indicates 
          {populationData.fwcScore > 85 ? ' excellent equity performance across all populations.' :
           populationData.fwcScore > 75 ? ' good equity performance with minor adjustments needed.' :
           ' moderate equity performance requiring coefficient optimization.'}
        </AlertDescription>
      </Alert>
    </div>
  );
};