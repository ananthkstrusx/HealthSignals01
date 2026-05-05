import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Heart, RefreshCw, Lock, TrendingDown, TrendingUp } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useMLAccess } from '@/hooks/useMLAccess';

interface WcorrResult {
  patient_guid: string;
  baseline_score: number;
  corrected_score: number;
  risk_inputs: {
    CSS_Diabetes?: number;
    CSS_Hypertension?: number;
    VSS_COVID?: number;
    API_Autism?: number;
  };
  validation: {
    AI_Biomarkers?: string;
    AI_ECG?: string;
    AI_Neuro?: string;
    AI_Imaging?: string;
  };
  aggregated_risk: number;
  confidence_weight: number;
  recommendation: string;
}

export const WcorrCalculator: React.FC = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const { hasMLAccess, loading: mlAccessLoading } = useMLAccess();
  const [inputs, setInputs] = useState({
    patientGuid: '',
    baselineScore: '',
    cssDiabetes: '',
    cssHypertension: '',
    vssCovid: '',
    apiAutism: '',
    aiBiomarkers: '',
    aiEcg: '',
    aiNeuro: '',
    aiImaging: '',
    mu: '0.5'
  });
  
  const [result, setResult] = useState<WcorrResult | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  if (mlAccessLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!hasMLAccess) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <Lock className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-semibold mb-2">Proprietary Formula Access</h3>
          <p className="text-muted-foreground">
            The Corrected Wellbeing Score (Wcorr) is a proprietary formula accessible only to authorized personnel.
          </p>
        </CardContent>
      </Card>
    );
  }

  const calculateWcorr = (baseline: number, aggregatedRisk: number, mu: number) => {
    // Wcorr = Wbase / (1 + μ⋅R)
    const wcorr = baseline / (1 + mu * aggregatedRisk);
    return Math.max(0, Math.min(100, wcorr)); // Keep within 0-100 range
  };

  const getValidationMessages = () => {
    const messages: any = {};
    
    if (parseFloat(inputs.aiBiomarkers || '0') > 0.5) {
      messages.AI_Biomarkers = 'Elevated biomarker risk detected';
    }
    if (parseFloat(inputs.aiEcg || '0') > 0.5) {
      messages.AI_ECG = 'Cardiac risk patterns identified';
    }
    if (parseFloat(inputs.aiNeuro || '0') > 0.5) {
      messages.AI_Neuro = 'Neuropsychiatric markers present';
    }
    if (parseFloat(inputs.aiImaging || '0') > 0.5) {
      messages.AI_Imaging = 'Imaging abnormalities detected';
    }
    
    return messages;
  };

  const getRecommendation = (correctedScore: number, aggregatedRisk: number) => {
    if (aggregatedRisk > 0.7) {
      return 'High-priority monitoring and intervention recommended';
    } else if (aggregatedRisk > 0.5) {
      return 'Enhanced monitoring and lifestyle modifications suggested';
    } else if (aggregatedRisk > 0.3) {
      return 'Regular monitoring and preventive care advised';
    } else {
      return 'Standard wellness monitoring recommended';
    }
  };

  const handleCalculate = () => {
    if (!inputs.baselineScore) {
      toast({
        title: "Missing Fields",
        description: "Please enter baseline wellbeing score",
        variant: "destructive"
      });
      return;
    }

    setIsCalculating(true);
    
    setTimeout(() => {
      const baseline = parseFloat(inputs.baselineScore);
      
      // Calculate aggregated risk from all sources
      const riskScores = [
        parseFloat(inputs.cssDiabetes || '0'),
        parseFloat(inputs.cssHypertension || '0'),
        parseFloat(inputs.vssCovid || '0'),
        parseFloat(inputs.apiAutism || '0')
      ].filter(score => score > 0);
      
      const aggregatedRisk = riskScores.length > 0 ? 
        riskScores.reduce((sum, score) => sum + score, 0) / riskScores.length : 0;
      
      const mu = parseFloat(inputs.mu);
      const correctedScore = calculateWcorr(baseline, aggregatedRisk, mu);
      
      const riskInputs: any = {};
      if (inputs.cssDiabetes) riskInputs.CSS_Diabetes = parseFloat(inputs.cssDiabetes);
      if (inputs.cssHypertension) riskInputs.CSS_Hypertension = parseFloat(inputs.cssHypertension);
      if (inputs.vssCovid) riskInputs.VSS_COVID = parseFloat(inputs.vssCovid);
      if (inputs.apiAutism) riskInputs.API_Autism = parseFloat(inputs.apiAutism);
      
      const wcorrResult: WcorrResult = {
        patient_guid: inputs.patientGuid || 'fc-demo',
        baseline_score: baseline,
        corrected_score: parseFloat(correctedScore.toFixed(1)),
        risk_inputs: riskInputs,
        validation: getValidationMessages(),
        aggregated_risk: parseFloat(aggregatedRisk.toFixed(3)),
        confidence_weight: mu,
        recommendation: getRecommendation(correctedScore, aggregatedRisk)
      };
      
      setResult(wcorrResult);
      setIsCalculating(false);
      
      const scoreDelta = baseline - correctedScore;
      toast({
        title: "Wcorr Calculation Complete",
        description: `Wellbeing adjusted by ${scoreDelta.toFixed(1)} points`,
      });
    }, 1500);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Input Panel */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="h-5 w-5" />
            Wcorr Input Parameters
            <Lock className="h-4 w-4 text-pink-600" />
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="patientGuid">Patient GUID</Label>
            <Input
              id="patientGuid"
              value={inputs.patientGuid}
              onChange={(e) => setInputs({ ...inputs, patientGuid: e.target.value })}
              placeholder="fc-1234"
            />
          </div>
          
          <div>
            <Label htmlFor="baselineScore">Baseline Wellbeing Score * (0-100)</Label>
            <Input
              id="baselineScore"
              type="number"
              step="1"
              min="0"
              max="100"
              value={inputs.baselineScore}
              onChange={(e) => setInputs({ ...inputs, baselineScore: e.target.value })}
              placeholder="82"
            />
          </div>
          
          <div>
            <h4 className="font-semibold mb-2">Disease Risk Scores (0-1)</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="cssDiabetes">CSS Diabetes</Label>
                <Input
                  id="cssDiabetes"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={inputs.cssDiabetes}
                  onChange={(e) => setInputs({ ...inputs, cssDiabetes: e.target.value })}
                  placeholder="0.65"
                />
              </div>
              
              <div>
                <Label htmlFor="cssHypertension">CSS Hypertension</Label>
                <Input
                  id="cssHypertension"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={inputs.cssHypertension}
                  onChange={(e) => setInputs({ ...inputs, cssHypertension: e.target.value })}
                  placeholder="0.45"
                />
              </div>
              
              <div>
                <Label htmlFor="vssCovid">VSS COVID-19</Label>
                <Input
                  id="vssCovid"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={inputs.vssCovid}
                  onChange={(e) => setInputs({ ...inputs, vssCovid: e.target.value })}
                  placeholder="0.78"
                />
              </div>
              
              <div>
                <Label htmlFor="apiAutism">API Autism</Label>
                <Input
                  id="apiAutism"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={inputs.apiAutism}
                  onChange={(e) => setInputs({ ...inputs, apiAutism: e.target.value })}
                  placeholder="0.25"
                />
              </div>
            </div>
          </div>
          
          <div>
            <h4 className="font-semibold mb-2">AI Service Validation (0-1)</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="aiBiomarkers">AI Biomarkers Risk</Label>
                <Input
                  id="aiBiomarkers"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={inputs.aiBiomarkers}
                  onChange={(e) => setInputs({ ...inputs, aiBiomarkers: e.target.value })}
                  placeholder="0.6"
                />
              </div>
              
              <div>
                <Label htmlFor="aiEcg">AI ECG Risk</Label>
                <Input
                  id="aiEcg"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={inputs.aiEcg}
                  onChange={(e) => setInputs({ ...inputs, aiEcg: e.target.value })}
                  placeholder="0.4"
                />
              </div>
              
              <div>
                <Label htmlFor="aiNeuro">AI Neuropsych Risk</Label>
                <Input
                  id="aiNeuro"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={inputs.aiNeuro}
                  onChange={(e) => setInputs({ ...inputs, aiNeuro: e.target.value })}
                  placeholder="0.3"
                />
              </div>
              
              <div>
                <Label htmlFor="aiImaging">AI Imaging Risk</Label>
                <Input
                  id="aiImaging"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={inputs.aiImaging}
                  onChange={(e) => setInputs({ ...inputs, aiImaging: e.target.value })}
                  placeholder="0.2"
                />
              </div>
            </div>
          </div>
          
          <div>
            <Label htmlFor="mu">Confidence Weight (μ)</Label>
            <Input
              id="mu"
              type="number"
              step="0.01"
              min="0"
              max="1"
              value={inputs.mu}
              onChange={(e) => setInputs({ ...inputs, mu: e.target.value })}
            />
          </div>
          
          <Button onClick={handleCalculate} disabled={isCalculating} className="w-full">
            {isCalculating ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Calculating Wcorr...
              </>
            ) : (
              <>
                <Heart className="h-4 w-4 mr-2" />
                Calculate Wcorr
              </>
            )}
          </Button>
        </CardContent>
      </Card>
      
      {/* Results Panel */}
      <Card>
        <CardHeader>
          <CardTitle>Wcorr Results</CardTitle>
        </CardHeader>
        <CardContent>
          {result ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-6 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">
                    {result.baseline_score}
                  </div>
                  <div className="text-sm text-blue-500">Baseline Score</div>
                </div>
                
                <div className="text-center p-6 bg-gradient-to-r from-pink-50 to-purple-50 rounded-lg">
                  <div className="text-2xl font-bold text-purple-600">
                    {result.corrected_score}
                  </div>
                  <div className="text-sm text-purple-500">Corrected Score</div>
                </div>
              </div>
              
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center justify-center gap-2">
                  {result.corrected_score < result.baseline_score ? (
                    <TrendingDown className="h-5 w-5 text-red-500" />
                  ) : (
                    <TrendingUp className="h-5 w-5 text-green-500" />
                  )}
                  <div className="text-lg font-bold">
                    {result.corrected_score < result.baseline_score ? 
                      `${(result.baseline_score - result.corrected_score).toFixed(1)} point decrease` :
                      `${(result.corrected_score - result.baseline_score).toFixed(1)} point increase`
                    }
                  </div>
                </div>
                <div className="text-sm text-muted-foreground">Risk-adjusted change</div>
              </div>
              
              {Object.keys(result.risk_inputs).length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-semibold">Risk Inputs</h4>
                  <div className="grid grid-cols-2 gap-2">
                    {Object.entries(result.risk_inputs).map(([key, value]) => (
                      <div key={key} className="text-sm p-2 bg-red-50 rounded">
                        <div className="font-mono text-red-600">{key}: {value}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {Object.keys(result.validation).length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-semibold">AI Service Validation</h4>
                  <div className="space-y-1">
                    {Object.entries(result.validation).map(([service, message]) => (
                      <div key={service} className="text-sm text-muted-foreground flex items-center gap-2">
                        <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                        <strong>{service}:</strong> {message}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              <div className="p-4 bg-yellow-50 rounded-lg">
                <h4 className="font-semibold text-yellow-800 mb-2">Recommendation</h4>
                <p className="text-sm text-yellow-700">{result.recommendation}</p>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <div className="text-lg font-bold text-gray-700">
                    {result.aggregated_risk.toFixed(3)}
                  </div>
                  <div className="text-sm text-gray-500">Aggregated Risk</div>
                </div>
                
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <div className="text-lg font-bold text-gray-700">
                    {result.confidence_weight}
                  </div>
                  <div className="text-sm text-gray-500">Confidence Weight</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center text-muted-foreground py-8">
              <Heart className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Enter parameters and click "Calculate Wcorr" to see results</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};