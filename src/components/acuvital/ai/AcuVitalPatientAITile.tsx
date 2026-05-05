/**
 * AcuVital Patient AI Interpretation Tile
 * 
 * For patients: Plain language, calm tone, lifestyle suggestions
 * No clinical directives, medications, or emergency instructions
 * 
 * United Airlines themed: Navy/Gold/Blue
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Sparkles, 
  TrendingUp, 
  TrendingDown, 
  Minus, 
  Heart, 
  Droplets,
  Activity,
  ThermometerSun,
  AlertCircle,
  RefreshCw,
  Info,
  Lightbulb,
} from 'lucide-react';
import { useAcuVitalAIInterpretation, type PatientAIInterpretation } from '@/hooks/acuvital/useAcuVitalAIInterpretation';
import { cn } from '@/lib/utils';

interface AcuVitalPatientAITileProps {
  userId: string;
  vitalsData?: Record<string, unknown>;
  className?: string;
}

// Trend status icons
function TrendIcon({ status }: { status: 'stable' | 'improving' | 'worsening' }) {
  switch (status) {
    case 'improving':
      return <TrendingUp className="h-4 w-4 text-green-600" />;
    case 'worsening':
      return <TrendingDown className="h-4 w-4 text-amber-600" />;
    default:
      return <Minus className="h-4 w-4 text-united-navy" />;
  }
}

// Get icon for vital type
function getVitalIcon(vital: string) {
  const lowerVital = vital.toLowerCase();
  if (lowerVital.includes('heart') || lowerVital.includes('hr')) {
    return <Heart className="h-4 w-4" />;
  }
  if (lowerVital.includes('spo2') || lowerVital.includes('oxygen')) {
    return <Droplets className="h-4 w-4" />;
  }
  if (lowerVital.includes('temp')) {
    return <ThermometerSun className="h-4 w-4" />;
  }
  return <Activity className="h-4 w-4" />;
}

// Confidence badge color
function getConfidenceColor(confidence: string): string {
  switch (confidence) {
    case 'high':
      return 'bg-green-100 text-green-800 border-green-200';
    case 'medium':
      return 'bg-amber-100 text-amber-800 border-amber-200';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200';
  }
}

export function AcuVitalPatientAITile({ userId, vitalsData, className }: AcuVitalPatientAITileProps) {
  const [isEnabled, setIsEnabled] = useState(true);
  const [hasRequested, setHasRequested] = useState(false);
  
  const {
    interpretation,
    isLoading,
    error,
    accessDenied,
    denialReason,
    fetchInterpretation,
    clearInterpretation,
  } = useAcuVitalAIInterpretation(userId, 'patient');

  // Type guard for patient interpretation
  const patientInterpretation = interpretation as PatientAIInterpretation | null;

  const handleToggle = (enabled: boolean) => {
    setIsEnabled(enabled);
    if (!enabled) {
      clearInterpretation();
      setHasRequested(false);
    }
  };

  const handleGenerate = async () => {
    if (!vitalsData) {
      // Use demo data if no vitals provided
      const demoData = {
        heartRate: 72,
        bloodPressure: { systolic: 120, diastolic: 80 },
        spo2: 98,
        respiratoryRate: 16,
        temperature: 36.8,
        readingsCount: 7,
      };
      await fetchInterpretation(demoData);
    } else {
      await fetchInterpretation(vitalsData);
    }
    setHasRequested(true);
  };

  // Auto-generate on mount if enabled and has data
  useEffect(() => {
    if (isEnabled && vitalsData && !hasRequested && !interpretation) {
      handleGenerate();
    }
  }, [isEnabled, vitalsData]);

  if (!isEnabled) {
    return (
      <Card className={cn("border-muted bg-muted/20", className)}>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-united-navy flex items-center gap-2 text-base">
              <Sparkles className="h-5 w-5 text-muted-foreground" />
              AI Interpretation
            </CardTitle>
            <Switch checked={isEnabled} onCheckedChange={handleToggle} />
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            AI interpretation is turned off. Toggle to enable.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (accessDenied) {
    return (
      <Card className={cn("border-amber-200 bg-amber-50/50", className)}>
        <CardHeader className="pb-3">
          <CardTitle className="text-united-navy flex items-center gap-2 text-base">
            <AlertCircle className="h-5 w-5 text-amber-600" />
            AI Interpretation Unavailable
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-amber-800">{denialReason}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn("border-united-gold/30 bg-white dark:bg-card", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-united-navy flex items-center gap-2 text-base">
            <Sparkles className="h-5 w-5 text-united-gold" />
            AI Interpretation
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleGenerate}
              disabled={isLoading}
            >
              <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
            </Button>
            <Switch checked={isEnabled} onCheckedChange={handleToggle} />
          </div>
        </div>
        <CardDescription className="text-xs">
          Your personal health insights, explained simply
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Disclaimer - Always shown */}
        <Alert className="border-united-gold/30 bg-united-gold/5">
          <Info className="h-4 w-4 text-united-gold" />
          <AlertDescription className="text-xs text-muted-foreground">
            This is an AI-generated interpretation, not a medical diagnosis. 
            Always consult a healthcare provider for medical advice.
          </AlertDescription>
        </Alert>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {isLoading && (
          <div className="flex items-center justify-center py-8">
            <div className="flex flex-col items-center gap-2">
              <RefreshCw className="h-6 w-6 animate-spin text-united-gold" />
              <span className="text-sm text-muted-foreground">Analyzing your vitals...</span>
            </div>
          </div>
        )}

        {!isLoading && !patientInterpretation && !error && (
          <div className="flex flex-col items-center justify-center py-6 gap-3">
            <Sparkles className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground text-center">
              No AI interpretation available yet.
            </p>
            <Button onClick={handleGenerate} variant="outline" size="sm">
              Generate Interpretation
            </Button>
          </div>
        )}

        {patientInterpretation && !isLoading && (
          <>
            {/* Summary */}
            <div className="p-4 rounded-lg bg-united-blue-muted/10 border border-united-blue-light/30">
              <h4 className="text-sm font-medium text-united-navy mb-2 flex items-center gap-2">
                📊 Your Health Summary
              </h4>
              <p className="text-sm text-foreground">{patientInterpretation.summary}</p>
            </div>

            {/* Trend Cards */}
            {patientInterpretation.trends && patientInterpretation.trends.length > 0 && (
              <div className="grid grid-cols-2 gap-3">
                {patientInterpretation.trends.map((trend, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 p-3 rounded-lg border border-muted bg-muted/20"
                  >
                    <div className="flex-shrink-0 text-united-navy">
                      {getVitalIcon(trend.vital)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-united-navy truncate">
                        {trend.vital}
                      </p>
                      <div className="flex items-center gap-1">
                        <TrendIcon status={trend.status} />
                        <span className="text-xs text-muted-foreground capitalize">
                          {trend.status}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Lifestyle Suggestions */}
            {patientInterpretation.lifestyleSuggestions && 
             patientInterpretation.lifestyleSuggestions.length > 0 && (
              <div className="p-3 rounded-lg border border-muted bg-muted/10">
                <h4 className="text-sm font-medium text-united-navy mb-2 flex items-center gap-2">
                  <Lightbulb className="h-4 w-4 text-united-gold" />
                  Lifestyle Suggestions
                </h4>
                <ul className="space-y-1">
                  {patientInterpretation.lifestyleSuggestions.map((suggestion, idx) => (
                    <li key={idx} className="text-xs text-muted-foreground flex items-start gap-2">
                      <span className="text-united-gold">•</span>
                      {suggestion}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Confidence Indicator */}
            <div className="flex items-center justify-between pt-2 border-t border-muted">
              <span className="text-xs text-muted-foreground">Confidence Level</span>
              <Badge 
                variant="outline" 
                className={cn("text-xs", getConfidenceColor(patientInterpretation.confidence))}
              >
                {patientInterpretation.confidence.toUpperCase()}
              </Badge>
            </div>
            {patientInterpretation.confidenceReason && (
              <p className="text-xs text-muted-foreground">
                {patientInterpretation.confidenceReason}
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default AcuVitalPatientAITile;
