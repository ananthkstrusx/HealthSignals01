/**
 * Post-Training Calibration Panel
 * 
 * Allows Super Users to adjust calibration parameters with live preview.
 * Only one parameter can be modified per simulation.
 * All simulations run on synthetic data only.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Slider } from '@/components/ui/slider';
import { 
  Settings2, 
  Play, 
  RotateCcw, 
  AlertTriangle, 
  CheckCircle2,
  Loader2,
  Lock,
  FlaskConical
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import {
  CalibrationCategory,
  CalibrationParameter,
  CalibrationParameterDefinition,
  CALIBRATION_PARAMETERS,
  getParametersByCategory,
  CauseEffectReport,
} from '@/types/calibrationTypes';
import {
  runWhatIfSimulation,
  getCurrentThresholds,
} from '@/services/acuvital/calibration/CalibrationSimulationService';

interface PostTrainingCalibrationPanelProps {
  runId: string;
  onSimulationComplete?: (report: CauseEffectReport) => void;
}

const SUPER_USER_EMAIL = 'asubramanian@forecura.ai';

export const PostTrainingCalibrationPanel: React.FC<PostTrainingCalibrationPanelProps> = ({
  runId,
  onSimulationComplete,
}) => {
  const { user } = useAuth();
  const isSuperUser = user?.email === SUPER_USER_EMAIL;
  
  const [activeCategory, setActiveCategory] = useState<CalibrationCategory>('threshold');
  const [modifiedParameters, setModifiedParameters] = useState<Map<string, number>>(new Map());
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationReport, setSimulationReport] = useState<CauseEffectReport | null>(null);
  const [currentThresholds, setCurrentThresholds] = useState<Record<string, number>>({});
  
  // Load current thresholds on mount
  useEffect(() => {
    const thresholds = getCurrentThresholds();
    const thresholdMap: Record<string, number> = {};
    for (const param of CALIBRATION_PARAMETERS) {
      thresholdMap[param.name] = (thresholds as any)[param.name] ?? param.defaultValue;
    }
    setCurrentThresholds(thresholdMap);
  }, []);
  
  // Get the single modified parameter (only one allowed per simulation)
  const getModifiedParameter = useCallback((): CalibrationParameter | null => {
    if (modifiedParameters.size === 0) return null;
    
    const [paramName, proposedValue] = modifiedParameters.entries().next().value;
    const paramDef = CALIBRATION_PARAMETERS.find(p => p.name === paramName);
    
    if (!paramDef) return null;
    
    return {
      category: paramDef.category,
      name: paramName,
      currentValue: currentThresholds[paramName] ?? paramDef.defaultValue,
      proposedValue,
      unit: paramDef.unit,
      description: paramDef.description,
    };
  }, [modifiedParameters, currentThresholds]);
  
  // Handle parameter value change
  const handleParameterChange = (paramName: string, value: number) => {
    const newModified = new Map();
    // Only allow one parameter modification at a time
    newModified.set(paramName, value);
    setModifiedParameters(newModified);
    setSimulationReport(null); // Clear previous simulation
  };
  
  // Reset parameter to default
  const handleReset = (paramName: string) => {
    setModifiedParameters(new Map());
    setSimulationReport(null);
  };
  
  // Run simulation
  const handleRunSimulation = async () => {
    const modifiedParam = getModifiedParameter();
    if (!modifiedParam) {
      toast.error('No parameter modified');
      return;
    }
    
    if (!runId) {
      toast.error('No synthetic data run selected');
      return;
    }
    
    setIsSimulating(true);
    try {
      const report = await runWhatIfSimulation(runId, modifiedParam);
      setSimulationReport(report);
      onSimulationComplete?.(report);
      
      if (report.releaseGatePassed) {
        toast.success('Simulation complete - Release gate PASSED');
      } else {
        toast.warning('Simulation complete - Release gate FAILED');
      }
    } catch (error) {
      console.error('Simulation error:', error);
      toast.error('Simulation failed: ' + (error as Error).message);
    } finally {
      setIsSimulating(false);
    }
  };
  
  // Render parameter control
  const renderParameterControl = (param: CalibrationParameterDefinition) => {
    const currentValue = currentThresholds[param.name] ?? param.defaultValue;
    const modifiedValue = modifiedParameters.get(param.name);
    const isModified = modifiedValue !== undefined && modifiedValue !== currentValue;
    
    return (
      <div 
        key={param.name}
        className={`p-4 rounded-lg border transition-colors ${
          isModified ? 'border-warning bg-warning/5' : 'border-border'
        }`}
      >
        <div className="flex items-center justify-between mb-2">
          <Label className="font-mono text-sm">{param.name}</Label>
          {isModified && (
            <Badge variant="outline" className="text-warning border-warning">
              Modified
            </Badge>
          )}
        </div>
        
        <p className="text-xs text-muted-foreground mb-3">{param.description}</p>
        
        <div className="space-y-3">
          <div className="flex items-center gap-4">
            <span className="text-xs text-muted-foreground w-16">Current:</span>
            <span className="font-medium">{currentValue} {param.unit}</span>
          </div>
          
          <div className="flex items-center gap-4">
            <span className="text-xs text-muted-foreground w-16">Proposed:</span>
            <div className="flex-1 flex items-center gap-2">
              <Slider
                value={[modifiedValue ?? currentValue]}
                min={param.minValue}
                max={param.maxValue}
                step={param.step}
                onValueChange={([val]) => handleParameterChange(param.name, val)}
                className="flex-1"
                disabled={modifiedParameters.size > 0 && !modifiedParameters.has(param.name)}
              />
              <Input
                type="number"
                value={modifiedValue ?? currentValue}
                onChange={(e) => handleParameterChange(param.name, parseFloat(e.target.value))}
                className="w-20"
                min={param.minValue}
                max={param.maxValue}
                step={param.step}
                disabled={modifiedParameters.size > 0 && !modifiedParameters.has(param.name)}
              />
              <span className="text-xs text-muted-foreground w-10">{param.unit}</span>
            </div>
          </div>
          
          {isModified && (
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground italic">
                {param.behaviorImpact}
              </p>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleReset(param.name)}
              >
                <RotateCcw className="h-3 w-3 mr-1" />
                Reset
              </Button>
            </div>
          )}
        </div>
      </div>
    );
  };
  
  // Access control
  if (!isSuperUser) {
    return (
      <Card className="border-destructive/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <Lock className="h-5 w-5" />
            Access Restricted
          </CardTitle>
          <CardDescription>
            Post-training calibration controls are restricted to Super Users only.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }
  
  const modifiedParam = getModifiedParameter();
  const categoryParams = getParametersByCategory(activeCategory);
  
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings2 className="h-5 w-5" />
          Post-Training Calibration Controls
        </CardTitle>
        <CardDescription>
          Adjust calibration parameters and simulate their impact on synthetic data.
          Only one parameter can be modified per simulation.
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Safety Warning */}
        <Alert>
          <FlaskConical className="h-4 w-4" />
          <AlertTitle>What-If Simulation Mode</AlertTitle>
          <AlertDescription>
            All simulations run on synthetic data only. No production impact.
            Changes require release gate validation before deployment.
          </AlertDescription>
        </Alert>
        
        {/* Category Tabs */}
        <Tabs value={activeCategory} onValueChange={(v) => setActiveCategory(v as CalibrationCategory)}>
          <TabsList className="grid grid-cols-4">
            <TabsTrigger value="threshold">Thresholds</TabsTrigger>
            <TabsTrigger value="persistence">Persistence</TabsTrigger>
            <TabsTrigger value="guard">Guard Strength</TabsTrigger>
            <TabsTrigger value="confidence">Confidence</TabsTrigger>
          </TabsList>
          
          <TabsContent value={activeCategory} className="mt-4 space-y-4">
            {categoryParams.map(renderParameterControl)}
          </TabsContent>
        </Tabs>
        
        {/* Simulation Controls */}
        <div className="border-t pt-4">
          <div className="flex items-center justify-between">
            <div>
              {modifiedParam ? (
                <div className="text-sm">
                  <span className="text-muted-foreground">Simulating change: </span>
                  <span className="font-mono font-medium">{modifiedParam.name}</span>
                  <span className="text-muted-foreground mx-2">→</span>
                  <span className="text-warning font-medium">
                    {modifiedParam.currentValue} → {modifiedParam.proposedValue} {modifiedParam.unit}
                  </span>
                </div>
              ) : (
                <span className="text-sm text-muted-foreground">
                  Modify a parameter above to enable simulation
                </span>
              )}
            </div>
            
            <Button
              onClick={handleRunSimulation}
              disabled={!modifiedParam || isSimulating || !runId}
            >
              {isSimulating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Simulating...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  Run Simulation
                </>
              )}
            </Button>
          </div>
        </div>
        
        {/* Quick Results Preview */}
        {simulationReport && (
          <div className="border-t pt-4">
            <div className="flex items-center gap-2 mb-3">
              {simulationReport.releaseGatePassed ? (
                <Badge className="bg-success text-success-foreground">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  Release Gate Passed
                </Badge>
              ) : (
                <Badge variant="destructive">
                  <AlertTriangle className="h-3 w-3 mr-1" />
                  Release Gate Failed
                </Badge>
              )}
              <span className="text-xs text-muted-foreground">
                {simulationReport.windowCount} persistence-validated windows evaluated
              </span>
            </div>
            
            <div className="grid grid-cols-4 gap-4 text-center">
              <div>
                <p className="text-xs text-muted-foreground">Sensitivity</p>
                <p className={`text-lg font-bold ${
                  simulationReport.metricsAfter.sensitivity >= 0.9 ? 'text-success' : 'text-destructive'
                }`}>
                  {(simulationReport.metricsAfter.sensitivity * 100).toFixed(1)}%
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Specificity</p>
                <p className={`text-lg font-bold ${
                  simulationReport.metricsAfter.specificity >= 0.9 ? 'text-success' : 'text-destructive'
                }`}>
                  {(simulationReport.metricsAfter.specificity * 100).toFixed(1)}%
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Accuracy</p>
                <p className={`text-lg font-bold ${
                  simulationReport.metricsAfter.accuracy >= 0.88 ? 'text-success' : 'text-destructive'
                }`}>
                  {(simulationReport.metricsAfter.accuracy * 100).toFixed(1)}%
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">False Crisis</p>
                <p className={`text-lg font-bold ${
                  simulationReport.metricsAfter.falseCrisisRate <= 0.01 ? 'text-success' : 'text-destructive'
                }`}>
                  {(simulationReport.metricsAfter.falseCrisisRate * 100).toFixed(1)}%
                </p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
