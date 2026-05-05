
import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Select, 
  SelectContent, 
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Loader2, PlusCircle, X } from 'lucide-react';

interface LifestylePreferencesProps {
  onComplete: () => void;
}

const LifestylePreferences: React.FC<LifestylePreferencesProps> = ({ onComplete }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [dietType, setDietType] = useState<string>('mixed');
  const [allergens, setAllergens] = useState<string[]>([]);
  const [currentAllergen, setCurrentAllergen] = useState<string>('');
  const [culturalPreferences, setCulturalPreferences] = useState<string[]>([]);
  const [currentCulturalPreference, setCurrentCulturalPreference] = useState<string>('');
  const [activityPreferences, setActivityPreferences] = useState<string[]>([]);
  const [currentActivityPreference, setCurrentActivityPreference] = useState<string>('');
  const [sleepGoals, setSleepGoals] = useState<string>('');

  const handleAddAllergen = () => {
    if (currentAllergen.trim() && !allergens.includes(currentAllergen.trim())) {
      setAllergens([...allergens, currentAllergen.trim()]);
      setCurrentAllergen('');
    }
  };

  const handleRemoveAllergen = (allergen: string) => {
    setAllergens(allergens.filter(a => a !== allergen));
  };

  const handleAddCulturalPreference = () => {
    if (currentCulturalPreference.trim() && !culturalPreferences.includes(currentCulturalPreference.trim())) {
      setCulturalPreferences([...culturalPreferences, currentCulturalPreference.trim()]);
      setCurrentCulturalPreference('');
    }
  };

  const handleRemoveCulturalPreference = (preference: string) => {
    setCulturalPreferences(culturalPreferences.filter(p => p !== preference));
  };

  const handleAddActivityPreference = () => {
    if (currentActivityPreference.trim() && !activityPreferences.includes(currentActivityPreference.trim())) {
      setActivityPreferences([...activityPreferences, currentActivityPreference.trim()]);
      setCurrentActivityPreference('');
    }
  };

  const handleRemoveActivityPreference = (preference: string) => {
    setActivityPreferences(activityPreferences.filter(p => p !== preference));
  };

  const handleSubmit = async () => {
    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please sign in to save your preferences.",
        variant: "destructive"
      });
      return;
    }

    try {
      setIsLoading(true);
      
      const { error } = await supabase.from('lifestyle_preferences').insert({
        user_id: user.id,
        diet_type: dietType,
        allergens,
        cultural_preferences: culturalPreferences,
        activity_preferences: activityPreferences,
        sleep_goals: sleepGoals
      });
      
      if (error) throw error;
      
      onComplete();
    } catch (error) {
      console.error('Error saving preferences:', error);
      toast({
        title: "Error",
        description: "Failed to save your preferences.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Nutrition Preferences</CardTitle>
          <CardDescription>Tell us about your dietary preferences and restrictions</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="diet-type">Diet Type</Label>
            <RadioGroup 
              id="diet-type"
              value={dietType} 
              onValueChange={setDietType}
              className="flex flex-col space-y-1"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="vegetarian" id="vegetarian" />
                <Label htmlFor="vegetarian">Vegetarian</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="non-vegetarian" id="non-vegetarian" />
                <Label htmlFor="non-vegetarian">Non-vegetarian</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="mixed" id="mixed" />
                <Label htmlFor="mixed">Mixed</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="vegan" id="vegan" />
                <Label htmlFor="vegan">Vegan</Label>
              </div>
            </RadioGroup>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="allergens">Food Allergens</Label>
            <div className="flex space-x-2">
              <Input 
                id="allergens"
                value={currentAllergen}
                onChange={(e) => setCurrentAllergen(e.target.value)}
                placeholder="e.g., Peanuts, Shellfish"
              />
              <Button type="button" onClick={handleAddAllergen} size="icon">
                <PlusCircle className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2 mt-2">
              {allergens.map((allergen) => (
                <Badge key={allergen} variant="secondary" className="flex items-center gap-1">
                  {allergen}
                  <X 
                    className="h-3 w-3 cursor-pointer" 
                    onClick={() => handleRemoveAllergen(allergen)}
                  />
                </Badge>
              ))}
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="cultural-prefs">Cultural Food Preferences</Label>
            <div className="flex space-x-2">
              <Input 
                id="cultural-prefs"
                value={currentCulturalPreference}
                onChange={(e) => setCurrentCulturalPreference(e.target.value)}
                placeholder="e.g., Indian, Mediterranean"
              />
              <Button type="button" onClick={handleAddCulturalPreference} size="icon">
                <PlusCircle className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2 mt-2">
              {culturalPreferences.map((preference) => (
                <Badge key={preference} variant="secondary" className="flex items-center gap-1">
                  {preference}
                  <X 
                    className="h-3 w-3 cursor-pointer" 
                    onClick={() => handleRemoveCulturalPreference(preference)}
                  />
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle>Physical Activity Preferences</CardTitle>
          <CardDescription>Tell us about your activity preferences</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="activity-prefs">Activity Types</Label>
            <div className="flex space-x-2">
              <Input 
                id="activity-prefs"
                value={currentActivityPreference}
                onChange={(e) => setCurrentActivityPreference(e.target.value)}
                placeholder="e.g., Walking, Swimming, Yoga"
              />
              <Button type="button" onClick={handleAddActivityPreference} size="icon">
                <PlusCircle className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2 mt-2">
              {activityPreferences.map((preference) => (
                <Badge key={preference} variant="secondary" className="flex items-center gap-1">
                  {preference}
                  <X 
                    className="h-3 w-3 cursor-pointer" 
                    onClick={() => handleRemoveActivityPreference(preference)}
                  />
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle>Sleep Goals</CardTitle>
          <CardDescription>Tell us about your sleep objectives</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="sleep-goals">Sleep Goals</Label>
            <Textarea 
              id="sleep-goals"
              value={sleepGoals}
              onChange={(e) => setSleepGoals(e.target.value)}
              placeholder="e.g., I want to improve my sleep duration to 7-8 hours and reduce nighttime awakenings"
              rows={3}
            />
          </div>
        </CardContent>
      </Card>
      
      <div className="flex justify-end">
        <Button onClick={handleSubmit} disabled={isLoading}>
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            'Save Preferences'
          )}
        </Button>
      </div>
    </div>
  );
};

export default LifestylePreferences;
