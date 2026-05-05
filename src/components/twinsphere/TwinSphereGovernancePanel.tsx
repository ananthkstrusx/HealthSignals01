/**
 * TwinSphere™ Governance Integration Component
 * Control-plane bridge visibility for TwinSphere administrators
 * SECURITY: Detailed content restricted to super_user role only
 */

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

import { 
  Shield, Settings, Activity, Brain, Droplet, Zap, 
  TrendingUp, TrendingDown, Minus, AlertTriangle, CheckCircle,
  Clock, Info, Lock
} from 'lucide-react';
import { getGovernancePolicies } from '@/services/twinsphere/twinGovernanceBridge';
import { 
  calculateTwinStabilityMetrics,
  generateTwinExplainability,
  getBiasAwareBehavior,
  aggregateTwinFeedbackMetrics
} from '@/services/twinsphere/twinStabilityEngine';
import type { OutputParameter, Observation, TwinStabilityMetrics } from '@/types/twinSphereGovernance';
import { useMLAccess } from '@/hooks/useMLAccess';

// Mock observations for demo
const mockObservations: Observation[] = Array.from({ length: 10 }, (_, i) => ({
  id: `obs_${i}`,
  parameter: 'hr' as OutputParameter,
  value: 72 + Math.random() * 8,
  confidence: 0.85 + Math.random() * 0.1,
  timestamp: new Date(Date.now() - (10 - i) * 86400000).toISOString(),
  qualityScore: 0.8 + Math.random() * 0.15,
  source: 'vitalfusion'
}));

const parameters: OutputParameter[] = ['hr', 'spo2', 'bp_systolic', 'hrv', 'hba1c', 'neuro_risk'];

export const TwinSphereGovernancePanel = () => {
  const [activeTab, setActiveTab] = useState('policies');
  const { hasMLAccess } = useMLAccess();
  const isSuperUser = hasMLAccess;
  
  const policies = getGovernancePolicies();
  
  // Generate stability metrics for each parameter
  const stabilityMetrics: TwinStabilityMetrics[] = parameters.map(param => 
    calculateTwinStabilityMetrics(param, mockObservations.map(o => ({ ...o, parameter: param })))
  );
  
  // Generate explainability for each parameter
  const explainability = parameters.map(param => {
    const metrics = stabilityMetrics.find(m => m.parameter === param)!;
    return generateTwinExplainability(param, metrics.lastValue, mockObservations.map(o => ({ ...o, parameter: param })), metrics);
  });
  
  // Get bias-aware behavior
  const biasAwareBehaviors = parameters.map(param => getBiasAwareBehavior(param));
  
  // Aggregate feedback metrics
  const feedbackMetrics = aggregateTwinFeedbackMetrics([stabilityMetrics]);

  const getStateIcon = (state: string) => {
    switch (state) {
      case 'stable': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'monitoring': return <Clock className="h-4 w-4 text-amber-500" />;
      case 'frozen': return <AlertTriangle className="h-4 w-4 text-destructive" />;
      default: return <Activity className="h-4 w-4 text-blue-500" />;
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'improving': return <TrendingUp className="h-4 w-4 text-green-500" />;
      case 'declining': return <TrendingDown className="h-4 w-4 text-destructive" />;
      default: return <Minus className="h-4 w-4 text-muted-foreground" />;
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            TwinSphere™ Governance Integration
          </h3>
          <p className="text-sm text-muted-foreground">
            Control-plane bridge for governance-aware Twin behavior
          </p>
        </div>
        <Badge variant="outline" className="text-xs">
          Last sync: {new Date(policies.lastSyncedAt).toLocaleTimeString()}
        </Badge>
      </div>

      {/* UA-Themed Tile Navigation - HR Correction removed */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-4">
        {[
          { value: 'policies', label: 'Policies', icon: Settings },
          { value: 'stability', label: 'Stability', icon: Activity },
          { value: 'explainability', label: 'Explainability', icon: Info },
          { value: 'bias', label: 'Bias-Aware', icon: Shield },
          { value: 'feedback', label: 'Feedback Loop', icon: TrendingUp },
        ].map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            onClick={() => setActiveTab(activeTab === value ? '' : value)}
            className={`p-3 rounded-lg border-2 transition-all duration-200 flex flex-col items-center gap-1 text-center ${
              activeTab === value
                ? 'text-white border-[hsl(45,50%,52%)]'
                : 'bg-white text-[hsl(210,100%,13%)] border-[hsl(210,100%,13%)] hover:border-[hsl(45,50%,52%)] hover:bg-[hsl(210,100%,13%)]/5'
            }`}
            style={{
              backgroundColor: activeTab === value ? 'hsl(210, 100%, 13%)' : undefined,
            }}
          >
            <Icon className="h-4 w-4" />
            <span className="text-xs font-medium">{label}</span>
          </button>
        ))}
      </div>

      {/* Content - Only shown when a tile is selected */}
      {activeTab && (
        <div className="space-y-4">
          {/* Super User Access Gate for detailed content */}
          {!isSuperUser ? (
            <div className="p-6 border-2 border-dashed border-amber-300 bg-amber-50/50 rounded-xl text-center">
              <Lock className="h-8 w-8 mx-auto mb-3 text-amber-600" />
              <p className="text-sm font-medium text-amber-800">Super User Access Required</p>
              <p className="text-xs text-amber-600 mt-1">
                Detailed governance metrics are restricted to super users.
                Contact your administrator for access.
              </p>
            </div>
          ) : (
            <>
          {/* Policies Tab */}
          {activeTab === 'policies' && (
            <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Global Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Min Observations:</span>
                  <span className="ml-2 font-medium">{policies.globalSettings.minObservationsForUpdate}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Confidence Threshold:</span>
                  <span className="ml-2 font-medium">{(policies.globalSettings.defaultConfidenceThreshold * 100).toFixed(0)}%</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Bias Freeze:</span>
                  <Badge variant={policies.globalSettings.biasFreezeEnabled ? "default" : "secondary"} className="ml-2">
                    {policies.globalSettings.biasFreezeEnabled ? 'Enabled' : 'Disabled'}
                  </Badge>
                </div>
                <div>
                  <span className="text-muted-foreground">Pop. Scaling:</span>
                  <Badge variant={policies.globalSettings.populationScalingEnabled ? "default" : "secondary"} className="ml-2">
                    {policies.globalSettings.populationScalingEnabled ? 'Enabled' : 'Disabled'}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Approved Thresholds</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {policies.approvedThresholds.slice(0, 6).map(t => (
                  <div key={t.parameter} className="p-2 bg-muted/50 rounded text-xs">
                    <div className="font-medium uppercase">{t.parameter}</div>
                    <div className="text-muted-foreground">{(t.threshold * 100).toFixed(0)}%</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                Active Bias Flags
                <Badge variant="destructive">{policies.biasFlags.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {policies.biasFlags.map((flag, i) => (
                <div key={i} className="flex items-center justify-between p-2 bg-destructive/10 rounded mb-2">
                  <div>
                    <span className="font-medium uppercase text-sm">{flag.parameter}</span>
                    <span className="text-xs text-muted-foreground ml-2">({flag.subgroup})</span>
                  </div>
                  <Badge variant={flag.freezeRecommended ? "destructive" : "secondary"}>
                    {flag.freezeRecommended ? 'Freeze' : 'Monitor'}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
            </div>
          )}

          {/* Stability Tab */}
          {activeTab === 'stability' && (
            <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Parameter Stability Metrics</CardTitle>
              <CardDescription className="text-xs">
                ≥3 consistent observations required for Twin updates
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {stabilityMetrics.map(metric => (
                  <div key={metric.parameter} className="p-3 border rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {getStateIcon(metric.state)}
                        <span className="font-medium uppercase text-sm">{metric.parameter}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {getTrendIcon(metric.trend)}
                        <Badge variant="outline" className="text-xs capitalize">{metric.state}</Badge>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <span className="text-muted-foreground">Consistency:</span>
                        <div className="flex items-center gap-2 mt-1">
                          <Progress value={metric.consistencyScore} className="h-1.5 flex-1" />
                          <span>{metric.consistencyScore.toFixed(0)}%</span>
                        </div>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Observations:</span>
                        <div className="font-medium">{metric.observationsCount}</div>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Last Value:</span>
                        <div className="font-medium">{metric.lastValue.toFixed(1)}</div>
                      </div>
                    </div>
                    {metric.monotonicity.enforced && metric.monotonicity.violations > 0 && (
                      <div className="mt-2 text-xs text-amber-600 flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" />
                        {metric.monotonicity.violations} monotonicity violation(s)
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
            </div>
          )}

          {/* Explainability Tab */}
          {activeTab === 'explainability' && (
            <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">User-Facing Explanations</CardTitle>
              <CardDescription className="text-xs">
                Plain English explanations for each Twin parameter
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {explainability.map(exp => (
                  <div key={exp.parameter} className="p-3 border rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium uppercase text-sm">{exp.parameter}</span>
                      <Badge 
                        variant={exp.confidenceLevel === 'high' ? 'default' : 
                                 exp.confidenceLevel === 'medium' ? 'secondary' : 'destructive'}
                      >
                        {exp.confidenceLevel} confidence
                      </Badge>
                    </div>
                    <div className="space-y-2 text-xs">
                      <div className="flex items-start gap-2">
                        <Info className="h-3 w-3 mt-0.5 text-muted-foreground" />
                        <span>{exp.confidenceExplanation}</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <Clock className="h-3 w-3 mt-0.5 text-muted-foreground" />
                        <span>{exp.timeWindow}</span>
                      </div>
                      {exp.populationCalibrationApplied && exp.calibrationExplanation && (
                        <div className="flex items-start gap-2">
                          <Settings className="h-3 w-3 mt-0.5 text-muted-foreground" />
                          <span>{exp.calibrationExplanation}</span>
                        </div>
                      )}
                      <div className="p-2 bg-muted/50 rounded">
                        <span className="text-muted-foreground">Status: </span>
                        <span>{exp.updateStatusReason}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
            </div>
          )}

          {/* Bias-Aware Tab */}
          {activeTab === 'bias' && (
            <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Bias-Aware Parameter Behavior</CardTitle>
              <CardDescription className="text-xs">
                Parameters frozen or monitored due to population bias flags
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {biasAwareBehaviors.map(behavior => (
                  <div 
                    key={behavior.parameter} 
                    className={`p-3 border rounded-lg ${behavior.isFrozen ? 'border-destructive bg-destructive/5' : ''}`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium uppercase text-sm">{behavior.parameter}</span>
                      <Badge 
                        variant={behavior.currentStatus === 'active' ? 'default' : 
                                 behavior.currentStatus === 'monitoring' ? 'secondary' : 'destructive'}
                      >
                        {behavior.currentStatus}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{behavior.displayMessage}</p>
                    {behavior.isFrozen && behavior.resumeConditions.length > 0 && (
                      <div className="mt-2 space-y-1">
                        <span className="text-xs font-medium">Resume conditions:</span>
                        <ul className="text-xs text-muted-foreground list-disc list-inside">
                          {behavior.resumeConditions.map((cond, i) => (
                            <li key={i}>{cond}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
            </div>
          )}

          {/* Feedback Loop Tab */}
          {activeTab === 'feedback' && (
            <div className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <Card>
              <CardContent className="pt-4 text-center">
                <div className="text-2xl font-bold text-green-600">{feedbackMetrics.stablePercentage.toFixed(0)}%</div>
                <div className="text-xs text-muted-foreground">Twins Stable</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 text-center">
                <div className="text-2xl font-bold text-amber-600">{feedbackMetrics.monitoringPercentage.toFixed(0)}%</div>
                <div className="text-xs text-muted-foreground">Monitoring</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-4 text-center">
                <div className="text-2xl font-bold text-destructive">{feedbackMetrics.alertPercentage.toFixed(0)}%</div>
                <div className="text-xs text-muted-foreground">In Alert</div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Parameter Suppression Frequency</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {feedbackMetrics.parameterSuppressionFrequency.map(freq => (
                  <div key={freq.parameter} className="flex items-center justify-between">
                    <span className="text-sm uppercase">{freq.parameter}</span>
                    <div className="flex items-center gap-2">
                      <Progress value={freq.suppressionRate} className="w-24 h-2" />
                      <span className="text-xs text-muted-foreground w-12">{freq.suppressionRate.toFixed(1)}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {feedbackMetrics.retrainingRecommendations.length > 0 && (
            <Card className="border-amber-500">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  Offline Review Flags
                </CardTitle>
              </CardHeader>
              <CardContent>
                {feedbackMetrics.retrainingRecommendations.map((rec, i) => (
                  <div key={i} className="flex items-center justify-between p-2 bg-amber-500/10 rounded">
                    <div>
                      <span className="font-medium uppercase text-sm">{rec.parameter}</span>
                      <p className="text-xs text-muted-foreground">{rec.reason}</p>
                    </div>
                    <Badge variant={rec.urgency === 'high' ? 'destructive' : 'secondary'}>
                      {rec.urgency} urgency
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
            </div>
          )}

            </>
          )}
        </div>
      )}
    </div>
  );
};

export default TwinSphereGovernancePanel;
