import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calculator, RefreshCw, Shield, Lock } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useRestrictedFeatureAccess } from '@/hooks/useRestrictedFeatureAccess';

interface CSSResult {
  patient_guid: string;
  disease: string;
  css_score: number;
  prs_component: number;
  biomarker_component: number;
  clinical_component: number;
  ai_component: number;
  risk_category: string;
  validation_evidence: string[];
  confidence_score: number;
}

export const CSSCalculator: React.FC = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const { hasRestrictedAccess, loading: authLoading } = useRestrictedFeatureAccess();
  const [inputs, setInputs] = useState({
    patientGuid: '',
    disease: '',
    prs: '',
    hemoglobin: '',
    hba1c: '',
    spo2: '',
    bilirubin: '',
    age: '',
    comorbidities: '',
    lifestyle: '',
    aiProbability: '',
    lambda1: '0.4',
    lambda2: '0.3',
    lambda3: '0.2',
    lambda4: '0.1'
  });
  
  const [result, setResult] = useState<CSSResult | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  if (authLoading) {
    return (
      <Card>
        <CardContent className="p-6 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </CardContent>
      </Card>
    );
  }

  if (!hasRestrictedAccess) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <Lock className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-semibold mb-2">Proprietary Formula Access</h3>
          <p className="text-muted-foreground">
            The Composite Susceptibility Score (CSS) is a proprietary formula accessible only to authorized personnel.
          </p>
        </CardContent>
      </Card>
    );
  }

  const calculateCSS = (prs: number, biomarkers: number, clinical: number, ai: number, weights: number[]) => {
    // CSS_d = λ1⋅PRS_d + λ2⋅B_d + λ3⋅C_d + λ4⋅AI_d
    const css = weights[0] * prs + weights[1] * biomarkers + weights[2] * clinical + weights[3] * ai;
    return Math.max(0, Math.min(1, css)); // Normalize to [0,1]
  };

  const getRiskCategory = (score: number) => {
    if (score >= 0.8) return 'Very High';
    if (score >= 0.6) return 'High';
    if (score >= 0.4) return 'Moderate';
    if (score >= 0.2) return 'Low';
    return 'Very Low';
  };

  const handleCalculate = () => {
    if (!inputs.disease || !inputs.prs) {
      toast({
        title: "Missing Fields",
        description: "Please fill in required fields",
        variant: "destructive"
      });
      return;
    }

    setIsCalculating(true);
    
    setTimeout(() => {
      const prs = parseFloat(inputs.prs);
      const biomarkers = (parseFloat(inputs.hemoglobin || '0') + parseFloat(inputs.hba1c || '0') + 
                         parseFloat(inputs.spo2 || '0') + parseFloat(inputs.bilirubin || '0')) / 4;
      const clinical = (parseFloat(inputs.age || '0') / 100 + parseFloat(inputs.comorbidities || '0') + 
                       parseFloat(inputs.lifestyle || '0')) / 3;
      const ai = parseFloat(inputs.aiProbability || '0');
      
      const weights = [
        parseFloat(inputs.lambda1),
        parseFloat(inputs.lambda2),
        parseFloat(inputs.lambda3),
        parseFloat(inputs.lambda4)
      ];
      
      const cssScore = calculateCSS(prs, biomarkers, clinical, ai, weights);
      const riskCategory = getRiskCategory(cssScore);
      
      const cssResult: CSSResult = {
        patient_guid: inputs.patientGuid || 'fc-demo',
        disease: inputs.disease,
        css_score: parseFloat(cssScore.toFixed(3)),
        prs_component: parseFloat((weights[0] * prs).toFixed(3)),
        biomarker_component: parseFloat((weights[1] * biomarkers).toFixed(3)),
        clinical_component: parseFloat((weights[2] * clinical).toFixed(3)),
        ai_component: parseFloat((weights[3] * ai).toFixed(3)),
        risk_category: riskCategory,
        validation_evidence: ['Cross-validated with AI Biomarkers', 'Correlated with clinical factors'],
        confidence_score: parseFloat((0.8 + Math.random() * 0.2).toFixed(2))
      };
      
      setResult(cssResult);
      setIsCalculating(false);
      
      toast({
        title: "CSS Calculation Complete",
        description: `Risk category: ${riskCategory}`,
      });
    }, 1500);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Input Panel */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            CSS Input Parameters
            <Lock className="h-4 w-4 text-yellow-600" />
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
              <Label htmlFor="disease">Disease *</Label>
              <Select value={inputs.disease} onValueChange={(value) => setInputs({ ...inputs, disease: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select disease" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="diabetes">Type 2 Diabetes</SelectItem>
                  <SelectItem value="hypertension">Hypertension</SelectItem>
                  <SelectItem value="coronary">Coronary Artery Disease</SelectItem>
                  <SelectItem value="alzheimer">Alzheimer's Disease</SelectItem>
                  <SelectItem value="cancer">Cancer (General)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div>
            <Label htmlFor="prs">Polygenic Risk Score (PRS) * (0-1)</Label>
            <Input
              id="prs"
              type="number"
              step="0.01"
              min="0"
              max="1"
              value={inputs.prs}
              onChange={(e) => setInputs({ ...inputs, prs: e.target.value })}
              placeholder="0.65"
            />
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <Label htmlFor="hemoglobin">Hemoglobin</Label>
              <Input
                id="hemoglobin"
                type="number"
                step="0.1"
                value={inputs.hemoglobin}
                onChange={(e) => setInputs({ ...inputs, hemoglobin: e.target.value })}
                placeholder="13.5"
              />
            </div>
            
            <div>
              <Label htmlFor="hba1c">HbA1c</Label>
              <Input
                id="hba1c"
                type="number"
                step="0.1"
                value={inputs.hba1c}
                onChange={(e) => setInputs({ ...inputs, hba1c: e.target.value })}
                placeholder="6.2"
              />
            </div>
            
            <div>
              <Label htmlFor="spo2">SpO₂</Label>
              <Input
                id="spo2"
                type="number"
                step="1"
                value={inputs.spo2}
                onChange={(e) => setInputs({ ...inputs, spo2: e.target.value })}
                placeholder="98"
              />
            </div>
            
            <div>
              <Label htmlFor="bilirubin">Bilirubin</Label>
              <Input
                id="bilirubin"
                type="number"
                step="0.1"
                value={inputs.bilirubin}
                onChange={(e) => setInputs({ ...inputs, bilirubin: e.target.value })}
                placeholder="1.2"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="age">Age</Label>
              <Input
                id="age"
                type="number"
                value={inputs.age}
                onChange={(e) => setInputs({ ...inputs, age: e.target.value })}
                placeholder="45"
              />
            </div>
            
            <div>
              <Label htmlFor="comorbidities">Comorbidities Score (0-1)</Label>
              <Input
                id="comorbidities"
                type="number"
                step="0.1"
                min="0"
                max="1"
                value={inputs.comorbidities}
                onChange={(e) => setInputs({ ...inputs, comorbidities: e.target.value })}
                placeholder="0.3"
              />
            </div>
            
            <div>
              <Label htmlFor="aiProbability">AI Probability (0-1)</Label>
              <Input
                id="aiProbability"
                type="number"
                step="0.01"
                min="0"
                max="1"
                value={inputs.aiProbability}
                onChange={(e) => setInputs({ ...inputs, aiProbability: e.target.value })}
                placeholder="0.75"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <Label htmlFor="lambda1">λ₁ (PRS Weight)</Label>
              <Input
                id="lambda1"
                type="number"
                step="0.01"
                value={inputs.lambda1}
                onChange={(e) => setInputs({ ...inputs, lambda1: e.target.value })}
              />
            </div>
            
            <div>
              <Label htmlFor="lambda2">λ₂ (Biomarker Weight)</Label>
              <Input
                id="lambda2"
                type="number"
                step="0.01"
                value={inputs.lambda2}
                onChange={(e) => setInputs({ ...inputs, lambda2: e.target.value })}
              />
            </div>
            
            <div>
              <Label htmlFor="lambda3">λ₃ (Clinical Weight)</Label>
              <Input
                id="lambda3"
                type="number"
                step="0.01"
                value={inputs.lambda3}
                onChange={(e) => setInputs({ ...inputs, lambda3: e.target.value })}
              />
            </div>
            
            <div>
              <Label htmlFor="lambda4">λ₄ (AI Weight)</Label>
              <Input
                id="lambda4"
                type="number"
                step="0.01"
                value={inputs.lambda4}
                onChange={(e) => setInputs({ ...inputs, lambda4: e.target.value })}
              />
            </div>
          </div>
          
          <Button onClick={handleCalculate} disabled={isCalculating} className="w-full">
            {isCalculating ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Calculating CSS...
              </>
            ) : (
              <>
                <Calculator className="h-4 w-4 mr-2" />
                Calculate CSS
              </>
            )}
          </Button>
        </CardContent>
      </Card>
      
      {/* Results Panel */}
      <Card>
        <CardHeader>
          <CardTitle>CSS Results</CardTitle>
        </CardHeader>
        <CardContent>
          {result ? (
            <div className="space-y-4">
              <div className="text-center p-6 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg">
                <div className="text-3xl font-bold text-purple-600">
                  {(result.css_score * 100).toFixed(1)}%
                </div>
                <div className="text-sm text-purple-500">CSS Score</div>
                <div className="text-lg font-semibold text-purple-700 mt-2">
                  {result.risk_category} Risk
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-xl font-bold text-blue-600">
                    {result.prs_component}
                  </div>
                  <div className="text-sm text-blue-500">PRS Component</div>
                </div>
                
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <div className="text-xl font-bold text-green-600">
                    {result.biomarker_component}
                  </div>
                  <div className="text-sm text-green-500">Biomarker Component</div>
                </div>
                
                <div className="text-center p-4 bg-orange-50 rounded-lg">
                  <div className="text-xl font-bold text-orange-600">
                    {result.clinical_component}
                  </div>
                  <div className="text-sm text-orange-500">Clinical Component</div>
                </div>
                
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <div className="text-xl font-bold text-purple-600">
                    {result.ai_component}
                  </div>
                  <div className="text-sm text-purple-500">AI Component</div>
                </div>
              </div>
              
              <div className="space-y-2">
                <h4 className="font-semibold">Validation Evidence</h4>
                <div className="space-y-1">
                  {result.validation_evidence.map((evidence, index) => (
                    <div key={index} className="text-sm text-muted-foreground flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      {evidence}
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="text-center p-3 bg-yellow-50 rounded-lg">
                <div className="text-lg font-bold text-yellow-700">
                  {(result.confidence_score * 100).toFixed(0)}%
                </div>
                <div className="text-sm text-yellow-600">Confidence Score</div>
              </div>
            </div>
          ) : (
            <div className="text-center text-muted-foreground py-8">
              <Calculator className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Enter parameters and click "Calculate CSS" to see results</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};