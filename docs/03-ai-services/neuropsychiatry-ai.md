# Neuropsychiatry AI

## Overview

The Forecura Neuropsychiatry AI module provides comprehensive mental health assessment capabilities including mood tracking, cognitive screening, facial emotion recognition, and suicide risk assessment. It integrates with VitalFusion for physiological correlates.

---

## Capabilities

### Assessment Types
| Assessment | Method | Purpose |
|------------|--------|---------|
| Mood Journal | Self-report + NLP | Daily mood tracking |
| Emotion Recognition | Facial analysis | Real-time affect detection |
| PHQ-9 / GAD-7 | Validated questionnaires | Depression/anxiety screening |
| Cognitive Screening | Standardized tests | Cognitive impairment detection |
| Suicide Risk | Multi-modal analysis | Risk stratification |

### Physiological Integration
- HRV patterns for stress/anxiety detection
- rPPG-derived autonomic markers
- Sleep quality correlation
- Activity level assessment

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                    DATA COLLECTION LAYER                             │
├─────────────────────────────────────────────────────────────────────┤
│  Mood Journal │ Facial Video │ Questionnaires │ VitalFusion │ Speech│
└───────┬───────┴───────┬───────┴───────┬────────┴───────┬─────┴───┬──┘
        │               │               │                │         │
        └───────────────┴───────────────┼────────────────┴─────────┘
                                        │
                                        ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    ANALYSIS ENGINE                                   │
├─────────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                  │
│  │  Sentiment  │  │   Emotion   │  │   Risk      │                  │
│  │  Analysis   │  │ Recognition │  │ Stratification│                │
│  └─────────────┘  └─────────────┘  └─────────────┘                  │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Implementation

### Mood Journal

```typescript
// src/components/ai-neuropsych/MoodJournal.tsx
const MoodJournal = () => {
  const { user } = useAuth();
  const [mood, setMood] = useState<number>(5);
  const [note, setNote] = useState('');
  const [emotions, setEmotions] = useState<string[]>([]);
  
  const submitEntry = async () => {
    // Analyze sentiment
    const sentiment = await aiNeuropsychService.analyzeSentiment(note);
    
    // Save entry
    await supabase.from('mood_journal_entries').insert({
      user_id: user.id,
      mood_score: mood,
      note,
      selected_emotions: emotions,
      sentiment_analysis: sentiment,
      recorded_at: new Date().toISOString()
    });
    
    toast.success('Mood entry saved');
    setNote('');
  };
  
  return (
    <div className="space-y-6">
      {/* Mood Slider */}
      <div className="space-y-2">
        <Label>How are you feeling? (1-10)</Label>
        <MoodSlider value={mood} onChange={setMood} />
        <MoodEmojiIndicator value={mood} />
      </div>
      
      {/* Emotion Tags */}
      <div className="space-y-2">
        <Label>Select emotions you're experiencing</Label>
        <EmotionTagSelector
          selected={emotions}
          onChange={setEmotions}
          options={EMOTION_OPTIONS}
        />
      </div>
      
      {/* Free-form Note */}
      <div className="space-y-2">
        <Label>What's on your mind?</Label>
        <Textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Write about your thoughts, feelings, or experiences..."
          rows={4}
        />
      </div>
      
      <Button onClick={submitEntry}>Save Entry</Button>
    </div>
  );
};
```

### Emotion Recognition

```typescript
// src/components/ai-neuropsych/EmotionRecognition.tsx
const EmotionRecognition = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [emotions, setEmotions] = useState<EmotionResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  useEffect(() => {
    if (!isAnalyzing) return;
    
    const analyzeFrame = async () => {
      if (!videoRef.current) return;
      
      const frame = captureFrame(videoRef.current);
      const result = await aiNeuropsychService.recognizeEmotions(frame);
      setEmotions(result);
    };
    
    const interval = setInterval(analyzeFrame, 1000);
    return () => clearInterval(interval);
  }, [isAnalyzing]);
  
  return (
    <div className="space-y-6">
      <div className="relative">
        <video ref={videoRef} autoPlay muted className="rounded-lg" />
        {emotions && (
          <EmotionOverlay emotions={emotions} />
        )}
      </div>
      
      <Button
        onClick={() => setIsAnalyzing(!isAnalyzing)}
        variant={isAnalyzing ? 'destructive' : 'default'}
      >
        {isAnalyzing ? 'Stop Analysis' : 'Start Analysis'}
      </Button>
      
      {emotions && (
        <EmotionBreakdown emotions={emotions} />
      )}
    </div>
  );
};

const EmotionBreakdown = ({ emotions }: { emotions: EmotionResult }) => (
  <Card>
    <CardHeader>
      <CardTitle>Detected Emotions</CardTitle>
    </CardHeader>
    <CardContent>
      <div className="space-y-3">
        {Object.entries(emotions.scores).map(([emotion, score]) => (
          <div key={emotion} className="flex items-center gap-4">
            <span className="w-24">{emotion}</span>
            <Progress value={score * 100} className="flex-1" />
            <span className="w-12 text-right">{(score * 100).toFixed(0)}%</span>
          </div>
        ))}
      </div>
    </CardContent>
  </Card>
);
```

### Suicide Risk Assessment

```typescript
// src/components/ai-neuropsych/SuicideRiskAssessment.tsx
// CRITICAL: This component requires careful clinical validation

const SuicideRiskAssessment = () => {
  const [riskLevel, setRiskLevel] = useState<RiskLevel | null>(null);
  const [showResources, setShowResources] = useState(false);
  
  const performAssessment = async (responses: AssessmentResponses) => {
    // Multi-modal risk analysis
    const result = await supabase.functions.invoke('suicide-risk-assessment', {
      body: { responses }
    });
    
    setRiskLevel(result.data.riskLevel);
    
    // Critical: Immediate action for high risk
    if (result.data.riskLevel === 'high') {
      setShowResources(true);
      // Alert configured contacts
      await notifyEmergencyContacts(result.data);
    }
  };
  
  return (
    <div className="space-y-6">
      {riskLevel === 'high' && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Important Resources</AlertTitle>
          <AlertDescription>
            If you're in crisis, please reach out for help immediately.
            <CrisisResources />
          </AlertDescription>
        </Alert>
      )}
      
      <RiskAssessmentQuestionnaire onComplete={performAssessment} />
      
      {showResources && <CrisisResourcesModal />}
    </div>
  );
};
```

---

## VitalFusion Integration

### Physiological Correlates

```typescript
// src/services/neuropsychPhysiologicalCorrelates.ts
export const getPhysiologicalCorrelates = async (
  userId: string
): Promise<PhysiologicalCorrelates> => {
  // Get latest VitalFusion data
  const { cognitiveData } = useVitalFusionCognitiveData(userId);
  
  if (!cognitiveData) return null;
  
  return {
    // HRV markers for stress/anxiety
    hrvMetrics: {
      rmssd: cognitiveData.vitals.hrv,
      stressIndex: calculateStressIndex(cognitiveData.vitals.hrv),
      parasympatheticTone: assessParasympatheticTone(cognitiveData.vitals.hrv)
    },
    
    // Cognitive markers
    cognitiveState: {
      attention: cognitiveData.cognitive.attention,
      fatigue: cognitiveData.cognitive.fatigue,
      alertness: cognitiveData.cognitive.alertness
    },
    
    // Autonomic indicators
    autonomicBalance: {
      heartRate: cognitiveData.vitals.heartRate,
      bloodPressure: cognitiveData.vitals.bloodPressure,
      sympatheticIndex: calculateSympatheticIndex(cognitiveData)
    },
    
    // Composite mental wellness score
    mentalWellnessScore: calculateMentalWellnessScore(cognitiveData)
  };
};
```

---

## Edge Functions

### neuro-diagnosis-engine

Main neuropsychiatry analysis engine.

### sentiment-emotion-analysis

Sentiment and emotion analysis.

```typescript
// supabase/functions/sentiment-emotion-analysis/index.ts
serve(async (req) => {
  const { text, imageFrame, context } = await req.json();
  
  const results: AnalysisResult = {};
  
  // Text sentiment analysis
  if (text) {
    results.sentiment = await analyzeSentiment(text);
    results.keywords = extractKeyPhrases(text);
    results.topics = identifyMentalHealthTopics(text);
  }
  
  // Facial emotion recognition
  if (imageFrame) {
    results.emotions = await recognizeEmotions(imageFrame);
    results.facialMarkers = extractFacialMarkers(imageFrame);
  }
  
  // Combined analysis
  results.overallMood = synthesizeMood(results);
  results.riskIndicators = identifyRiskIndicators(results);
  
  return new Response(JSON.stringify(results));
});
```

### suicide-risk-assessment

Critical risk assessment function.

```typescript
// supabase/functions/suicide-risk-assessment/index.ts
serve(async (req) => {
  const { responses, userId } = await req.json();
  
  // Multi-factor risk analysis
  const questionnaireScore = scoreQuestionnaire(responses);
  const linguisticMarkers = analyzeLinguisticRisk(responses.freeText);
  const behavioralPatterns = await getBehavioralPatterns(userId);
  
  // Risk stratification
  const riskLevel = stratifyRisk({
    questionnaireScore,
    linguisticMarkers,
    behavioralPatterns
  });
  
  // Log for clinical review (HIPAA compliant)
  await logRiskAssessment(userId, riskLevel);
  
  // Trigger alerts for high risk
  if (riskLevel === 'high') {
    await triggerCrisisProtocol(userId);
  }
  
  return new Response(JSON.stringify({
    riskLevel,
    factors: getRiskFactors(riskLevel),
    recommendations: getRecommendations(riskLevel),
    resources: getCrisisResources()
  }));
});
```

---

## Database Schema

```sql
-- Mood journal entries
CREATE TABLE public.mood_journal_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  mood_score INTEGER CHECK (mood_score >= 1 AND mood_score <= 10),
  note TEXT,
  selected_emotions TEXT[],
  sentiment_analysis JSONB,
  physiological_context JSONB,
  recorded_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Emotion recognition sessions
CREATE TABLE public.emotion_recognition_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  session_duration INTEGER, -- seconds
  emotion_timeline JSONB, -- [{timestamp, emotions}]
  aggregate_emotions JSONB,
  physiological_correlates JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Mental health assessments
CREATE TABLE public.mental_health_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  assessment_type TEXT, -- 'PHQ-9', 'GAD-7', 'custom'
  responses JSONB,
  scores JSONB,
  risk_level TEXT,
  clinician_reviewed BOOLEAN DEFAULT false,
  clinician_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

---

## Crisis Resources Component

```typescript
// src/components/ai-neuropsych/CrisisResources.tsx
const CrisisResources = () => {
  const { settings } = useRegionalSettings();
  
  const resources = CRISIS_RESOURCES[settings.region] || CRISIS_RESOURCES['default'];
  
  return (
    <Card className="border-destructive">
      <CardHeader>
        <CardTitle>Crisis Support</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {resources.map((resource) => (
          <div key={resource.name} className="flex items-center gap-4">
            <Phone className="h-5 w-5 text-destructive" />
            <div>
              <p className="font-medium">{resource.name}</p>
              <a href={`tel:${resource.phone}`} className="text-primary">
                {resource.phone}
              </a>
            </div>
          </div>
        ))}
        
        <Separator />
        
        <p className="text-sm text-muted-foreground">
          If you or someone you know is in immediate danger, please call 
          emergency services (999) immediately.
        </p>
      </CardContent>
    </Card>
  );
};

const CRISIS_RESOURCES = {
  'MY': [
    { name: 'Befrienders KL', phone: '03-7956 8145' },
    { name: 'Mental Health Psychosocial Support', phone: '03-2935 9935' }
  ],
  'US': [
    { name: 'National Suicide Prevention Lifeline', phone: '988' },
    { name: 'Crisis Text Line', phone: 'Text HOME to 741741' }
  ]
};
```

---

## Routes

| Route | Component | Description |
|-------|-----------|-------------|
| `/ai/neuro-psychiatry` | NeuropsychiatryPage | Main dashboard |
| `/ai/neuro-psychiatry/mood` | MoodJournalPage | Mood tracking |
| `/ai/neuro-psychiatry/chat` | TherapyChatPage | Virtual therapy |

---

## Components

| Component | Path | Purpose |
|-----------|------|---------|
| `MoodJournal` | `src/components/ai-neuropsych/MoodJournal.tsx` | Mood entry |
| `EmotionRecognition` | `src/components/ai-neuropsych/EmotionRecognition.tsx` | Facial analysis |
| `CrisisResources` | `src/components/ai-neuropsych/CrisisResources.tsx` | Emergency contacts |
| `MoodTrendChart` | `src/components/ai-neuropsych/MoodTrendChart.tsx` | Historical trends |

---

## Related Documentation

- [VitalFusion AI](./vitalfusion-ai.md)
- [Cognitive Assessment](./cognitive-assessment.md)
- [Wellbeing Score](./wellbeing-score.md)
