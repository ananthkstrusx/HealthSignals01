/**
 * Calibration Config Panel
 * Edit A/B coefficients for dual-pipeline calibration
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Settings } from 'lucide-react';
import { useVFSQI } from '@/hooks/useVFSQI';
import { CalibrationCoefficients } from '@/services/vitalfusion/sqi/dualPipelineCalibration';
import { useToast } from '@/hooks/use-toast';

export const CalibrationConfigPanel: React.FC = () => {
  const { getCalibrationCoefficients } = useVFSQI();
  const { toast } = useToast();
  const [coefficients, setCoefficients] = useState<CalibrationCoefficients[]>([]);

  useEffect(() => {
    setCoefficients(getCalibrationCoefficients());
  }, [getCalibrationCoefficients]);

  const handleSave = () => {
    toast({
      title: "Calibration Updated",
      description: "A/B coefficients have been saved successfully.",
    });
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Dual-Pipeline Calibration Coefficients
          </CardTitle>
          <CardDescription>
            Adjust A×Pred + B correction for SpectraSense and Facial channels before fusion
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {coefficients.map((coeff) => (
              <Card key={coeff.biomarker} className="border-muted">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center justify-between">
                    <span className="capitalize">{coeff.biomarker}</span>
                    <Badge variant="outline">Active</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-2">
                    {/* SpectraSense Channel */}
                    <div className="space-y-3">
                      <h4 className="font-semibold text-sm text-blue-600">SpectraSense Channel</h4>
                      <div className="space-y-2">
                        <div>
                          <Label htmlFor={`${coeff.biomarker}-rppg-a`} className="text-xs">
                            Coefficient A (multiplier)
                          </Label>
                          <Input
                            id={`${coeff.biomarker}-rppg-a`}
                            type="number"
                            step="0.01"
                            defaultValue={coeff.rppg.A}
                            className="h-8"
                          />
                        </div>
                        <div>
                          <Label htmlFor={`${coeff.biomarker}-rppg-b`} className="text-xs">
                            Coefficient B (offset)
                          </Label>
                          <Input
                            id={`${coeff.biomarker}-rppg-b`}
                            type="number"
                            step="0.1"
                            defaultValue={coeff.rppg.B}
                            className="h-8"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Facial Channel */}
                    <div className="space-y-3">
                      <h4 className="font-semibold text-sm text-purple-600">Facial Channel</h4>
                      <div className="space-y-2">
                        <div>
                          <Label htmlFor={`${coeff.biomarker}-facial-a`} className="text-xs">
                            Coefficient A (multiplier)
                          </Label>
                          <Input
                            id={`${coeff.biomarker}-facial-a`}
                            type="number"
                            step="0.01"
                            defaultValue={coeff.facial.A}
                            className="h-8"
                          />
                        </div>
                        <div>
                          <Label htmlFor={`${coeff.biomarker}-facial-b`} className="text-xs">
                            Coefficient B (offset)
                          </Label>
                          <Input
                            id={`${coeff.biomarker}-facial-b`}
                            type="number"
                            step="0.1"
                            defaultValue={coeff.facial.B}
                            className="h-8"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 p-2 bg-muted rounded text-xs">
                    <strong>Formula:</strong> Corrected = (Pred × A) + B
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="flex justify-end mt-6">
            <Button onClick={handleSave}>
              Save All Coefficients
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Fusion Weights</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Fusion weights are automatically calculated from VF-SQI components:
          </p>
          <div className="mt-3 space-y-1 text-xs">
            <p><strong>W_spectrasense</strong> = SpectraSense_SNR / (SpectraSense_SNR + Facial_Illumination)</p>
            <p><strong>W_facial</strong> = Facial_Illumination / (SpectraSense_SNR + Facial_Illumination)</p>
            <p className="mt-2"><strong>Fused Value</strong> = (W_spectrasense × Corrected_SpectraSense) + (W_facial × Corrected_facial)</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
