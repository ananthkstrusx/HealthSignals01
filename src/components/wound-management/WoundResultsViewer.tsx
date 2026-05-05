import React, { useState } from 'react';
import { Eye, Layers, Activity, AlertTriangle, Download, Edit } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { WoundAIResult } from '@/types/wound-management';

interface WoundResultsViewerProps {
  result: WoundAIResult;
  imageUrl: string;
  onEdit?: () => void;
  onViewTrends?: () => void;
}

export const WoundResultsViewer: React.FC<WoundResultsViewerProps> = ({
  result,
  imageUrl,
  onEdit,
  onViewTrends,
}) => {
  const [overlayOpacity, setOverlayOpacity] = useState(70);
  const [activeOverlay, setActiveOverlay] = useState<'mask' | 'tissue' | 'infection' | null>('mask');

  return (
    <div className="space-y-4">
      {/* Image Viewer with Overlays */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Wound Analysis</CardTitle>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" className="gap-2">
                <Download className="h-4 w-4" />
                <span className="hidden sm:inline">Export</span>
              </Button>
              {onEdit && (
                <Button size="sm" variant="outline" onClick={onEdit} className="gap-2">
                  <Edit className="h-4 w-4" />
                  <span className="hidden sm:inline">Edit</span>
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Image Display */}
          <div className="relative bg-black rounded-lg overflow-hidden">
            <img 
              src={imageUrl} 
              alt="Wound" 
              className="w-full h-auto"
            />
            {activeOverlay && result.mask_url && (
              <img
                src={result.mask_url}
                alt="AI Overlay"
                className="absolute inset-0 w-full h-full"
                style={{ opacity: overlayOpacity / 100 }}
              />
            )}
          </div>

          {/* Overlay Controls */}
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant={activeOverlay === 'mask' ? 'default' : 'outline'}
                onClick={() => setActiveOverlay(activeOverlay === 'mask' ? null : 'mask')}
                className="gap-2"
              >
                <Eye className="h-4 w-4" />
                Wound Mask
              </Button>
              <Button
                size="sm"
                variant={activeOverlay === 'tissue' ? 'default' : 'outline'}
                onClick={() => setActiveOverlay(activeOverlay === 'tissue' ? null : 'tissue')}
                className="gap-2"
              >
                <Layers className="h-4 w-4" />
                Tissue Types
              </Button>
              <Button
                size="sm"
                variant={activeOverlay === 'infection' ? 'default' : 'outline'}
                onClick={() => setActiveOverlay(activeOverlay === 'infection' ? null : 'infection')}
                className="gap-2"
              >
                <AlertTriangle className="h-4 w-4" />
                Infection Risk
              </Button>
            </div>

            {activeOverlay && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Overlay Opacity</label>
                <Slider
                  value={[overlayOpacity]}
                  onValueChange={(value) => setOverlayOpacity(value[0])}
                  min={0}
                  max={100}
                  step={5}
                  className="w-full"
                />
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Measurements Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Measurements</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Area</p>
              <p className="text-2xl font-bold">{result.area_cm2?.toFixed(2) || 'N/A'}</p>
              <p className="text-xs text-muted-foreground">cm²</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Perimeter</p>
              <p className="text-2xl font-bold">{result.perimeter_cm?.toFixed(1) || 'N/A'}</p>
              <p className="text-xs text-muted-foreground">cm</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Long Axis</p>
              <p className="text-2xl font-bold">{result.long_axis_cm?.toFixed(1) || 'N/A'}</p>
              <p className="text-xs text-muted-foreground">cm</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Short Axis</p>
              <p className="text-2xl font-bold">{result.short_axis_cm?.toFixed(1) || 'N/A'}</p>
              <p className="text-xs text-muted-foreground">cm</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Volume</p>
              <p className="text-2xl font-bold">{result.volume_cm3?.toFixed(2) || 'N/A'}</p>
              <p className="text-xs text-muted-foreground">cm³</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">PUSH Score</p>
              <p className="text-2xl font-bold">{result.push_score || 'N/A'}</p>
              <p className="text-xs text-muted-foreground">/17</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tissue Composition */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Tissue Composition</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Epithelial</span>
                <span className="font-medium">{result.epithelial_percent?.toFixed(1) || 0}%</span>
              </div>
              <Progress value={result.epithelial_percent || 0} className="h-2 bg-success/20" />
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Granulation</span>
                <span className="font-medium">{result.granulation_percent?.toFixed(1) || 0}%</span>
              </div>
              <Progress value={result.granulation_percent || 0} className="h-2 bg-primary/20" />
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Slough</span>
                <span className="font-medium">{result.slough_percent?.toFixed(1) || 0}%</span>
              </div>
              <Progress value={result.slough_percent || 0} className="h-2 bg-warning/20" />
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Necrotic</span>
                <span className="font-medium">{result.necrotic_percent?.toFixed(1) || 0}%</span>
              </div>
              <Progress value={result.necrotic_percent || 0} className="h-2 bg-destructive/20" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Clinical Assessment */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Clinical Assessment</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Peri-wound Conditions */}
          <div>
            <p className="text-sm font-medium mb-2">Peri-wound Conditions</p>
            <div className="flex flex-wrap gap-2">
              {result.erythema_detected && (
                <Badge variant="destructive">Erythema</Badge>
              )}
              {result.maceration_detected && (
                <Badge variant="destructive">Maceration</Badge>
              )}
              {result.edema_detected && (
                <Badge variant="destructive">Edema</Badge>
              )}
              {!result.erythema_detected && !result.maceration_detected && !result.edema_detected && (
                <Badge variant="secondary">No issues detected</Badge>
              )}
            </div>
          </div>

          {/* Infection Risk */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium">Infection Risk</p>
              <Badge variant={
                (result.infection_risk_score || 0) >= 0.7 ? 'destructive' :
                (result.infection_risk_score || 0) >= 0.4 ? 'default' :
                'secondary'
              }>
                {(result.infection_risk_score || 0) >= 0.7 ? 'High' :
                 (result.infection_risk_score || 0) >= 0.4 ? 'Medium' :
                 'Low'}
              </Badge>
            </div>
            <Progress value={(result.infection_risk_score || 0) * 100} className="h-2" />
          </div>

          {/* Healing Prediction */}
          <div>
            <p className="text-sm font-medium mb-2">Healing Prediction</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-xs text-muted-foreground">Velocity</p>
                <p className="text-lg font-semibold">{result.healing_velocity?.toFixed(2) || 'N/A'}</p>
                <p className="text-xs text-muted-foreground">cm²/week</p>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-xs text-muted-foreground">Est. Healing</p>
                <p className="text-lg font-semibold">{result.predicted_healing_days || 'N/A'}</p>
                <p className="text-xs text-muted-foreground">days</p>
              </div>
            </div>
          </div>

          {/* View Trends Button */}
          {onViewTrends && (
            <Button onClick={onViewTrends} className="w-full gap-2">
              <Activity className="h-4 w-4" />
              View Healing Trends
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Model Metadata */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Analysis Metadata</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-muted-foreground">Model Version</p>
              <p className="font-medium">{result.model_version || 'v1.0'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Confidence</p>
              <p className="font-medium">{((result.confidence_score || 0) * 100).toFixed(1)}%</p>
            </div>
            <div>
              <p className="text-muted-foreground">Processing Time</p>
              <p className="font-medium">{result.processing_time_ms || 0}ms</p>
            </div>
            <div>
              <p className="text-muted-foreground">Analysis Date</p>
              <p className="font-medium">{new Date(result.created_at).toLocaleDateString()}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
