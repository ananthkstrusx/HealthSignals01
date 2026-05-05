import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Smile, Meh, Frown, Sun, Moon, Activity, TrendingUp, TrendingDown, Minus, Loader2 } from 'lucide-react';
import { useSeniorMoodTracking } from '@/hooks/useSeniorMoodTracking';
import { useSeniorWellnessData } from '@/hooks/useSeniorWellnessData';
import { useAuth } from '@/contexts/AuthContext';

export const WellnessMoodWidget: React.FC = () => {
  const { user } = useAuth();
  const { recordMood, isRecording } = useSeniorMoodTracking();
  const { wellnessStats, isLoading } = useSeniorWellnessData(user?.id);
  const [selectedMood, setSelectedMood] = useState<'great' | 'okay' | 'down' | null>(null);
  const [moodNote, setMoodNote] = useState('');

  const moods = [
    { value: 'great' as const, label: 'Great', icon: <Smile className="h-10 w-10" />, color: 'bg-emerald-100 hover:bg-emerald-200 text-emerald-700 border-emerald-300' },
    { value: 'okay' as const, label: 'Okay', icon: <Meh className="h-10 w-10" />, color: 'bg-amber-100 hover:bg-amber-200 text-amber-700 border-amber-300' },
    { value: 'down' as const, label: 'Down', icon: <Frown className="h-10 w-10" />, color: 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300' },
  ];

  const handleMoodSubmit = () => {
    if (selectedMood) {
      recordMood({
        mood_level: selectedMood,
        mood_note: moodNote || undefined
      });
      setSelectedMood(null);
      setMoodNote('');
    }
  };

  const getMoodLabel = (mood: 'great' | 'okay' | 'down' | null) => {
    if (!mood) return 'No data';
    const labels = { great: 'Great', okay: 'Okay', down: 'Down' };
    return labels[mood];
  };

  const getTrendIcon = (trend: 'improving' | 'stable' | 'declining' | null) => {
    if (trend === 'improving') return <TrendingUp className="h-4 w-4 text-emerald-600" />;
    if (trend === 'declining') return <TrendingDown className="h-4 w-4 text-rose-600" />;
    if (trend === 'stable') return <Minus className="h-4 w-4 text-amber-600" />;
    return null;
  };

  const formatActivityLevel = (level: string | null) => {
    if (!level) return 'No data';
    // Capitalize first letter
    return level.charAt(0).toUpperCase() + level.slice(1);
  };

  const formatSleepHours = (hours: number | null) => {
    if (hours === null) return 'No data';
    return `${hours.toFixed(1)} hrs`;
  };

  return (
    <Card className="border-slate-200 bg-white shadow-sm">
      <CardHeader className="pb-4">
        <CardTitle className="text-2xl font-bold flex items-center gap-2 text-slate-800">
          <Sun className="h-7 w-7 text-amber-500" />
          How Are You Feeling?
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid grid-cols-3 gap-3">
          {moods.map((mood) => (
            <Button
              key={mood.value}
              size="lg"
              variant="outline"
              className={`h-28 flex-col gap-2 text-base border-2 ${
                selectedMood === mood.value ? mood.color : 'hover:bg-slate-50'
              }`}
              onClick={() => setSelectedMood(mood.value)}
            >
              {mood.icon}
              <span>{mood.label}</span>
            </Button>
          ))}
        </div>

        <div className="space-y-2">
          <label className="text-base font-medium text-slate-700">Tell us more (optional):</label>
          <Textarea
            value={moodNote}
            onChange={(e) => setMoodNote(e.target.value)}
            placeholder="How are you feeling? What's on your mind?"
            className="text-base min-h-[100px] border-slate-200"
          />
        </div>

        <Button 
          size="lg" 
          className="w-full text-base py-6 bg-primary hover:bg-primary/90 text-primary-foreground"
          disabled={!selectedMood || isRecording}
          onClick={handleMoodSubmit}
        >
          {isRecording ? 'Recording...' : 'Submit & Notify Care Team'}
        </Button>

        <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-200">
          {isLoading ? (
            <div className="col-span-3 flex items-center justify-center py-4">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
              <div className="text-center">
                <Activity className="h-6 w-6 mx-auto mb-1 text-cyan-600" />
                <p className="text-sm font-medium text-slate-600">Activity</p>
                <p className="text-lg font-bold text-slate-800">
                  {formatActivityLevel(wellnessStats.latestActivityLevel)}
                </p>
              </div>
              <div className="text-center">
                <Moon className="h-6 w-6 mx-auto mb-1 text-indigo-600" />
                <p className="text-sm font-medium text-slate-600">Sleep</p>
                <p className="text-lg font-bold text-slate-800">
                  {formatSleepHours(wellnessStats.averageSleepHours)}
                </p>
              </div>
              <div className="text-center">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <Sun className="h-6 w-6 text-amber-600" />
                  {getTrendIcon(wellnessStats.moodTrend)}
                </div>
                <p className="text-sm font-medium text-slate-600">Mood</p>
                <p className="text-lg font-bold text-slate-800">
                  {getMoodLabel(wellnessStats.latestMood)}
                </p>
              </div>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
