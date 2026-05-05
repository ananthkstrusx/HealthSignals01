
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Loader2, Stethoscope, Sparkles, Brain } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useAiSymptoms } from '@/hooks/useAiSymptoms';
import SymptomResults from './SymptomResults';
import { SymptomInputSection } from './SymptomInputSection';
import { ProprietaryAnalysisService } from '@/services/ai-symptoms/proprietaryAnalysisService';
import type { PyTorchMedalpacaAnalysisResult } from '@/services/ai-symptoms/types';

interface SymptomCheckerFormProps {
  onSymptomsUpdate?: (symptoms: string[]) => void;
}

const SymptomCheckerForm: React.FC<SymptomCheckerFormProps> = ({ onSymptomsUpdate }) => {
  const { user } = useAuth();
  const { analyzeSymptoms, loading } = useAiSymptoms();
  
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [results, setResults] = useState<PyTorchMedalpacaAnalysisResult | null>(null);
  const [enhancedAnalysis, setEnhancedAnalysis] = useState(false);

  // Update parent component when symptoms change
  useEffect(() => {
    onSymptomsUpdate?.(symptoms);
  }, [symptoms, onSymptomsUpdate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user || symptoms.length === 0) return;

    try {
      console.log('Starting symptom analysis...');
      
      const analysis = await analyzeSymptoms({
        symptoms,
        additionalInfo: {
          duration: '',
          severity: '',
          medicalHistory: []
        }
      }, enhancedAnalysis);

      if (analysis) {
        console.log('Analysis completed, running proprietary enhancements...');
        
        // Run proprietary analysis enhancements
        let enhancedResults = analysis;
        
        if (enhancedAnalysis) {
          // Apply all proprietary features
          enhancedResults.scientific_wellbeing_score = await ProprietaryAnalysisService.calculateScientificWellbeingScore(analysis, user.id);
          enhancedResults.temporal_patterns = await ProprietaryAnalysisService.getTemporalSymptomPatterns(user.id, symptoms);
          enhancedResults.multimodal_validation = await ProprietaryAnalysisService.performMultimodalValidation(analysis, user.id);
          enhancedResults.agentic_questions = await ProprietaryAnalysisService.generateAgenticQuestions(analysis, symptoms);
          enhancedResults.causal_reasoning = await ProprietaryAnalysisService.performCausalReasoning(analysis, symptoms);
          enhancedResults = await ProprietaryAnalysisService.enrichWithSDOH(enhancedResults, user.id);
          
          // Create follow-up nudges and rewards
          await ProprietaryAnalysisService.createFollowUpNudges(enhancedResults, user.id);
          
          enhancedResults.proprietary_features = {
            scientific_wellbeing_enabled: true,
            temporal_memory_enabled: true,
            multimodal_validation_enabled: true,
            agentic_resolver_enabled: true,
            sdoh_integration_enabled: true,
            causal_reasoning_enabled: true,
            nudging_system_enabled: true
          };
        }
        
        setResults(enhancedResults);
      }
    } catch (error) {
      console.error('Error during symptom analysis:', error);
    }
  };

  const handleReset = () => {
    setResults(null);
    setSymptoms([]);
    setAdditionalNotes('');
    setEnhancedAnalysis(false);
    onSymptomsUpdate?.([]);
  };

  if (results) {
    return <SymptomResults results={results} onReset={handleReset} />;
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Stethoscope className="h-5 w-5" />
          AI Symptom Analysis
        </CardTitle>
        <CardDescription>
          Enter your symptoms one by one and get AI-powered health insights with differential diagnoses.
          Symptoms entered here are also available for advanced Agentic AI analysis.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-medium">
              Symptoms *
            </label>
            <SymptomInputSection 
              symptoms={symptoms}
              onSymptomsChange={setSymptoms}
            />
            {symptoms.length > 0 && (
              <div className="text-xs text-green-600">
                ✓ These symptoms are available for Agentic AI analysis in the "Agentic AI" tab
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label htmlFor="notes" className="text-sm font-medium">
              Additional Notes (Optional)
            </label>
            <Textarea
              id="notes"
              placeholder="Any additional context about your symptoms, when they started, severity, etc."
              value={additionalNotes}
              onChange={(e) => setAdditionalNotes(e.target.value)}
              rows={3}
            />
          </div>

          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="enhanced"
              checked={enhancedAnalysis}
              onChange={(e) => setEnhancedAnalysis(e.target.checked)}
              className="rounded"
            />
            <label htmlFor="enhanced" className="text-sm font-medium flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-purple-500" />
              Enhanced Analysis (Proprietary AI Features)
              <Badge variant="outline" className="text-xs">
                <Brain className="h-3 w-3 mr-1" />
                Premium
              </Badge>
            </label>
          </div>

          <Button
            type="submit"
            disabled={loading || symptoms.length === 0}
            className="w-full"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Analyzing Symptoms...
              </>
            ) : (
              <>
                <Stethoscope className="mr-2 h-4 w-4" />
                Analyze Symptoms
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default SymptomCheckerForm;
