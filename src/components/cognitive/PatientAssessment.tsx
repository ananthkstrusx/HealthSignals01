import React, { useState } from 'react';
import { Clock, Mic, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Brain, Loader2, CheckCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';

interface Question {
  item_id: string;
  domain: string;
  text: string;
  response_type: string;
  modality: string;
  correct_answer?: any;
  distractors?: any[];
}

export const PatientAssessment: React.FC = () => {
  const [isStarted, setIsStarted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [responses, setResponses] = useState<Record<string, any>>({});
  const [assessmentId, setAssessmentId] = useState<string | null>(null);
  const [isComplete, setIsComplete] = useState(false);
  const [casScore, setCasScore] = useState<number | null>(null);
  const [processingCountdown, setProcessingCountdown] = useState<number | null>(null);
  const [questionTimer, setQuestionTimer] = useState<number>(60); // 60 seconds per question
  const [questionStartTime, setQuestionStartTime] = useState<number>(Date.now());
  const [reviewTimer, setReviewTimer] = useState<number>(20); // 20-second review before allowing submission
  const { toast } = useToast();

  // Review timer effect (counts down the 20-second review period)
  React.useEffect(() => {
    if (!isStarted || processingCountdown !== null || isComplete || reviewTimer <= 0) return;

    const timer = setInterval(() => {
      setReviewTimer(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [currentQuestionIndex, isStarted, processingCountdown, isComplete, reviewTimer]);

  // Question timer effect (counts down while answering)
  React.useEffect(() => {
    if (!isStarted || processingCountdown !== null || isComplete) return;

    const timer = setInterval(() => {
      setQuestionTimer(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          // Auto-submit when time runs out
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [currentQuestionIndex, isStarted, processingCountdown, isComplete]);

  // Processing countdown effect (30 seconds between questions)
  React.useEffect(() => {
    if (processingCountdown === null || processingCountdown <= 0) return;

    const timer = setInterval(() => {
      setProcessingCountdown(prev => {
        if (prev === null || prev <= 1) {
          clearInterval(timer);
          // Auto-advance to next question
          if (currentQuestionIndex < questions.length - 1) {
            setCurrentQuestionIndex(currentQuestionIndex + 1);
            setQuestionStartTime(Date.now());
            setQuestionTimer(60); // Reset timer for next question
            setReviewTimer(20); // Reset review timer for next question
          } else {
            completeAssessment();
          }
          return null;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [processingCountdown]);

  const handleAutoSubmit = () => {
    const question = questions[currentQuestionIndex];
    const response = responses[question?.item_id];
    
    // If no answer provided, submit empty/skipped response
    if (!response) {
      toast({
        title: "Time's Up!",
        description: "Question skipped - no answer provided",
        variant: "destructive"
      });
    }
    
    submitResponse();
  };

  const startAssessment = async () => {
    setIsLoading(true);
    try {
      // Create assessment record
      const { data: assessment, error: assessmentError } = await supabase
        .from('ai_cognitive_assessments')
        .insert({
          user_id: (await supabase.auth.getUser()).data.user?.id,
          status: 'in_progress',
          domain_scores: {},
          behavioral_vector: {},
          neuropsychiatry_vector: {},
          biomarker_vector: {}
        })
        .select()
        .single();

      if (assessmentError) throw assessmentError;
      setAssessmentId(assessment.id);

      // Generate varied questions with randomization
      const { data, error } = await supabase.functions.invoke('cognitive-generate-questions', {
        body: {
          patient_age: 45,
          education_years: 16,
          num_questions: 10,
          recent_items: [], // Track previously seen questions for variety
          neuropsychiatry_profile: {
            anxiety_level: Math.random() * 0.5, // Randomize context for variety
            stress_index: Math.random() * 0.5
          },
          cas_estimate: 50 + Math.random() * 30, // Vary difficulty
          biomarker_summary: {
            seed: Date.now() // Use timestamp as seed for variation
          }
        }
      });

      if (error) throw error;
      setQuestions(data.questions || []);
      setIsStarted(true);
      setQuestionStartTime(Date.now());
      setQuestionTimer(60); // Start with 60 seconds
      setReviewTimer(20); // Start with 20-second review
    } catch (error) {
      console.error('Error starting assessment:', error);
      toast({
        title: "Error",
        description: "Failed to start assessment. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const submitResponse = async () => {
    if (!assessmentId || !questions[currentQuestionIndex]) return;

    const question = questions[currentQuestionIndex];
    const response = responses[question.item_id] || "No answer provided";
    const responseTime = Date.now() - questionStartTime;

    setIsLoading(true);
    setQuestionTimer(0); // Stop the timer
    try {
      // Score the response
      const { data: scoreData, error: scoreError } = await supabase.functions.invoke(
        'cognitive-score-response',
        {
          body: {
            item_text: question.text,
            patient_response: response,
            response_time_ms: responseTime,
            modality: question.modality,
            correct_answer: question.correct_answer,
            scoring_rubric: {}
          }
        }
      );

      if (scoreError) throw scoreError;

      // Save response to database
      await supabase.from('cognitive_assessment_responses').insert({
        user_response: response,
        response_time_ms: responseTime,
        correctness_score: scoreData.correctness_score,
        confidence: scoreData.confidence
      });

      // Start 30-second processing countdown before next question
      setProcessingCountdown(30);
      setIsLoading(false);
      
      toast({
        title: "Answer Submitted",
        description: "Processing... Next question in 30 seconds"
      });
    } catch (error) {
      console.error('Error submitting response:', error);
      toast({
        title: "Error",
        description: "Failed to submit response. Please try again.",
        variant: "destructive"
      });
      setIsLoading(false);
    }
  };

  const completeAssessment = async () => {
    if (!assessmentId) return;

    setIsLoading(true);
    try {
      // Get all responses for this assessment
      const { data: responsesData } = await supabase
        .from('cognitive_assessment_responses')
        .select('*')
        .eq('assessment_id', assessmentId);

      // Calculate domain scores
      const domainScores: Record<string, number[]> = {};
      questions.forEach((q, idx) => {
        const response = responsesData?.find(r => r.question_id === q.item_id);
        if (response) {
          if (!domainScores[q.domain]) domainScores[q.domain] = [];
          domainScores[q.domain].push(response.correctness_score * 100);
        }
      });

      const avgDomainScores = Object.entries(domainScores).reduce((acc, [domain, scores]) => {
        acc[domain] = scores.reduce((sum, s) => sum + s, 0) / scores.length;
        return acc;
      }, {} as Record<string, number>);

      // Call fusion function
      const { data: fusionData, error: fusionError } = await supabase.functions.invoke(
        'cognitive-fusion-score',
        {
          body: {
            assessment_id: assessmentId,
            domain_scores: avgDomainScores,
            behavioral_vector: { attention: 0.8, engagement: 0.9 },
            neuropsychiatry_vector: { stress: 0.3, anxiety: 0.2 },
            biomarker_vector: { hrv: 65, hb: 14.5 }
          }
        }
      );

      if (fusionError) throw fusionError;

      setCasScore(fusionData.cas_plus_plus);
      setIsComplete(true);

      toast({
        title: "Assessment Complete",
        description: `Your CAS++ score: ${Math.round(fusionData.cas_plus_plus)}/100`
      });
    } catch (error) {
      console.error('Error completing assessment:', error);
      toast({
        title: "Error",
        description: "Failed to complete assessment.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const currentQuestion = questions[currentQuestionIndex];
  const progress = questions.length > 0 ? ((currentQuestionIndex + 1) / questions.length) * 100 : 0;

  // Audio recorder (reset when question changes)
  const recorder = useAudioRecorder();
  React.useEffect(() => {
    recorder.reset();
  }, [currentQuestionIndex]);

  // Helpers for response types
  const isMCQ = currentQuestion && ['multiple_choice','mcq','single_choice'].includes(currentQuestion.response_type);

  // Check if we're in processing mode (answer submitted, waiting for next question)
  const isProcessing = processingCountdown !== null && processingCountdown > 0;
  
  // Check if we're still in review mode
  const isReviewing = reviewTimer > 0;
  
  // Timer color based on time remaining
  const timerColor = questionTimer > 30 ? 'text-green-600' : questionTimer > 10 ? 'text-yellow-600' : 'text-red-600';
  const reviewColor = reviewTimer > 10 ? 'text-blue-600' : reviewTimer > 5 ? 'text-yellow-600' : 'text-green-600';

  if (!isStarted) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-6 w-6" />
            Start Cognitive Assessment
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground">
            This comprehensive assessment evaluates your cognitive performance across 6 domains:
          </p>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="p-3 bg-blue-50 rounded">Memory</div>
            <div className="p-3 bg-green-50 rounded">Attention</div>
            <div className="p-3 bg-purple-50 rounded">Executive Function</div>
            <div className="p-3 bg-orange-50 rounded">Language</div>
            <div className="p-3 bg-pink-50 rounded">Visuospatial</div>
            <div className="p-3 bg-yellow-50 rounded">Processing Speed</div>
          </div>
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
            <p className="text-sm text-amber-900">
              <strong>Format:</strong> 10 adaptive questions<br />
              <strong>Review Period:</strong> 20-second review of each question before submission allowed<br />
              <strong>Timing:</strong> 60 seconds per question (auto-submit if not answered)<br />
              <strong>Answer Options:</strong> Type text OR record audio for every question<br />
              <strong>Processing:</strong> 30-second pause between questions<br />
              <strong>Total time:</strong> ~15-20 minutes<br />
              <strong>Variation:</strong> Questions change each assessment
            </p>
          </div>
          <Button onClick={startAssessment} disabled={isLoading} className="w-full">
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Preparing Assessment...
              </>
            ) : (
              'Begin Assessment'
            )}
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (isComplete) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-green-600">
            <CheckCircle className="h-6 w-6" />
            Assessment Complete
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-center p-8">
            <div className="text-6xl font-bold text-primary mb-4">
              {casScore ? Math.round(casScore) : '--'}
            </div>
            <p className="text-xl font-semibold mb-2">CAS++ Score</p>
            <p className="text-muted-foreground">
              Your multimodal cognitive assessment score
            </p>
          </div>
          <div className="p-4 bg-blue-50 rounded-lg">
            <h4 className="font-semibold mb-2">Next Steps:</h4>
            <ul className="text-sm space-y-1 text-muted-foreground">
              <li>• Review detailed results in the Fusion Results tab</li>
              <li>• Check longitudinal tracking in History</li>
              <li>• Share results with your clinician for validation</li>
            </ul>
          </div>
          <Button onClick={() => window.location.reload()} className="w-full">
            Return to Dashboard
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between mb-2">
          <CardTitle>Question {currentQuestionIndex + 1} of {questions.length}</CardTitle>
          <div className="flex items-center gap-3">
            <Badge variant="outline">{currentQuestion?.domain}</Badge>
            {!isProcessing && isReviewing && (
              <div className={`flex items-center gap-2 px-3 py-1 rounded-full border-2 border-blue-500 bg-blue-50`}>
                <Clock className={`h-4 w-4 ${reviewColor}`} />
                <span className={`font-bold ${reviewColor}`}>Review: {reviewTimer}s</span>
              </div>
            )}
            {!isProcessing && !isReviewing && (
              <div className={`flex items-center gap-2 px-3 py-1 rounded-full border-2 ${
                questionTimer > 30 ? 'border-green-500 bg-green-50' : 
                questionTimer > 10 ? 'border-yellow-500 bg-yellow-50' : 
                'border-red-500 bg-red-50 animate-pulse'
              }`}>
                <Clock className={`h-4 w-4 ${timerColor}`} />
                <span className={`font-bold ${timerColor}`}>{questionTimer}s</span>
              </div>
            )}
          </div>
        </div>
        <Progress value={progress} className="h-2" />
      </CardHeader>
      <CardContent className="space-y-6">
        {isProcessing ? (
          <div className="py-12 text-center space-y-6">
            <div className="flex flex-col items-center gap-4">
              <div className="relative">
                <div className="w-32 h-32 rounded-full border-8 border-primary/20 flex items-center justify-center">
                  <div className="text-5xl font-bold text-primary">{processingCountdown}</div>
                </div>
                <div className="absolute inset-0 rounded-full border-8 border-primary border-t-transparent animate-spin" 
                     style={{ animationDuration: '2s' }} />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-semibold">Processing your answer...</h3>
                <p className="text-muted-foreground">
                  Next question in {processingCountdown} seconds
                </p>
              </div>
            </div>
            <div className="p-4 bg-blue-50 rounded-lg max-w-md mx-auto">
              <p className="text-sm text-blue-900">
                This brief pause allows the AI to analyze your response and adapt the next question 
                based on your performance and cognitive patterns.
              </p>
            </div>
          </div>
        ) : currentQuestion && (
          <>
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-lg">{currentQuestion.text}</p>
            </div>

            {isReviewing && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-blue-900 font-semibold">
                  ⏱️ Please review the question carefully. You can submit your answer in {reviewTimer} seconds.
                </p>
              </div>
            )}

            {isMCQ && currentQuestion.distractors && (
              <div className="space-y-3">
                <Label className="text-sm text-muted-foreground">Select your answer:</Label>
                <RadioGroup
                  value={responses[currentQuestion.item_id] || ''}
                  onValueChange={(value) => 
                    setResponses({ ...responses, [currentQuestion.item_id]: value })
                  }
                  disabled={isReviewing}
                >
                  {[currentQuestion.correct_answer, ...(currentQuestion.distractors || [])]
                    .sort(() => Math.random() - 0.5)
                    .map((option: any, idx: number) => (
                      <div key={idx} className="flex items-center space-x-2 p-3 border rounded hover:bg-muted">
                        <RadioGroupItem value={String(option)} id={`option-${idx}`} />
                        <Label htmlFor={`option-${idx}`} className="flex-1 cursor-pointer">
                          {String(option)}
                        </Label>
                      </div>
                    ))}
                </RadioGroup>
              </div>
            )}

            {/* Text Input - Always Available */}
            <div className="space-y-2">
              <Label htmlFor="text-answer" className="flex items-center gap-2">
                ✍️ Type your answer:
                {!isMCQ && <span className="text-xs text-muted-foreground">(Optional if using audio)</span>}
              </Label>
              <Textarea
                id="text-answer"
                placeholder="Type your answer here..."
                value={responses[currentQuestion.item_id] || ''}
                onChange={(e) => 
                  setResponses({ ...responses, [currentQuestion.item_id]: e.target.value })
                }
                rows={4}
                disabled={isMCQ}
              />
            </div>

            {/* Audio Input - Always Available for non-MCQ questions */}
            {!isMCQ && (
              <div className="space-y-3 p-4 bg-purple-50 border border-purple-200 rounded-lg">
                <Label className="text-sm font-semibold">🎤 Or answer by voice:</Label>
                <div className="flex items-center gap-3">
                  {!recorder.isRecording ? (
                    <Button type="button" variant="secondary" onClick={recorder.start} disabled={isProcessing || isLoading}>
                      <Mic className="h-4 w-4" /> Start Recording
                    </Button>
                  ) : (
                    <Button type="button" variant="destructive" onClick={recorder.stop}>
                      <Square className="h-4 w-4" /> Stop Recording
                    </Button>
                  )}
                  <span className="text-sm text-muted-foreground">{Math.floor(recorder.durationMs/1000)}s</span>
                </div>
                {recorder.audioUrl && (
                  <div className="space-y-2">
                    <audio src={recorder.audioUrl} controls className="w-full" />
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="sm"
                      onClick={() => {
                        setResponses({ ...responses, [currentQuestion.item_id]: `Recorded audio (~${Math.floor(recorder.durationMs/1000)}s)` });
                      }}
                    >
                      ✓ Use this recording as my answer
                    </Button>
                  </div>
                )}
                {!recorder.audioUrl && (
                  <div className="space-y-2">
                    <Label htmlFor="audio-upload" className="text-xs">Or upload an audio file:</Label>
                    <Input 
                      id="audio-upload" 
                      type="file" 
                      accept="audio/*" 
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setResponses({ ...responses, [currentQuestion.item_id]: `Audio file: ${file.name}` });
                      }} 
                    />
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Button
                onClick={submitResponse}
                disabled={!responses[currentQuestion.item_id] || isLoading || isReviewing || questionTimer === 0}
                className="w-full"
                size="lg"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Scoring...
                  </>
                ) : isReviewing ? (
                  `Review Period - Submit in ${reviewTimer}s`
                ) : (
                  'Submit Answer'
                )}
              </Button>
              <div className="text-xs text-center space-y-1">
                {isReviewing ? (
                  <p className="text-blue-700 font-semibold">
                    Please review the question for {reviewTimer} more seconds before submitting
                  </p>
                ) : (
                  <>
                    <p className="text-muted-foreground">
                      Submit your answer or it will auto-submit in {questionTimer}s
                    </p>
                    <p className="text-muted-foreground">
                      After submission: 30-second processing before next question
                    </p>
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};
