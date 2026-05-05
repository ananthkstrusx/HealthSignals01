
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/components/ui/use-toast';
import { Database, Brain, TrendingUp, Activity, Zap, FileText, Users } from 'lucide-react';
import { SyntheticDermatologyDataService } from '@/services/syntheticDermatologyDataService';
import { useAuth } from '@/contexts/AuthContext';
import { useProprietaryAccess } from '@/hooks/useProprietaryAccess';

const SyntheticDataManager: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [generationStatus, setGenerationStatus] = useState('');
  const [stats, setStats] = useState<any>(null);

  // SECURITY FIX: Use server-validated access control
  const { hasFullAccess: isSuperUser } = useProprietaryAccess();

  useEffect(() => {
    if (isSuperUser && user?.id) {
      fetchStats();
    }
  }, [isSuperUser, user?.id]);

  const fetchStats = async () => {
    if (!user?.id) return;
    
    try {
      const statsData = await SyntheticDermatologyDataService.getSyntheticDataStats(user.id);
      setStats(statsData);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const generateComprehensiveData = async () => {
    if (!user?.id) return;

    setIsGenerating(true);
    setGenerationProgress(0);
    setGenerationStatus('Initializing comprehensive generation...');

    try {
      const result = await SyntheticDermatologyDataService.generateComprehensiveSyntheticData(
        user.id,
        (progress, status) => {
          setGenerationProgress(progress);
          setGenerationStatus(status);
        }
      );

      toast({
        title: 'Comprehensive Data Generated',
        description: `Generated ${result.totalGenerated} synthetic dermatology images across all categories`,
      });

      // Update stats
      await fetchStats();
    } catch (error) {
      console.error('Error generating comprehensive data:', error);
      toast({
        variant: 'destructive',
        title: 'Generation Failed',
        description: 'Failed to generate comprehensive synthetic dermatology data',
      });
    } finally {
      setIsGenerating(false);
      setGenerationProgress(0);
      setGenerationStatus('');
    }
  };

  if (!isSuperUser) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Access Restricted
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-yellow-50 p-4 rounded-lg">
              <p className="text-sm text-yellow-800">
                <strong>Super User Access Required:</strong> This synthetic data generation feature is only available to Super Users for ML training purposes.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const availableOptions = SyntheticDermatologyDataService.getAvailableOptions();

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Synthetic Dermatology Data Manager
            <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
              Super User Only
            </Badge>
          </CardTitle>
          <CardDescription>
            Generate comprehensive synthetic dermatology training data covering all ethnicities, Fitzpatrick types, ages, and skin conditions for ML training
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Data Coverage Overview */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-blue-600">
                {availableOptions.ethnicities.length}
              </div>
              <div className="text-sm text-muted-foreground">Ethnicities</div>
              <div className="text-xs text-gray-500 mt-1">
                American, Indian, Singaporean, Malaysian, Chinese, etc.
              </div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-green-600">
                {availableOptions.fitzpatrickTypes.length}
              </div>
              <div className="text-sm text-muted-foreground">Fitzpatrick Types</div>
              <div className="text-xs text-gray-500 mt-1">
                Type I to VI
              </div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-purple-600">
                68
              </div>
              <div className="text-sm text-muted-foreground">Age Range</div>
              <div className="text-xs text-gray-500 mt-1">
                15 to 82 years
              </div>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl font-bold text-orange-600">
                {availableOptions.skinConditions.length}
              </div>
              <div className="text-sm text-muted-foreground">Skin Conditions</div>
              <div className="text-xs text-gray-500 mt-1">
                Melanoma, Acne, Eczema, etc.
              </div>
            </div>
          </div>

          {/* Generation Controls */}
          <Card className="border-green-200 bg-green-50">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-green-900">Comprehensive Data Generation</h3>
                  <p className="text-sm text-green-700">
                    Generate synthetic images for all combinations of ethnicities, Fitzpatrick types, and skin conditions
                  </p>
                  <p className="text-xs text-green-600 mt-1">
                    Total images to generate: ~{availableOptions.ethnicities.length * availableOptions.fitzpatrickTypes.length * availableOptions.skinConditions.length}
                  </p>
                </div>
                <Button
                  onClick={generateComprehensiveData}
                  disabled={isGenerating}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <Brain className="h-4 w-4 mr-2" />
                  Generate All Categories
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Progress Display */}
          {isGenerating && (
            <Card className="border-blue-200 bg-blue-50">
              <CardContent className="pt-4">
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">Generation Progress</span>
                    <span>{generationProgress.toFixed(1)}%</span>
                  </div>
                  <Progress value={generationProgress} className="w-full" />
                  <p className="text-sm text-blue-700">{generationStatus}</p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Statistics Display */}
          {stats && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Generated Data Statistics
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center mb-6">
                  <div>
                    <div className="text-2xl font-bold text-blue-600">
                      {stats.totalImages.toLocaleString()}
                    </div>
                    <div className="text-sm text-muted-foreground">Total Images</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-green-600">
                      {Object.keys(stats.byEthnicity).length}
                    </div>
                    <div className="text-sm text-muted-foreground">Ethnicities</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-purple-600">
                      {Object.keys(stats.byFitzpatrick).length}
                    </div>
                    <div className="text-sm text-muted-foreground">Fitzpatrick Types</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-orange-600">
                      {Object.keys(stats.bySkinCondition).length}
                    </div>
                    <div className="text-sm text-muted-foreground">Conditions</div>
                  </div>
                </div>

                {/* Ethnicity Breakdown */}
                <div className="space-y-4">
                  <h4 className="font-semibold">Ethnicity Distribution</h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {Object.entries(stats.byEthnicity).map(([ethnicity, count]) => (
                      <div key={ethnicity} className="flex justify-between items-center text-sm p-2 bg-gray-50 rounded">
                        <span>{ethnicity}</span>
                        <Badge variant="outline">{count as number}</Badge>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Fitzpatrick Distribution */}
                <div className="space-y-4 mt-6">
                  <h4 className="font-semibold">Fitzpatrick Type Distribution</h4>
                  <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                    {Object.entries(stats.byFitzpatrick).map(([type, count]) => (
                      <div key={type} className="flex justify-between items-center text-sm p-2 bg-gray-50 rounded">
                        <span>Type {type}</span>
                        <Badge variant="outline">{count as number}</Badge>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Top Skin Conditions */}
                <div className="space-y-4 mt-6">
                  <h4 className="font-semibold">Top Skin Conditions</h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {Object.entries(stats.bySkinCondition)
                      .sort(([,a], [,b]) => (b as number) - (a as number))
                      .slice(0, 9)
                      .map(([condition, count]) => (
                        <div key={condition} className="flex justify-between items-center text-sm p-2 bg-gray-50 rounded">
                          <span>{condition}</span>
                          <Badge variant="outline">{count as number}</Badge>
                        </div>
                      ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Data Separation Notice */}
          <Card>
            <CardHeader>
              <CardTitle>ML Training Data Compliance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-yellow-50 p-4 rounded-lg">
                <p className="text-sm text-yellow-800">
                  <strong>Important:</strong> All synthetic dermatology data is automatically tagged as training data 
                  and stored separately from real patient data. This ensures regulatory compliance and prevents 
                  contamination of clinical datasets. Only Super Users can access this functionality for ML training purposes.
                </p>
              </div>
            </CardContent>
          </Card>
        </CardContent>
      </Card>
    </div>
  );
};

export default SyntheticDataManager;
