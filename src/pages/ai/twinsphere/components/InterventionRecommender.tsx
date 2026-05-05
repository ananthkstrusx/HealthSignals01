import { useState } from "react";
import { Target, AlertTriangle, CheckCircle2, XCircle, ChevronRight, Database } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { TwinSphereSectionPreamble } from "./TwinSphereSectionPreamble";

interface InterventionRecommenderProps {
  patientId: string;
  isClinician?: boolean;
}

interface Intervention {
  id: string;
  action: string;
  category: 'medication' | 'lifestyle' | 'monitoring' | 'consultation';
  expectedDelta: { metric: string; change: number; unit: string }[];
  confidence: number;
  safetyFlags: ('safe' | 'review' | 'contraindicated')[];
  reasons: string[];
  urgency: 'low' | 'medium' | 'high';
  available: boolean;
}

export function InterventionRecommender({ patientId, isClinician }: InterventionRecommenderProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Note: twinsphere_interventions table may not exist yet
  // Show empty state until table is created
  const interventions: Intervention[] = [];

  const getConfidenceBadge = (confidence: number) => {
    if (confidence >= 0.8) return <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">{Math.round(confidence * 100)}%</Badge>;
    if (confidence >= 0.65) return <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">{Math.round(confidence * 100)}%</Badge>;
    return <Badge className="bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300">{Math.round(confidence * 100)}%</Badge>;
  };

  const getSafetyIcon = (flag: Intervention['safetyFlags'][0]) => {
    switch (flag) {
      case 'safe':
        return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
      case 'review':
        return <AlertTriangle className="h-4 w-4 text-amber-500" />;
      case 'contraindicated':
        return <XCircle className="h-4 w-4 text-red-500" />;
    }
  };

  const getUrgencyBadge = (urgency: Intervention['urgency']) => {
    switch (urgency) {
      case 'high':
        return <Badge variant="destructive" className="text-xs">High Priority</Badge>;
      case 'medium':
        return <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 text-xs">Medium</Badge>;
      default:
        return <Badge variant="outline" className="text-xs">Low</Badge>;
    }
  };

  const getCategoryIcon = (category: Intervention['category']) => {
    switch (category) {
      case 'medication':
        return '💊';
      case 'lifestyle':
        return '🏃';
      case 'monitoring':
        return '📊';
      case 'consultation':
        return '👨‍⚕️';
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <TwinSphereSectionPreamble
        title="Intervention Recommender — AI-Ranked Suggestions"
        description="Intervention Recommendations are AI-ranked suggestions with predicted outcomes and safety checks. Each recommendation shows expected delta, confidence score, and human-readable explanations for why it was suggested."
        details="Safety flags indicate: ✅ Safe (can be implemented), ⚠️ Review (requires clinician approval), ❌ Contraindicated (not recommended). Confidence scores reflect prediction reliability. Low-confidence or high-risk recommendations are automatically flagged for clinician review. Recommendations are personalized based on your health profile and historical response patterns."
        icon={<Target className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
      />

      {interventions.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <Database className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <h3 className="font-medium mb-2">No Recommendations Available</h3>
            <p className="text-sm max-w-md mx-auto">
              Personalized intervention recommendations will be generated as more health data is collected and analyzed.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Ranked Interventions */}
          <div className="space-y-3 sm:space-y-4">
            {interventions.map((intervention, index) => (
              <Card
                key={intervention.id}
                className={`transition-all ${
                  !intervention.available ? 'opacity-60 border-dashed' : ''
                } ${expandedId === intervention.id ? 'ring-2 ring-primary/20' : ''}`}
              >
                <CardContent className="pt-4">
                  <div
                    className="cursor-pointer"
                    onClick={() => setExpandedId(expandedId === intervention.id ? null : intervention.id)}
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-lg">
                        {getCategoryIcon(intervention.category)}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <span className="text-xs text-muted-foreground">#{index + 1}</span>
                              {getUrgencyBadge(intervention.urgency)}
                              {intervention.safetyFlags.map((flag, i) => (
                                <span key={i}>{getSafetyIcon(flag)}</span>
                              ))}
                            </div>
                            <h4 className="font-medium text-sm sm:text-base">{intervention.action}</h4>
                          </div>
                          <div className="flex items-center gap-2">
                            {getConfidenceBadge(intervention.confidence)}
                            <ChevronRight
                              className={`h-4 w-4 text-muted-foreground transition-transform ${
                                expandedId === intervention.id ? 'rotate-90' : ''
                              }`}
                            />
                          </div>
                        </div>

                        {/* Expected Deltas */}
                        {intervention.available && intervention.expectedDelta.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-2">
                            {intervention.expectedDelta.map((delta, i) => (
                              <Badge
                                key={i}
                                variant="outline"
                                className={`text-xs ${
                                  delta.change < 0 && delta.metric.includes('Risk')
                                    ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                                    : delta.change > 0 && !delta.metric.includes('Risk')
                                    ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                                    : 'border-amber-500 text-amber-600 dark:text-amber-400'
                                }`}
                              >
                                {delta.metric}: {delta.change > 0 ? '+' : ''}{delta.change}{delta.unit}
                              </Badge>
                            ))}
                          </div>
                        )}

                        {!intervention.available && (
                          <Badge variant="outline" className="text-xs mt-2">
                            <AlertTriangle className="h-3 w-3 mr-1" />
                            Insufficient data for recommendation
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Expanded Details */}
                  {expandedId === intervention.id && intervention.available && (
                    <div className="mt-4 pt-4 border-t space-y-4">
                      {/* Reasons */}
                      {intervention.reasons.length > 0 && (
                        <div>
                          <h5 className="text-sm font-medium mb-2">Why this recommendation?</h5>
                          <ul className="space-y-1.5">
                            {intervention.reasons.map((reason, i) => (
                              <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                                <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 text-primary shrink-0" />
                                {reason}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Confidence Breakdown */}
                      <div>
                        <h5 className="text-sm font-medium mb-2">Confidence Score</h5>
                        <div className="flex items-center gap-3">
                          <Progress value={intervention.confidence * 100} className="h-2 flex-1" />
                          <span className="text-sm font-medium">{Math.round(intervention.confidence * 100)}%</span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex flex-wrap gap-2">
                        {intervention.safetyFlags.includes('review') && isClinician && (
                          <Button size="sm" variant="outline">
                            <CheckCircle2 className="h-4 w-4 mr-1" />
                            Approve
                          </Button>
                        )}
                        {intervention.safetyFlags.includes('safe') && (
                          <Button size="sm">
                            <Target className="h-4 w-4 mr-1" />
                            Track This Goal
                          </Button>
                        )}
                        <Button size="sm" variant="ghost">
                          Learn More
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Clinician Escalation Notice */}
          {!isClinician && interventions.some(i => i.safetyFlags.includes('review')) && (
            <Card className="border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20">
              <CardContent className="pt-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0" />
                  <div>
                    <h4 className="font-medium text-sm mb-1">Clinician Review Required</h4>
                    <p className="text-sm text-muted-foreground">
                      Some recommendations require clinician approval before implementation. These have been flagged for review.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
