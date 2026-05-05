
import React from 'react';
import { Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { DiseaseProgressionSettings } from '@/types/diseaseProgression';
import { useAIRiskScoreHistory } from '@/hooks/useAIRiskScoreHistory';
import { CVDRiskAssessmentPanel } from './CVDRiskAssessmentPanel';
import { LiverRiskAssessmentPanel } from './LiverRiskAssessmentPanel';
import { PrediabetesRiskAssessmentPanel } from './PrediabetesRiskAssessmentPanel';
import { COPDRiskAssessmentPanel } from './COPDRiskAssessmentPanel';
import { CKDRiskAssessmentPanel } from './CKDRiskAssessmentPanel';

interface RiskScoreHistoryTabProps {
  isLoading: boolean;
  settings: DiseaseProgressionSettings | null;
}

export const RiskScoreHistoryTab: React.FC<RiskScoreHistoryTabProps> = ({ 
  isLoading: externalLoading, 
  settings 
}) => {
  const { scoresByDisease, isLoading: historyLoading } = useAIRiskScoreHistory();

  const isLoading = externalLoading || historyLoading;

  // Debug logging
  console.log('RiskScoreHistoryTab - scoresByDisease:', scoresByDisease);
  console.log('RiskScoreHistoryTab - COPD scores:', scoresByDisease.copd);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const diseaseOrder = [
    { key: 'cvd', title: 'AI CVD Risk Assessment' },
    { key: 'prediabetes', title: 'AI Prediabetes Risk Assessment' },
    { key: 'liver', title: 'AI Liver Disease Risk Assessment' },
    { key: 'copd', title: 'AI COPD Risk Assessment' },
    { key: 'ckd', title: 'AI CKD Risk Assessment' }
  ];

  const renderAssessmentAccordion = (diseaseKey: string, title: string) => {
    const scores = scoresByDisease[diseaseKey] || [];
    const latestScore = scores[0];
    const hasData = !!latestScore;

    console.log(`Rendering accordion for ${diseaseKey}:`, { scores, latestScore, hasData });

    return (
      <AccordionItem key={diseaseKey} value={diseaseKey} className="border rounded-lg mb-4">
        <AccordionTrigger className="px-4 py-3">
          <div className="flex justify-between items-center w-full">
            <span className="font-medium">{title}</span>
            <span className="text-sm text-muted-foreground mr-4">
              {hasData ? `Latest Score: ${latestScore.risk_score}%` : 'No assessments yet'}
            </span>
          </div>
        </AccordionTrigger>
        <AccordionContent className="px-4 pb-4">
          {hasData ? (
            <div className="space-y-4">
              <div className="bg-muted/50 p-4 rounded-lg">
                <h4 className="font-medium mb-2">Latest Assessment Results</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Risk Score:</span>
                    <span className="ml-2 font-medium">{latestScore.risk_score}%</span>
                  </div>
                  {latestScore.confidence_score && (
                    <div>
                      <span className="text-muted-foreground">Confidence:</span>
                      <span className="ml-2 font-medium">{latestScore.confidence_score}%</span>
                    </div>
                  )}
                  {latestScore.risk_level && (
                    <div>
                      <span className="text-muted-foreground">Risk Level:</span>
                      <span className="ml-2 font-medium capitalize">{latestScore.risk_level.replace('_', ' ')}</span>
                    </div>
                  )}
                  <div className="col-span-2">
                    <span className="text-muted-foreground">Assessment Date:</span>
                    <span className="ml-2 font-medium">
                      {new Date(latestScore.assessment_date).toLocaleDateString()} at {new Date(latestScore.assessment_date).toLocaleTimeString()}
                    </span>
                  </div>
                </div>
                {latestScore.recommendations && latestScore.recommendations.length > 0 && (
                  <div className="mt-3">
                    <span className="text-muted-foreground text-sm">Recommendations:</span>
                    <ul className="mt-1 text-sm list-disc list-inside space-y-1">
                      {latestScore.recommendations.map((rec, index) => (
                        <li key={index}>{rec}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
              
              {scores.length > 1 && (
                <div className="bg-muted/50 p-4 rounded-lg">
                  <h4 className="font-medium mb-2">Assessment History</h4>
                  <div className="space-y-2">
                    {scores.slice(1).map((score, index) => (
                      <div key={score.id} className="flex justify-between items-center text-sm p-2 bg-background rounded">
                        <span>{new Date(score.assessment_date).toLocaleDateString()} at {new Date(score.assessment_date).toLocaleTimeString()}</span>
                        <span className="font-medium">{score.risk_score}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              <div className="bg-muted/50 p-4 rounded-lg">
                <h4 className="font-medium mb-2">Risk Trend Visualization</h4>
                {scores.length > 1 ? (
                  <div className="h-32 bg-background rounded border flex items-center justify-center">
                    <div className="text-center">
                      <div className="text-sm font-medium mb-2">Risk Score Trend</div>
                      <div className="flex items-center justify-center space-x-4">
                        {scores.slice(0, 5).reverse().map((score, index) => (
                          <div key={score.id} className="text-center">
                            <div className="text-xs text-muted-foreground">
                              {new Date(score.assessment_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                            </div>
                            <div className="mt-1 h-16 w-8 bg-primary/20 rounded relative flex items-end">
                              <div 
                                className="w-full bg-primary rounded"
                                style={{ height: `${Math.max((score.risk_score / 100) * 100, 10)}%` }}
                              />
                            </div>
                            <div className="text-xs font-medium mt-1">{score.risk_score}%</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="h-32 bg-background rounded border flex items-center justify-center">
                    <span className="text-muted-foreground text-sm">
                      Single assessment - trend visualization available after multiple assessments
                    </span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <p>No {title.toLowerCase()} data available yet.</p>
              <p className="text-sm mt-1">Complete an assessment to see your risk score history.</p>
            </div>
          )}
        </AccordionContent>
      </AccordionItem>
    );
  };

  return (
    <div className="space-y-6">
      {/* Real-Time Assessment Generation Cards */}
      <Card>
        <CardHeader>
          <CardTitle>Generate New AI Risk Assessments</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-6">
            Generate real-time AI-powered disease risk assessments. Results will appear in the assessment history below.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            <CVDRiskAssessmentPanel enabled={settings?.cvd?.enabled || false} />
            <LiverRiskAssessmentPanel enabled={settings?.liver?.enabled || false} />
            <PrediabetesRiskAssessmentPanel enabled={settings?.prediabetes?.enabled || false} />
            <COPDRiskAssessmentPanel enabled={settings?.copd?.enabled || false} />
            <CKDRiskAssessmentPanel enabled={settings?.ckd?.enabled || false} />
          </div>
        </CardContent>
      </Card>

      {/* Assessment History */}
      <Card>
        <CardHeader>
          <CardTitle>AI Disease Risk Assessment History</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            View your historical AI-powered disease risk assessments and track changes over time.
          </p>
          {Object.keys(scoresByDisease).length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>No assessment data available yet.</p>
              <p className="text-sm mt-1">Generate your first assessment above to see the history.</p>
            </div>
          ) : (
            <Accordion type="single" collapsible className="w-full">
              {diseaseOrder.map(disease => 
                renderAssessmentAccordion(disease.key, disease.title)
              )}
            </Accordion>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
