import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Shield, Bug, AlertTriangle, Activity, TrendingUp, 
  Globe, Target, Heart, Brain, Microscope
} from 'lucide-react';

interface PathogenRiskData {
  hgiScore: number;
  immScore: number;
  resistanceLoci: number;
  epidemiologicalRisk: number;
  vppiScore: number;
}

interface PathogenAnalysis {
  pathogenType: string;
  riskLevel: 'Low' | 'Moderate' | 'High' | 'Critical';
  susceptibilityScore: number;
  keyVariants: string[];
  recommendations: string[];
}

export const PathogenPronenessAnalysis: React.FC = () => {
  const [pathogenData, setPathogenData] = useState<PathogenRiskData>({
    hgiScore: 0,
    immScore: 0,
    resistanceLoci: 0,
    epidemiologicalRisk: 0,
    vppiScore: 0
  });

  const [pathogenAnalyses, setPathogenAnalyses] = useState<PathogenAnalysis[]>([]);

  useEffect(() => {
    // Simulate real-time pathogen proneness calculation
    const calculateVPPI = () => {
      // Simulate genomic data processing
      const hgi = Math.random() * 100; // Host Genomic Index
      const imm = Math.random() * 100; // Immune Modulation Markers
      const resistance = Math.random() * 100; // Pathogen-Specific Resistance
      const epidemiological = Math.random() * 100; // Regional risk factors
      
      // Proprietary VPPI calculation with weighted coefficients
      const λ = 0.35; // HGI weight
      const μ = 0.28; // IMM weight  
      const ν = 0.22; // Resistance weight
      const ξ = 0.15; // Epidemiological weight
      
      const vppi = (λ * hgi) + (μ * imm) + (ν * resistance) + (ξ * epidemiological);
      
      setPathogenData({
        hgiScore: hgi,
        immScore: imm,
        resistanceLoci: resistance,
        epidemiologicalRisk: epidemiological,
        vppiScore: vppi
      });

      // Generate pathogen-specific analyses
      const analyses: PathogenAnalysis[] = [
        {
          pathogenType: 'COVID-19 (SARS-CoV-2)',
          riskLevel: vppi > 75 ? 'High' : vppi > 50 ? 'Moderate' : 'Low',
          susceptibilityScore: vppi * 0.9 + Math.random() * 10,
          keyVariants: ['ACE2 (rs2285666)', 'TMPRSS2 (rs12329760)', 'IFNAR2 (rs13115400)'],
          recommendations: [
            'Enhanced vaccination schedule recommended',
            'Consider ACE2 inhibitor therapy consultation',
            'Monitor inflammatory markers (CRP, IL-6)'
          ]
        },
        {
          pathogenType: 'Influenza A/B',
          riskLevel: vppi > 70 ? 'High' : vppi > 45 ? 'Moderate' : 'Low',
          susceptibilityScore: vppi * 0.85 + Math.random() * 15,
          keyVariants: ['HLA-DRB1*07:01', 'IRF7 (rs1061502)', 'OAS1 (rs10774671)'],
          recommendations: [
            'Annual influenza vaccination essential',
            'Consider antiviral prophylaxis during outbreaks',
            'Monitor respiratory symptoms closely'
          ]
        },
        {
          pathogenType: 'Malaria (P. falciparum)',
          riskLevel: resistance > 60 ? 'Low' : 'High',
          susceptibilityScore: Math.max(0, 100 - resistance),
          keyVariants: ['HbS (rs334)', 'G6PD (rs1050828)', 'DARC (rs2814778)'],
          recommendations: [
            'Antimalarial prophylaxis for endemic travel',
            'G6PD testing before primaquine therapy',
            'Enhanced mosquito protection measures'
          ]
        },
        {
          pathogenType: 'Pseudomonas aeruginosa',
          riskLevel: resistance > 50 ? 'Low' : vppi > 60 ? 'High' : 'Moderate',
          susceptibilityScore: Math.max(0, vppi - resistance * 0.6),
          keyVariants: ['CFTR (ΔF508)', 'MBL2 (rs1800450)', 'TLR4 (rs4986790)'],
          recommendations: [
            'Respiratory hygiene protocols',
            'Consider prophylactic antibiotics if CFTR+',
            'Regular pulmonary function monitoring'
          ]
        },
        {
          pathogenType: 'Trypanosomiasis',
          riskLevel: resistance > 70 ? 'Low' : 'Moderate',
          susceptibilityScore: Math.max(0, 100 - resistance * 1.2),
          keyVariants: ['APOL1 (G1/G2)', 'HBA1 (α-thalassemia)', 'HPR (rs5267)'],
          recommendations: [
            'Travel prophylaxis for endemic regions',
            'Vector control measures',
            'Regular screening if APOL1 negative'
          ]
        }
      ];

      setPathogenAnalyses(analyses);
    };

    calculateVPPI();
    const interval = setInterval(calculateVPPI, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }, []);

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'Low': return 'text-green-600 dark:text-green-400 bg-green-500/10';
      case 'Moderate': return 'text-yellow-600 dark:text-yellow-400 bg-yellow-500/10';
      case 'High': return 'text-orange-600 dark:text-orange-400 bg-orange-500/10';
      case 'Critical': return 'text-red-600 dark:text-red-400 bg-red-500/10';
      default: return 'text-muted-foreground bg-muted';
    }
  };

  const getProgressColor = (score: number) => {
    if (score < 30) return 'bg-green-500';
    if (score < 60) return 'bg-yellow-500';
    if (score < 80) return 'bg-orange-500';
    return 'bg-red-500';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="border-red-500/20 bg-gradient-to-r from-red-500/5 to-orange-500/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <Shield className="h-6 w-6 text-red-600" />
            Pathogen Proneness Analysis
            <Badge variant="outline" className="ml-auto">
              VPPI Engine
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            Comprehensive assessment of host susceptibility to viral and microbial pathogens using proprietary 
            Viral/Pathogen Proneness Index (VPPI) combining genomics, immunity, and epidemiological factors.
          </p>
          
          {/* VPPI Summary */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{pathogenData.hgiScore.toFixed(1)}</div>
              <div className="text-sm text-muted-foreground">HGI Score</div>
              <div className="text-xs text-gray-500">Host Genomic Index</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">{pathogenData.immScore.toFixed(1)}</div>
              <div className="text-sm text-muted-foreground">IMM Score</div>
              <div className="text-xs text-gray-500">Immune Modulation</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{pathogenData.resistanceLoci.toFixed(1)}</div>
              <div className="text-sm text-muted-foreground">Resistance</div>
              <div className="text-xs text-gray-500">Pathogen-Specific Loci</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">{pathogenData.epidemiologicalRisk.toFixed(1)}</div>
              <div className="text-sm text-muted-foreground">Epi Risk</div>
              <div className="text-xs text-gray-500">Regional/Environmental</div>
            </div>
            <div className="text-center border-l-2 border-red-200 pl-4">
              <div className="text-3xl font-bold text-red-600">{pathogenData.vppiScore.toFixed(1)}</div>
              <div className="text-sm font-semibold text-red-700">VPPI Score</div>
              <div className="text-xs text-gray-500">Viral/Pathogen Proneness</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Host Genomic Indices (HGI) Detail */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Microscope className="h-5 w-5 text-blue-600" />
            Host Genomic Indices (HGI)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <h4 className="font-semibold mb-3 text-blue-700">HLA Haplotypes</h4>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm">HLA-A*02:01</span>
                  <Badge variant="outline" className="text-green-600 dark:text-green-400 bg-green-500/10">Protective</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">HLA-B*57:01</span>
                  <Badge variant="outline" className="text-orange-600 dark:text-orange-400 bg-orange-500/10">Risk</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">HLA-DRB1*15:01</span>
                  <Badge variant="outline" className="text-blue-600 dark:text-blue-400 bg-blue-500/10">Neutral</Badge>
                </div>
              </div>
            </div>
            
            <div>
              <h4 className="font-semibold mb-3 text-blue-700">Viral Entry Variants</h4>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm">ACE2 (rs2285666)</span>
                  <Badge variant="outline" className="text-red-600 dark:text-red-400 bg-red-500/10">High Risk</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">TMPRSS2 (rs12329760)</span>
                  <Badge variant="outline" className="text-yellow-600 dark:text-yellow-400 bg-yellow-500/10">Moderate</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">FURIN (rs4702)</span>
                  <Badge variant="outline" className="text-green-600 dark:text-green-400 bg-green-500/10">Protective</Badge>
                </div>
              </div>
            </div>
            
            <div>
              <h4 className="font-semibold mb-3 text-blue-700">Infection Risk Variants</h4>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm">CCR5-Δ32</span>
                  <Badge variant="outline" className="text-green-600 dark:text-green-400 bg-green-500/10">HIV Resistant</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">FUT2 (rs601338)</span>
                  <Badge variant="outline" className="text-orange-600 dark:text-orange-400 bg-orange-500/10">Norovirus Risk</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">ABO (rs8176719)</span>
                  <Badge variant="outline" className="text-blue-600 dark:text-blue-400 bg-blue-500/10">Type O</Badge>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Immune Modulation Markers (IMM) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-purple-600" />
            Immune Modulation Markers (IMM)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold mb-3 text-purple-700">Interferon Pathway</h4>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm">IFNAR2 (rs13115400)</span>
                    <span className="text-sm font-semibold">85%</span>
                  </div>
                  <Progress value={85} className="h-2" />
                </div>
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm">IRF7 (rs1061502)</span>
                    <span className="text-sm font-semibold">72%</span>
                  </div>
                  <Progress value={72} className="h-2" />
                </div>
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm">TLR3 (rs3775291)</span>
                    <span className="text-sm font-semibold">63%</span>
                  </div>
                  <Progress value={63} className="h-2" />
                </div>
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm">OAS1 (rs10774671)</span>
                    <span className="text-sm font-semibold">91%</span>
                  </div>
                  <Progress value={91} className="h-2" />
                </div>
              </div>
            </div>
            
            <div>
              <h4 className="font-semibold mb-3 text-purple-700">Cytokine SNPs</h4>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm">IL6 (rs1800795)</span>
                    <span className="text-sm font-semibold">78%</span>
                  </div>
                  <Progress value={78} className="h-2" />
                </div>
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm">TNFα (rs1800629)</span>
                    <span className="text-sm font-semibold">55%</span>
                  </div>
                  <Progress value={55} className="h-2" />
                </div>
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm">IL10 (rs1800896)</span>
                    <span className="text-sm font-semibold">67%</span>
                  </div>
                  <Progress value={67} className="h-2" />
                </div>
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm">IL1B (rs16944)</span>
                    <span className="text-sm font-semibold">82%</span>
                  </div>
                  <Progress value={82} className="h-2" />
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Pathogen-Specific Analyses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {pathogenAnalyses.map((analysis, index) => (
          <Card key={index}>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bug className="h-5 w-5 text-orange-600" />
                  {analysis.pathogenType}
                </div>
                <Badge variant="outline" className={getRiskColor(analysis.riskLevel)}>
                  {analysis.riskLevel} Risk
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium">Susceptibility Score</span>
                    <span className="text-sm font-bold">{analysis.susceptibilityScore.toFixed(1)}%</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full ${getProgressColor(analysis.susceptibilityScore)}`}
                      style={{ width: `${Math.min(100, analysis.susceptibilityScore)}%` }}
                    />
                  </div>
                </div>
                
                <div>
                  <h5 className="font-semibold text-sm mb-2">Key Genetic Variants:</h5>
                  <div className="space-y-1">
                    {analysis.keyVariants.map((variant, vIndex) => (
                      <Badge key={vIndex} variant="outline" className="mr-2 mb-1 text-xs">
                        {variant}
                      </Badge>
                    ))}
                  </div>
                </div>
                
                <div>
                  <h5 className="font-semibold text-sm mb-2">Recommendations:</h5>
                  <ul className="text-xs space-y-1">
                    {analysis.recommendations.map((rec, rIndex) => (
                      <li key={rIndex} className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 bg-blue-400 rounded-full mt-1.5 flex-shrink-0" />
                        {rec}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Regional & Epidemiological Integration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-green-600" />
            Regional & Epidemiological Integration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <h4 className="font-semibold mb-3 text-green-700">Local Outbreak Data</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm">COVID-19 Prevalence</span>
                  <span className="text-sm font-semibold text-red-600">12.3/100k</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Influenza Activity</span>
                  <span className="text-sm font-semibold text-yellow-600">Moderate</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">RSV Circulation</span>
                  <span className="text-sm font-semibold text-orange-600">High</span>
                </div>
              </div>
            </div>
            
            <div>
              <h4 className="font-semibold mb-3 text-green-700">Vaccination Coverage</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm">COVID-19 (Updated)</span>
                  <span className="text-sm font-semibold text-green-600">78%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Influenza (Annual)</span>
                  <span className="text-sm font-semibold text-blue-600">65%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Community Immunity</span>
                  <span className="text-sm font-semibold text-purple-600">82%</span>
                </div>
              </div>
            </div>
            
            <div>
              <h4 className="font-semibold mb-3 text-green-700">Risk Adjustments</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm">Seasonal Factor</span>
                  <span className="text-sm font-semibold">1.2x</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Population Density</span>
                  <span className="text-sm font-semibold">1.1x</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Travel Risk</span>
                  <span className="text-sm font-semibold">0.9x</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* VPPI Alerts */}
      <Alert>
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>
          <strong>VPPI Alert:</strong> Current VPPI score of {pathogenData.vppiScore.toFixed(1)} indicates 
          {pathogenData.vppiScore > 70 ? ' elevated pathogen susceptibility. Enhanced preventive measures recommended.' :
           pathogenData.vppiScore > 40 ? ' moderate pathogen risk. Standard prevention protocols advised.' :
           ' low pathogen susceptibility. Continue routine health practices.'}
        </AlertDescription>
      </Alert>
    </div>
  );
};