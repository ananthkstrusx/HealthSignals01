import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calculator, RefreshCw } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

interface GCOBIResult {
  patient_guid: string;
  biomarker: string;
  raw_value: number;
  genotype_melanin_index: number;
  optical_melanin_index: number;
  corrected_value: number;
  calibration_method: string;
  coefficients: { alpha: number; beta: number };
  correction_delta: number;
}

export const GCOBICalculator: React.FC = () => {
  const { toast } = useToast();
  const [inputs, setInputs] = useState({
    patientGuid: '',
    biomarkerType: '',
    rawValue: '',
    genotypeMelaninIndex: '',
    opticalMelaninIndex: '',
    alpha: '0.4',
    beta: '0.3'
  });
  
  const [result, setResult] = useState<GCOBIResult | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  const calculateGCOBI = (
    rawValue: number,
    genotypeMelaninIndex: number,
    opticalMelaninIndex: number,
    alpha: number = 0.4,
    beta: number = 0.3
  ) => {
    // GCOBI Formula: O(t) / (1 + α × M_g + β × M_opt)
    const correctedValue = rawValue / (1 + alpha * genotypeMelaninIndex + beta * opticalMelaninIndex);
    return correctedValue;
  };

  const handleCalculate = () => {
    if (!inputs.rawValue || !inputs.genotypeMelaninIndex || !inputs.opticalMelaninIndex || !inputs.biomarkerType) {
      toast({
        title: "Missing Fields",
        description: "Please fill in all required fields",
        variant: "destructive"
      });
      return;
    }

    setIsCalculating(true);
    
    // Simulate calculation delay
    setTimeout(() => {
      const rawValue = parseFloat(inputs.rawValue);
      const mg = parseFloat(inputs.genotypeMelaninIndex);
      const mopt = parseFloat(inputs.opticalMelaninIndex);
      const alpha = parseFloat(inputs.alpha);
      const beta = parseFloat(inputs.beta);
      
      const correctedValue = calculateGCOBI(rawValue, mg, mopt, alpha, beta);
      const correctionDelta = correctedValue - rawValue;
      
      const gcobi: GCOBIResult = {
        patient_guid: inputs.patientGuid || 'fc-demo',
        biomarker: inputs.biomarkerType,
        raw_value: rawValue,
        genotype_melanin_index: mg,
        optical_melanin_index: mopt,
        corrected_value: parseFloat(correctedValue.toFixed(2)),
        calibration_method: 'GCOBI',
        coefficients: { alpha, beta },
        correction_delta: parseFloat(correctionDelta.toFixed(2))
      };
      
      setResult(gcobi);
      setIsCalculating(false);
      
      toast({
        title: "GCOBI Calculation Complete",
        description: `Correction applied: ${correctionDelta >= 0 ? '+' : ''}${correctionDelta.toFixed(2)}`,
      });
    }, 1000);
  };

  const handleReset = () => {
    setInputs({
      patientGuid: '',
      biomarkerType: '',
      rawValue: '',
      genotypeMelaninIndex: '',
      opticalMelaninIndex: '',
      alpha: '0.4',
      beta: '0.3'
    });
    setResult(null);
  };

  const getBiomarkerUnit = (biomarker: string) => {
    switch (biomarker) {
      case 'Hemoglobin': return 'g/dL';
      case 'SpO2': return '%';
      case 'HbA1c': return '%';
      case 'Bilirubin': return 'mg/dL';
      default: return '';
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Input Panel */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            GCOBI Input Parameters
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="patientGuid">Patient GUID (Optional)</Label>
              <Input
                id="patientGuid"
                value={inputs.patientGuid}
                onChange={(e) => setInputs({ ...inputs, patientGuid: e.target.value })}
                placeholder="fc-1234"
              />
            </div>
            
            <div>
              <Label htmlFor="biomarkerType">Biomarker Type *</Label>
              <Select value={inputs.biomarkerType} onValueChange={(value) => setInputs({ ...inputs, biomarkerType: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select biomarker" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Hemoglobin">Hemoglobin (Hb)</SelectItem>
                  <SelectItem value="SpO2">Oxygen Saturation (SpO₂)</SelectItem>
                  <SelectItem value="HbA1c">Hemoglobin A1c</SelectItem>
                  <SelectItem value="Bilirubin">Bilirubin</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="rawValue">Raw Value (O) *</Label>
              <Input
                id="rawValue"
                type="number"
                step="0.1"
                value={inputs.rawValue}
                onChange={(e) => setInputs({ ...inputs, rawValue: e.target.value })}
                placeholder="12.4"
              />
            </div>
            
            <div>
              <Label htmlFor="genotypeMelanin">Genotype M_g (0-1) *</Label>
              <Input
                id="genotypeMelanin"
                type="number"
                step="0.01"
                min="0"
                max="1"
                value={inputs.genotypeMelaninIndex}
                onChange={(e) => setInputs({ ...inputs, genotypeMelaninIndex: e.target.value })}
                placeholder="0.65"
              />
            </div>
            
            <div>
              <Label htmlFor="opticalMelanin">Optical M_opt (0-1) *</Label>
              <Input
                id="opticalMelanin"
                type="number"
                step="0.01"
                min="0"
                max="1"
                value={inputs.opticalMelaninIndex}
                onChange={(e) => setInputs({ ...inputs, opticalMelaninIndex: e.target.value })}
                placeholder="0.55"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="alpha">Coefficient α</Label>
              <Input
                id="alpha"
                type="number"
                step="0.01"
                value={inputs.alpha}
                onChange={(e) => setInputs({ ...inputs, alpha: e.target.value })}
              />
            </div>
            
            <div>
              <Label htmlFor="beta">Coefficient β</Label>
              <Input
                id="beta"
                type="number"
                step="0.01"
                value={inputs.beta}
                onChange={(e) => setInputs({ ...inputs, beta: e.target.value })}
              />
            </div>
          </div>
          
          <div className="flex gap-2 pt-4">
            <Button onClick={handleCalculate} disabled={isCalculating} className="flex-1">
              {isCalculating ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Calculating...
                </>
              ) : (
                <>
                  <Calculator className="h-4 w-4 mr-2" />
                  Calculate GCOBI
                </>
              )}
            </Button>
            <Button variant="outline" onClick={handleReset}>
              Reset
            </Button>
          </div>
        </CardContent>
      </Card>
      
      {/* Results Panel */}
      <Card>
        <CardHeader>
          <CardTitle>GCOBI Results</CardTitle>
        </CardHeader>
        <CardContent>
          {result ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">
                    {result.raw_value} {getBiomarkerUnit(result.biomarker)}
                  </div>
                  <div className="text-sm text-blue-500">Raw Value</div>
                </div>
                
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">
                    {result.corrected_value} {getBiomarkerUnit(result.biomarker)}
                  </div>
                  <div className="text-sm text-green-500">GCOBI Corrected</div>
                </div>
              </div>
              
              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <div className="text-xl font-bold text-purple-600">
                  {result.correction_delta >= 0 ? '+' : ''}{result.correction_delta} {getBiomarkerUnit(result.biomarker)}
                </div>
                <div className="text-sm text-purple-500">Correction Delta</div>
              </div>
              
              <div className="space-y-2">
                <h4 className="font-semibold">Correction Parameters</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>Genotype M_g: <span className="font-mono">{result.genotype_melanin_index}</span></div>
                  <div>Optical M_opt: <span className="font-mono">{result.optical_melanin_index}</span></div>
                  <div>Alpha (α): <span className="font-mono">{result.coefficients.alpha}</span></div>
                  <div>Beta (β): <span className="font-mono">{result.coefficients.beta}</span></div>
                </div>
              </div>
              
              <div className="text-xs text-muted-foreground p-3 bg-muted rounded">
                <strong>Formula Applied:</strong> GCOBI = {result.raw_value} / (1 + {result.coefficients.alpha} × {result.genotype_melanin_index} + {result.coefficients.beta} × {result.optical_melanin_index}) = {result.corrected_value}
              </div>
            </div>
          ) : (
            <div className="text-center text-muted-foreground py-8">
              <Calculator className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Enter parameters and click "Calculate GCOBI" to see results</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};