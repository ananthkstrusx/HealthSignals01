import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Ruler, Weight, Activity, Sparkles } from 'lucide-react';
import { AnthropometryData } from '@/types/multiScan';
import { Badge } from '@/components/ui/badge';

interface AnthropometryCaptureProps {
  initialData?: AnthropometryData;
  onChange: (data: AnthropometryData) => void;
}

export const AnthropometryCapture: React.FC<AnthropometryCaptureProps> = ({
  initialData,
  onChange
}) => {
  const [height, setHeight] = useState(initialData?.height_cm?.toString() || '');
  const [weight, setWeight] = useState(initialData?.weight_kg?.toString() || '');
  const [bmi, setBmi] = useState(initialData?.bmi?.toString() || '');
  const [useAI, setUseAI] = useState(false);

  const calculateBMI = (heightCm: number, weightKg: number): number => {
    if (heightCm > 0 && weightKg > 0) {
      const heightM = heightCm / 100;
      return parseFloat((weightKg / (heightM * heightM)).toFixed(2));
    }
    return 0;
  };

  const handleHeightChange = (value: string) => {
    setHeight(value);
    const heightNum = parseFloat(value);
    const weightNum = parseFloat(weight);
    
    if (heightNum > 0 && weightNum > 0) {
      const calculatedBMI = calculateBMI(heightNum, weightNum);
      setBmi(calculatedBMI.toString());
      onChange({
        height_cm: heightNum,
        weight_kg: weightNum,
        bmi: calculatedBMI
      });
    } else {
      onChange({ height_cm: heightNum || undefined, weight_kg: weightNum || undefined });
    }
  };

  const handleWeightChange = (value: string) => {
    setWeight(value);
    const heightNum = parseFloat(height);
    const weightNum = parseFloat(value);
    
    if (heightNum > 0 && weightNum > 0) {
      const calculatedBMI = calculateBMI(heightNum, weightNum);
      setBmi(calculatedBMI.toString());
      onChange({
        height_cm: heightNum,
        weight_kg: weightNum,
        bmi: calculatedBMI
      });
    } else {
      onChange({ height_cm: heightNum || undefined, weight_kg: weightNum || undefined });
    }
  };

  const getBMICategory = (bmiValue: number): { category: string; color: string } => {
    if (bmiValue < 18.5) return { category: 'Underweight', color: 'text-blue-600' };
    if (bmiValue < 25) return { category: 'Normal', color: 'text-green-600' };
    if (bmiValue < 30) return { category: 'Overweight', color: 'text-yellow-600' };
    return { category: 'Obese', color: 'text-red-600' };
  };

  const bmiNum = parseFloat(bmi);
  const bmiCategory = bmiNum > 0 ? getBMICategory(bmiNum) : null;

  return (
    <Card className="border-border">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Anthropometry
          </CardTitle>
          <div className="flex items-center gap-2">
            <Label htmlFor="ai-mode" className="text-sm flex items-center gap-2 cursor-pointer">
              <Sparkles className="h-4 w-4 text-purple-500" />
              AI Mode
            </Label>
            <Switch
              id="ai-mode"
              checked={useAI}
              onCheckedChange={setUseAI}
            />
            {useAI && (
              <Badge variant="secondary" className="ml-2">
                Coming Soon
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {useAI ? (
          <div className="p-6 rounded-lg bg-muted/30 border-2 border-dashed border-purple-300 dark:border-purple-700 text-center space-y-3">
            <Sparkles className="h-12 w-12 mx-auto text-purple-500" />
            <div>
              <h3 className="font-semibold text-lg mb-2">AI-Powered Anthropometry</h3>
              <p className="text-sm text-muted-foreground mb-4">
                AI-based measurements using computer vision will be available soon.
                This feature will automatically detect and measure height, weight, and body metrics from a photo.
              </p>
              <Badge variant="outline" className="text-xs">
                Feature in Development
              </Badge>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="height" className="flex items-center gap-2">
                  <Ruler className="h-4 w-4" />
                  Height (cm)
                </Label>
                <Input
                  id="height"
                  type="number"
                  step="0.1"
                  min="0"
                  max="300"
                  placeholder="e.g., 170"
                  value={height}
                  onChange={(e) => handleHeightChange(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="weight" className="flex items-center gap-2">
                  <Weight className="h-4 w-4" />
                  Weight (kg)
                </Label>
                <Input
                  id="weight"
                  type="number"
                  step="0.1"
                  min="0"
                  max="500"
                  placeholder="e.g., 70"
                  value={weight}
                  onChange={(e) => handleWeightChange(e.target.value)}
                />
              </div>
            </div>

            {bmiNum > 0 && bmiCategory && (
              <div className="p-4 rounded-lg bg-muted/50 border border-border">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Body Mass Index (BMI)</p>
                    <p className="text-2xl font-bold">{bmi}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">Category</p>
                    <p className={`text-lg font-semibold ${bmiCategory.color}`}>
                      {bmiCategory.category}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <p className="text-xs text-muted-foreground">
              BMI is automatically calculated when both height and weight are provided.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
};
