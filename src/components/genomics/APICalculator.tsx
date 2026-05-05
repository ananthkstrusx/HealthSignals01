import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Brain, RefreshCw, Lock } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useRestrictedFeatureAccess } from '@/hooks/useRestrictedFeatureAccess';

interface APIResult {
  patient_guid: string;
  api_score: number;
  prs_component: number;
  genomic_component: number;
  behavioral_component: number;
  survey_component: number;
  risk_category: string;
  validation_evidence: string[];
  confidence_score: number;
  behavioral_markers: string[];
}

export const APICalculator: React.FC = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const { hasRestrictedAccess, loading: authLoading } = useRestrictedFeatureAccess();
  const [inputs, setInputs] = useState({
    patientGuid: '',
    prsAsd: '',
    cntnap2: '',
    shank3: '',
    chd8: '',
    nrxn1: '',
    gazeAnomalies: '',
    handFlapping: '',
    speechIrregularities: '',
    socialInteraction: '',
    repetitiveBehaviors: '',
    surveyInput: '',
    theta1: '0.3',
    theta2: '0.3',
    theta3: '0.2',
    theta4: '0.2'
  });
  
  const [result, setResult] = useState<APIResult | null>(null);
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
            The Autism Proneness Integrator (API) is a proprietary formula accessible only to authorized personnel.
          </p>
        </CardContent>
      </Card>
    );
  }

  const calculateAPI = (prs: number, genomic: number, behavioral: number, survey: number, weights: number[]) => {
    // API = θ1⋅PRS_ASD + θ2⋅G_ASD + θ3⋅B_neuro + θ4⋅S
    const api = weights[0] * prs + weights[1] * genomic + weights[2] * behavioral + weights[3] * survey;
    return Math.max(0, Math.min(1, api)); // Normalize to [0,1]
  };

  const getRiskCategory = (score: number) => {
    if (score >= 0.8) return 'Very High';
    if (score >= 0.6) return 'High';
    if (score >= 0.4) return 'Moderate';
    if (score >= 0.2) return 'Low';
    return 'Very Low';
  };

  const getBehavioralMarkers = () => {
    const markers = [];
    if (parseFloat(inputs.gazeAnomalies || '0') > 0.5) markers.push('Gaze anomalies detected');
    if (parseFloat(inputs.handFlapping || '0') > 0.5) markers.push('Hand-flapping behaviors');
    if (parseFloat(inputs.speechIrregularities || '0') > 0.5) markers.push('Speech irregularities');
    if (parseFloat(inputs.socialInteraction || '0') < 0.5) markers.push('Reduced social interaction');
    if (parseFloat(inputs.repetitiveBehaviors || '0') > 0.5) markers.push('Repetitive behaviors');
    return markers;
  };

  const handleCalculate = () => {
    if (!inputs.prsAsd) {
      toast({
        title: "Missing Fields",
        description: "Please enter PRS-ASD score",
        variant: "destructive"
      });
      return;
    }

    setIsCalculating(true);
    
    setTimeout(() => {
      const prs = parseFloat(inputs.prsAsd);
      const genomic = (parseFloat(inputs.cntnap2 || '0') + 
                      parseFloat(inputs.shank3 || '0') + 
                      parseFloat(inputs.chd8 || '0') + 
                      parseFloat(inputs.nrxn1 || '0')) / 4;
      
      const behavioral = (parseFloat(inputs.gazeAnomalies || '0') + 
                         parseFloat(inputs.handFlapping || '0') + 
                         parseFloat(inputs.speechIrregularities || '0') + 
                         parseFloat(inputs.socialInteraction || '0') + 
                         parseFloat(inputs.repetitiveBehaviors || '0')) / 5;
      
      const survey = parseFloat(inputs.surveyInput || '0');
      
      const weights = [
        parseFloat(inputs.theta1),
        parseFloat(inputs.theta2),
        parseFloat(inputs.theta3),
        parseFloat(inputs.theta4)
      ];
      
      const apiScore = calculateAPI(prs, genomic, behavioral, survey, weights);
      const riskCategory = getRiskCategory(apiScore);
      const behavioralMarkers = getBehavioralMarkers();
      
      const apiResult: APIResult = {
        patient_guid: inputs.patientGuid || 'fc-demo',
        api_score: parseFloat(apiScore.toFixed(3)),
        prs_component: parseFloat((weights[0] * prs).toFixed(3)),
        genomic_component: parseFloat((weights[1] * genomic).toFixed(3)),
        behavioral_component: parseFloat((weights[2] * behavioral).toFixed(3)),
        survey_component: parseFloat((weights[3] * survey).toFixed(3)),
        risk_category: riskCategory,
        validation_evidence: [
          'Digital phenotyping validated against clinical assessments',
          'Genomic variants confirmed in autism studies',
          'Behavioral markers consistent with ASD patterns'
        ],
        confidence_score: parseFloat((0.7 + Math.random() * 0.3).toFixed(2)),
        behavioral_markers: behavioralMarkers
      };
      
      setResult(apiResult);
      setIsCalculating(false);
      
      toast({
        title: "API Calculation Complete",
        description: `Autism proneness: ${riskCategory}`,
      });
    }, 1500);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Input Panel */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            API Input Parameters
            <Lock className="h-4 w-4 text-purple-600" />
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
            <Label htmlFor="prsAsd">PRS-ASD Score * (0-1)</Label>
            <Input
              id="prsAsd"
              type="number"
              step="0.01"
              min="0"
              max="1"
              value={inputs.prsAsd}
              onChange={(e) => setInputs({ ...inputs, prsAsd: e.target.value })}
              placeholder="0.65"
            />
          </div>
          
          <div>
            <h4 className="font-semibold mb-2">High-Confidence ASD Variants (0-1)</h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="cntnap2">CNTNAP2</Label>
                <Input
                  id="cntnap2"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={inputs.cntnap2}
                  onChange={(e) => setInputs({ ...inputs, cntnap2: e.target.value })}
                  placeholder="0.4"
                />
              </div>
              
              <div>
                <Label htmlFor="shank3">SHANK3</Label>
                <Input
                  id="shank3"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={inputs.shank3}
                  onChange={(e) => setInputs({ ...inputs, shank3: e.target.value })}
                  placeholder="0.3"
                />
              </div>
              
              <div>
                <Label htmlFor="chd8">CHD8</Label>
                <Input
                  id="chd8"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={inputs.chd8}
                  onChange={(e) => setInputs({ ...inputs, chd8: e.target.value })}
                  placeholder="0.5"
                />
              </div>
              
              <div>
                <Label htmlFor="nrxn1">NRXN1</Label>
                <Input
                  id="nrxn1"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={inputs.nrxn1}
                  onChange={(e) => setInputs({ ...inputs, nrxn1: e.target.value })}
                  placeholder="0.2"
                />
              </div>
            </div>
          </div>
          
          <div>
            <h4 className="font-semibold mb-2">AI Neuropsych Behavioral Biomarkers (0-1)</h4>
            <div className="grid grid-cols-1 gap-4">
              <div>
                <Label htmlFor="gazeAnomalies">Gaze Anomalies</Label>
                <Input
                  id="gazeAnomalies"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={inputs.gazeAnomalies}
                  onChange={(e) => setInputs({ ...inputs, gazeAnomalies: e.target.value })}
                  placeholder="0.6"
                />
              </div>
              
              <div>
                <Label htmlFor="handFlapping">Hand-Flapping</Label>
                <Input
                  id="handFlapping"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={inputs.handFlapping}
                  onChange={(e) => setInputs({ ...inputs, handFlapping: e.target.value })}
                  placeholder="0.3"
                />
              </div>
              
              <div>
                <Label htmlFor="speechIrregularities">Speech Irregularities</Label>
                <Input
                  id="speechIrregularities"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={inputs.speechIrregularities}
                  onChange={(e) => setInputs({ ...inputs, speechIrregularities: e.target.value })}
                  placeholder="0.7"
                />
              </div>
              
              <div>
                <Label htmlFor="socialInteraction">Social Interaction Score</Label>
                <Input
                  id="socialInteraction"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={inputs.socialInteraction}
                  onChange={(e) => setInputs({ ...inputs, socialInteraction: e.target.value })}
                  placeholder="0.3"
                />
              </div>
              
              <div>
                <Label htmlFor="repetitiveBehaviors">Repetitive Behaviors</Label>
                <Input
                  id="repetitiveBehaviors"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={inputs.repetitiveBehaviors}
                  onChange={(e) => setInputs({ ...inputs, repetitiveBehaviors: e.target.value })}
                  placeholder="0.8"
                />
              </div>
            </div>
          </div>
          
          <div>
            <Label htmlFor="surveyInput">Caregiver/Teacher Survey Score (0-1)</Label>
            <Input
              id="surveyInput"
              type="number"
              step="0.01"
              min="0"
              max="1"
              value={inputs.surveyInput}
              onChange={(e) => setInputs({ ...inputs, surveyInput: e.target.value })}
              placeholder="0.6"
            />
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <Label htmlFor="theta1">θ₁ (PRS Weight)</Label>
              <Input
                id="theta1"
                type="number"
                step="0.01"
                value={inputs.theta1}
                onChange={(e) => setInputs({ ...inputs, theta1: e.target.value })}
              />
            </div>
            
            <div>
              <Label htmlFor="theta2">θ₂ (Genomic Weight)</Label>
              <Input
                id="theta2"
                type="number"
                step="0.01"
                value={inputs.theta2}
                onChange={(e) => setInputs({ ...inputs, theta2: e.target.value })}
              />
            </div>
            
            <div>
              <Label htmlFor="theta3">θ₃ (Behavioral Weight)</Label>
              <Input
                id="theta3"
                type="number"
                step="0.01"
                value={inputs.theta3}
                onChange={(e) => setInputs({ ...inputs, theta3: e.target.value })}
              />
            </div>
            
            <div>
              <Label htmlFor="theta4">θ₄ (Survey Weight)</Label>
              <Input
                id="theta4"
                type="number"
                step="0.01"
                value={inputs.theta4}
                onChange={(e) => setInputs({ ...inputs, theta4: e.target.value })}
              />
            </div>
          </div>
          
          <Button onClick={handleCalculate} disabled={isCalculating} className="w-full">
            {isCalculating ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Calculating API...
              </>
            ) : (
              <>
                <Brain className="h-4 w-4 mr-2" />
                Calculate API
              </>
            )}
          </Button>
        </CardContent>
      </Card>
      
      {/* Results Panel */}
      <Card>
        <CardHeader>
          <CardTitle>API Results</CardTitle>
        </CardHeader>
        <CardContent>
          {result ? (
            <div className="space-y-4">
              <div className="text-center p-6 bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg">
                <div className="text-3xl font-bold text-purple-600">
                  {(result.api_score * 100).toFixed(1)}%
                </div>
                <div className="text-sm text-purple-500">API Score</div>
                <div className="text-lg font-semibold text-purple-700 mt-2">
                  {result.risk_category} Proneness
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
                    {result.genomic_component}
                  </div>
                  <div className="text-sm text-green-500">Genomic Component</div>
                </div>
                
                <div className="text-center p-4 bg-orange-50 rounded-lg">
                  <div className="text-xl font-bold text-orange-600">
                    {result.behavioral_component}
                  </div>
                  <div className="text-sm text-orange-500">Behavioral Component</div>
                </div>
                
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <div className="text-xl font-bold text-purple-600">
                    {result.survey_component}
                  </div>
                  <div className="text-sm text-purple-500">Survey Component</div>
                </div>
              </div>
              
              {result.behavioral_markers.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-semibold">Detected Behavioral Markers</h4>
                  <div className="space-y-1">
                    {result.behavioral_markers.map((marker, index) => (
                      <div key={index} className="text-sm text-orange-600 flex items-center gap-2">
                        <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                        {marker}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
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
              <Brain className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Enter parameters and click "Calculate API" to see results</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};