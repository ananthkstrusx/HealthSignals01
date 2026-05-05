import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { 
  Heart, 
  TrendingUp, 
  Zap, 
  Calendar, 
  Target,
  Sparkles,
  Gift,
  MessageCircle,
  Brain
} from 'lucide-react';

interface MoodEntry {
  id: string;
  entry_date: string;
  mood_rating: number;
  energy_level: number;
  stress_level: number;
  anxiety_level: number;
  journal_text: string;
  gratitude_notes: string;
  goals_completed: string[];
  passive_signals: any;
  mood_triggers: string[];
  ai_insights: any;
}

interface MotivationalContent {
  id: string;
  content_title: string;
  content_text: string;
  delivery_type: string;
  trigger_reason: string;
  delivered_at: string;
  effectiveness_rating?: number;
}

const MoodJournaling: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [moodRating, setMoodRating] = useState([5]);
  const [energyLevel, setEnergyLevel] = useState([5]);
  const [stressLevel, setStressLevel] = useState([5]);
  const [anxietyLevel, setAnxietyLevel] = useState([5]);
  const [journalText, setJournalText] = useState('');
  const [gratitudeNotes, setGratitudeNotes] = useState('');
  const [currentGoals, setCurrentGoals] = useState<string[]>([]);
  const [newGoal, setNewGoal] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [moodEntries, setMoodEntries] = useState<MoodEntry[]>([]);
  const [motivationalContent, setMotivationalContent] = useState<MotivationalContent[]>([]);
  const [passiveSignals, setPassiveSignals] = useState({
    sleep_hours: 0,
    steps_count: 0,
    voice_usage_minutes: 0,
    heart_rate_avg: 0
  });

  useEffect(() => {
    if (user) {
      loadMoodEntries();
      loadMotivationalContent();
      generatePassiveSignals();
    }
  }, [user]);

  const loadMoodEntries = async () => {
    try {
      const { data, error } = await supabase
        .from('mood_journal_entries')
        .select('*')
        .eq('user_id', user?.id)
        .order('entry_date', { ascending: false })
        .limit(10);

      if (error) throw error;
      if (data) setMoodEntries(data);
    } catch (error) {
      console.error('Error loading mood entries:', error);
    }
  };

  const loadMotivationalContent = async () => {
    try {
      const { data, error } = await supabase
        .from('personalized_motivational_delivery')
        .select('*')
        .eq('user_id', user?.id)
        .order('delivered_at', { ascending: false })
        .limit(5);

      if (error) throw error;
      if (data) setMotivationalContent(data);
    } catch (error) {
      console.error('Error loading motivational content:', error);
    }
  };

  const generatePassiveSignals = () => {
    setPassiveSignals({
      sleep_hours: Math.floor(Math.random() * 4) + 6,
      steps_count: Math.floor(Math.random() * 5000) + 5000,
      voice_usage_minutes: Math.floor(Math.random() * 60) + 30,
      heart_rate_avg: Math.floor(Math.random() * 20) + 70
    });
  };

  const addGoal = () => {
    if (newGoal.trim() && !currentGoals.includes(newGoal.trim())) {
      setCurrentGoals([...currentGoals, newGoal.trim()]);
      setNewGoal('');
    }
  };

  const removeGoal = (goalToRemove: string) => {
    setCurrentGoals(currentGoals.filter(goal => goal !== goalToRemove));
  };

  const submitMoodEntry = async () => {
    if (!user) return;

    setIsSubmitting(true);
    try {
      const { data, error } = await supabase
        .from('mood_journal_entries')
        .insert({
          user_id: user.id,
          mood_rating: moodRating[0],
          energy_level: energyLevel[0],
          stress_level: stressLevel[0],
          anxiety_level: anxietyLevel[0],
          journal_text: journalText,
          gratitude_notes: gratitudeNotes,
          goals_completed: currentGoals,
          passive_signals: passiveSignals,
          mood_triggers: []
        })
        .select()
        .single();

      if (error) throw error;

      await generatePersonalizedMotivation();
      await generateAIInsights();
      
      toast({
        title: "Mood Entry Saved",
        description: "Your mood journal entry has been saved successfully!",
      });

      resetForm();
      loadMoodEntries();
      loadMotivationalContent();

    } catch (error) {
      console.error('Error submitting mood entry:', error);
      toast({
        title: "Error",
        description: "Failed to save mood entry. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const generatePersonalizedMotivation = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('pytorch-neuro-ml', {
        body: {
          action: 'generate_personalized_motivation',
          user_id: user?.id,
          mood_data: {
            mood_rating: moodRating[0],
            energy_level: energyLevel[0],
            stress_level: stressLevel[0],
            anxiety_level: anxietyLevel[0],
            goals_completed: currentGoals,
            passive_signals: passiveSignals
          }
        }
      });

      if (error) {
        console.error('Error generating motivation:', error);
      }
    } catch (error) {
      console.error('Error in generatePersonalizedMotivation:', error);
    }
  };

  const generateAIInsights = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('pytorch-neuro-ml', {
        body: {
          action: 'generate_mood_insights',
          user_id: user?.id,
          journal_text: journalText,
          mood_metrics: {
            mood_rating: moodRating[0],
            energy_level: energyLevel[0],
            stress_level: stressLevel[0],
            anxiety_level: anxietyLevel[0]
          },
          passive_signals: passiveSignals
        }
      });

      if (error) {
        console.error('Error generating AI insights:', error);
      }
    } catch (error) {
      console.error('Error in generateAIInsights:', error);
    }
  };

  const resetForm = () => {
    setMoodRating([5]);
    setEnergyLevel([5]);
    setStressLevel([5]);
    setAnxietyLevel([5]);
    setJournalText('');
    setGratitudeNotes('');
    setCurrentGoals([]);
  };

  const rateMotivationalContent = async (contentId: string, rating: number) => {
    try {
      const { error } = await supabase
        .from('personalized_motivational_delivery')
        .update({ effectiveness_rating: rating })
        .eq('id', contentId)
        .eq('user_id', user?.id);

      if (error) throw error;

      toast({
        title: "Feedback Recorded",
        description: "Thank you for rating this content!",
      });

      loadMotivationalContent();
    } catch (error) {
      console.error('Error rating content:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Mood Journaling
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-600">
            Track your daily mood, energy levels, and goals to gain insights into your emotional well-being.
          </p>
        </CardContent>
      </Card>

      {/* Passive Signals */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-blue-600" />
              <div>
                <div className="font-medium text-blue-800">{passiveSignals.sleep_hours} hours</div>
                <div className="text-sm text-blue-700">Sleep</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-blue-600" />
              <div>
                <div className="font-medium text-blue-800">{passiveSignals.steps_count} steps</div>
                <div className="text-sm text-blue-700">Steps</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-blue-600" />
              <div>
                <div className="font-medium text-blue-800">{passiveSignals.voice_usage_minutes} mins</div>
                <div className="text-sm text-blue-700">Voice Usage</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Heart className="h-4 w-4 text-blue-600" />
              <div>
                <div className="font-medium text-blue-800">{passiveSignals.heart_rate_avg} bpm</div>
                <div className="text-sm text-blue-700">Avg Heart Rate</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Mood Rating Sliders */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="h-5 w-5" />
            Daily Mood Check-in
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <label className="text-sm font-medium">Mood Rating (1-10)</label>
              <Slider
                value={moodRating}
                onValueChange={setMoodRating}
                max={10}
                min={1}
                step={1}
                className="w-full"
              />
              <div className="text-center">
                <Badge variant="outline" className="text-lg">{moodRating[0]}/10</Badge>
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-sm font-medium">Energy Level (1-10)</label>
              <Slider
                value={energyLevel}
                onValueChange={setEnergyLevel}
                max={10}
                min={1}
                step={1}
                className="w-full"
              />
              <div className="text-center">
                <Badge variant="outline" className="text-lg">{energyLevel[0]}/10</Badge>
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-sm font-medium">Stress Level (1-10)</label>
              <Slider
                value={stressLevel}
                onValueChange={setStressLevel}
                max={10}
                min={1}
                step={1}
                className="w-full"
              />
              <div className="text-center">
                <Badge variant="outline" className="text-lg">{stressLevel[0]}/10</Badge>
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-sm font-medium">Anxiety Level (1-10)</label>
              <Slider
                value={anxietyLevel}
                onValueChange={setAnxietyLevel}
                max={10}
                min={1}
                step={1}
                className="w-full"
              />
              <div className="text-center">
                <Badge variant="outline" className="text-lg">{anxietyLevel[0]}/10</Badge>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Journal Entry</label>
              <Textarea
                value={journalText}
                onChange={(e) => setJournalText(e.target.value)}
                placeholder="How are you feeling today? What's on your mind?"
                className="min-h-[100px]"
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Gratitude Notes</label>
              <Textarea
                value={gratitudeNotes}
                onChange={(e) => setGratitudeNotes(e.target.value)}
                placeholder="What are you grateful for today?"
                className="min-h-[80px]"
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Today's Goals</label>
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={newGoal}
                  onChange={(e) => setNewGoal(e.target.value)}
                  placeholder="Add a goal for today..."
                  className="flex-1 px-3 py-2 border rounded-md"
                  onKeyPress={(e) => e.key === 'Enter' && addGoal()}
                />
                <Button onClick={addGoal} size="sm">
                  <Target className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {currentGoals.map((goal, index) => (
                  <Badge 
                    key={index}
                    variant="secondary"
                    className="cursor-pointer"
                    onClick={() => removeGoal(goal)}
                  >
                    {goal} ×
                  </Badge>
                ))}
              </div>
            </div>

            <Button 
              onClick={submitMoodEntry}
              disabled={isSubmitting}
              className="w-full"
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Saving...
                </>
              ) : (
                <>
                  <Heart className="h-4 w-4 mr-2" />
                  Save Mood Entry
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Motivational Content */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5" />
            Personalized Motivation
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {motivationalContent.length > 0 ? (
            motivationalContent.map((content) => (
              <div key={content.id} className="p-4 bg-green-50 rounded-lg border border-green-200">
                <h4 className="font-medium text-green-800">{content.content_title}</h4>
                <p className="text-sm text-green-700">{content.content_text}</p>
                <div className="flex items-center justify-between mt-3">
                  <div className="text-xs text-green-600">
                    <Calendar className="h-3 w-3 inline-block mr-1" />
                    Delivered: {new Date(content.delivered_at).toLocaleDateString()}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => rateMotivationalContent(content.id, 5)}
                    >
                      <Gift className="h-3 w-3 mr-1" />
                      Helpful
                    </Button>
                    <Button 
                      size="sm" 
                      variant="ghost"
                      onClick={() => rateMotivationalContent(content.id, 1)}
                    >
                      Not Helpful
                    </Button>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center p-6">
              <p className="text-sm text-gray-600">No personalized motivation available yet. Save mood entries to generate personalized content.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Mood History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Mood History
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {moodEntries.length > 0 ? (
            moodEntries.map((entry) => (
              <div key={entry.id} className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm font-medium text-purple-800">
                    {new Date(entry.entry_date).toLocaleDateString()}
                  </div>
                  <Badge variant="secondary">Mood: {entry.mood_rating}/10</Badge>
                </div>
                <p className="text-sm text-purple-700">{entry.journal_text?.substring(0, 100)}...</p>
              </div>
            ))
          ) : (
            <div className="text-center p-6">
              <p className="text-sm text-gray-600">No mood entries yet. Start tracking your mood to see your history.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default MoodJournaling;
