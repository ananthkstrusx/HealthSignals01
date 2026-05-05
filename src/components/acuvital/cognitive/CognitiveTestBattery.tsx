import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Brain, Mic, MicOff, Type, Loader2, CheckCircle2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useIsMobile } from '@/hooks/use-mobile';

interface CognitiveTest {
  id: string;
  type: 'memory' | 'attention' | 'language' | 'executive';
  title: string;
  prompt: string;
  expectedKeywords: string[];
  timeLimit?: number;
}

const TEST_TYPES: Array<{ type: CognitiveTest['type']; title: string }> = [
  { type: 'memory', title: 'Word List Recall' },
  { type: 'attention', title: 'Number Sequence' },
  { type: 'language', title: 'Verbal Fluency' },
  { type: 'executive', title: 'Problem Solving' }
];

export const CognitiveTestBattery: React.FC = () => {
  const [currentTestIndex, setCurrentTestIndex] = useState(0);
  const [inputMode, setInputMode] = useState<'text' | 'speech'>('text');
  const [isRecording, setIsRecording] = useState(false);
  const [userResponse, setUserResponse] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [testResults, setTestResults] = useState<any[]>([]);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [cognitiveTests, setCognitiveTests] = useState<CognitiveTest[]>([]);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
  const [questionGenRetries, setQuestionGenRetries] = useState(0);
  const MAX_RETRIES = 1; // Reduced for faster fallback
  const { toast } = useToast();
  const isMobile = useIsMobile();

  useEffect(() => {
    // Use default questions immediately, try AI generation in background
    loadDefaultQuestions();
    generateQuestionsInBackground();
  }, []);

  const loadDefaultQuestions = () => {
    setCognitiveTests([
      {
        id: 'memory-1',
        type: 'memory',
        title: 'Word List Recall',
        prompt: "I'm going to read you 5 words. Please try to remember them, as I will ask you to recall them later: Cloud, Streetlight, Elephant, Sofa, River.",
        expectedKeywords: ['cloud', 'streetlight', 'elephant', 'sofa', 'river'],
        timeLimit: 60
      },
      {
        id: 'attention-1',
        type: 'attention',
        title: 'Number Sequence',
        prompt: 'Please repeat the following numbers in reverse order: 7, 3, 9, 1, 5',
        expectedKeywords: ['5', '1', '9', '3', '7'],
        timeLimit: 30
      },
      {
        id: 'language-1',
        type: 'language',
        title: 'Verbal Fluency',
        prompt: 'Name as many animals as you can in 60 seconds.',
        expectedKeywords: [],
        timeLimit: 60
      },
      {
        id: 'executive-1',
        type: 'executive',
        title: 'Problem Solving',
        prompt: 'You have 3 containers: 8L, 5L, and 3L. How would you measure exactly 4 liters of water? Explain your strategy.',
        expectedKeywords: ['fill', 'pour', 'transfer', 'container'],
        timeLimit: 120
      }
    ]);
  };

  const generateQuestionsInBackground = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('cognitive-generate-questions', {
        body: {
          patientAge: 45,
          patientContext: {},
          numQuestions: 4
        }
      });

      if (!error && data?.questions && Array.isArray(data.questions)) {
        setCognitiveTests(data.questions);
      }
    } catch (error) {
      // Silently fail - we already have default questions
      console.log('AI question generation unavailable, using defaults');
    }
  };

  const currentTest = cognitiveTests[currentTestIndex];
  const progress = cognitiveTests.length > 0 ? ((currentTestIndex + 1) / cognitiveTests.length) * 100 : 0;

  const startTest = () => {
    setStartTime(Date.now());
    setUserResponse('');
  };

  const handleSpeechInput = async () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      toast({
        title: "Speech Not Supported",
        description: "Your browser doesn't support speech recognition. Please use text mode.",
        variant: "destructive"
      });
      return;
    }

    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    const recognition = new SpeechRecognition();
    
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      setIsRecording(true);
      toast({
        title: "Recording Started",
        description: "Speak your response clearly"
      });
    };

    recognition.onresult = (event: any) => {
      const transcript = Array.from(event.results)
        .map((result: any) => result[0].transcript)
        .join('');
      setUserResponse(transcript);
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      setIsRecording(false);
      toast({
        title: "Recording Error",
        description: "Please try again or switch to text mode",
        variant: "destructive"
      });
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    if (isRecording) {
      recognition.stop();
    } else {
      recognition.start();
      startTest();
    }
  };

  const submitResponse = async () => {
    if (!userResponse.trim()) {
      toast({
        title: "No Response",
        description: "Please provide a response before submitting",
        variant: "destructive"
      });
      return;
    }

    const responseLatencyMs = startTime ? Date.now() - startTime : 0;
    setIsProcessing(true);

    try {
      const { data, error } = await supabase.functions.invoke('cognitive-assessment-scoring', {
        body: {
          testType: currentTest.type,
          prompt: currentTest.prompt,
          userResponse: userResponse.trim(),
          expectedKeywords: currentTest.expectedKeywords,
          responseLatencyMs,
          userAge: 45 // Could be retrieved from user profile
        }
      });

      if (error) throw error;

      console.log('Cognitive assessment result:', data);

      setTestResults([...testResults, {
        testId: currentTest.id,
        testType: currentTest.type,
        userResponse: userResponse.trim(),
        ...data
      }]);

      toast({
        title: "Response Analyzed",
        description: `${currentTest.title} completed successfully`
      });

      // Move to next test or finish
      if (currentTestIndex < cognitiveTests.length - 1) {
        setCurrentTestIndex(currentTestIndex + 1);
        setUserResponse('');
        setStartTime(null);
      } else {
        // All tests complete
        calculateCompositeScore();
      }

    } catch (error) {
      console.error('Error submitting response:', error);
      toast({
        title: "Submission Error",
        description: "Failed to analyze response. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const calculateCompositeScore = async () => {
    const weights = {
      memory: 0.30,
      attention: 0.25,
      language: 0.25,
      executive: 0.20
    };

    let compositeScore = 0;
    const typeScores: Record<string, number[]> = {
      memory: [],
      attention: [],
      language: [],
      executive: []
    };

    testResults.forEach(result => {
      if (result.scoring?.normalizedScore) {
        typeScores[result.testType].push(result.scoring.normalizedScore);
      }
    });

    const indices = {
      memory: 0,
      attention: 0,
      language: 0,
      executive: 0
    };

    Object.entries(typeScores).forEach(([type, scores]) => {
      if (scores.length > 0) {
        const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;
        compositeScore += avgScore * weights[type as keyof typeof weights];
        indices[type as keyof typeof indices] = Math.round(avgScore);
      }
    });

    const sessionId = crypto.randomUUID();

    try {
      // Save individual test results to database
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error('No authenticated user');

      for (const result of testResults) {
        await supabase.from('cognitive_assessment_results').insert({
          user_id: user.user.id,
          test_type: result.testType,
          prompt: cognitiveTests.find(t => t.type === result.testType)?.prompt || '',
          user_response: result.userResponse || '',
          raw_score: result.scoring?.rawScore || 0,
          normalized_score: result.scoring?.normalizedScore || 0,
          strengths: result.scoring?.strengths || [],
          concerns: result.scoring?.concerns || [],
          clinical_interpretation: result.scoring?.clinicalInterpretation || '',
          recommendations: result.scoring?.recommendations || [],
          metrics: result.metrics || {},
          response_latency_ms: result.metrics?.responseLatencyMs || 0
        });
      }

      // Save composite score
      await supabase.from('cognitive_composite_scores').insert({
        user_id: user.user.id,
        memory_index: indices.memory,
        attention_index: indices.attention,
        language_index: indices.language,
        executive_index: indices.executive,
        composite_index: Math.round(compositeScore),
        test_session_id: sessionId
      });

      console.log('Cognitive assessment saved to database');
    } catch (error) {
      console.error('Error saving assessment to database:', error);
      toast({
        title: "Save Warning",
        description: "Assessment completed but may not have been saved to history",
        variant: "destructive"
      });
    }

    // Dispatch event with complete results
    window.dispatchEvent(new CustomEvent('cognitive-assessment-complete', {
      detail: {
        compositeScore: Math.round(compositeScore),
        testResults,
        timestamp: new Date().toISOString()
      }
    }));

    toast({
      title: "Assessment Complete!",
      description: `Your Cognitive Composite Index: ${Math.round(compositeScore)}/100`
    });
  };

  if (currentTestIndex >= cognitiveTests.length && testResults.length > 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-green-500" />
            Assessment Complete
          </CardTitle>
          <CardDescription>
            All cognitive tests have been completed
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {testResults.map((result, idx) => (
              <div key={idx} className="p-4 border rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold">{cognitiveTests[idx]?.title || result.testType}</h4>
                  <Badge variant={result.scoring.normalizedScore >= 70 ? "default" : "secondary"}>
                    {result.scoring.normalizedScore}/100
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {result.scoring.clinicalInterpretation}
                </p>
              </div>
            ))}
            <Button onClick={() => {
              setCurrentTestIndex(0);
              setTestResults([]);
              setUserResponse('');
              loadDefaultQuestions();
              generateQuestionsInBackground();
            }} className="w-full">
              Start New Assessment
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!currentTest) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <p className="text-sm text-muted-foreground">No test available</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
          <Brain className="h-4 w-4 sm:h-5 sm:w-5" />
          {currentTest.title}
        </CardTitle>
        <CardDescription className="text-xs sm:text-sm">
          Test {currentTestIndex + 1} of {cognitiveTests.length} • {currentTest.type.toUpperCase()}
        </CardDescription>
        <Progress value={progress} className="mt-2" />
      </CardHeader>
      <CardContent className="space-y-3 sm:space-y-4">
        {/* Test Prompt */}
        <div className="p-3 sm:p-4 bg-muted rounded-lg">
          <p className="text-xs sm:text-sm font-medium leading-relaxed">{currentTest.prompt}</p>
          {currentTest.timeLimit && (
            <p className="text-xs text-muted-foreground mt-2">
              ⏱️ Time limit: {currentTest.timeLimit} seconds
            </p>
          )}
        </div>

        {/* Input Mode Selection */}
        <div className="flex gap-2">
          <Button
            variant={inputMode === 'text' ? 'default' : 'outline'}
            size={isMobile ? 'sm' : 'default'}
            onClick={() => setInputMode('text')}
            disabled={isProcessing}
            className="flex-1 sm:flex-none"
          >
            <Type className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
            <span className="text-xs sm:text-sm">Text</span>
          </Button>
          <Button
            variant={inputMode === 'speech' ? 'default' : 'outline'}
            size={isMobile ? 'sm' : 'default'}
            onClick={() => setInputMode('speech')}
            disabled={isProcessing}
            className="flex-1 sm:flex-none"
          >
            {isRecording ? <MicOff className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" /> : <Mic className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />}
            <span className="text-xs sm:text-sm">Speech</span>
          </Button>
        </div>

        {/* Response Input */}
        {inputMode === 'text' ? (
          <Textarea
            placeholder="Type your response here..."
            value={userResponse}
            onChange={(e) => {
              setUserResponse(e.target.value);
              if (!startTime) startTest();
            }}
            rows={isMobile ? 4 : 6}
            disabled={isProcessing}
            className="text-sm sm:text-base resize-none touch-manipulation"
          />
        ) : (
          <div className="space-y-2">
            <Button
              onClick={handleSpeechInput}
              variant={isRecording ? "destructive" : "default"}
              className="w-full touch-manipulation"
              size={isMobile ? 'default' : 'lg'}
              disabled={isProcessing}
            >
              {isRecording ? (
                <>
                  <MicOff className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
                  <span className="text-sm sm:text-base">Stop Recording</span>
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
                  <span className="text-sm sm:text-base">Start Recording</span>
                </>
              )}
            </Button>
            {userResponse && (
              <div className="p-3 bg-muted rounded text-xs sm:text-sm">
                <p className="font-medium mb-1">Transcribed:</p>
                <p className="leading-relaxed">{userResponse}</p>
              </div>
            )}
          </div>
        )}

        {/* Submit Button */}
        <Button
          onClick={submitResponse}
          disabled={!userResponse.trim() || isProcessing}
          className="w-full touch-manipulation"
          size={isMobile ? 'default' : 'lg'}
        >
          {isProcessing ? (
            <>
              <Loader2 className="h-4 w-4 sm:h-5 sm:w-5 mr-2 animate-spin" />
              <span className="text-sm sm:text-base">Analyzing...</span>
            </>
          ) : (
            <span className="text-sm sm:text-base">Submit Response</span>
          )}
        </Button>

        {/* Word Count */}
        {userResponse && (
          <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground">
            <span>Words: {userResponse.split(/\s+/).filter(w => w).length}</span>
            {startTime && (
              <span>Time: {Math.round((Date.now() - startTime) / 1000)}s</span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
