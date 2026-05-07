import React, { memo,  useState, useEffect  } from 'react';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle,
  CardDescription
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, Brain, Stethoscope } from 'lucide-react';
import SymptomResults from './SymptomResults';
import SymptomAssessmentsTable from "./SymptomAssessmentsTable";
import AssessmentDetailsDialog from "./AssessmentDetailsDialog";
import { toEnhancedSymptomAssessment } from "./symptomHistoryUtils";

interface SymptomsList {
  list: string[];
  additionalNotes?: string;
  severity?: string;
  duration?: string;
}

interface EnhancedSymptomAssessment {
  id: string;
  user_id: string;
  category: string;
  symptoms: SymptomsList;
  assessment_date: string;
  condition_name: string;
  percentage_match: number;
  result: string;
  recommendation: string;
  ai_recommendation: string;
  
  // Enhanced Medalpaca fields
  ai_model?: string;
  enhanced_analysis?: boolean;
  confidence_score?: number;
  severity_score?: number;
  urgency_level?: string;
  self_care_guidance?: string[];
  when_to_seek_care?: string[];
  prevention_tips?: string[];
  emergency_indicators?: string[];
  followup_recommendations?: string[];
  icd_codes?: string[];
  differential_diagnoses?: any[];
  risk_factors?: string[];
}

const SymptomHistory = () => {
  const { user } = useAuth();
  const [assessments, setAssessments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedAssessment, setSelectedAssessment] = useState<any | null>(null);

  useEffect(() => {
    const fetchAssessments = async () => {
      if (!user) return;

      try {
        setIsLoading(true);

        const { data, error } = await supabase
          .from("symptom_assessments")
          .select("*")
          .eq("user_id", user.id)
          .order("assessment_date", { ascending: false });

        if (error) throw error;

        // Use helper from utils file for normalization
        const typedData = (data || []).map(toEnhancedSymptomAssessment);
        setAssessments(typedData);
      } catch (error) {
        console.error("Error fetching symptom assessments:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAssessments();
  }, [user]);
  
  const getSeverityBadge = (severity: string) => {
    const color = 
      severity.toLowerCase() === 'severe' || severity.toLowerCase() === 'high' ? 'destructive' :
      severity.toLowerCase() === 'moderate' || severity.toLowerCase() === 'medium' ? 'default' : 'secondary';
      
    return <Badge variant={color as any}>{severity}</Badge>;
  };

  const getAIModelBadge = (aiModel: string, enhanced: boolean) => {
    if (enhanced || aiModel === 'medalpaca-enhanced') {
      return (
        <Badge variant="secondary" className="bg-blue-100 text-blue-700 flex items-center gap-1">
          <Stethoscope className="h-3 w-3" />
          Medalpaca
        </Badge>
      );
    }
    return (
      <Badge variant="outline" className="flex items-center gap-1">
        <Brain className="h-3 w-3" />
        Standard AI
      </Badge>
    );
  };
  
  const handleRowClick = (assessment: EnhancedSymptomAssessment) => {
    setSelectedAssessment(assessment);
  };
  
  // This function formats the results data to match what SymptomResults expects
  const formatForResults = (assessment: EnhancedSymptomAssessment) => {
    return {
      // Legacy format support
      conditions: [
        {
          name: assessment.condition_name,
          confidence: assessment.percentage_match,
          description: 'Based on your reported symptoms',
          icdCode: assessment.icd_codes?.[0] || 'ICD-???'
        }
      ],
      topCondition: {
        name: assessment.condition_name,
        confidence: assessment.percentage_match,
        description: 'Based on your reported symptoms',
        icdCode: assessment.icd_codes?.[0] || 'ICD-???'
      },
      severity: assessment.result,
      recommendation: assessment.recommendation,
      aiRecommendation: assessment.ai_recommendation,
      hasEmergencyFlag: assessment.urgency_level === 'emergency' || assessment.result.toLowerCase() === 'severe',
      
      // Enhanced Medalpaca format support
      condition_name: assessment.condition_name || 'Previous Assessment',
      confidence_score: assessment.confidence_score || assessment.percentage_match || 50,
      severity_score: assessment.severity_score || (assessment.result.toLowerCase() === 'severe' ? 8 : 
                     assessment.result.toLowerCase() === 'moderate' ? 5 : 3),
      urgency_level: assessment.urgency_level || (assessment.result.toLowerCase() === 'severe' ? 'high' : 
                     assessment.result.toLowerCase() === 'moderate' ? 'medium' : 'low'),
      followup_recommendations: assessment.followup_recommendations || 
                               (assessment.recommendation ? [assessment.recommendation] : 
                               ['Consult with healthcare provider for follow-up']),
      
      // Enhanced fields from Medalpaca analysis
      self_care_guidance: assessment.self_care_guidance || [],
      when_to_seek_care: assessment.when_to_seek_care || [],
      prevention_tips: assessment.prevention_tips || [],
      emergency_indicators: assessment.emergency_indicators || 
                           (assessment.result.toLowerCase() === 'severe' ? 
                           ['Severe symptoms detected in previous assessment'] : []),
      differential_diagnoses: assessment.differential_diagnoses || [],
      icd_codes: assessment.icd_codes || [],
      risk_factors: assessment.risk_factors || [],
      enhancedAnalysis: assessment.enhanced_analysis || false
    };
  };
  
  if (isLoading) {
    return (
      <div className="flex justify-center items-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }
  
  return (
    <div>
      <Card>
        <CardHeader>
          <CardTitle>Symptom Check History</CardTitle>
          <CardDescription>
            Review your previous symptom assessments with AI analysis tracking
          </CardDescription>
        </CardHeader>
        <CardContent>
          {assessments.length > 0 ? (
            <SymptomAssessmentsTable
              assessments={assessments}
              onRowClick={setSelectedAssessment}
            />
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <p>No symptom checks found.</p>
              <p>Use the symptom checker to analyze your symptoms.</p>
            </div>
          )}
        </CardContent>
      </Card>
      <AssessmentDetailsDialog
        assessment={selectedAssessment}
        open={!!selectedAssessment}
        onOpenChange={(open) => !open && setSelectedAssessment(null)}
      />
    </div>
  );
};

export default SymptomHistory;
