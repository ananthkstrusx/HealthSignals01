import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Database, Lock, Loader2, CheckCircle, TrendingUp, AlertCircle } from 'lucide-react';
import { useProprietaryAccess } from '@/hooks/useProprietaryAccess';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface TrainingStats {
  cardiacSamples: number;
  bioSamples: number;
  trainSplit: number;
  valSplit: number;
  testSplit: number;
}

interface CardioBioAgeTrainingProps {
  userId: string;
}

const CardioBioAgeTraining: React.FC<CardioBioAgeTrainingProps> = ({ userId }) => {
  const { hasFullAccess } = useProprietaryAccess();
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [sampleCount, setSampleCount] = useState<number>(20000);
  const [stats, setStats] = useState<TrainingStats | null>(null);
  const [isLoadingStats, setIsLoadingStats] = useState(true);

  useEffect(() => {
    if (hasFullAccess) {
      fetchStats();
    }
  }, [hasFullAccess]);

  const fetchStats = async () => {
    setIsLoadingStats(true);
    try {
      // Simplified count queries
      setStats({
        cardiacSamples: 0,
        bioSamples: 0,
        trainSplit: 0,
        valSplit: 0,
        testSplit: 0
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setIsLoadingStats(false);
    }
  };

  const handleGenerateData = async () => {
    setIsGenerating(true);
    
    try {
      toast({
        title: "Generating Training Data",
        description: `Creating ${sampleCount.toLocaleString()} diverse samples across all demographics...`,
      });

      const { data, error } = await supabase.functions.invoke('generate-age-training-data', {
        body: {
          user_id: userId,
          sample_count: sampleCount
        }
      });

      if (error) throw error;

      toast({
        title: "✅ Training Data Generated",
        description: data.message,
      });

      await fetchStats();

    } catch (error: any) {
      console.error('Data generation error:', error);
      toast({
        title: "Generation Failed",
        description: error.message || "Failed to generate training data",
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  };

  if (!hasFullAccess) {
    return (
      <Card className="border-red-200 bg-red-50">
        <CardContent className="p-8 text-center">
          <Lock className="h-12 w-12 text-red-600 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-red-900 mb-2">Access Restricted</h3>
          <p className="text-red-700">
            ML Training features require ML Researcher privileges
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5 text-primary" />
            Synthetic Training Data Generation
          </CardTitle>
          <CardDescription>
            Generate diverse, demographically-balanced training data for Age ML models
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="border-2">
              <CardContent className="pt-6">
                <div className="text-center">
                  <Database className="h-8 w-8 mx-auto mb-2 text-primary" />
                  <p className="text-3xl font-bold">
                    {isLoadingStats ? '...' : stats?.cardiacSamples.toLocaleString()}
                  </p>
                  <p className="text-sm text-muted-foreground">Cardiac Age Samples</p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-2">
              <CardContent className="pt-6">
                <div className="text-center">
                  <TrendingUp className="h-8 w-8 mx-auto mb-2 text-primary" />
                  <p className="text-3xl font-bold">
                    {isLoadingStats ? '...' : stats?.bioSamples.toLocaleString()}
                  </p>
                  <p className="text-sm text-muted-foreground">Biological Age Samples</p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-2">
              <CardContent className="pt-6">
                <div className="text-center">
                  <CheckCircle className="h-8 w-8 mx-auto mb-2 text-green-500" />
                  <p className="text-sm text-muted-foreground mb-1">Data Splits</p>
                  <div className="text-xs space-y-1">
                    <div className="flex justify-between">
                      <span>Train:</span>
                      <span className="font-semibold">{stats?.trainSplit || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Val:</span>
                      <span className="font-semibold">{stats?.valSplit || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Test:</span>
                      <span className="font-semibold">{stats?.testSplit || 0}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="sample-count">Number of Samples to Generate</Label>
              <Input
                id="sample-count"
                type="number"
                value={sampleCount}
                onChange={(e) => setSampleCount(Number(e.target.value))}
                min={1000}
                max={100000}
                step={1000}
              />
              <p className="text-xs text-muted-foreground">
                Minimum 20,000 recommended for balanced training across all demographics
              </p>
            </div>

            <Button
              onClick={handleGenerateData}
              disabled={isGenerating}
              className="w-full"
              size="lg"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating Synthetic Data...
                </>
              ) : (
                <>
                  <Database className="mr-2 h-4 w-4" />
                  Generate {sampleCount.toLocaleString()} Training Samples
                </>
              )}
            </Button>
          </div>

          <Card className="bg-muted/50 border-0">
            <CardContent className="pt-6">
              <div className="flex items-start gap-2 text-sm">
                <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0 text-primary" />
                <div className="space-y-2">
                  <p className="font-medium">Synthetic Data Features:</p>
                  <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                    <li>Balanced across 5 age groups (18-30, 31-45, 46-60, 61-75, 76-95)</li>
                    <li>Gender diversity (male, female)</li>
                    <li>8 ethnicity categories (Caucasian, African, East Asian, South Asian, Hispanic, Middle Eastern, Native American, Pacific Islander)</li>
                    <li>Realistic physiological correlations with age and demographics</li>
                    <li>Research-backed aging rates per ethnicity and gender</li>
                    <li>Automatic train/val/test split (70/15/15)</li>
                    <li>High-quality synthetic signals (HRV, PTT, PPG features)</li>
                    <li>Predicted biomarkers aligned with biological age</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </CardContent>
      </Card>
    </div>
  );
};

export default CardioBioAgeTraining;
