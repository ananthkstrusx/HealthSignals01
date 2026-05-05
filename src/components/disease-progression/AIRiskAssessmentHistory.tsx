import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { useAIRiskAssessments } from '@/hooks/useAIRiskAssessments';
import { AIRiskScoreHistory } from '@/services/aiRiskScoreHistoryService';
import { format } from 'date-fns';
import DiseaseProgressionChart from './DiseaseProgressionChart';
import { LatestAssessmentResult } from './LatestAssessmentResult';

interface AIRiskAssessmentHistoryProps {
  diseaseFilter?: 'all' | 'cvd' | 'liver' | 'prediabetes' | 'copd' | 'ckd';
}

interface RiskAssessmentCardProps {
  assessment: AIRiskScoreHistory;
  previousAssessment?: AIRiskScoreHistory;
}

const RiskAssessmentCard: React.FC<RiskAssessmentCardProps> = ({ assessment, previousAssessment }) => {
  const getRiskLevelColor = (level?: string) => {
    switch (level) {
      case 'low': return 'bg-green-100 text-green-800';
      case 'moderate': return 'bg-yellow-100 text-yellow-800';
      case 'high': return 'bg-orange-100 text-orange-800';
      case 'very_high': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getTrendIcon = () => {
    if (!previousAssessment) return <Minus className="h-4 w-4" />;
    
    if (assessment.risk_score > previousAssessment.risk_score) {
      return <TrendingUp className="h-4 w-4 text-red-500" />;
    } else if (assessment.risk_score < previousAssessment.risk_score) {
      return <TrendingDown className="h-4 w-4 text-green-500" />;
    }
    return <Minus className="h-4 w-4 text-gray-500" />;
  };

  return (
    <Card className="mb-4">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-lg capitalize">
              {assessment.disease_type.toUpperCase()} Risk Assessment
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              {format(new Date(assessment.assessment_date), 'PPp')}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {getTrendIcon()}
            <Badge className={getRiskLevelColor(assessment.risk_level)}>
              {assessment.risk_level || 'Unknown'}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
          <div>
            <p className="text-sm font-medium">Risk Score</p>
            <p className="text-2xl font-bold text-primary">{Math.round(assessment.risk_score)}%</p>
          </div>
          {assessment.confidence_score && (
            <div>
              <p className="text-sm font-medium">Confidence</p>
              <p className="text-2xl font-bold text-secondary">{Math.round(assessment.confidence_score)}%</p>
            </div>
          )}
        </div>

        {assessment.recommendations && assessment.recommendations.length > 0 && (
          <div className="mb-4">
            <h4 className="font-medium mb-2">Recommendations</h4>
            <ul className="list-disc pl-5 space-y-1">
              {assessment.recommendations.map((rec, idx) => (
                <li key={idx} className="text-sm text-muted-foreground">{rec}</li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export function AIRiskAssessmentHistory({ diseaseFilter }: AIRiskAssessmentHistoryProps) {
  const [selectedDiseaseType, setSelectedDiseaseType] = useState<'all' | 'cvd' | 'liver' | 'prediabetes' | 'copd' | 'ckd'>(diseaseFilter || 'all');
  const { scoresByDisease, isLoading } = useAIRiskAssessments();

  // Convert scoresByDisease to a flat array when all is selected, or filter by disease type
  const getFilteredAssessments = (): AIRiskScoreHistory[] => {
    if (selectedDiseaseType === 'all') {
      const allAssessments: AIRiskScoreHistory[] = [];
      Object.values(scoresByDisease).forEach(diseaseScores => {
        allAssessments.push(...diseaseScores);
      });
      return allAssessments.sort((a, b) => new Date(b.assessment_date).getTime() - new Date(a.assessment_date).getTime());
    } else {
      return scoresByDisease[selectedDiseaseType] || [];
    }
  };

  const assessments = getFilteredAssessments();

  const groupedAssessments = assessments.reduce((acc, assessment) => {
    if (!acc[assessment.disease_type]) {
      acc[assessment.disease_type] = [];
    }
    acc[assessment.disease_type].push(assessment);
    return acc;
  }, {} as Record<string, AIRiskScoreHistory[]>);

  const formatChartData = (assessments: AIRiskScoreHistory[]) => {
    return assessments
      .sort((a, b) => new Date(a.assessment_date).getTime() - new Date(b.assessment_date).getTime())
      .map(assessment => ({
        date: format(new Date(assessment.assessment_date), 'MMM dd'),
        score: Math.round(assessment.risk_score)
      }));
  };

  const getLatestAssessmentForDisease = (diseaseType: string): AIRiskScoreHistory | undefined => {
    const diseaseAssessments = scoresByDisease[diseaseType] || [];
    return diseaseAssessments.length > 0 ? diseaseAssessments[0] : undefined;
  };

  const extractProgramFromRecommendations = (recommendations?: string[]): string => {
    if (!recommendations || recommendations.length === 0) return 'Self Monitoring';
    
    // Look for program-specific recommendations
    const programRec = recommendations.find(rec => 
      rec.toLowerCase().includes('program:') || 
      rec.toLowerCase().includes('monitoring') ||
      rec.toLowerCase().includes('self monitoring') ||
      rec.toLowerCase().includes('lifestyle') ||
      rec.toLowerCase().includes('intervention')
    );
    
    if (programRec) {
      // Extract program name after "Program:" or similar patterns
      const match = programRec.match(/program:\s*(.+)/i);
      if (match) return match[1].trim();
      
      // Check for lifestyle or intervention mentions
      if (programRec.toLowerCase().includes('lifestyle')) return 'Lifestyle Intervention';
      if (programRec.toLowerCase().includes('monitoring')) return 'Health Monitoring';
    }
    
    // Default fallback
    return 'Self Monitoring';
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-10">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">AI Risk Assessment History</h2>
        {!diseaseFilter && (
          <Select value={selectedDiseaseType} onValueChange={(value) => setSelectedDiseaseType(value as any)}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Select disease type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Diseases</SelectItem>
              <SelectItem value="cvd">CVD</SelectItem>
              <SelectItem value="liver">Liver</SelectItem>
              <SelectItem value="prediabetes">Prediabetes</SelectItem>
              <SelectItem value="copd">COPD</SelectItem>
              <SelectItem value="ckd">CKD</SelectItem>
            </SelectContent>
          </Select>
        )}
      </div>

      {assessments.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              No AI risk assessments found. Generate assessments by running disease progression models.
            </p>
          </CardContent>
        </Card>
      ) : selectedDiseaseType === 'all' ? (
        <Tabs defaultValue={Object.keys(groupedAssessments)[0]} className="space-y-4">
          <TabsList>
            {Object.keys(groupedAssessments).map(diseaseType => (
              <TabsTrigger key={diseaseType} value={diseaseType} className="capitalize">
                {diseaseType.toUpperCase()}
              </TabsTrigger>
            ))}
          </TabsList>
          
          {Object.entries(groupedAssessments).map(([diseaseType, diseaseAssessments]) => {
            const latestAssessment = diseaseAssessments[0];
            console.log(`Latest assessment for ${diseaseType}:`, latestAssessment);
            
            return (
              <TabsContent key={diseaseType} value={diseaseType}>
                <div className="space-y-6">
                  {/* Latest Assessment Result Card */}
                  <div className="flex justify-center">
                    <LatestAssessmentResult
                      diseaseType={diseaseType}
                      riskScore={latestAssessment?.risk_score}
                      riskLevel={latestAssessment?.risk_level}
                      program={extractProgramFromRecommendations(latestAssessment?.recommendations)}
                      recommendations={latestAssessment?.recommendations}
                      lastAssessmentDate={latestAssessment?.assessment_date}
                    />
                  </div>

                  {diseaseAssessments.length > 1 && (
                    <Card>
                      <CardHeader>
                        <CardTitle>Risk Score Trend - {diseaseType.toUpperCase()}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <DiseaseProgressionChart
                          data={formatChartData(diseaseAssessments)}
                          title=""
                          height={300}
                        />
                      </CardContent>
                    </Card>
                  )}
                  
                  <div className="space-y-4">
                    {diseaseAssessments.map((assessment, index) => (
                      <RiskAssessmentCard
                        key={assessment.id}
                        assessment={assessment}
                        previousAssessment={diseaseAssessments[index + 1]}
                      />
                    ))}
                  </div>
                </div>
              </TabsContent>
            );
          })}
        </Tabs>
      ) : (
        <div className="space-y-6">
          {/* Latest Assessment Result Card for single disease type */}
          {(() => {
            const latestAssessment = getLatestAssessmentForDisease(selectedDiseaseType);
            console.log(`Latest assessment for ${selectedDiseaseType}:`, latestAssessment);
            
            return latestAssessment ? (
              <div className="flex justify-center">
                <LatestAssessmentResult
                  diseaseType={selectedDiseaseType}
                  riskScore={latestAssessment.risk_score}
                  riskLevel={latestAssessment.risk_level}
                  program={extractProgramFromRecommendations(latestAssessment.recommendations)}
                  recommendations={latestAssessment.recommendations}
                  lastAssessmentDate={latestAssessment.assessment_date}
                />
              </div>
            ) : null;
          })()}

          {assessments.length > 1 && (
            <Card>
              <CardHeader>
                <CardTitle>Risk Score Trend - {selectedDiseaseType.toUpperCase()}</CardTitle>
              </CardHeader>
              <CardContent>
                <DiseaseProgressionChart
                  data={formatChartData(assessments)}
                  title=""
                  height={300}
                />
              </CardContent>
            </Card>
          )}
          
          <div className="space-y-4">
            {assessments.map((assessment, index) => (
              <RiskAssessmentCard
                key={assessment.id}
                assessment={assessment}
                previousAssessment={assessments[index + 1]}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
