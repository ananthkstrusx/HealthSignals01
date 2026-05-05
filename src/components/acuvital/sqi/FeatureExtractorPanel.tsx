/**
 * Feature Extractor Panel
 * Visualizes features extracted from SpectraSense and Facial Video pipelines
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Eye, Activity } from 'lucide-react';

export const FeatureExtractorPanel: React.FC = () => {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Feature Extraction Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            This panel visualizes features extracted from both the SpectraSense and Facial Video pipelines
            in real-time during scan processing.
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Facial Features */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Eye className="h-5 w-5" />
              Facial Video Features
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <h4 className="font-semibold text-sm mb-2">Chrominance Signals</h4>
              <div className="flex gap-2">
                <Badge variant="outline" className="bg-red-50">R: --</Badge>
                <Badge variant="outline" className="bg-green-50">G: --</Badge>
                <Badge variant="outline" className="bg-blue-50">B: --</Badge>
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-sm mb-1">Melanin-Corrected Reflectance</h4>
              <p className="text-xs text-muted-foreground">-- (awaiting scan data)</p>
            </div>

            <div>
              <h4 className="font-semibold text-sm mb-1">Microvascular Pulsation</h4>
              <p className="text-xs text-muted-foreground">Eulerian magnification: --</p>
            </div>

            <div>
              <h4 className="font-semibold text-sm mb-1">Optical Flow</h4>
              <p className="text-xs text-muted-foreground">Motion magnitude: --</p>
            </div>

            <div>
              <h4 className="font-semibold text-sm mb-1">ROI Fusion</h4>
              <div className="flex gap-2">
                <Badge variant="secondary">Cheek: --</Badge>
                <Badge variant="secondary">Forehead: --</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* SpectraSense Features */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Activity className="h-5 w-5" />
              SpectraSense Pipeline Features
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <h4 className="font-semibold text-sm mb-1">Raw Waveform</h4>
              <p className="text-xs text-muted-foreground">Green channel signal: -- samples</p>
            </div>

            <div>
              <h4 className="font-semibold text-sm mb-1">Signal-to-Noise Ratio</h4>
              <p className="text-xs text-muted-foreground">SNR: --</p>
            </div>

            <div>
              <h4 className="font-semibold text-sm mb-1">Heart Rate Harmonics</h4>
              <p className="text-xs text-muted-foreground">FFT harmonics: [--]</p>
            </div>

            <div>
              <h4 className="font-semibold text-sm mb-1">Breathing Interference</h4>
              <p className="text-xs text-muted-foreground">Low-frequency component: --</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Unified Feature Vector</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            The unified feature vector merges both facial and SpectraSense features with timestamp
            for comprehensive biomarker estimation.
          </p>
          <div className="mt-3 p-3 bg-muted rounded-md">
            <code className="text-xs">
              {`{ facial: {...}, spectrasense: {...}, timestamp: "..." }`}
            </code>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
