/**
 * Pre-Scan Context Questionnaire
 * Collects physiological context (meal timing, exercise, stress, hydration)
 * for better gamma coefficient adjustments in personalization engine.
 */

import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Utensils, 
  Dumbbell, 
  Brain, 
  Droplets, 
  Coffee,
  ChevronRight,
  SkipForward,
  Clock
} from 'lucide-react';
import type { ContextProfile, ExerciseIntensity } from '@/services/acuvital/calibrationFusion/types';

const STORAGE_KEY = 'vitalfusion-last-context';

export interface ExtendedContextProfile extends Omit<ContextProfile, 'exerciseIntensity'> {
  mealTimingMinutes?: number;
  exerciseTimingMinutes?: number;
  exerciseIntensity?: 'none' | 'light' | 'moderate' | 'intense';
  sleepQuality?: 'poor' | 'fair' | 'good';
}

interface PreScanContextQuestionnaireProps {
  isOpen: boolean;
  onComplete: (context: ExtendedContextProfile) => void;
  onSkip: () => void;
}

export const PreScanContextQuestionnaire: React.FC<PreScanContextQuestionnaireProps> = ({
  isOpen,
  onComplete,
  onSkip
}) => {
  const [step, setStep] = useState(0);
  const [rememberAnswers, setRememberAnswers] = useState(true);
  
  // Form state
  const [mealTiming, setMealTiming] = useState<string>('2-4hrs');
  const [exerciseLevel, setExerciseLevel] = useState<string>('none');
  const [stressLevel, setStressLevel] = useState<string>('normal');
  const [hydration, setHydration] = useState<string>('normal');
  const [caffeine, setCaffeine] = useState<boolean>(false);

  // Load previous answers
  useEffect(() => {
    if (isOpen) {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (parsed.mealTiming) setMealTiming(parsed.mealTiming);
          if (parsed.exerciseLevel) setExerciseLevel(parsed.exerciseLevel);
          if (parsed.stressLevel) setStressLevel(parsed.stressLevel);
          if (parsed.hydration) setHydration(parsed.hydration);
          if (parsed.caffeine !== undefined) setCaffeine(parsed.caffeine);
        } catch {
          // Ignore parse errors
        }
      }
      setStep(0);
    }
  }, [isOpen]);

  const getCurrentTimeOfDay = (): 'morning' | 'afternoon' | 'evening' | 'night' => {
    const hour = new Date().getHours();
    if (hour < 6) return 'night';
    if (hour < 12) return 'morning';
    if (hour < 18) return 'afternoon';
    return 'evening';
  };

  const buildContextProfile = (): ExtendedContextProfile => {
    // Map meal timing to minutes and boolean
    const mealTimingMap: Record<string, { minutes: number; recent: boolean }> = {
      '<1hr': { minutes: 30, recent: true },
      '1-2hrs': { minutes: 90, recent: true },
      '2-4hrs': { minutes: 180, recent: false },
      '>4hrs': { minutes: 300, recent: false }
    };
    const mealData = mealTimingMap[mealTiming] || { minutes: 180, recent: false };

    // Map exercise level
    const exerciseMap: Record<string, { intensity: 'none' | 'light' | 'moderate' | 'intense'; minutes: number; recent: boolean }> = {
      'none': { intensity: 'none', minutes: 0, recent: false },
      'light': { intensity: 'light', minutes: 45, recent: true },
      'moderate': { intensity: 'moderate', minutes: 30, recent: true },
      'intense': { intensity: 'intense', minutes: 15, recent: true }
    };
    const exerciseData = exerciseMap[exerciseLevel] || { intensity: 'none', minutes: 0, recent: false };

    // Map stress level
    const stressMap: Record<string, 'low' | 'moderate' | 'high'> = {
      'relaxed': 'low',
      'normal': 'moderate',
      'stressed': 'high',
      'very-stressed': 'high'
    };

    // Map hydration
    const hydrationMap: Record<string, 'low' | 'normal' | 'high'> = {
      'barely': 'low',
      'some': 'low',
      'normal': 'normal',
      'well': 'high'
    };

    return {
      timeOfDay: getCurrentTimeOfDay(),
      recentMeal: mealData.recent,
      mealTimingMinutes: mealData.minutes,
      recentExercise: exerciseData.recent,
      exerciseTimingMinutes: exerciseData.minutes,
      exerciseIntensity: exerciseData.intensity,
      stressLevel: stressMap[stressLevel] || 'moderate',
      hydrationLevel: hydrationMap[hydration] || 'normal',
      caffeineIntake: caffeine
    };
  };

  const handleComplete = () => {
    const context = buildContextProfile();
    
    // Save for next time if enabled
    if (rememberAnswers) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        mealTiming,
        exerciseLevel,
        stressLevel,
        hydration,
        caffeine
      }));
    }
    
    onComplete(context);
  };

  const handleSkip = () => {
    // Use neutral defaults
    const defaultContext: ExtendedContextProfile = {
      timeOfDay: getCurrentTimeOfDay(),
      stressLevel: 'moderate',
      hydrationLevel: 'normal',
      recentMeal: false,
      recentExercise: false,
      caffeineIntake: false
    };
    onSkip();
  };

  const questions = [
    {
      icon: Utensils,
      title: 'When did you last eat?',
      description: 'Meal timing affects glucose and metabolic readings',
      options: [
        { value: '<1hr', label: 'Less than 1 hour ago' },
        { value: '1-2hrs', label: '1-2 hours ago' },
        { value: '2-4hrs', label: '2-4 hours ago' },
        { value: '>4hrs', label: 'More than 4 hours (fasting)' }
      ],
      value: mealTiming,
      onChange: setMealTiming
    },
    {
      icon: Dumbbell,
      title: 'Recent exercise?',
      description: 'Exercise affects heart rate, HRV, and blood pressure',
      options: [
        { value: 'none', label: 'No exercise today' },
        { value: 'light', label: 'Light activity (<30 min ago)' },
        { value: 'moderate', label: 'Moderate exercise (<1 hr ago)' },
        { value: 'intense', label: 'Intense workout (<2 hrs ago)' }
      ],
      value: exerciseLevel,
      onChange: setExerciseLevel
    },
    {
      icon: Brain,
      title: 'Current stress level?',
      description: 'Stress affects heart rate, HRV, and glucose',
      options: [
        { value: 'relaxed', label: 'Relaxed & calm' },
        { value: 'normal', label: 'Normal' },
        { value: 'stressed', label: 'Stressed' },
        { value: 'very-stressed', label: 'Very stressed' }
      ],
      value: stressLevel,
      onChange: setStressLevel
    },
    {
      icon: Droplets,
      title: 'Hydration today?',
      description: 'Hydration affects hemoglobin, sodium, and creatinine',
      options: [
        { value: 'barely', label: 'Barely any water' },
        { value: 'some', label: 'Some water' },
        { value: 'normal', label: 'Normal amount' },
        { value: 'well', label: 'Well hydrated' }
      ],
      value: hydration,
      onChange: setHydration
    }
  ];

  const currentQuestion = questions[step];
  const isLastStep = step === questions.length - 1;

  return (
    <Dialog open={isOpen} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" />
              Pre-Scan Context
            </DialogTitle>
            <Badge variant="outline" className="text-xs">
              {step + 1} / {questions.length}
            </Badge>
          </div>
          <DialogDescription>
            Quick questions to improve scan accuracy (~10 sec)
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          {currentQuestion && (
            <Card className="border-primary/20">
              <CardContent className="pt-4">
                <div className="flex items-start gap-3 mb-4">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <currentQuestion.icon className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h4 className="font-medium">{currentQuestion.title}</h4>
                    <p className="text-xs text-muted-foreground">{currentQuestion.description}</p>
                  </div>
                </div>

                <RadioGroup 
                  value={currentQuestion.value} 
                  onValueChange={currentQuestion.onChange}
                  className="space-y-2"
                >
                  {currentQuestion.options.map((option) => (
                    <div 
                      key={option.value} 
                      className={`flex items-center space-x-3 p-3 rounded-lg border transition-colors cursor-pointer ${
                        currentQuestion.value === option.value 
                          ? 'border-primary bg-primary/5' 
                          : 'border-border hover:border-primary/50'
                      }`}
                      onClick={() => currentQuestion.onChange(option.value)}
                    >
                      <RadioGroupItem value={option.value} id={option.value} />
                      <Label htmlFor={option.value} className="cursor-pointer flex-1">
                        {option.label}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>

                {/* Caffeine question on last step */}
                {isLastStep && (
                  <div className="mt-4 pt-4 border-t">
                    <div className="flex items-center space-x-3 p-3 rounded-lg border hover:border-primary/50 transition-colors">
                      <Checkbox 
                        id="caffeine" 
                        checked={caffeine} 
                        onCheckedChange={(checked) => setCaffeine(checked === true)}
                      />
                      <div className="flex items-center gap-2 flex-1">
                        <Coffee className="h-4 w-4 text-amber-600" />
                        <Label htmlFor="caffeine" className="cursor-pointer">
                          Had coffee/tea in last 2 hours
                        </Label>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          {isLastStep && (
            <div className="flex items-center space-x-2 w-full sm:w-auto">
              <Checkbox 
                id="remember" 
                checked={rememberAnswers} 
                onCheckedChange={(checked) => setRememberAnswers(checked === true)}
              />
              <Label htmlFor="remember" className="text-xs text-muted-foreground cursor-pointer">
                Remember for next scan
              </Label>
            </div>
          )}
          
          <div className="flex gap-2 w-full sm:w-auto">
            <Button variant="ghost" onClick={handleSkip} className="flex-1 sm:flex-none">
              <SkipForward className="h-4 w-4 mr-1" />
              Skip
            </Button>
            
            {isLastStep ? (
              <Button onClick={handleComplete} className="flex-1 sm:flex-none">
                Start Scan
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            ) : (
              <Button onClick={() => setStep(step + 1)} className="flex-1 sm:flex-none">
                Next
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default PreScanContextQuestionnaire;
