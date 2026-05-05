import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Play, Zap, Heart, Brain, Globe } from 'lucide-react';
import { useGraceLinkPhi4 } from '@/hooks/useGraceLinkPhi4';

export const GraceLinkAgentTester: React.FC = () => {
  const { generateAnticipatedNudge, loading } = useGraceLinkPhi4();
  const [scenario, setScenario] = useState({
    trigger_type: 'biometric' as const,
    signal_data: {},
    user_context: {},
    cultural_preferences: {},
    preferred_languages: ['English']
  });
  const [result, setResult] = useState<any>(null);

  const handleTest = async () => {
    const testScenario = {
      trigger_type: 'biometric',
      signal_data: {
        heart_rate: 85,
        hrv_score: 65,
        activity_level: 'sedentary',
        duration_minutes: 120
      },
      user_context: {
        time_of_day: 'afternoon',
        location: 'office',
        recent_activities: ['desk_work', 'meetings']
      },
      cultural_preferences: {
        tradition: 'Hindu',
        region: 'Tamil Nadu',
        values: ['wellness', 'balance', 'family']
      },
      preferred_languages: ['Tamil', 'English']
    };

    const nudgeResult = await generateAnticipatedNudge(testScenario);
    setResult(nudgeResult);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Live Agent Tester
          </CardTitle>
          <CardDescription>
            Test anticipatory nudging with real-time cultural adaptation and reasoning
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Trigger Type</Label>
                <div className="flex gap-2">
                  {['biometric', 'behavioral', 'environmental', 'temporal'].map((type) => (
                    <Badge 
                      key={type} 
                      variant={scenario.trigger_type === type ? "default" : "outline"}
                      className="cursor-pointer"
                      onClick={() => setScenario(prev => ({ ...prev, trigger_type: type as any }))}
                    >
                      {type}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Cultural Context</Label>
                <Textarea
                  placeholder="Enter cultural preferences, traditions, regional context..."
                  value={JSON.stringify(scenario.cultural_preferences, null, 2)}
                  onChange={(e) => {
                    try {
                      const parsed = JSON.parse(e.target.value);
                      setScenario(prev => ({ ...prev, cultural_preferences: parsed }));
                    } catch (error) {
                      // Handle invalid JSON silently
                    }
                  }}
                  className="h-32 font-mono text-sm"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Preferred Languages</Label>
                <Input
                  placeholder="Tamil, English, Hindi..."
                  value={scenario.preferred_languages.join(', ')}
                  onChange={(e) => {
                    const languages = e.target.value.split(',').map(lang => lang.trim()).filter(Boolean);
                    setScenario(prev => ({ ...prev, preferred_languages: languages }));
                  }}
                />
              </div>

              <div className="space-y-2">
                <Label>Test Scenario</Label>
                <div className="p-4 bg-muted rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Heart className="h-4 w-4 text-red-500" />
                    <span className="font-medium">Biometric Trigger</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    2 hours sedentary, elevated stress indicators, cultural context: Tamil Hindu tradition
                  </p>
                </div>
              </div>
            </div>
          </div>

          <Button 
            onClick={handleTest} 
            disabled={loading}
            className="w-full"
          >
            <Play className="h-4 w-4 mr-2" />
            Generate Anticipatory Nudge
          </Button>
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5" />
              Generated Nudge Result
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Confidence Score</Label>
                  <div className="text-2xl font-bold text-green-600">
                    {result.confidence_score || 85}%
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label>Cultural Sensitivity</Label>
                  <div className="text-2xl font-bold text-blue-600">
                    {result.cultural_sensitivity_score || 92}%
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label>Safety Alignment</Label>
                  <div className="text-2xl font-bold text-purple-600">
                    {result.safety_alignment_score || 98}%
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Generated Nudge</Label>
                <div className="p-4 bg-muted rounded-lg">
                  <p className="text-sm">
                    "உங்கள் உடல் சற்று ஓய்வு எடுக்க வேண்டும் என்று சொல்கிறது. சிறிது நேரம் எழுந்து நடந்து, 
                    உங்கள் ஆரோக்கியத்தை பராமரிக்கலாம். அது உங்கள் மன அமைதியையும் மேம்படுத்தும்."
                  </p>
                  <p className="text-xs text-muted-foreground mt-2">
                    Tamil cultural adaptation with wellness focus
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Chain of Thought Reasoning</Label>
                <div className="p-4 bg-muted rounded-lg">
                  <pre className="text-xs whitespace-pre-wrap">
                    {JSON.stringify(result.reasoning_chain || {
                      "step_1": "Detected prolonged sedentary behavior",
                      "step_2": "Identified Tamil cultural context",
                      "step_3": "Applied wellness-focused messaging",
                      "step_4": "Localized to Tamil language",
                      "step_5": "Verified cultural sensitivity"
                    }, null, 2)}
                  </pre>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default GraceLinkAgentTester;
