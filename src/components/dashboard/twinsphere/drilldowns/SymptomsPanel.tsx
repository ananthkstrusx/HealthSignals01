/**
 * Symptoms Drilldown Panel
 * 
 * Data Sources (HDM-only):
 * - healthdata.symptoms
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Stethoscope, AlertCircle, Calendar, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SymptomsPanelProps {
  symptoms: Array<{
    id: string;
    date: string;
    symptom: string;
    severity: 'mild' | 'moderate' | 'severe';
    notes: string;
  }>;
}

const SEVERITY_CONFIG = {
  mild: { 
    label: 'Mild', 
    color: 'text-yellow-600', 
    bg: 'bg-yellow-100 dark:bg-yellow-900/30',
    border: 'border-yellow-200 dark:border-yellow-800'
  },
  moderate: { 
    label: 'Moderate', 
    color: 'text-orange-600', 
    bg: 'bg-orange-100 dark:bg-orange-900/30',
    border: 'border-orange-200 dark:border-orange-800'
  },
  severe: { 
    label: 'Severe', 
    color: 'text-red-600', 
    bg: 'bg-red-100 dark:bg-red-900/30',
    border: 'border-red-200 dark:border-red-800'
  },
};

export function SymptomsPanel({ symptoms }: SymptomsPanelProps) {
  // Group symptoms by date
  const groupedSymptoms = symptoms.reduce((acc, symptom) => {
    const date = new Date(symptom.date).toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    });
    if (!acc[date]) acc[date] = [];
    acc[date].push(symptom);
    return acc;
  }, {} as Record<string, typeof symptoms>);

  // Count by severity
  const severityCounts = {
    mild: symptoms.filter(s => s.severity === 'mild').length,
    moderate: symptoms.filter(s => s.severity === 'moderate').length,
    severe: symptoms.filter(s => s.severity === 'severe').length,
  };

  return (
    <div className="space-y-4">
      {/* Preamble */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="p-4">
          <h3 className="font-semibold text-sm mb-1">🩺 Symptom Log</h3>
          <p className="text-xs text-muted-foreground">
            Track and monitor symptoms from Health Data Management. 
            This data helps inform TwinSphere™ predictions and clinical decisions.
          </p>
        </CardContent>
      </Card>

      {/* Severity Summary */}
      <div className="grid grid-cols-3 gap-3">
        {Object.entries(severityCounts).map(([severity, count]) => {
          const config = SEVERITY_CONFIG[severity as keyof typeof SEVERITY_CONFIG];
          return (
            <Card key={severity} className={cn("text-center", config.bg, config.border)}>
              <CardContent className="p-3">
                <div className={cn("text-2xl font-bold", config.color)}>{count}</div>
                <div className="text-xs text-muted-foreground">{config.label}</div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Symptoms List */}
      {symptoms.length > 0 ? (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Stethoscope className="w-4 h-4" />
              Recent Symptoms
            </CardTitle>
            <CardDescription className="text-xs">
              {symptoms.length} symptom{symptoms.length !== 1 ? 's' : ''} logged
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {Object.entries(groupedSymptoms).map(([date, dateSymptoms]) => (
              <div key={date}>
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="w-3 h-3 text-muted-foreground" />
                  <span className="text-xs font-medium text-muted-foreground">{date}</span>
                </div>
                <div className="space-y-2 pl-5">
                  {dateSymptoms.map((symptom) => {
                    const config = SEVERITY_CONFIG[symptom.severity];
                    return (
                      <div 
                        key={symptom.id}
                        className={cn(
                          "p-3 rounded-lg border",
                          config.bg, config.border
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-medium text-sm">{symptom.symptom}</span>
                              <Badge variant="outline" className={cn("text-[10px]", config.color)}>
                                {config.label}
                              </Badge>
                            </div>
                            {symptom.notes && (
                              <p className="text-xs text-muted-foreground">{symptom.notes}</p>
                            )}
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-8 text-center">
            <Stethoscope className="w-12 h-12 mx-auto mb-3 text-muted-foreground/50" />
            <h3 className="font-medium mb-1">No Symptoms Logged</h3>
            <p className="text-sm text-muted-foreground">
              Track symptoms to help inform health predictions
            </p>
          </CardContent>
        </Card>
      )}

      {/* Alert for Severe Symptoms */}
      {severityCounts.severe > 0 && (
        <Card className="border-red-200 bg-red-50 dark:bg-red-950/30">
          <CardContent className="p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-medium text-sm text-red-700 dark:text-red-400">
                Severe Symptoms Detected
              </h4>
              <p className="text-xs text-red-600/80">
                You have {severityCounts.severe} severe symptom{severityCounts.severe !== 1 ? 's' : ''} logged. 
                Consider consulting with your healthcare provider.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Data Source */}
      <div className="flex items-center justify-center">
        <Badge variant="outline" className="text-[10px]">Source: Health Data Management</Badge>
      </div>
    </div>
  );
}
