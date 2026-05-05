
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Brain, Shield, Eye, Target, Zap } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { ProprietaryFormulaeEngine, ProprietaryFormulaeResult } from '@/services/pytorch/proprietaryFormulaeEngine';
import { toast } from 'sonner';
import { useProprietaryAccess } from '@/hooks/useProprietaryAccess';

const ProprietaryFormulaePanel: React.FC = () => {
  const { user } = useAuth();
  const [analyses, setAnalyses] = useState<ProprietaryFormulaeResult[]>([]);
  const [currentAnalysis, setCurrentAnalysis] = useState<ProprietaryFormulaeResult | null>(null);
  const [loading, setLoading] = useState(false);
  
  // SECURITY FIX: Use server-validated access control
  const { hasFullAccess: isSuperUser } = useProprietaryAccess();

  useEffect(() => {
    if (user && isSuperUser) {
      loadAnalyses();
    }
  }, [user, isSuperUser]);

  const loadAnalyses = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const userAnalyses = await ProprietaryFormulaeEngine.getUserProprietaryAnalyses(user.id);
      setAnalyses(userAnalyses);
      if (userAnalyses.length > 0) {
        setCurrentAnalysis(userAnalyses[0]);
      }
    } catch (error) {
      console.error('Error loading analyses:', error);
      toast.error('Failed to load proprietary analyses');
    } finally {
      setLoading(false);
    }
  };

  const runProprietaryAnalysis = async () => {
    if (!user) return;

    setLoading(true);
    try {
      // Simulate input data (in production, this would come from real sensors/biomarkers)
      const inputData = {
        rppgSignal: Array.from({ length: 100 }, () => Math.random() * 0.1 + 0.05),
        fitzpatrickGrade: 'III',
        melaninIndex: 0.22,
        hrvZ: -0.5,
        blinkRate: 18,
        baselineBlinkRate: 15,
        scleralRedness: 0.3,
        adherenceHistory: 0.75,
        timeAffinity: 0.8,
        cognitiveLoad: 0.4
      };

      const analysis = await ProprietaryFormulaeEngine.executeProprietaryPipeline(
        user.id,
        inputData
      );

      const savedAnalysis = await ProprietaryFormulaeEngine.saveProprietaryAnalysis(analysis);
      
      if (savedAnalysis) {
        setCurrentAnalysis(savedAnalysis);
        setAnalyses(prev => [savedAnalysis, ...prev]);
        toast.success('Proprietary analysis completed successfully');
      }
    } catch (error) {
      console.error('Error running analysis:', error);
      toast.error('Failed to run proprietary analysis');
    } finally {
      setLoading(false);
    }
  };

  if (!isSuperUser) {
    return (
      <Card className="border-red-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-600">
            <Shield className="h-5 w-5" />
            Access Restricted
          </CardTitle>
          <CardDescription>
            Proprietary formulae are only accessible to super users.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-indigo-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-purple-700">
            <Brain className="h-6 w-6" />
            Proprietary Formulae Engine
            <Badge variant="outline" className="bg-purple-100 text-purple-700">
              Super User Only
            </Badge>
          </CardTitle>
          <CardDescription>
            Advanced PyTorch-powered formulae with Fitzpatrick calibration, VOSS analysis, and PHQ assessment
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button 
            onClick={runProprietaryAnalysis} 
            disabled={loading}
            className="bg-purple-600 hover:bg-purple-700"
          >
            {loading ? 'Processing...' : 'Run Proprietary Analysis'}
          </Button>
        </CardContent>
      </Card>

      {currentAnalysis && (
        <Tabs defaultValue="fwcl" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="fwcl">FWCL</TabsTrigger>
            <TabsTrigger value="voss">VOSS</TabsTrigger>
            <TabsTrigger value="phq">PHQ</TabsTrigger>
            <TabsTrigger value="fairness">Fairness</TabsTrigger>
          </TabsList>

          <TabsContent value="fwcl">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  Fitz-Weighted Calibration Layer (FWCL)
                </CardTitle>
                <CardDescription>
                  Phototype-aware signal preprocessing with melanin index calibration
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-semibold">Fitzpatrick Grade</h4>
                    <p className="text-2xl font-bold text-blue-600">
                      {currentAnalysis.fwcl_calibration.fitzpatrickGrade}
                    </p>
                  </div>
                  <div>
                    <h4 className="font-semibold">Skin Tone Weight</h4>
                    <p className="text-2xl font-bold text-green-600">
                      {currentAnalysis.fwcl_calibration.skinToneWeight.toFixed(3)}
                    </p>
                  </div>
                  <div>
                    <h4 className="font-semibold">Melanin Index Bias</h4>
                    <p className="text-2xl font-bold text-purple-600">
                      {currentAnalysis.fwcl_calibration.melaninIndexBias.toFixed(3)}
                    </p>
                  </div>
                </div>
                
                <div className="mt-4">
                  <h4 className="font-semibold mb-2">Spectral Reflectance Data</h4>
                  <div className="grid grid-cols-3 gap-2 text-sm">
                    {currentAnalysis.fwcl_calibration.spectralReflectanceData && 
                     Object.entries(currentAnalysis.fwcl_calibration.spectralReflectanceData).map(([key, value]) => (
                      <div key={key} className="bg-gray-100 p-2 rounded">
                        <span className="font-semibold">{key}:</span> {value.toFixed(3)}
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="voss">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Eye className="h-5 w-5" />
                  Vascular-Ocular Synergy Score (VOSS)
                </CardTitle>
                <CardDescription>
                  Multimodal fatigue detection using HRV, blink rate, and scleral analysis
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">
                  <h3 className="text-lg font-semibold">VOSS Score</h3>
                  <p className="text-4xl font-bold text-orange-600">
                    {currentAnalysis.voss_analysis.voss_score}
                  </p>
                </div>
                
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center">
                    <h4 className="font-semibold">HRV Z-Score</h4>
                    <p className="text-xl font-bold">{currentAnalysis.voss_analysis.hrv_z}</p>
                    <p className="text-sm text-gray-600">Weight: {currentAnalysis.voss_analysis.weights.w1}</p>
                  </div>
                  <div className="text-center">
                    <h4 className="font-semibold">Blink Rate Δ</h4>
                    <p className="text-xl font-bold">{currentAnalysis.voss_analysis.blinkRate_delta}</p>
                    <p className="text-sm text-gray-600">Weight: {currentAnalysis.voss_analysis.weights.w2}</p>
                  </div>
                  <div className="text-center">
                    <h4 className="font-semibold">Scleral Redness</h4>
                    <p className="text-xl font-bold">{currentAnalysis.voss_analysis.scleraRednessIndex}</p>
                    <p className="text-sm text-gray-600">Weight: {currentAnalysis.voss_analysis.weights.w3}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="phq">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="h-5 w-5" />
                  Personalized Habitability Quotient (PHQ)
                </CardTitle>
                <CardDescription>
                  Behavioral economics model for lifestyle recommendation alignment
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">
                  <h3 className="text-lg font-semibold">PHQ Score</h3>
                  <p className="text-4xl font-bold text-teal-600">
                    {currentAnalysis.phq_assessment.phq_score}
                  </p>
                </div>
                
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center">
                    <h4 className="font-semibold">Adherence History</h4>
                    <p className="text-xl font-bold">{currentAnalysis.phq_assessment.adherenceHistory}</p>
                    <p className="text-sm text-gray-600">Coeff: {currentAnalysis.phq_assessment.coefficients.a1}</p>
                  </div>
                  <div className="text-center">
                    <h4 className="font-semibold">Time Affinity</h4>
                    <p className="text-xl font-bold">{currentAnalysis.phq_assessment.timeAffinity}</p>
                    <p className="text-sm text-gray-600">Coeff: {currentAnalysis.phq_assessment.coefficients.a2}</p>
                  </div>
                  <div className="text-center">
                    <h4 className="font-semibold">Cognitive Load</h4>
                    <p className="text-xl font-bold">{currentAnalysis.phq_assessment.cognitiveLoadIndex}</p>
                    <p className="text-sm text-gray-600">Coeff: {currentAnalysis.phq_assessment.coefficients.a3}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="fairness">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Fairness-Aware Metrics
                </CardTitle>
                <CardDescription>
                  Group disparity analysis and ethical AI benchmarks
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center">
                    <h4 className="font-semibold">Group Disparity Penalty</h4>
                    <p className="text-2xl font-bold text-red-600">
                      {currentAnalysis.fairness_metrics.group_disparity_penalty?.toFixed(3) || 'N/A'}
                    </p>
                  </div>
                  <div className="text-center">
                    <h4 className="font-semibold">Overall Fairness Score</h4>
                    <p className="text-2xl font-bold text-green-600">
                      {currentAnalysis.fairness_metrics.overall_fairness_score?.toFixed(3) || 'N/A'}
                    </p>
                  </div>
                </div>
                
                <div className="mt-4">
                  <h4 className="font-semibold mb-2">Processing Metadata</h4>
                  <div className="bg-gray-100 p-3 rounded text-sm">
                    <p><strong>Pipeline Version:</strong> {currentAnalysis.processing_metadata.pipeline_version}</p>
                    <p><strong>Fairness-Aware Training:</strong> {currentAnalysis.processing_metadata.fairness_aware_training ? 'Enabled' : 'Disabled'}</p>
                    <p><strong>Edge Deployment:</strong> {currentAnalysis.processing_metadata.edge_deployment_ready ? 'Ready' : 'Not Ready'}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      {analyses.length > 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Analysis History</CardTitle>
            <CardDescription>Previous proprietary formulae executions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {analyses.slice(1).map((analysis, index) => (
                <div 
                  key={analysis.id || index}
                  onClick={() => setCurrentAnalysis(analysis)}
                  className="flex justify-between items-center p-3 bg-gray-50 rounded cursor-pointer hover:bg-gray-100"
                >
                  <div>
                    <p className="font-semibold">Analysis #{analyses.length - index}</p>
                    <p className="text-sm text-gray-600">
                      {analysis.created_at && new Date(analysis.created_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm">VOSS: {analysis.voss_analysis.voss_score}</p>
                    <p className="text-sm">PHQ: {analysis.phq_assessment.phq_score}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ProprietaryFormulaePanel;
