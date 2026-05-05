/**
 * Simulation Lab Panel - Exploratory Scenario Comparison
 * 
 * Uses frozen snapshots from vitalfusion_results to compare historical states.
 * CRITICAL: No artifact generation, no model updates, no write-back to twin,
 * no persistence of simulation outcomes.
 */

import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  FlaskConical,
  AlertTriangle,
  Clock,
  Layers,
  GitCompare,
  Info,
  Lock,
  Eye,
  TrendingUp,
  TrendingDown,
  Minus,
  FileQuestion,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { usePLLM } from "../../hooks/usePLLM";
import { PLLM_SIMULATION_DISCLAIMER } from "../../types/pllmTypes";
import { useLongitudinalData } from "../../hooks/useLongitudinalData";

interface SimulationLabPanelProps {
  twinId: string | null;
  className?: string;
}

interface SimulationScenario {
  id: string;
  name: string;
  description: string;
  snapshotDate: string;
  metrics: {
    name: string;
    value: number;
    unit: string;
    trend: 'up' | 'down' | 'stable';
  }[];
}

function ScenarioCard({ 
  scenario, 
  isSelected, 
  onSelect 
}: { 
  scenario: SimulationScenario; 
  isSelected: boolean;
  onSelect: () => void;
}) {
  const TrendIcon = {
    up: TrendingUp,
    down: TrendingDown,
    stable: Minus,
  };

  const trendColors = {
    up: 'text-emerald-500',
    down: 'text-red-500',
    stable: 'text-muted-foreground',
  };

  return (
    <Card 
      className={cn(
        "cursor-pointer transition-all border-2",
        isSelected 
          ? "border-primary bg-primary/5" 
          : "border-transparent hover:border-muted-foreground/20"
      )}
      onClick={onSelect}
    >
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm font-medium">{scenario.name}</CardTitle>
          {isSelected && (
            <Badge variant="secondary" className="text-[9px]">Selected</Badge>
          )}
        </div>
        <p className="text-xs text-muted-foreground">{scenario.description}</p>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-1 text-[10px] text-muted-foreground mb-2">
          <Clock className="h-3 w-3" />
          <span>{new Date(scenario.snapshotDate).toLocaleDateString()}</span>
        </div>
        <div className="space-y-1">
          {scenario.metrics.map(metric => {
            const Icon = TrendIcon[metric.trend];
            return (
              <div key={metric.name} className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground truncate">{metric.name}</span>
                <div className="flex items-center gap-1">
                  <span className="font-medium">{metric.value} {metric.unit}</span>
                  <Icon className={cn("h-3 w-3", trendColors[metric.trend])} />
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export function SimulationLabPanel({ twinId, className }: SimulationLabPanelProps) {
  const [selectedScenarios, setSelectedScenarios] = useState<string[]>([]);
  const [isComparing, setIsComparing] = useState(false);
  
  const { artifacts } = usePLLM(twinId);
  const longitudinal = useLongitudinalData(twinId);

  // Build scenarios from real longitudinal scan data
  const scenarios: SimulationScenario[] = useMemo(() => {
    if (!longitudinal.scans || longitudinal.scans.length === 0) return [];

    return longitudinal.scans.slice(0, 5).map((scan, index) => {
      const vitals = scan.vitals;
      const metabolic = scan.metabolic;
      
      // Determine trends by comparing with next (older) scan
      const nextScan = longitudinal.scans[index + 1];
      const getTrend = (current: number | undefined, previous: number | undefined): 'up' | 'down' | 'stable' => {
        if (!current || !previous) return 'stable';
        const delta = current - previous;
        if (Math.abs(delta) < 1) return 'stable';
        return delta > 0 ? 'up' : 'down';
      };

      const metrics: SimulationScenario['metrics'] = [];
      
      if (vitals?.heartRate) {
        metrics.push({
          name: 'Heart Rate',
          value: Math.round(vitals.heartRate),
          unit: 'bpm',
          trend: getTrend(vitals.heartRate, nextScan?.vitals?.heartRate),
        });
      }
      
      if (vitals?.spo2) {
        metrics.push({
          name: 'SpO₂',
          value: Math.round(vitals.spo2),
          unit: '%',
          trend: getTrend(vitals.spo2, nextScan?.vitals?.spo2),
        });
      }
      
      if (metabolic?.hemoglobin) {
        metrics.push({
          name: 'Hemoglobin',
          value: Math.round(metabolic.hemoglobin * 10) / 10,
          unit: 'g/dL',
          trend: getTrend(metabolic.hemoglobin, nextScan?.metabolic?.hemoglobin),
        });
      }

      const scanDate = new Date(scan.timestamp);
      const isLatest = index === 0;
      
      return {
        id: scan.id,
        name: isLatest ? 'Latest Scan' : `Scan ${index + 1}`,
        description: isLatest 
          ? 'Most recent VitalFusion reading' 
          : `Historical snapshot from ${scanDate.toLocaleDateString()}`,
        snapshotDate: scan.timestamp,
        metrics,
      };
    }).filter(s => s.metrics.length > 0);
  }, [longitudinal.scans]);

  const toggleScenario = (id: string) => {
    setSelectedScenarios(prev => 
      prev.includes(id) 
        ? prev.filter(s => s !== id)
        : prev.length < 2 ? [...prev, id] : [prev[1], id]
    );
  };

  const handleCompare = () => {
    if (selectedScenarios.length === 2) {
      setIsComparing(true);
      // In production, this would invoke a read-only comparison
      setTimeout(() => setIsComparing(false), 1500);
    }
  };

  const hasScenarios = scenarios.length >= 2;

  return (
    <Card className={cn("border-cyan-500/20 bg-gradient-to-br from-cyan-500/5 to-transparent", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <div className="p-1.5 rounded-lg bg-cyan-500/10">
              <FlaskConical className="h-4 w-4 text-cyan-500" />
            </div>
            Simulation Lab
            <Badge variant="outline" className="text-[9px] ml-1">
              <Lock className="h-2.5 w-2.5 mr-1" />
              Read-Only
            </Badge>
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Governance Warning */}
        <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
          <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-700 dark:text-amber-300">
            {PLLM_SIMULATION_DISCLAIMER}
          </p>
        </div>

        {/* Constraints Info */}
        <div className="flex items-start gap-2 p-2 rounded-lg bg-muted/50">
          <Info className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5" />
          <div className="text-[10px] text-muted-foreground space-y-0.5">
            <p>• Uses frozen snapshots only (read-only)</p>
            <p>• No artifact generation or model updates</p>
            <p>• No write-back to twin or persistence</p>
          </div>
        </div>

        <Separator />

        {/* Scenario Selection */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Layers className="h-4 w-4 text-muted-foreground" />
            <h4 className="text-sm font-medium">Select Scenarios to Compare</h4>
            {hasScenarios && (
              <span className="text-[10px] text-muted-foreground ml-auto">
                {selectedScenarios.length}/2 selected
              </span>
            )}
          </div>

          {!hasScenarios ? (
            <div className="text-center py-6 space-y-2">
              <FileQuestion className="h-10 w-10 mx-auto text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">
                {longitudinal.scanCount === 0 
                  ? "No historical snapshots available"
                  : "Need at least 2 scans for comparison"}
              </p>
              <p className="text-xs text-muted-foreground/70">
                Complete VitalFusion AI scans to enable scenario comparison
              </p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {scenarios.map(scenario => (
                <ScenarioCard
                  key={scenario.id}
                  scenario={scenario}
                  isSelected={selectedScenarios.includes(scenario.id)}
                  onSelect={() => toggleScenario(scenario.id)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Compare Button */}
        {hasScenarios && (
          <Button
            onClick={handleCompare}
            disabled={selectedScenarios.length !== 2 || isComparing}
            className="w-full"
          >
            {isComparing ? (
              <>
                <Eye className="h-4 w-4 mr-2 animate-pulse" />
                Comparing...
              </>
            ) : (
              <>
                <GitCompare className="h-4 w-4 mr-2" />
                Compare Scenarios
              </>
            )}
          </Button>
        )}

        {/* Comparison Result (placeholder) */}
        {isComparing && (
          <div className="p-4 rounded-lg bg-muted/50 text-center">
            <p className="text-sm text-muted-foreground animate-pulse">
              Analyzing scenario differences...
            </p>
          </div>
        )}

        {/* Referenced Artifacts */}
        {artifacts.length > 0 && (
          <div className="pt-2">
            <p className="text-xs text-muted-foreground">
              <Eye className="h-3 w-3 inline mr-1" />
              {artifacts.length} learning artifacts available for reference
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
