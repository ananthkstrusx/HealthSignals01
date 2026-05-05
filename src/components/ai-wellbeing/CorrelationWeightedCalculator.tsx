import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Loader2, Brain, Database, Lock, Zap, TrendingUp, Heart, Activity } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { CorrelationWeightedEnsembleService, type AIModuleScore, type CorrelationWeightedResult } from '@/services/ai-wellbeing/correlationWeightedEnsemble';
import { useProprietaryAccess } from '@/hooks/useProprietaryAccess';

interface CorrelationWeightedCalculatorProps {
  userId: string;
}

export const CorrelationWeightedCalculator: React.FC<CorrelationWeightedCalculatorProps> = ({ userId }) => {
  const [isCalculating, setIsCalculating] = useState(false);
  const [result, setResult] = useState<CorrelationWeightedResult | null>(null);
  const [calculationProgress, setCalculationProgress] = useState(0);
  const [availableModules, setAvailableModules] = useState<Record<string, AIModuleScore>>({});
  const { toast } = useToast();
  const { user } = useAuth();
  
  // SECURITY FIX: Use server-validated access control
  const { hasFullAccess: isAuthorizedUser, isAdmin } = useProprietaryAccess();

  useEffect(() => {
    fetchAvailableData();
  }, [userId]);

  const fetchAvailableData = async () => {
    try {
      // Fetch latest data from all AI services including new modules
      const moduleQueries = [
        { table: 'ai_cognitive_assessments', key: 'ai_cognitive', scoreField: 'overall_score', displayName: 'AI Cognitive' },
        { table: 'ai_dermatology_analyses', key: 'ai_dermatology', scoreField: 'confidence_score', invert: true, displayName: 'AI Dermatology' },
        { table: 'ai_ecg_analyses', key: 'ai_ecg', scoreField: 'confidence_score', displayName: 'AI ECG' },
        { table: 'ai_biomarker_readings', key: 'ai_biomarkers', scoreField: 'confidence_score', displayName: 'AI Biomarkers' },
        { table: 'ai_cancer_intelligence_analyses', key: 'ai_cancer', scoreField: 'cancer_risk_score', displayName: 'AI Cancer Intelligence' },
        { table: 'asd_sessions', key: 'ai_asd_360', scoreField: 'overall_score', displayName: 'AI ASD 360' },
        { table: 'ai_genomics_analyses', key: 'ai_genomics', scoreField: 'risk_score', displayName: 'AI Genomics' },
        { table: 'ai_eye_analyses', key: 'ai_eye', scoreField: 'confidence_score', displayName: 'AI Eye Analysis' }
      ];

      const modules: Record<string, AIModuleScore> = {};

      for (const query of moduleQueries) {
        try {
          const { data } = await supabase
            .from(query.table as any)
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();

          if (data) {
            let score = (data as any)[query.scoreField] || 0;
            if (query.invert) {
              score = 100 - score;
            }
            
            modules[query.key] = {
              score: Math.max(0, Math.min(100, score)),
              confidence: (data as any).confidence_score || (data as any).confidence_level || 80,
              available: true,
              module_name: query.key,
              display_name: query.displayName
            };
          } else {
            modules[query.key] = {
              score: 0,
              confidence: 0,
              available: false,
              module_name: query.key,
              display_name: query.displayName
            };
          }
        } catch (error) {
          console.warn(`Error fetching ${query.key}:`, error);
          modules[query.key] = {
            score: 0,
            confidence: 0,
            available: false,
            module_name: query.key,
            display_name: query.displayName
          };
        }
      }

      setAvailableModules(modules);
    } catch (error) {
      console.error('Error fetching available data:', error);
    }
  };

  const calculateWellbeingScore = async () => {
    setIsCalculating(true);
    setCalculationProgress(0);

    try {
      // Progress simulation for UX
      const progressInterval = setInterval(() => {
        setCalculationProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      // Fetch clinical data
      const clinicalData = await fetchClinicalData();
      
      // Calculate using correlation-weighted ensemble
      const calculationResult = await CorrelationWeightedEnsembleService.calculateAIWellbeingScore(
        userId,
        availableModules,
        clinicalData
      );

      clearInterval(progressInterval);
      setCalculationProgress(100);
      setResult(calculationResult);

      toast({
        title: "AI Wellbeing Score Calculated",
        description: `Your correlation-weighted score is ${calculationResult.overall_score}/100 (${calculationResult.score_category})`,
      });

    } catch (error) {
      console.error('Calculation error:', error);
      toast({
        title: "Calculation Error",
        description: error instanceof Error ? error.message : "Failed to calculate wellbeing score",
        variant: "destructive"
      });
    } finally {
      setIsCalculating(false);
      setCalculationProgress(0);
    }
  };

  const fetchClinicalData = async () => {
    try {
      // Fetch diagnostic data
      const { data: diagnosticData } = await supabase
        .from('laboratory_results')
        .select('*')
        .eq('user_id', userId)
        .order('test_date', { ascending: false })
        .limit(10);

      // Fetch clinical encounters
      const { data: clinicalData } = await supabase
        .from('encounters')
        .select('*')
        .eq('user_id', userId)
        .order('encounter_date', { ascending: false })
        .limit(5);

      return {
        diagnosticData: {
          score: diagnosticData?.length ? 80 : 60,
          weight: 5,
          data_type: 'laboratory'
        },
        clinicalData: {
          score: clinicalData?.length ? 85 : 65,
          weight: 8,
          data_type: 'clinical'
        }
      };
    } catch (error) {
      console.error('Error fetching clinical data:', error);
      return null;
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-blue-600'; 
    if (score >= 40) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBadgeVariant = (riskLevel: string) => {
    switch (riskLevel) {
      case 'Low': return 'default';
      case 'Medium': return 'secondary';
      case 'High': return 'destructive';
      case 'Critical': return 'destructive';
      default: return 'outline';
    }
  };

  const availableModuleCount = Object.values(availableModules).filter(m => m.available).length;
  const totalModuleCount = Object.values(availableModules).length;

  return (
    <div className="space-y-6">
      {/* Enhanced Header with Patent Info */}
      <Card className="border-2 border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-6 w-6 text-primary" />
            AI Wellbeing Score™ - Correlation-Weighted Ensemble
            {isAuthorizedUser && (
              <Badge variant="secondary" className="ml-2">
                <Lock className="h-3 w-3 mr-1" />
                Proprietary Access
              </Badge>
            )}
          </CardTitle>
          <div className="text-sm text-muted-foreground space-y-1">
            <p>🔬 <strong>Patent-Defensible Technology:</strong> Unique correlation-weighted ensemble model combining multimodal AI biomarkers with real diagnostic data</p>
            <p>📊 <strong>Dynamic Weighting:</strong> Coefficients adjust based on validation studies (R², AUC, sensitivity/specificity)</p>
            <p>⚡ <strong>LangGraph Agent:</strong> Real-time computation with proprietary formulae protection</p>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-blue-500" />
              <div>
                <div className="font-medium">{availableModuleCount}/{totalModuleCount} Modules</div>
                <div className="text-sm text-muted-foreground">Data Sources Available</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-green-500" />
              <div>
                <div className="font-medium">Ensemble Model</div>
                <div className="text-sm text-muted-foreground">AWS = Σ(Wi·Mi) + Σ(Cj·Dj)</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-purple-500" />
              <div>
                <div className="font-medium">Real-time</div>
                <div className="text-sm text-muted-foreground">LangGraph Processing</div>
              </div>
            </div>
          </div>

          <Button 
            onClick={calculateWellbeingScore}
            disabled={isCalculating || availableModuleCount === 0}
            className="w-full"
            size="lg"
          >
            {isCalculating ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Processing LangGraph Agent...
              </>
            ) : (
              <>
                <Brain className="h-4 w-4 mr-2" />
                Calculate Correlation-Weighted Score
              </>
            )}
          </Button>

          {isCalculating && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>LangGraph agent processing correlation weights...</span>
                <span>{calculationProgress}%</span>
              </div>
              <Progress value={calculationProgress} className="w-full" />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Results Display */}
      {result && (
        <Card className="border-2 border-green-200 bg-gradient-to-r from-green-50 to-blue-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Heart className="h-6 w-6 text-green-600" />
              AI Wellbeing Score Result
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-center">
              <div className={`text-6xl font-bold ${getScoreColor(result.overall_score)}`}>
                {result.overall_score}/100
              </div>
              <div className="text-xl font-medium mt-2">{result.score_category}</div>
              <Badge variant={getScoreBadgeVariant(result.risk_level)} className="mt-2">
                Risk Level: {result.risk_level}
              </Badge>
            </div>

            {/* Patient-Friendly Explanation */}
            <div className="p-4 bg-white rounded-lg border">
              <h4 className="font-medium mb-2">Your Wellbeing Summary</h4>
              <p className="text-sm text-muted-foreground">
                {CorrelationWeightedEnsembleService.generatePatientExplanation(result)}
              </p>
            </div>

            {/* Insights */}
            {result.personalized_insights.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-medium flex items-center gap-2">
                  <Activity className="h-4 w-4" />
                  Key Insights
                </h4>
                {result.personalized_insights.map((insight, index) => (
                  <div key={index} className="p-3 bg-blue-50 rounded-lg text-sm">
                    {insight}
                  </div>
                ))}
              </div>
            )}

            {/* Recommendations */}
            {result.improvement_recommendations.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-medium">Recommendations</h4>
                {result.improvement_recommendations.map((rec, index) => (
                  <div key={index} className="p-3 bg-yellow-50 rounded-lg text-sm">
                    {rec}
                  </div>
                ))}
              </div>
            )}

            {/* Calculation Metadata */}
            <div className="text-xs text-muted-foreground border-t pt-4">
              <p>Execution ID: {result.execution_id}</p>
              <p>Modules Processed: {result.calculation_metadata.total_modules}</p>
              <p>Processing Time: {result.calculation_metadata.execution_time_ms}ms</p>
              <p>Formula Version: {result.calculation_metadata.formula_version || '1.0'}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Module Status Display */}
      <Card>
        <CardHeader>
          <CardTitle>Data Sources Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {Object.entries(availableModules).map(([key, module]) => (
              <div key={key} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${module.available ? 'bg-green-500' : 'bg-gray-300'}`} />
                  <span className="text-sm font-medium">
                    {module.display_name || key.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </span>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold">
                    {module.available ? Math.round(module.score) : '--'}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {module.available ? `${Math.round(module.confidence)}% conf` : 'No data'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};