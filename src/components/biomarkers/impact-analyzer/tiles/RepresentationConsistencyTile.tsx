/**
 * Representation Consistency Tile
 * Latent space comparison, cluster drift, PCA overlay visualization
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Layers, Target, GitBranch, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { RepresentationConsistencyResult } from '@/types/syntheticImpactAnalyzer';

interface RepresentationConsistencyTileProps {
  data: RepresentationConsistencyResult;
}

const GaugeCard: React.FC<{ 
  label: string; 
  value: number; 
  format?: 'percent' | 'decimal';
  icon: React.ReactNode;
  threshold?: { good: number; warning: number };
  inverted?: boolean;
}> = ({ label, value, format = 'percent', icon, threshold, inverted }) => {
  let status: 'good' | 'warning' | 'bad' = 'good';
  if (threshold) {
    if (inverted) {
      status = value > threshold.warning ? 'bad' : value > threshold.good ? 'warning' : 'good';
    } else {
      status = value < threshold.warning ? 'bad' : value < threshold.good ? 'warning' : 'good';
    }
  }

  const statusColors = {
    good: 'text-green-600',
    warning: 'text-amber-600',
    bad: 'text-red-600',
  };

  const displayValue = format === 'percent' 
    ? `${(value * 100).toFixed(1)}%` 
    : value.toFixed(3);

  return (
    <Card className="border-border/60">
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-muted rounded-lg">
            {icon}
          </div>
          <div className="flex-1">
            <div className="text-sm text-muted-foreground">{label}</div>
            <div className={cn('text-2xl font-bold', statusColors[status])}>
              {displayValue}
            </div>
            <Progress 
              value={format === 'percent' ? value * 100 : Math.min(value * 100, 100)} 
              className="h-1.5 mt-2" 
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export const RepresentationConsistencyTile: React.FC<RepresentationConsistencyTileProps> = ({ data }) => {
  const { 
    cosineSimilarity, 
    clusterCentroidDrift, 
    newClusterCount, 
    overlapScore,
    pcaOverlay 
  } = data;

  return (
    <div className="space-y-4">
      {/* Metric gauges */}
      <div className="grid grid-cols-2 gap-3">
        <GaugeCard
          label="Cosine Similarity"
          value={cosineSimilarity}
          icon={<Layers className="h-5 w-5 text-indigo-600" />}
          threshold={{ good: 0.9, warning: 0.8 }}
        />
        <GaugeCard
          label="Overlap Score"
          value={overlapScore}
          icon={<Target className="h-5 w-5 text-purple-600" />}
          threshold={{ good: 0.85, warning: 0.7 }}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Card className="border-border/60">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-muted rounded-lg">
                <GitBranch className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Centroid Drift</div>
                <div className={cn(
                  'text-2xl font-bold',
                  clusterCentroidDrift < 0.1 ? 'text-green-600' : clusterCentroidDrift < 0.2 ? 'text-amber-600' : 'text-red-600'
                )}>
                  {(clusterCentroidDrift * 100).toFixed(1)}%
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={cn(
          'border',
          newClusterCount === 0 ? 'border-green-200 bg-green-50' : 'border-amber-200 bg-amber-50'
        )}>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className={cn(
                'h-6 w-6',
                newClusterCount === 0 ? 'text-green-600' : 'text-amber-600'
              )} />
              <div>
                <div className="text-sm text-muted-foreground">New Clusters</div>
                <div className={cn(
                  'text-2xl font-bold',
                  newClusterCount === 0 ? 'text-green-700' : 'text-amber-700'
                )}>
                  {newClusterCount}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* PCA Overlay visualization */}
      <Card className="border-border/60">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Latent Space Overlay (PCA)</CardTitle>
            <div className="flex gap-2">
              <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">M0</Badge>
              <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">M1</Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="relative h-48 bg-muted/30 rounded-lg overflow-hidden">
            <svg viewBox="0 0 100 100" className="w-full h-full">
              {/* Grid lines */}
              <defs>
                <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
                  <path d="M 10 0 L 0 0 0 10" fill="none" stroke="currentColor" strokeWidth="0.2" className="text-border" />
                </pattern>
              </defs>
              <rect width="100" height="100" fill="url(#grid)" />
              
              {/* PCA points */}
              {pcaOverlay.map((point, idx) => (
                <g key={idx}>
                  <circle
                    cx={point.x * 100}
                    cy={(1 - point.y) * 100}
                    r={point.model === 'M0' ? 4 : 3}
                    fill={point.model === 'M0' ? 'hsl(217, 91%, 60%)' : 'hsl(271, 91%, 65%)'}
                    opacity={0.8}
                  />
                  {point.model === 'M1' && (
                    <circle
                      cx={point.x * 100}
                      cy={(1 - point.y) * 100}
                      r={5}
                      fill="none"
                      stroke="hsl(271, 91%, 65%)"
                      strokeWidth="1"
                      strokeDasharray="2,2"
                    />
                  )}
                </g>
              ))}
            </svg>
            
            {/* Legend */}
            <div className="absolute bottom-2 left-2 flex gap-3 text-xs">
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded-full bg-blue-500" />
                <span className="text-muted-foreground">Real Baseline (M0)</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded-full bg-purple-500" />
                <span className="text-muted-foreground">Real+Synthetic (M1)</span>
              </div>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Points show cluster centroids in 2D PCA space. M1 centroids closely overlap M0, indicating stable representations.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default RepresentationConsistencyTile;
