
import React, { memo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Settings, Save, RotateCcw, AlertTriangle, Info } from 'lucide-react';
import { useAIWellBeingWeightConfigs } from '@/hooks/useAIWellBeingWeightConfigs';

const WeightingConfiguration = () => {
  const {
    weights,
    isLoading,
    updateWeight,
    saveWeightConfigs,
    resetToDefaults
  } = useAIWellBeingWeightConfigs();

  const totalWeight = weights.reduce((sum, w) => sum + w.currentWeight, 0);
  const isValidTotal = Math.abs(totalWeight - 100) <= 0.1;
  const remainingWeight = 100 - totalWeight;

  const getEvidenceBadgeVariant = (level: string) => {
    switch (level) {
      case 'High': return 'default';
      case 'Moderate': return 'secondary';
      case 'Low': return 'outline';
      case 'Limited': return 'destructive';
      default: return 'outline';
    }
  };

  const handleSave = async () => {
    await saveWeightConfigs();
  };

  const handleWeightChange = (id: string, newWeight: number) => {
    // Ensure the new weight doesn't cause total to exceed 100
    const otherWeightsTotal = weights
      .filter(w => w.id !== id)
      .reduce((sum, w) => sum + w.currentWeight, 0);
    
    const maxAllowedWeight = Math.min(
      100 - otherWeightsTotal,
      weights.find(w => w.id === id)?.scientificRange.max || 100
    );
    
    const constrainedWeight = Math.min(newWeight, maxAllowedWeight);
    updateWeight(id, constrainedWeight);
  };

  const distributeRemainingWeight = () => {
    if (remainingWeight <= 0) return;
    
    // Find weights that can be increased (not at their max)
    const adjustableWeights = weights.filter(w => 
      w.currentWeight < w.scientificRange.max
    );
    
    if (adjustableWeights.length === 0) return;
    
    const distributionAmount = remainingWeight / adjustableWeights.length;
    
    adjustableWeights.forEach(weight => {
      const maxIncrease = weight.scientificRange.max - weight.currentWeight;
      const increase = Math.min(distributionAmount, maxIncrease);
      updateWeight(weight.id, weight.currentWeight + increase);
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="p-6">
            <div className="text-center">Loading weight configuration...</div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Weighting Configuration
          </CardTitle>
          <CardDescription>
            Adjust the scientific weightings for each AI service component. Total must equal 100%.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Weight Summary Bar */}
          <div className="mb-6 p-4 rounded-lg bg-gray-50 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <span className="font-semibold">Total Weight: </span>
                <span className={`text-xl font-bold ${isValidTotal ? 'text-green-600' : 'text-red-600'}`}>
                  {totalWeight.toFixed(1)}%
                </span>
                {remainingWeight > 0 && (
                  <span className="text-sm text-orange-600">
                    ({remainingWeight.toFixed(1)}% remaining)
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                {remainingWeight > 0.1 && (
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={distributeRemainingWeight}
                    className="text-xs"
                  >
                    Distribute Remaining
                  </Button>
                )}
                <Button variant="outline" onClick={resetToDefaults} disabled={isLoading}>
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Reset Defaults
                </Button>
                <Button 
                  onClick={handleSave}
                  disabled={!isValidTotal || isLoading}
                  className={!isValidTotal ? 'opacity-50' : ''}
                >
                  <Save className="w-4 h-4 mr-2" />
                  Save Configuration
                </Button>
              </div>
            </div>
            
            {/* Progress bar showing total weight */}
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div 
                className={`h-3 rounded-full transition-all duration-300 ${
                  totalWeight > 100 ? 'bg-red-500' : 
                  isValidTotal ? 'bg-green-500' : 'bg-amber-500'
                }`}
                style={{ width: `${Math.min(totalWeight, 100)}%` }}
              />
            </div>
          </div>

          {!isValidTotal && (
            <div className="flex items-center gap-2 p-3 mb-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <AlertTriangle className="w-4 h-4 text-yellow-600" />
              <span className="text-sm text-yellow-700">
                {totalWeight > 100 
                  ? `Total weight exceeds 100% by ${(totalWeight - 100).toFixed(1)}%`
                  : `Total weight must equal 100% (currently ${totalWeight.toFixed(1)}%)`
                }
              </span>
            </div>
          )}

          <div className="space-y-4">
            {weights.map((weight) => {
              const maxAllowedWeight = Math.min(
                weight.currentWeight + remainingWeight,
                weight.scientificRange.max
              );
              
              return (
                <Card key={weight.id} className="p-4">
                  <div className="space-y-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-semibold">{weight.name}</h3>
                          <Badge variant={getEvidenceBadgeVariant(weight.evidenceLevel)}>
                            {weight.evidenceLevel}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600 mb-3">{weight.rationale}</p>
                      </div>
                      <div className="text-right ml-4">
                        <div className="text-2xl font-bold text-primary">
                          {weight.currentWeight}%
                        </div>
                        <div className="text-xs text-gray-500">
                          Range: {weight.scientificRange.min}-{weight.scientificRange.max}%
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span>Weight: {weight.currentWeight}%</span>
                        <span className="text-gray-500">
                          Max: {maxAllowedWeight}%
                        </span>
                      </div>
                      <Slider
                        value={[weight.currentWeight]}
                        onValueChange={(value) => handleWeightChange(weight.id, value[0])}
                        min={weight.scientificRange.min}
                        max={maxAllowedWeight}
                        step={0.5}
                        className="w-full"
                      />
                      <div className="flex justify-between text-xs text-gray-500">
                        <span>{weight.scientificRange.min}%</span>
                        <span>{maxAllowedWeight}%</span>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Moved Scientific Rationale & Usage Guidelines to the bottom */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Info className="w-5 h-5" />
            Scientific Rationale & Usage Guidelines
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="prose prose-sm max-w-none">
            <h4>Evidence-Based Weighting Methodology:</h4>
            <ul className="space-y-2">
              <li><strong>High Evidence Services (25-45%)</strong>: Objective, laboratory-validated data with strong clinical correlation</li>
              <li><strong>Moderate Evidence Services (5-20%)</strong>: Clinically validated tools with established predictive value</li>
              <li><strong>Limited Evidence Services (0-12%)</strong>: Emerging technologies under development or validation</li>
            </ul>
            
            <h4 className="mt-4">Configuration Tips:</h4>
            <ul className="space-y-1 text-sm">
              <li>• Use the "Distribute Remaining" button to automatically allocate unused weight</li>
              <li>• Each service has scientifically validated min/max ranges based on clinical research</li>
              <li>• Higher evidence services should receive proportionally more weight</li>
              <li>• Total weight must equal exactly 100% to ensure proper score calculation</li>
            </ul>
            
            <p className="text-sm text-gray-600 mt-4">
              Weightings are based on meta-analyses of health outcome prediction studies and clinical validation data.
              Your personalized settings are automatically saved and applied to all wellbeing score calculations.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default WeightingConfiguration;
