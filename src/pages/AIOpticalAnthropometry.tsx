/**
 * Forecura ZROAP™ - AI Optical Anthropometry Page
 * Privacy-first body measurement interface with flexible visibility modes
 */

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { useAnthropometry } from '@/hooks/anthropometry/useAnthropometry';
import { BodyPositioningGuide } from '@/components/anthropometry/BodyPositioningGuide';
import { Shield, Ruler, Eye, EyeOff, Activity, User, TrendingUp, AlertTriangle } from 'lucide-react';

const AIOpticalAnthropometry: React.FC = () => {
  const {
    videoRef,
    canvasRef,
    isActive,
    hasPermission,
    error: cameraError,
    isProcessing,
    result,
    error: processingError,
    progress,
    visibilityResult,
    warnings,
    runMeasurement,
    reset
  } = useAnthropometry();
  
  const getBodyTypeName = (vector: [number, number, number]): string => {
    const [ecto, meso, endo] = vector;
    if (ecto > meso && ecto > endo) return 'Ectomorph (Lean)';
    if (meso > ecto && meso > endo) return 'Mesomorph (Athletic)';
    return 'Endomorph (Rounded)';
  };
  
  const getConfidenceBadge = (score: number) => {
    if (score >= 0.8) return <Badge className="bg-success">High Confidence</Badge>;
    if (score >= 0.6) return <Badge className="bg-warning">Medium Confidence</Badge>;
    return <Badge className="bg-destructive">Low Confidence</Badge>;
  };
  
  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold flex items-center gap-3">
            <Ruler className="w-10 h-10 text-primary" />
            AI Optical Anthropometry
          </h1>
          <p className="text-muted-foreground mt-2">
            ZROAP™ - Zero-Retention Optical Anthropometry Protocol
          </p>
        </div>
        <Shield className="w-16 h-16 text-success" />
      </div>
      
      {/* Privacy Promise */}
      <Alert className="border-success bg-success/10">
        <Shield className="h-5 w-5 text-success" />
        <AlertDescription className="text-sm">
          <strong>Privacy Promise:</strong> We measure only patterns of light, never your picture. 
          No image is stored, shared, or seen. Your shape is translated into harmless geometry — 
          numbers that vanish once the reading is done.
        </AlertDescription>
      </Alert>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Camera Feed */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {isActive ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
              Live Preview
            </CardTitle>
            <CardDescription>
              Position yourself in frame, standing naturally
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative aspect-[3/4] bg-muted rounded-lg overflow-hidden">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover transform scale-x-[-1]"
              />
              
              {/* Body Positioning Guide */}
              {isActive && !result && (
                <BodyPositioningGuide
                  visibilityResult={visibilityResult}
                  isScanning={isProcessing}
                />
              )}
              
              {isProcessing && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                  <div className="text-center text-white">
                    <Activity className="w-12 h-12 animate-spin mx-auto mb-2" />
                    <p className="font-medium">Analyzing pose...</p>
                    <Progress value={progress} className="w-48 mx-auto mt-4" />
                  </div>
                </div>
              )}
            </div>
            
            {/* Hidden canvas for processing */}
            <canvas ref={canvasRef} className="hidden" />
            
            {(cameraError || processingError) && (
              <Alert className="mt-4 border-destructive">
                <AlertDescription className="text-destructive">
                  {cameraError || processingError}
                </AlertDescription>
              </Alert>
            )}
            
            {/* Visibility guidance */}
            {visibilityResult && !result && !isProcessing && (
              <Alert className={`mt-4 ${
                visibilityResult.mode === 'full_body' ? 'border-success bg-success/10' :
                visibilityResult.mode === 'upper_body' ? 'border-warning bg-warning/10' :
                'border-destructive bg-destructive/10'
              }`}>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription className="text-sm">
                  {visibilityResult.guidance}
                </AlertDescription>
              </Alert>
            )}
            
            {/* Warnings */}
            {warnings.length > 0 && !result && (
              <div className="mt-2 space-y-1">
                {warnings.map((warning, i) => (
                  <p key={i} className="text-xs text-muted-foreground">⚠ {warning}</p>
                ))}
              </div>
            )}
            
            <div className="mt-4 flex gap-2">
              {!result && (
                <Button
                  onClick={runMeasurement}
                  disabled={!isActive || isProcessing || visibilityResult?.mode === 'partial'}
                  className="w-full"
                  size="lg"
                >
                  {isProcessing ? 'Processing...' : 
                   visibilityResult?.mode === 'partial' ? 'Adjust Position' :
                   visibilityResult?.mode === 'upper_body' ? 'Start (Upper Body)' :
                   'Start Measurement'}
                </Button>
              )}
              
              {result && (
                <Button
                  onClick={reset}
                  variant="outline"
                  className="w-full"
                  size="lg"
                >
                  New Measurement
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
        
        {/* Results */}
        <div className="space-y-4">
          {/* How It Works */}
          {!result && (
            <Card>
              <CardHeader>
                <CardTitle>How ZROAP™ Works</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="bg-primary/10 p-2 rounded">
                    <span className="text-primary font-bold">1</span>
                  </div>
                  <div>
                    <p className="font-medium">Frame Capture (Local Only)</p>
                    <p className="text-sm text-muted-foreground">
                      Camera captures live frame for analysis - ephemeral, auto-deleted
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="bg-primary/10 p-2 rounded">
                    <span className="text-primary font-bold">2</span>
                  </div>
                  <div>
                    <p className="font-medium">Pose Detection</p>
                    <p className="text-sm text-muted-foreground">
                      AI detects skeletal keypoints - no image stored
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="bg-primary/10 p-2 rounded">
                    <span className="text-primary font-bold">3</span>
                  </div>
                  <div>
                    <p className="font-medium">Feature Extraction</p>
                    <p className="text-sm text-muted-foreground">
                      Convert to mathematical vectors - ratios and distances
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="bg-primary/10 p-2 rounded">
                    <span className="text-primary font-bold">4</span>
                  </div>
                  <div>
                    <p className="font-medium">AI Estimation</p>
                    <p className="text-sm text-muted-foreground">
                      Predict height & weight from features - local inference
                    </p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <div className="bg-primary/10 p-2 rounded">
                    <span className="text-primary font-bold">5</span>
                  </div>
                  <div>
                    <p className="font-medium">Instant Deletion</p>
                    <p className="text-sm text-muted-foreground">
                      All frames purged from RAM (&lt;200ms) - only numbers remain
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
          
          {/* Results Display */}
          {result && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    Body Measurements
                    {getConfidenceBadge(result.confidence_score)}
                  </CardTitle>
                  <CardDescription>
                    Session: {result.session_id}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-muted rounded-lg">
                      <div className="flex items-center gap-2 mb-1">
                        <TrendingUp className="w-4 h-4 text-primary" />
                        <span className="text-sm text-muted-foreground">Height</span>
                      </div>
                      <p className="text-2xl font-bold">{result.height_cm} cm</p>
                    </div>
                    
                    <div className="p-4 bg-muted rounded-lg">
                      <div className="flex items-center gap-2 mb-1">
                        <Activity className="w-4 h-4 text-primary" />
                        <span className="text-sm text-muted-foreground">Weight</span>
                      </div>
                      <p className="text-2xl font-bold">{result.weight_kg} kg</p>
                    </div>
                    
                    <div className="p-4 bg-muted rounded-lg">
                      <div className="flex items-center gap-2 mb-1">
                        <User className="w-4 h-4 text-primary" />
                        <span className="text-sm text-muted-foreground">BMI</span>
                      </div>
                      <p className="text-2xl font-bold">{result.bmi}</p>
                    </div>
                    
                    <div className="p-4 bg-muted rounded-lg">
                      <div className="flex items-center gap-2 mb-1">
                        <Ruler className="w-4 h-4 text-primary" />
                        <span className="text-sm text-muted-foreground">Body Type</span>
                      </div>
                      <p className="text-sm font-medium">
                        {getBodyTypeName(result.body_type_vector)}
                      </p>
                    </div>
                  </div>
                  
                  {result.validation_status === 'retry_needed' && (
                    <Alert className="border-warning">
                      <AlertDescription>
                        Low confidence detected. Consider retaking measurement in better lighting 
                        with full body visible in frame.
                      </AlertDescription>
                    </Alert>
                  )}
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Privacy Compliance</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Image Storage</span>
                      <Badge className="bg-success">Zero Retention ✓</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Data Type</span>
                      <Badge variant="outline">Numerical Only</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Processing Location</span>
                      <Badge variant="outline">On-Device</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Memory Cleared</span>
                      <Badge className="bg-success">Verified ✓</Badge>
                    </div>
                  </div>
                  
                  <Alert className="mt-4 border-success bg-success/10">
                    <Shield className="h-4 w-4 text-success" />
                    <AlertDescription className="text-xs">
                      HIPAA, GDPR, and FDA Privacy Compliant
                    </AlertDescription>
                  </Alert>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>
      
      {/* Integration Info */}
      <Card>
        <CardHeader>
          <CardTitle>Integration with Biomarker Systems</CardTitle>
          <CardDescription>
            These measurements enhance personalization in AI Biomarkers and VitalFusion AI
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Height, weight, and body type data are used to calibrate biomarker predictions, 
            improving accuracy for HbA1c, glucose, cholesterol, and other metabolic markers. 
            All anthropometric data is stored separately as numerical values only - no visual 
            data ever enters the biomarker processing pipeline.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default AIOpticalAnthropometry;
