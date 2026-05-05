import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Heart, Activity, Droplet, Brain, Zap, Wind, Calendar, Eye, Smile, AlertTriangle, Info, Atom } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface CareManagementHealthTabsProps {
  patientId: string;
}

export const CareManagementHealthTabs: React.FC<CareManagementHealthTabsProps> = ({ patientId }) => {
  const [latestData, setLatestData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activePanel, setActivePanel] = useState('vitals');
  const history: any[] = []; // Legacy VitalFusion history removed

  useEffect(() => {
    // Legacy vitalFusionStorage removed - data now from AcuVital pipeline
    setLoading(false);
  }, [patientId]);

  if (!patientId) {
    return (
      <Card className="border-2">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg md:text-xl flex items-center gap-2">
            <Heart className="h-5 w-5 text-primary" />
            <span>Patient Health Data</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Select a patient to view their comprehensive health data</p>
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    return (
      <Card className="border-2">
        <CardHeader>
          <CardTitle className="text-lg md:text-xl flex items-center gap-2">
            <Heart className="h-5 w-5 text-primary" />
            Patient Health Data
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Loading patient health data...</p>
        </CardContent>
      </Card>
    );
  }

  if (!latestData) {
    return (
      <Card className="border-2">
        <CardHeader>
          <CardTitle className="text-lg md:text-xl flex items-center gap-2">
            <Heart className="h-5 w-5 text-primary" />
            Patient Health Data
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No health scan data available for this patient yet.</p>
        </CardContent>
      </Card>
    );
  }

  // Vitals Data
  const vitalsData = latestData.vitals ? [
    { label: 'Heart Rate', value: latestData.vitals.heart_rate, unit: 'bpm', range: '60-100' },
    { label: 'Systolic BP', value: latestData.vitals.systolic_bp, unit: 'mmHg', range: '90-120' },
    { label: 'Diastolic BP', value: latestData.vitals.diastolic_bp, unit: 'mmHg', range: '60-80' },
    { label: 'Respiratory Rate', value: latestData.vitals.respiration_rate, unit: 'bpm', range: '12-20' },
    { label: 'SpO2', value: latestData.vitals.oxygen_saturation, unit: '%', range: '95-100' },
    { label: 'Temperature', value: latestData.vitals.temperature, unit: '°C', range: '36.1-37.2' },
  ].filter(item => item.value !== undefined) : [];

  // Metabolic Data
  const metabolicData = latestData.metabolic ? [
    { label: 'Hemoglobin', value: latestData.metabolic.hemoglobin, unit: 'g/dL', range: '12-16' },
    { label: 'HbA1c', value: latestData.metabolic.hbA1c, unit: '%', range: '4-5.6' },
    { label: 'Glucose', value: latestData.metabolic.bloodGlucose, unit: 'mg/dL', range: '70-100' },
    { label: 'Total Cholesterol', value: latestData.metabolic.totalCholesterol, unit: 'mg/dL', range: '<200' },
    { label: 'Bilirubin', value: latestData.metabolic.bilirubin, unit: 'mg/dL', range: '0.3-1.2' },
    { label: 'Creatinine', value: latestData.metabolic.creatinine, unit: 'mg/dL', range: '0.6-1.2' },
    { label: 'Urea', value: latestData.metabolic.urea, unit: 'mg/dL', range: '7-20' },
    { label: 'CRP', value: latestData.metabolic.crp, unit: 'mg/L', range: '<3.0' },
  ].filter(item => item.value !== undefined) : [];

  // Electrolytes Data
  const electrolyteData = latestData.electrolytes ? [
    { label: 'Sodium (Na⁺)', value: latestData.electrolytes.sodium?.value, confidence: latestData.electrolytes.sodium?.confidence, unit: 'mmol/L', range: '136-145' },
    { label: 'Potassium (K⁺)', value: latestData.electrolytes.potassium?.value, confidence: latestData.electrolytes.potassium?.confidence, unit: 'mmol/L', range: '3.5-5.0' },
    { label: 'Calcium (Ca²⁺)', value: latestData.electrolytes.calcium?.value, confidence: latestData.electrolytes.calcium?.confidence, unit: 'mg/dL', range: '8.5-10.5' },
    { label: 'Magnesium (Mg²⁺)', value: latestData.electrolytes.magnesium?.value, confidence: latestData.electrolytes.magnesium?.confidence, unit: 'mg/dL', range: '1.7-2.3' },
    { label: 'Chloride (Cl⁻)', value: latestData.electrolytes.chloride?.value, confidence: latestData.electrolytes.chloride?.confidence, unit: 'mmol/L', range: '96-106' },
  ].filter(item => item.value !== undefined) : [];

  // Neuro-Risk Data
  const neuroData = latestData.quality_metrics?.neuroRisk;
  const neuroRiskFactors = neuroData ? [
    { label: "Alzheimer's Risk", value: neuroData.alzheimersRisk || 0, description: "Based on attention and gaze stability" },
    { label: "Parkinson's Risk", value: neuroData.parkinsonsRisk || 0, description: "Based on blink rate and motor function" },
    { label: "Dementia Risk", value: neuroData.dementiaRisk || 0, description: "Based on cognitive sync and memory proxies" },
    { label: "Neurodegenerative Index", value: neuroData.neurodegenerativeIndex || 0, description: "Composite risk score" },
  ] : [];

  // Cognitive Data
  const cognitiveData = latestData.cognitive;
  const cognitiveMetrics = cognitiveData ? [
    { label: 'Attention', value: (cognitiveData.attention || 0) * 100, icon: Eye, description: 'Focus and concentration level' },
    { label: 'Alertness', value: (cognitiveData.alertness || 0) * 100, icon: Activity, description: 'Overall mental alertness' },
    { label: 'Mood', value: (cognitiveData.mood || 0) * 100, icon: Smile, description: 'Emotional state assessment' },
    { label: 'Fatigue Level', value: (cognitiveData.fatigue || 0) * 100, icon: Activity, description: 'Mental and physical tiredness', inverted: true },
  ] : [];

  const advancedCognitiveMetrics = cognitiveData ? [
    { label: 'Gaze Stability', value: cognitiveData.gazeStability || 0, unit: 'score' },
    { label: 'Blink Rate', value: cognitiveData.blinkRate || 0, unit: 'blinks/min' },
    { label: 'Expression Asymmetry', value: cognitiveData.expressionAsymmetry || 0, unit: 'index' },
  ] : [];

  // Composite Scores
  const compositeData = latestData.composite_scores;
  const compositeScores = compositeData ? [
    { label: 'Cardiometabolic Index', value: compositeData.cardiometabolicIndex?.value || 0, confidence: compositeData.cardiometabolicIndex?.confidence || 0, icon: Heart, color: 'text-destructive', description: 'Heart and metabolic health' },
    { label: 'Cognitive Health Index', value: compositeData.cognitiveHealthIndex?.value || 0, confidence: compositeData.cognitiveHealthIndex?.confidence || 0, icon: Brain, color: 'text-primary', description: 'Mental clarity and brain function' },
    { label: 'Stress Recovery Score', value: compositeData.stressRecoveryScore?.value || 0, confidence: compositeData.stressRecoveryScore?.confidence || 0, icon: Activity, color: 'text-info', description: 'Resilience and stress adaptation' },
    { label: 'Respiratory Health Score', value: compositeData.respiratoryHealthScore?.value || 0, confidence: compositeData.respiratoryHealthScore?.confidence || 0, icon: Wind, color: 'text-accent', description: 'Lung function and oxygen efficiency' },
    { label: 'Vascular Age', value: compositeData.vascularAge?.value || 0, confidence: compositeData.vascularAge?.confidence || 0, icon: Calendar, color: 'text-warning', description: 'Biological age of blood vessels', isAge: true },
  ] : [];

  const getScoreColor = (value: number) => {
    if (value >= 80) return 'bg-success';
    if (value >= 60) return 'bg-warning';
    return 'bg-destructive';
  };

  const getRiskLevel = (value: number) => {
    if (value < 20) return { label: 'Low Risk', color: 'bg-success' };
    if (value < 40) return { label: 'Moderate Risk', color: 'bg-warning' };
    return { label: 'Elevated Risk', color: 'bg-destructive' };
  };

  const getConfidenceBadge = (confidence: number) => {
    if (confidence >= 0.85) return { label: 'High Confidence', variant: 'default' as const };
    if (confidence >= 0.70) return { label: 'Moderate Confidence', variant: 'secondary' as const };
    return { label: 'Low Confidence', variant: 'outline' as const };
  };

  const renderDataGrid = (data: any[]) => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {data.map((item, index) => (
        <div key={index} className="p-4 rounded-lg border bg-muted/30">
          <div className="flex items-start justify-between mb-2">
            <span className="text-sm font-medium">{item.label}</span>
            {item.confidence && (
              <Badge variant="outline" className="text-xs">
                {(item.confidence * 100).toFixed(0)}%
              </Badge>
            )}
          </div>
          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-2xl font-bold">
              {typeof item.value === 'number' ? item.value.toFixed(item.unit === '%' ? 0 : 1) : 'N/A'}
            </span>
            {item.value && <span className="text-sm text-muted-foreground">{item.unit}</span>}
          </div>
          <span className="text-xs text-muted-foreground">Range: {item.range}</span>
        </div>
      ))}
    </div>
  );

  // Prepare history data for charts
  const heartRateHistory = history.map(h => ({
    timestamp: h.timestamp,
    value: h.vitals?.heart_rate || 0
  })).filter(h => h.value > 0);

  const glucoseHistory = history.map(h => ({
    timestamp: h.timestamp,
    value: h.metabolic?.bloodGlucose || 0
  })).filter(h => h.value > 0);

  const panels = [
    { id: 'vitals', label: 'Vitals', icon: Heart },
    { id: 'metabolic', label: 'Metabolic', icon: Droplet },
    { id: 'electrolytes', label: 'Electrolytes', icon: Zap },
    { id: 'neuro', label: 'Neuro-Risk', icon: Brain },
    { id: 'cognitive', label: 'Cognitive', icon: Eye },
    { id: 'composite', label: 'Composite', icon: Atom },
  ];

  return (
    <Card className="border-2">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-center">
          <CardTitle className="text-lg md:text-xl flex items-center gap-2">
            <Heart className="h-5 w-5 text-primary" />
            <span>Patient Health Data</span>
          </CardTitle>
          {latestData && (
            <Badge variant="outline" className="text-xs">
              Last Scan: {new Date(latestData.timestamp).toLocaleString()}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {/* Panel Navigation */}
        <div className="flex flex-wrap gap-2 mb-6">
          {panels.map(panel => {
            const Icon = panel.icon;
            return (
              <Button
                key={panel.id}
                variant={activePanel === panel.id ? 'default' : 'outline'}
                size="sm"
                onClick={() => setActivePanel(panel.id)}
                className={activePanel === panel.id ? 'bg-primary text-primary-foreground' : ''}
              >
                <Icon className="h-4 w-4 mr-2" />
                {panel.label}
              </Button>
            );
          })}
        </div>

        {/* Vitals Panel */}
        {activePanel === 'vitals' && (
          <div className="space-y-4">
            <div className="p-3 bg-info/10 border border-info/20 rounded-lg">
              <p className="text-sm text-info-foreground flex items-center gap-2">
                <Info className="h-4 w-4" />
                Read-only view of patient vital signs from AI health scan
              </p>
            </div>
            {vitalsData.length > 0 ? renderDataGrid(vitalsData) : (
              <p className="text-sm text-muted-foreground">No vital signs data available</p>
            )}
            
            {heartRateHistory.length > 0 && (
              <div className="mt-6 space-y-4">
                <h3 className="text-lg font-semibold">Health History Trends</h3>
                <p className="text-sm text-muted-foreground">History chart migrated to AcuVital pipeline</p>
              </div>
            )}
          </div>
        )}

        {/* Metabolic Panel */}
        {activePanel === 'metabolic' && (
          <div className="space-y-4">
            <div className="p-3 bg-info/10 border border-info/20 rounded-lg">
              <p className="text-sm text-info-foreground flex items-center gap-2">
                <Info className="h-4 w-4" />
                AI-generated metabolic biomarkers - Read-only view
              </p>
            </div>
            {metabolicData.length > 0 ? renderDataGrid(metabolicData) : (
              <p className="text-sm text-muted-foreground">No metabolic data available</p>
            )}
            
            {glucoseHistory.length > 0 && (
              <div className="mt-6 space-y-4">
                <h3 className="text-lg font-semibold">Health History Trends</h3>
                <p className="text-sm text-muted-foreground">History chart migrated to AcuVital pipeline</p>
              </div>
            )}
          </div>
        )}

        {/* Electrolytes Panel */}
        {activePanel === 'electrolytes' && (
          <div className="space-y-4">
            <div className="p-3 bg-info/10 border border-info/20 rounded-lg">
              <p className="text-sm text-info-foreground flex items-center gap-2">
                <Info className="h-4 w-4" />
                Electrolyte levels from AI analysis - Read-only view
              </p>
            </div>
            {electrolyteData.length > 0 ? renderDataGrid(electrolyteData) : (
              <p className="text-sm text-muted-foreground">No electrolyte data available</p>
            )}
          </div>
        )}

        {/* Neuro-Risk Panel */}
        {activePanel === 'neuro' && (
          <div className="space-y-4">
            <div className="p-3 bg-info/10 border border-info/20 rounded-lg">
              <p className="text-sm text-info-foreground flex items-center gap-2">
                <Info className="h-4 w-4" />
                Neurodegenerative risk screening - Read-only view
              </p>
            </div>
            {neuroRiskFactors.length > 0 ? (
              <div className="space-y-4">
                {neuroRiskFactors.map((factor, index) => {
                  const riskLevel = getRiskLevel(factor.value);
                  return (
                    <div key={index} className="space-y-2 p-4 bg-muted/30 rounded-lg">
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="font-medium text-sm">{factor.label}</p>
                          <p className="text-xs text-muted-foreground">{factor.description}</p>
                        </div>
                        <Badge variant={factor.value >= 40 ? 'destructive' : factor.value >= 20 ? 'secondary' : 'default'}>
                          {riskLevel.label}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-3">
                        <Progress value={factor.value} className="flex-1" />
                        <span className="text-sm font-bold min-w-[60px] text-right">
                          {factor.value.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  );
                })}
                <div className="p-4 bg-warning/10 border border-warning/20 rounded-lg flex gap-3">
                  <AlertTriangle className="h-5 w-5 text-warning flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-muted-foreground">
                    These are screening assessments only, not diagnostic. Consult a neurologist for comprehensive evaluation.
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No neuro-risk data available</p>
            )}
          </div>
        )}

        {/* Cognitive Panel */}
        {activePanel === 'cognitive' && (
          <div className="space-y-4">
            <div className="p-3 bg-info/10 border border-info/20 rounded-lg">
              <p className="text-sm text-info-foreground flex items-center gap-2">
                <Info className="h-4 w-4" />
                Cognitive metrics from facial analysis - Read-only view
              </p>
            </div>
            {cognitiveMetrics.length > 0 ? (
              <div className="space-y-6">
                <div className="space-y-4">
                  {cognitiveMetrics.map((metric, index) => {
                    const IconComponent = metric.icon;
                    return (
                      <div key={index} className="space-y-2">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <IconComponent className="h-4 w-4 text-primary" />
                            <div>
                              <p className="font-medium text-sm">{metric.label}</p>
                              <p className="text-xs text-muted-foreground">{metric.description}</p>
                            </div>
                          </div>
                          <span className="text-sm font-bold">
                            {metric.value.toFixed(0)}%
                          </span>
                        </div>
                        <Progress 
                          value={metric.value} 
                          className={`h-2 ${getScoreColor(metric.value)}`}
                        />
                      </div>
                    );
                  })}
                </div>

                {advancedCognitiveMetrics.length > 0 && (
                  <div className="pt-4 border-t">
                    <h4 className="font-medium text-sm mb-3">Advanced Cognitive Biomarkers</h4>
                    <div className="grid grid-cols-3 gap-3">
                      {advancedCognitiveMetrics.map((metric, index) => (
                        <div key={index} className="p-3 bg-muted/50 rounded-lg text-center">
                          <p className="text-xs text-muted-foreground mb-1">{metric.label}</p>
                          <p className="text-lg font-bold">
                            {typeof metric.value === 'number' ? metric.value.toFixed(2) : 'N/A'}
                          </p>
                          <p className="text-xs text-muted-foreground">{metric.unit}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No cognitive data available</p>
            )}
          </div>
        )}

        {/* Composite Panel */}
        {activePanel === 'composite' && (
          <div className="space-y-4">
            <div className="p-3 bg-info/10 border border-info/20 rounded-lg">
              <p className="text-sm text-info-foreground flex items-center gap-2">
                <Info className="h-4 w-4" />
                Composite health indices - Read-only view
              </p>
            </div>
            {compositeScores.length > 0 ? (
              <div className="space-y-6">
                {compositeScores.map((score, index) => {
                  const IconComponent = score.icon;
                  const confidenceBadge = getConfidenceBadge(score.confidence);
                  
                  return (
                    <div key={index} className="space-y-3 p-4 bg-muted/30 rounded-lg">
                      <div className="flex justify-between items-start">
                        <div className="flex items-start gap-3">
                          <IconComponent className={`h-5 w-5 ${score.color} flex-shrink-0 mt-1`} />
                          <div>
                            <p className="font-medium text-sm">{score.label}</p>
                            <p className="text-xs text-muted-foreground">{score.description}</p>
                          </div>
                        </div>
                        <Badge variant={confidenceBadge.variant} className="text-xs">
                          {confidenceBadge.label}
                        </Badge>
                      </div>
                      
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-2xl font-bold">
                            {score.value.toFixed(0)}{score.isAge ? ' years' : '/100'}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            Confidence: {(score.confidence * 100).toFixed(0)}%
                          </span>
                        </div>
                        
                        {!score.isAge && (
                          <Progress 
                            value={score.value} 
                            className={`h-2 ${getScoreColor(score.value)}`}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No composite scores available</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
