import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Calculator, Shield, Lock, AlertTriangle, 
  Brain, TrendingUp, Network, Globe 
} from 'lucide-react';
import NeuroPsychFormulaTabContent from '@/components/ai-neuropsych/NeuroPsychFormulaTabContent';

export const ProprietaryFormulae: React.FC = () => {
  console.log('ProprietaryFormulae component rendering'); // Debug log
  
  // Add try-catch for error handling
  try {
  const formulas = [
    {
      id: 'crsf',
      title: 'Composite Risk Scoring Formula (CRSF)',
      latex: 'R_disease = α·PRS + β·CCF + γ·BMF + δ·ENV + ε·DEM + ζ·AI_cross',
      description: 'Integrates polygenic risk scores with clinical, biomarker, environmental, and demographic factors for comprehensive disease risk assessment.',
      icon: Calculator,
      color: 'blue',
      definitions: [
        'PRS = Polygenic Risk Score (genetic loci weighted by effect size)',
        'CCF = Clinical Covariate Factor (labs, EHR, comorbidities)',
        'BMF = Biomarker Factor (non-invasive Forecura AI Biomarkers)',
        'ENV = Environmental Factor (pollution, region, pathogen exposure)',
        'DEM = Demographics (age, sex, ethnicity, regional prevalence)',
        'AI_cross = Cross-validation correction from other Forecura modules',
        'α–ζ = Proprietary weights optimized via Forecura closed-form algorithms'
      ],
      novelty: 'Dynamic cross-module correction (AI_cross) unique compared to standard PRS or clinical scores',
      applications: ['Cardiac Risk', 'Cancer Risk', 'Autism Risk', 'Diabetes Risk']
    },
    {
      id: 'vppi',
      title: 'Viral/Pathogen Proneness Index (VPPI)',
      latex: 'VPPI = λ·HGI + μ·IMM + ν·ENV + ξ·DEM',
      description: 'Predicts susceptibility to viral infections and pathogens by combining host genetics, immune markers, and environmental exposure.',
      icon: Shield,
      color: 'red',
      definitions: [
        'HGI = Host Genomic Index (HLA haplotypes, ACE2 receptor polymorphisms)',
        'IMM = Immune Modulation Markers (cytokine SNPs, interferon pathway genes)',
        'ENV = Local infection exposure index (regional prevalence, travel, density)',
        'DEM = Age, gender, ethnicity modifiers',
        'λ–ξ = Proprietary balancing weights'
      ],
      novelty: 'Combines genomic infection entry pathways with environmental prevalence indices',
      applications: ['COVID-19 Susceptibility', 'Influenza Risk', 'Bacterial Infections', 'Fungal Susceptibility']
    },
    {
      id: 'esrs',
      title: 'Environmental Sensitivity Risk Score (ESRS)',
      latex: 'ESRS = κ·GEN + ρ·GEO + σ·LIFE + τ·AI_long',
      description: 'Assesses environmental sensitivity by integrating genetic susceptibility with geographic and lifestyle exposure factors.',
      icon: Globe,
      color: 'green',
      definitions: [
        'GEN = Genetic variants linked to pollutant/allergen response (GSTM1, CYP450)',
        'GEO = Geographic exposure (air quality, pollutant density, allergen prevalence)',
        'LIFE = Lifestyle modifiers (smoking, occupation, urban vs rural)',
        'AI_long = Longitudinal tracking adjustment from Forecura platform',
        'κ–τ = Proprietary coefficients'
      ],
      novelty: 'Real-time geographic and lifestyle overlays to genetic susceptibility scoring',
      applications: ['Air Pollution Sensitivity', 'Allergen Response', 'Occupational Hazards', 'Chemical Sensitivity']
    },
    {
      id: 'mdrf',
      title: 'Multi-Dimensional Risk Fusion (MDRF)',
      latex: 'MDRF = f(R_cardiac, R_cancer, R_autism, R_diabetes, VPPI, ESRS)',
      description: 'Proprietary ensemble algorithm that fuses multi-disease and proneness scores into unified patient risk trajectory.',
      icon: Network,
      color: 'purple',
      definitions: [
        'f() = Proprietary ensemble fusion algorithm',
        'Weighted fusion across multi-disease and proneness scores',
        'Penalty terms for comorbidity overlaps (e.g., cardiac + diabetes)',
        'Dynamic recalibration using real-world diagnostic outcomes',
        'Longitudinal patient risk trajectory modeling',
        'Equity-adjusted scoring across populations'
      ],
      novelty: 'Fusion of multi-disease risk + pathogen/environment proneness into single trajectory',
      applications: ['Comprehensive Risk Assessment', 'Personalized Medicine', 'Population Health', 'Preventive Care']
    }
  ];

  const getColorClasses = (color: string) => {
    switch (color) {
      case 'blue': return 'border-blue-500/20 bg-blue-500/5';
      case 'red': return 'border-red-500/20 bg-red-500/5';
      case 'green': return 'border-green-500/20 bg-green-500/5';
      case 'purple': return 'border-purple-500/20 bg-purple-500/5';
      default: return 'border-border bg-muted/50';
    }
  };

  const getIconColor = (color: string) => {
    switch (color) {
      case 'blue': return 'text-blue-600 dark:text-blue-400';
      case 'red': return 'text-red-600 dark:text-red-400';
      case 'green': return 'text-green-600 dark:text-green-400';
      case 'purple': return 'text-purple-600 dark:text-purple-400';
      default: return 'text-muted-foreground';
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-purple-500/20 bg-gradient-to-r from-purple-500/5 to-blue-500/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            Forecura Proprietary Formulae
            <Badge variant="secondary" className="ml-2">
              <AlertTriangle className="h-3 w-3 mr-1" />
              Patent Pending
            </Badge>
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Novel, non-obvious, and useful algorithms for genomic risk assessment (USPTO/EMA/FDA relevant)
          </p>
        </CardHeader>
        <CardContent>
          <div className="bg-gradient-to-r from-amber-500/10 to-orange-500/10 p-4 rounded-lg border-l-4 border-amber-500">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <h4 className="font-semibold text-amber-800 dark:text-amber-300">Proprietary Access Required</h4>
            </div>
            <p className="text-sm text-amber-700 dark:text-amber-400">
              Access restricted to authorized Forecura personnel. All formulas are proprietary intellectual property.
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {formulas.map((formula) => {
          const IconComponent = formula.icon;
          return (
            <Card key={formula.id} className={`${getColorClasses(formula.color)} border-2`}>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <IconComponent className={`h-5 w-5 ${getIconColor(formula.color)}`} />
                  {formula.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <NeuroPsychFormulaTabContent
                  title=""
                  latex={formula.latex}
                  description={formula.description}
                  definitions={formula.definitions}
                  details={
                    <div className="space-y-3">
                      <Separator />
                      <div>
                        <h5 className="font-medium text-sm mb-2 flex items-center gap-1">
                          <Brain className="h-3 w-3" />
                          Novelty & Patentability
                        </h5>
                        <p className="text-xs text-muted-foreground bg-white/60 p-2 rounded">
                          {formula.novelty}
                        </p>
                      </div>
                      <div>
                        <h5 className="font-medium text-sm mb-2 flex items-center gap-1">
                          <TrendingUp className="h-3 w-3" />
                          Applications
                        </h5>
                        <div className="flex flex-wrap gap-1">
                          {formula.applications.map((app, idx) => (
                            <Badge key={idx} variant="outline" className="text-xs">
                              {app}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  }
                />
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="border-2 border-dashed border-primary/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Calculator className="h-5 w-5" />
            Formula Implementation Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {formulas.map((formula) => (
              <div key={formula.id} className="text-center space-y-2">
                <Badge variant="default" className="w-full justify-center">
                  Active
                </Badge>
                <p className="text-xs font-medium">{formula.id.toUpperCase()}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
  } catch (error) {
    console.error('Error in ProprietaryFormulae:', error);
    return (
      <Card>
        <CardHeader>
          <CardTitle>Proprietary Formulae - Loading Error</CardTitle>
        </CardHeader>
        <CardContent>
          <p>There was an error loading the proprietary formulae. Please refresh the page.</p>
        </CardContent>
      </Card>
    );
  }
};

// Add default export as well
export default ProprietaryFormulae;