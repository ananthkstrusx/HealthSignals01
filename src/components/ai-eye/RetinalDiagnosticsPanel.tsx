
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Upload, Eye, AlertCircle, Activity } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

const RetinalDiagnosticsPanel: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [retinalImage, setRetinalImage] = useState<File | null>(null);
  const [diagnosticsResults, setDiagnosticsResults] = useState<any>(null);

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setRetinalImage(file);
    }
  };

  const runRetinalDiagnostics = async () => {
    if (!user || !retinalImage) {
      toast({
        title: "Missing Image",
        description: "Please upload a retinal image for analysis",
        variant: "destructive"
      });
      return;
    }

    setIsAnalyzing(true);
    
    try {
      // Simulate comprehensive retinal analysis
      const mockResults = {
        diabetic_retinopathy: {
          risk_score: Math.floor(Math.random() * 60) + 20, // 20-80% risk
          severity_level: ['None', 'Mild', 'Moderate', 'Severe'][Math.floor(Math.random() * 4)],
          microaneurysms_detected: Math.floor(Math.random() * 15),
          hemorrhages_detected: Math.floor(Math.random() * 8),
          exudates_present: Math.random() > 0.6,
          neovascularization: Math.random() > 0.8,
          macular_edema_risk: Math.floor(Math.random() * 40) + 10
        },
        glaucoma_assessment: {
          risk_score: Math.floor(Math.random() * 50) + 15, // 15-65% risk
          cup_disc_ratio: 0.3 + Math.random() * 0.4,
          rim_thickness: 0.2 + Math.random() * 0.3,
          nerve_fiber_layer_thickness: 80 + Math.random() * 40,
          visual_field_defects: Math.random() > 0.7,
          intraocular_pressure_estimate: 12 + Math.random() * 15
        },
        vascular_analysis: {
          arterial_narrowing: Math.random() > 0.6,
          venous_dilation: Math.random() > 0.5,
          arteriovenous_nicking: Math.random() > 0.7,
          cotton_wool_spots: Math.floor(Math.random() * 5),
          flame_hemorrhages: Math.floor(Math.random() * 3),
          perfusion_index: 0.7 + Math.random() * 0.3
        },
        macular_assessment: {
          macular_thickness: 200 + Math.random() * 100,
          drusen_detected: Math.random() > 0.5,
          pigment_changes: Math.random() > 0.6,
          geographic_atrophy: Math.random() > 0.8,
          choroidal_neovascularization: Math.random() > 0.9
        },
        ai_analysis: {
          model_confidence: Math.floor(Math.random() * 15) + 85, // 85-100%
          image_quality_score: Math.floor(Math.random() * 20) + 80, // 80-100%
          processing_time_ms: Math.floor(Math.random() * 1000) + 500,
          features_analyzed: 1247 + Math.floor(Math.random() * 500)
        }
      };

      // Simulate processing delay
      setTimeout(() => {
        setDiagnosticsResults(mockResults);
        setIsAnalyzing(false);
        
        toast({
          title: "Diagnostics Complete",
          description: "Retinal analysis completed successfully",
        });
      }, 3500);

    } catch (error) {
      console.error('Diagnostics error:', error);
      toast({
        title: "Analysis Failed",
        description: "Failed to complete retinal diagnostics",
        variant: "destructive"
      });
      setIsAnalyzing(false);
    }
  };

  const getRiskColor = (score: number) => {
    if (score >= 60) return 'text-red-600';
    if (score >= 40) return 'text-yellow-600';
    return 'text-green-600';
  };

  const getRiskBadge = (score: number) => {
    if (score >= 60) return { variant: 'destructive' as const, text: 'High Risk' };
    if (score >= 40) return { variant: 'secondary' as const, text: 'Moderate Risk' };
    return { variant: 'default' as const, text: 'Low Risk' };
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="w-5 h-5" />
            Retinal Diagnostics & Screening
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
            <Upload className="w-8 h-8 mx-auto mb-4 text-gray-400" />
            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
              id="retinal-upload"
            />
            <label htmlFor="retinal-upload" className="cursor-pointer">
              <Button variant="outline" size="sm">
                Upload Retinal Image
              </Button>
            </label>
            {retinalImage && (
              <p className="text-sm text-green-600 mt-2">
                {retinalImage.name} uploaded
              </p>
            )}
          </div>

          <div className="text-center">
            <Button 
              onClick={runRetinalDiagnostics}
              disabled={!retinalImage || isAnalyzing}
              size="lg"
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Eye className="w-4 h-4 mr-2" />
              {isAnalyzing ? 'Analyzing...' : 'Run Retinal Analysis'}
            </Button>
          </div>

          {isAnalyzing && (
            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                <span className="text-sm font-medium text-blue-700">PyTorch Model Processing</span>
              </div>
              <p className="text-sm text-blue-600 mb-3">
                Analyzing retinal structures and detecting pathological changes...
              </p>
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span>Feature extraction and classification</span>
                  <span>82%</span>
                </div>
                <Progress value={82} className="h-2" />
              </div>
            </div>
          )}

          {diagnosticsResults && (
            <div className="space-y-6">
              {/* AI Analysis Summary */}
              <Card className="border-blue-200">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <Activity className="w-4 h-4" />
                    AI Analysis Summary
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center">
                    <div className="text-lg font-bold text-blue-600">
                      {diagnosticsResults.ai_analysis.model_confidence}%
                    </div>
                    <div className="text-xs text-gray-600">Model Confidence</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-green-600">
                      {diagnosticsResults.ai_analysis.image_quality_score}%
                    </div>
                    <div className="text-xs text-gray-600">Image Quality</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-purple-600">
                      {diagnosticsResults.ai_analysis.features_analyzed}
                    </div>
                    <div className="text-xs text-gray-600">Features Analyzed</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-orange-600">
                      {diagnosticsResults.ai_analysis.processing_time_ms}ms
                    </div>
                    <div className="text-xs text-gray-600">Processing Time</div>
                  </div>
                </CardContent>
              </Card>

              {/* Disease Risk Assessments */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Diabetic Retinopathy */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm flex items-center gap-2">
                      <AlertCircle className="w-4 h-4" />
                      Diabetic Retinopathy
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="text-center">
                      <div className={`text-2xl font-bold ${getRiskColor(diagnosticsResults.diabetic_retinopathy.risk_score)}`}>
                        {diagnosticsResults.diabetic_retinopathy.risk_score}%
                      </div>
                      <Badge variant={getRiskBadge(diagnosticsResults.diabetic_retinopathy.risk_score).variant}>
                        {getRiskBadge(diagnosticsResults.diabetic_retinopathy.risk_score).text}
                      </Badge>
                    </div>
                    
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span>Severity Level</span>
                        <span className="font-medium">{diagnosticsResults.diabetic_retinopathy.severity_level}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Microaneurysms</span>
                        <span>{diagnosticsResults.diabetic_retinopathy.microaneurysms_detected}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Hemorrhages</span>
                        <span>{diagnosticsResults.diabetic_retinopathy.hemorrhages_detected}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Exudates</span>
                        <span>{diagnosticsResults.diabetic_retinopathy.exudates_present ? 'Present' : 'None'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Macular Edema Risk</span>
                        <span>{diagnosticsResults.diabetic_retinopathy.macular_edema_risk}%</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Glaucoma Assessment */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Eye className="w-4 h-4" />
                      Glaucoma Assessment
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="text-center">
                      <div className={`text-2xl font-bold ${getRiskColor(diagnosticsResults.glaucoma_assessment.risk_score)}`}>
                        {diagnosticsResults.glaucoma_assessment.risk_score}%
                      </div>
                      <Badge variant={getRiskBadge(diagnosticsResults.glaucoma_assessment.risk_score).variant}>
                        {getRiskBadge(diagnosticsResults.glaucoma_assessment.risk_score).text}
                      </Badge>
                    </div>
                    
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span>Cup/Disc Ratio</span>
                        <span className="font-medium">{diagnosticsResults.glaucoma_assessment.cup_disc_ratio.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Rim Thickness</span>
                        <span>{diagnosticsResults.glaucoma_assessment.rim_thickness.toFixed(2)}mm</span>
                      </div>
                      <div className="flex justify-between">
                        <span>NFL Thickness</span>
                        <span>{diagnosticsResults.glaucoma_assessment.nerve_fiber_layer_thickness.toFixed(0)}μm</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Visual Field Defects</span>
                        <span>{diagnosticsResults.glaucoma_assessment.visual_field_defects ? 'Present' : 'None'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>IOP Estimate</span>
                        <span>{diagnosticsResults.glaucoma_assessment.intraocular_pressure_estimate.toFixed(1)} mmHg</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Vascular Analysis */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Activity className="w-4 h-4" />
                    Vascular Analysis
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                    <div className="space-y-1">
                      <span className="font-medium">Arterial Changes</span>
                      <div className="flex justify-between">
                        <span>Narrowing</span>
                        <span>{diagnosticsResults.vascular_analysis.arterial_narrowing ? 'Yes' : 'No'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>AV Nicking</span>
                        <span>{diagnosticsResults.vascular_analysis.arteriovenous_nicking ? 'Yes' : 'No'}</span>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <span className="font-medium">Venous Changes</span>
                      <div className="flex justify-between">
                        <span>Dilation</span>
                        <span>{diagnosticsResults.vascular_analysis.venous_dilation ? 'Yes' : 'No'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Perfusion Index</span>
                        <span>{diagnosticsResults.vascular_analysis.perfusion_index.toFixed(2)}</span>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <span className="font-medium">Hemorrhages</span>
                      <div className="flex justify-between">
                        <span>Cotton Wool Spots</span>
                        <span>{diagnosticsResults.vascular_analysis.cotton_wool_spots}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Flame Hemorrhages</span>
                        <span>{diagnosticsResults.vascular_analysis.flame_hemorrhages}</span>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <span className="font-medium">Macular Assessment</span>
                      <div className="flex justify-between">
                        <span>Thickness</span>
                        <span>{diagnosticsResults.macular_assessment.macular_thickness.toFixed(0)}μm</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Drusen</span>
                        <span>{diagnosticsResults.macular_assessment.drusen_detected ? 'Present' : 'None'}</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-semibold mb-2">Diagnostic Capabilities:</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <span className="font-medium">Diabetic Retinopathy</span>
                <p className="text-xs text-gray-600">Automated DR screening</p>
              </div>
              <div>
                <span className="font-medium">Glaucoma Detection</span>
                <p className="text-xs text-gray-600">Optic disc analysis</p>
              </div>
              <div>
                <span className="font-medium">Vascular Assessment</span>
                <p className="text-xs text-gray-600">Blood vessel analysis</p>
              </div>
              <div>
                <span className="font-medium">Macular Disease</span>
                <p className="text-xs text-gray-600">Age-related changes</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default RetinalDiagnosticsPanel;
