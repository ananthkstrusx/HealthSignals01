import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Database, Sparkles, TrendingUp } from 'lucide-react';
import { generateSyntheticEcg, getSyntheticEcgDataset } from '@/services/ecgBiomarkerService';
import { useToast } from '@/hooks/use-toast';

export function GenECGPanel() {
  const { toast } = useToast();
  const [generating, setGenerating] = useState(false);
  const [syntheticData, setSyntheticData] = useState<any[]>([]);
  const [count, setCount] = useState(15000);
  const [scenarioType, setScenarioType] = useState('anemia');
  
  const [targetBiomarkers, setTargetBiomarkers] = useState({
    hemoglobin: 9.5,
    hba1c: 9.2,
    cholesterol: 280,
    bilirubin: 2.1
  });

  const [demographics, setDemographics] = useState({
    age: 45,
    gender: 'male',
    ethnicity: 'caucasian',
    region: 'north_america',
    fitzpatrick: 'III'
  });

  const handleGenerate = async () => {
    try {
      setGenerating(true);
      
      const data = await generateSyntheticEcg(
        targetBiomarkers,
        demographics,
        scenarioType,
        count
      );

      if (data) {
        toast({
          title: "Synthetic ECG Generated",
          description: `Generated ${count} synthetic ECG samples for ${scenarioType} scenario.`
        });
        
        await loadSyntheticData();
      }
    } catch (error) {
      console.error('Error generating synthetic ECG:', error);
      toast({
        title: "Generation Failed",
        description: "Failed to generate synthetic ECG data.",
        variant: "destructive"
      });
    } finally {
      setGenerating(false);
    }
  };

  const loadSyntheticData = async () => {
    try {
      const data = await getSyntheticEcgDataset();
      setSyntheticData(data);
    } catch (error) {
      console.error('Error loading synthetic data:', error);
    }
  };

  React.useEffect(() => {
    loadSyntheticData();
  }, []);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            GenECG: Synthetic ECG Data Generation
          </CardTitle>
          <CardDescription>
            Generate synthetic 12-lead ECG waveforms with controlled biomarker ranges for rare pattern augmentation
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Scenario Type</Label>
              <Select value={scenarioType} onValueChange={setScenarioType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="anemia">Anemia (Hb &lt; 10 g/dL)</SelectItem>
                  <SelectItem value="diabetes">Diabetes (HbA1c &gt; 9%)</SelectItem>
                  <SelectItem value="hypercholesterolemia">High Cholesterol (&gt; 300 mg/dL)</SelectItem>
                  <SelectItem value="jaundice">Jaundice (Bilirubin &gt; 2.0 mg/dL)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Sample Count</Label>
              <Input
                type="number"
                value={count}
                onChange={(e) => setCount(parseInt(e.target.value) || 15000)}
                min={10}
                max={20000}
              />
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-medium">Target Biomarker Ranges</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Hemoglobin (g/dL)</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={targetBiomarkers.hemoglobin}
                  onChange={(e) => setTargetBiomarkers({
                    ...targetBiomarkers,
                    hemoglobin: parseFloat(e.target.value)
                  })}
                />
              </div>
              <div className="space-y-2">
                <Label>HbA1c (%)</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={targetBiomarkers.hba1c}
                  onChange={(e) => setTargetBiomarkers({
                    ...targetBiomarkers,
                    hba1c: parseFloat(e.target.value)
                  })}
                />
              </div>
              <div className="space-y-2">
                <Label>Cholesterol (mg/dL)</Label>
                <Input
                  type="number"
                  value={targetBiomarkers.cholesterol}
                  onChange={(e) => setTargetBiomarkers({
                    ...targetBiomarkers,
                    cholesterol: parseInt(e.target.value)
                  })}
                />
              </div>
              <div className="space-y-2">
                <Label>Bilirubin (mg/dL)</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={targetBiomarkers.bilirubin}
                  onChange={(e) => setTargetBiomarkers({
                    ...targetBiomarkers,
                    bilirubin: parseFloat(e.target.value)
                  })}
                />
              </div>
            </div>
          </div>

          <Button
            onClick={handleGenerate}
            disabled={generating}
            className="w-full"
          >
            {generating ? (
              <>
                <Sparkles className="h-4 w-4 mr-2 animate-pulse" />
                Generating Synthetic ECG Data...
              </>
            ) : (
              <>
                <Database className="h-4 w-4 mr-2" />
                Generate Synthetic Dataset
              </>
            )}
          </Button>

          {syntheticData.length > 0 && (
            <div className="pt-4 border-t">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-medium">Generated Datasets</h3>
                <Badge variant="secondary">
                  {syntheticData.length} samples
                </Badge>
              </div>
              
              <div className="grid grid-cols-3 gap-2">
                {['anemia', 'diabetes', 'hypercholesterolemia'].map((scenario) => {
                  const scenarioCount = syntheticData.filter(
                    d => d.scenario_type === scenario
                  ).length;
                  
                  return (
                    <Card key={scenario} className="p-3">
                      <p className="text-xs text-muted-foreground capitalize mb-1">
                        {scenario}
                      </p>
                      <p className="text-lg font-semibold">{scenarioCount}</p>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
