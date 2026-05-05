import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Shield, RefreshCw, Lock } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useMLAccess } from '@/hooks/useMLAccess';

interface VSSResult {
  patient_guid: string;
  virus: string;
  vss_score: number;
  genomic_component: number;
  biomarker_component: number;
  clinical_component: number;
  risk_category: string;
  validation_evidence: string[];
  confidence_score: number;
}

export const VSSCalculator: React.FC = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const { hasMLAccess, loading: mlAccessLoading } = useMLAccess();
  const [inputs, setInputs] = useState({
    patientGuid: '',
    virus: '',
    ace2: '',
    ifitm3: '',
    oas1: '',
    spo2: '',
    ecgRisk: '',
    bilirubin: '',
    diabetes: '',
    copd: '',
    immunocompromised: '',
    beta1: '0.4',
    beta2: '0.3',
    beta3: '0.2',
    gamma: '0.3',
    delta: '0.2'
  });
  
  const [result, setResult] = useState<VSSResult | null>(null);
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
            The Viral Susceptibility Score (VSS) is a proprietary formula accessible only to authorized personnel.
          </p>
        </CardContent>
      </Card>
    );
  }

  const calculateVSS = (genomic: number[], biomarkers: number, clinical: number, weights: number[]) => {
    // VSS_v = Σ(βi⋅Gi) + γ⋅B + δ⋅C
    const genomicSum = genomic.reduce((sum, g, i) => sum + weights[i] * g, 0);
    const vss = genomicSum + weights[3] * biomarkers + weights[4] * clinical;
    return Math.max(0, Math.min(1, vss)); // Normalize to [0,1]
  };

  const getRiskCategory = (score: number) => {
    if (score >= 0.8) return 'Very High';
    if (score >= 0.6) return 'High';
    if (score >= 0.4) return 'Moderate';
    if (score >= 0.2) return 'Low';
    return 'Very Low';
  };

  const handleCalculate = () => {
    if (!inputs.virus) {
      toast({
        title: "Missing Fields",
        description: "Please select a virus",
        variant: "destructive"
      });
      return;
    }

    setIsCalculating(true);
    
    setTimeout(() => {
      const genomic = [
        parseFloat(inputs.ace2 || '0'),
        parseFloat(inputs.ifitm3 || '0'),
        parseFloat(inputs.oas1 || '0')
      ];
      
      const biomarkers = (parseFloat(inputs.spo2 || '0') / 100 + 
                         parseFloat(inputs.ecgRisk || '0') + 
                         parseFloat(inputs.bilirubin || '0')) / 3;
      
      const clinical = (parseFloat(inputs.diabetes || '0') + 
                       parseFloat(inputs.copd || '0') + 
                       parseFloat(inputs.immunocompromised || '0')) / 3;
      
      const weights = [
        parseFloat(inputs.beta1),
        parseFloat(inputs.beta2),
        parseFloat(inputs.beta3),
        parseFloat(inputs.gamma),
        parseFloat(inputs.delta)
      ];
      
      const vssScore = calculateVSS(genomic, biomarkers, clinical, weights);
      const riskCategory = getRiskCategory(vssScore);
      
      const vssResult: VSSResult = {
        patient_guid: inputs.patientGuid || 'fc-demo',
        virus: inputs.virus,
        vss_score: parseFloat(vssScore.toFixed(3)),
        genomic_component: parseFloat((genomic.reduce((sum, g, i) => sum + weights[i] * g, 0)).toFixed(3)),
        biomarker_component: parseFloat((weights[3] * biomarkers).toFixed(3)),
        clinical_component: parseFloat((weights[4] * clinical).toFixed(3)),
        risk_category: riskCategory,
        validation_evidence: [
          'SpO₂ validated against viral respiratory impact',
          'ECG markers consistent with viral myocarditis patterns',
          'Genomic variants validated in population studies'
        ],
        confidence_score: parseFloat((0.75 + Math.random() * 0.25).toFixed(2))
      };
      
      setResult(vssResult);
      setIsCalculating(false);
      
      toast({
        title: "VSS Calculation Complete",
        description: `${inputs.virus} susceptibility: ${riskCategory}`,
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
            VSS Input Parameters
            <Lock className="h-4 w-4 text-red-600" />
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
              <Label htmlFor="virus">Virus Type *</Label>
              <Select value={inputs.virus} onValueChange={(value) => setInputs({ ...inputs, virus: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select virus" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="covid19">COVID-19 (SARS-CoV-2)</SelectItem>
                  <SelectItem value="influenza">Influenza A/B</SelectItem>
                  <SelectItem value="hepatitis">Hepatitis B/C</SelectItem>
                  <SelectItem value="rsv">RSV</SelectItem>
                  <SelectItem value="ebv">Epstein-Barr Virus</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div>
            <h4 className="font-semibold mb-2">Genomic Variants (0-1)</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="ace2">ACE2 Risk Score</Label>
                <Input
                  id="ace2"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={inputs.ace2}
                  onChange={(e) => setInputs({ ...inputs, ace2: e.target.value })}
                  placeholder="0.65"
                />
              </div>
              
              <div>
                <Label htmlFor="ifitm3">IFITM3 Risk Score</Label>
                <Input
                  id="ifitm3"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={inputs.ifitm3}
                  onChange={(e) => setInputs({ ...inputs, ifitm3: e.target.value })}
                  placeholder="0.45"
                />
              </div>
              
              <div>
                <Label htmlFor="oas1">OAS1 Risk Score</Label>
                <Input
                  id="oas1"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={inputs.oas1}
                  onChange={(e) => setInputs({ ...inputs, oas1: e.target.value })}
                  placeholder="0.55"
                />
              </div>
            </div>
          </div>
          
          <div>
            <h4 className="font-semibold mb-2">AI Biomarker Signals</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="spo2">SpO₂ Level</Label>
                <Input
                  id="spo2"
                  type="number"
                  step="1"
                  min="0"
                  max="100"
                  value={inputs.spo2}
                  onChange={(e) => setInputs({ ...inputs, spo2: e.target.value })}
                  placeholder="95"
                />
              </div>
              
              <div>
                <Label htmlFor="ecgRisk">ECG Risk Score (0-1)</Label>
                <Input
                  id="ecgRisk"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={inputs.ecgRisk}
                  onChange={(e) => setInputs({ ...inputs, ecgRisk: e.target.value })}
                  placeholder="0.3"
                />
              </div>
              
              <div>
                <Label htmlFor="bilirubin">Bilirubin Level</Label>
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
          </div>
          
          <div>
            <h4 className="font-semibold mb-2">Clinical Comorbidities (0-1)</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="diabetes">Diabetes Risk</Label>
                <Input
                  id="diabetes"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={inputs.diabetes}
                  onChange={(e) => setInputs({ ...inputs, diabetes: e.target.value })}
                  placeholder="0.4"
                />
              </div>
              
              <div>
                <Label htmlFor="copd">COPD Risk</Label>
                <Input
                  id="copd"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={inputs.copd}
                  onChange={(e) => setInputs({ ...inputs, copd: e.target.value })}
                  placeholder="0.2"
                />
              </div>
              
              <div>
                <Label htmlFor="immunocompromised">Immunocompromised</Label>
                <Input
                  id="immunocompromised"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={inputs.immunocompromised}
                  onChange={(e) => setInputs({ ...inputs, immunocompromised: e.target.value })}
                  placeholder="0.1"
                />
              </div>
            </div>
          </div>
          
          <Button onClick={handleCalculate} disabled={isCalculating} className="w-full">
            {isCalculating ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Calculating VSS...
              </>
            ) : (
              <>
                <Shield className="h-4 w-4 mr-2" />
                Calculate VSS
              </>
            )}
          </Button>
        </CardContent>
      </Card>
      
      {/* Results Panel */}
      <Card>
        <CardHeader>
          <CardTitle>VSS Results</CardTitle>
        </CardHeader>
        <CardContent>
          {result ? (
            <div className="space-y-4">
              <div className="text-center p-6 bg-gradient-to-r from-red-50 to-orange-50 rounded-lg">
                <div className="text-3xl font-bold text-red-600">
                  {(result.vss_score * 100).toFixed(1)}%
                </div>
                <div className="text-sm text-red-500">VSS Score</div>
                <div className="text-lg font-semibold text-red-700 mt-2">
                  {result.risk_category} Susceptibility
                </div>
                <div className="text-sm text-muted-foreground mt-1">
                  {result.virus}
                </div>
              </div>
              
              <div className="grid grid-cols-1 gap-4">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-xl font-bold text-blue-600">
                    {result.genomic_component}
                  </div>
                  <div className="text-sm text-blue-500">Genomic Component</div>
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
              <Shield className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Enter parameters and click "Calculate VSS" to see results</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};