import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Camera, 
  Upload, 
  Brain, 
  Eye, 
  Target, 
  Zap,
  CheckCircle,
  AlertTriangle
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface AllergyImageAnalysisProps {
  imageUrl?: string;
  onAnalysisComplete?: (analysis: any) => void;
}

export const AllergyImageAnalysis: React.FC<AllergyImageAnalysisProps> = ({
  imageUrl,
  onAnalysisComplete
}) => {
  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [analysis, setAnalysis] = useState<any>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(imageUrl || null);
  const { toast } = useToast();

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setSelectedImage(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const runAllergyAnalysis = async () => {
    if (!selectedImage) {
      toast({
        title: "No Image Selected",
        description: "Please upload or select an image for analysis.",
        variant: "destructive"
      });
      return;
    }

    setAnalyzing(true);
    setProgress(0);

    // Simulate AI analysis with progress updates
    const steps = [
      { step: 10, message: "Image preprocessing and enhancement..." },
      { step: 25, message: "ROI detection and segmentation..." },
      { step: 40, message: "Feature extraction for allergy patterns..." },
      { step: 60, message: "Classifying allergy subtypes..." },
      { step: 80, message: "Generating confidence scores..." },
      { step: 100, message: "Analysis complete!" }
    ];

    for (const { step, message } of steps) {
      await new Promise(resolve => setTimeout(resolve, 800));
      setProgress(step);
      
      if (step === 100) {
        const mockAnalysis = {
          imageUrl: selectedImage,
          allergyDetected: true,
          allergyType: 'contact_dermatitis',
          confidence: 0.87,
          severity: 'moderate',
          regions: [
            { x: 120, y: 80, width: 60, height: 40, confidence: 0.89 },
            { x: 200, y: 150, width: 45, height: 35, confidence: 0.82 }
          ],
          differentials: [
            { condition: 'Contact Dermatitis', probability: 0.87 },
            { condition: 'Eczema Flare', probability: 0.74 },
            { condition: 'Urticaria', probability: 0.65 },
            { condition: 'Drug Rash', probability: 0.52 }
          ],
          recommendations: [
            'Avoid suspected allergen',
            'Consider topical corticosteroid',
            'Monitor for systemic symptoms',
            'Follow up in 3-5 days'
          ],
          processingMetadata: {
            model: 'AllergyNet-v2.1',
            processingTime: '2.3s',
            imageQuality: 'high',
            enhancement: 'auto-contrast applied'
          }
        };

        setAnalysis(mockAnalysis);
        onAnalysisComplete?.(mockAnalysis);
        
        toast({
          title: "Analysis Complete",
          description: "Allergy analysis has been completed successfully.",
        });
      }
    }

    setAnalyzing(false);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5" />
            Image Capture & AI Classification
            <Badge variant="outline" className="text-blue-700">
              AllergyNet v2.1
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-4">
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                {selectedImage ? (
                  <div className="space-y-4">
                    <img 
                      src={selectedImage} 
                      alt="Selected skin image" 
                      className="max-w-full h-48 object-contain mx-auto rounded-lg"
                    />
                    <p className="text-sm text-gray-600">Image ready for analysis</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <Upload className="h-12 w-12 text-gray-400 mx-auto" />
                    <div>
                      <p className="text-lg font-medium text-gray-900">Upload Skin Image</p>
                      <p className="text-sm text-gray-600">
                        Support: JPG, PNG, HEIC (mobile/tablet/dermatoscope)
                      </p>
                    </div>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                  id="image-upload"
                />
                <label htmlFor="image-upload">
                  <Button asChild variant="outline" className="mt-4">
                    <span>Select Image</span>
                  </Button>
                </label>
              </div>

              <Button 
                onClick={runAllergyAnalysis}
                disabled={!selectedImage || analyzing}
                className="w-full"
              >
                <Brain className="h-4 w-4 mr-2" />
                {analyzing ? 'Analyzing...' : 'Run Allergy Analysis'}
              </Button>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold">Image Enhancement Features</h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-blue-50 rounded-lg">
                  <Eye className="h-4 w-4 text-blue-600 mb-1" />
                  <p className="text-xs font-medium">Auto-Enhancement</p>
                  <p className="text-xs text-gray-600">Light/contrast correction</p>
                </div>
                <div className="p-3 bg-green-50 rounded-lg">
                  <Target className="h-4 w-4 text-green-600 mb-1" />
                  <p className="text-xs font-medium">ROI Detection</p>
                  <p className="text-xs text-gray-600">Auto + manual override</p>
                </div>
                <div className="p-3 bg-purple-50 rounded-lg">
                  <Zap className="h-4 w-4 text-purple-600 mb-1" />
                  <p className="text-xs font-medium">De-noising</p>
                  <p className="text-xs text-gray-600">Image quality boost</p>
                </div>
                <div className="p-3 bg-orange-50 rounded-lg">
                  <Brain className="h-4 w-4 text-orange-600 mb-1" />
                  <p className="text-xs font-medium">AI Segmentation</p>
                  <p className="text-xs text-gray-600">Affected area isolation</p>
                </div>
              </div>
            </div>
          </div>

          {analyzing && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Analysis Progress</span>
                <span>{progress}%</span>
              </div>
              <Progress value={progress} className="w-full" />
            </div>
          )}
        </CardContent>
      </Card>

      {analysis && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              Allergy Detection Results
              <Badge variant={analysis.severity === 'severe' ? 'destructive' : 
                            analysis.severity === 'moderate' ? 'default' : 'secondary'}>
                {analysis.severity} severity
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-semibold mb-2">Primary Classification</h4>
                <div className="space-y-2">
                  <div className="flex justify-between items-center p-2 bg-red-50 rounded">
                    <span className="font-medium">{analysis.allergyType.replace('_', ' ').toUpperCase()}</span>
                    <Badge variant="destructive">{(analysis.confidence * 100).toFixed(1)}%</Badge>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Differential Diagnoses</h4>
                <div className="space-y-1">
                  {analysis.differentials.map((diff: any, index: number) => (
                    <div key={index} className="flex justify-between items-center text-sm p-1">
                      <span>{diff.condition}</span>
                      <span className="text-gray-600">{(diff.probability * 100).toFixed(1)}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-semibold mb-2">AI Recommendations</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {analysis.recommendations.map((rec: string, index: number) => (
                  <div key={index} className="flex items-center gap-2 text-sm p-2 bg-blue-50 rounded">
                    <AlertTriangle className="h-3 w-3 text-blue-600 flex-shrink-0" />
                    <span>{rec}</span>
                  </div>
                ))}
              </div>
            </div>

            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <strong>Medical Disclaimer:</strong> This AI analysis is for screening purposes only. 
                Always consult with a healthcare professional for proper diagnosis and treatment.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      )}
    </div>
  );
};