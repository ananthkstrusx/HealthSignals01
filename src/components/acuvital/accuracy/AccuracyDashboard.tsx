/**
 * Accuracy Dashboard
 * Comprehensive debugging and monitoring for the 10-layer accuracy system
 */

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Activity, Layers, TrendingUp, CheckCircle, AlertTriangle, Info } from 'lucide-react';

interface AccuracyDashboardProps {
  pipelineOutput?: any; // AccuracyPipelineOutput
}

export const AccuracyDashboard: React.FC<AccuracyDashboardProps> = ({ pipelineOutput }) => {
  const [activeTab, setActiveTab] = useState('overview');

  if (!pipelineOutput) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>VitalFusion Accuracy System</CardTitle>
          <CardDescription>No pipeline data available. Run a scan to see results.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const { quality, faceFeatures, vfsqi, biomarkers, confidence, metadata } = pipelineOutput;

  return (
    <div className="space-y-6">
      <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-secondary/5">
        <CardHeader>
          <div className="flex items-center gap-3">
            <Layers className="h-8 w-8 text-primary" />
            <div>
              <CardTitle className="text-2xl">VitalFusion Accuracy Dashboard</CardTitle>
              <CardDescription>
                10-Layer Clinical-Grade Accuracy System
              </CardDescription>
            </div>
          </div>
        </CardHeader>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-5 gap-1">
          <TabsTrigger value="overview">
            <Activity className="h-4 w-4 mr-2" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="quality">
            <CheckCircle className="h-4 w-4 mr-2" />
            Quality
          </TabsTrigger>
          <TabsTrigger value="features">
            <TrendingUp className="h-4 w-4 mr-2" />
            Features
          </TabsTrigger>
          <TabsTrigger value="biomarkers">
            <Activity className="h-4 w-4 mr-2" />
            Biomarkers
          </TabsTrigger>
          <TabsTrigger value="layers">
            <Layers className="h-4 w-4 mr-2" />
            Layers
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">VF-SQI Score</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-primary">
                  {vfsqi.vfsqi.toFixed(1)}
                </div>
                <Progress value={vfsqi.vfsqi} className="mt-2" />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Processing Time</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-primary">
                  {metadata.processingTimeMs.toFixed(0)}ms
                </div>
                <p className="text-sm text-muted-foreground mt-2">
                  {metadata.layersApplied.length} layers applied
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Status</CardTitle>
              </CardHeader>
              <CardContent>
                {metadata.rescanRecommended ? (
                  <Badge variant="destructive" className="text-base">
                    <AlertTriangle className="h-4 w-4 mr-1" />
                    Rescan Recommended
                  </Badge>
                ) : (
                  <Badge variant="default" className="text-base bg-green-600">
                    <CheckCircle className="h-4 w-4 mr-1" />
                    High Quality
                  </Badge>
                )}
              </CardContent>
            </Card>
          </div>

          {metadata.rescanRecommended && (
            <Card className="border-destructive/50 bg-destructive/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                  Quality Alert
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm">
                  Signal quality is below optimal thresholds. Please:
                </p>
                <ul className="list-disc list-inside mt-2 space-y-1 text-sm">
                  {quality.vpq < 0.35 && <li>Improve lighting conditions</li>}
                  {quality.lqi < 0.4 && <li>Ensure face is well-lit and visible</li>}
                  {quality.snr < 0.5 && <li>Minimize movement during scan</li>}
                </ul>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="quality" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Quality Metrics (Layer 2)</CardTitle>
              <CardDescription>rPPG signal and video quality assessment</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm font-medium">VPQ (Video Pulse Quality)</span>
                  <span className="text-sm text-muted-foreground">{quality.vpq.toFixed(3)}</span>
                </div>
                <Progress value={quality.vpq * 100} />
              </div>

              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm font-medium">LQI (Lighting Quality Index)</span>
                  <span className="text-sm text-muted-foreground">{quality.lqi.toFixed(3)}</span>
                </div>
                <Progress value={quality.lqi * 100} />
              </div>

              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm font-medium">SNR (Signal-to-Noise Ratio)</span>
                  <span className="text-sm text-muted-foreground">{quality.snr.toFixed(3)}</span>
                </div>
                <Progress value={quality.snr * 100} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="features" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Enhanced Face Features (Layer 3)</CardTitle>
              <CardDescription>Demographic and physiological features</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium">Fitzpatrick Skin Type</p>
                <p className="text-2xl font-bold text-primary">Type {faceFeatures.fitzpatrickType}</p>
              </div>

              <div>
                <p className="text-sm font-medium">Melanin Index</p>
                <p className="text-2xl font-bold text-primary">{faceFeatures.melaninIndex.toFixed(2)}</p>
              </div>

              <div>
                <p className="text-sm font-medium">Hemoglobin Proxy</p>
                <p className="text-2xl font-bold text-primary">{faceFeatures.microcirculation.hemoglobinProxy.toFixed(2)}</p>
              </div>

              <div>
                <p className="text-sm font-medium">BMI Estimate</p>
                <p className="text-2xl font-bold text-primary">{faceFeatures.morphology.bmiEstimate.toFixed(1)}</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="biomarkers" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Enhanced Biomarker Values</CardTitle>
              <CardDescription>With confidence scores</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {Object.entries(biomarkers).map(([biomarker, value]) => (
                <div key={biomarker} className="flex items-center justify-between border-b pb-2">
                  <div>
                    <p className="font-medium capitalize">{biomarker.replace('_', ' ')}</p>
                    <p className="text-sm text-muted-foreground">
                      Confidence: {((confidence[biomarker] || 0) * 100).toFixed(1)}%
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-bold text-primary">{(value as number).toFixed(2)}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="layers" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Processing Layers</CardTitle>
              <CardDescription>10-layer accuracy pipeline execution</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {metadata.layersApplied.map((layer: string, index: number) => (
                  <div key={index} className="flex items-center gap-3 p-3 border rounded-lg">
                    <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">{layer}</p>
                    </div>
                    <Badge variant="outline">Applied</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Info className="h-5 w-5" />
                Layer Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p><strong>Layer 2:</strong> rPPG Quality Metrics (VPQ, LQI, SNR)</p>
              <p><strong>Layer 3:</strong> Enhanced Face Features (Skin type, morphology)</p>
              <p><strong>Layer 4:</strong> Multi-Branch Neural Network</p>
              <p><strong>Layer 5:</strong> Advanced Calibration (α, β, γ corrections)</p>
              <p><strong>Layer 6:</strong> Demographic Modeling</p>
              <p><strong>Layer 7:</strong> Device-Specific Adaptation</p>
              <p><strong>Layer 8:</strong> Ensemble Methods</p>
              <p><strong>Layer 9:</strong> Longitudinal Personalization</p>
              <p><strong>Layer 10:</strong> Clinical Validation Loop</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
