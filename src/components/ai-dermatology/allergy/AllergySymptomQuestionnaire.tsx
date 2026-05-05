import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { 
  Stethoscope, 
  Clock, 
  MapPin, 
  Thermometer,
  Heart,
  Eye,
  Zap
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface AllergySymptomQuestionnaireProps {
  onDataComplete?: (data: any) => void;
}

export const AllergySymptomQuestionnaire: React.FC<AllergySymptomQuestionnaireProps> = ({
  onDataComplete
}) => {
  const [formData, setFormData] = useState({
    symptoms: {
      itching: 0,
      swelling: 0,
      burning: 0,
      pain: 0,
      redness: 0
    },
    duration: '',
    spread: '',
    onset: '',
    triggers: {
      foods: [] as string[],
      medications: [] as string[],
      environmental: [] as string[],
      cosmetics: [] as string[],
      other: ''
    },
    associatedSymptoms: [] as string[],
    previousEpisodes: '',
    familyHistory: '',
    notes: ''
  });

  const { toast } = useToast();

  const commonFoodTriggers = [
    'Nuts', 'Shellfish', 'Dairy', 'Eggs', 'Soy', 'Wheat', 'Fish', 'Berries', 'Chocolate'
  ];

  const commonMedications = [
    'Penicillin', 'Aspirin', 'Ibuprofen', 'Sulfa drugs', 'ACE inhibitors', 'Contrast dye'
  ];

  const environmentalTriggers = [
    'Pollen', 'Dust mites', 'Pet dander', 'Mold', 'Latex', 'Detergents', 'Fabric softener', 'Perfumes'
  ];

  const cosmeticTriggers = [
    'Fragrances', 'Preservatives', 'Hair dye', 'Nail polish', 'Makeup', 'Sunscreen', 'Soap'
  ];

  const associatedSymptomsList = [
    'Difficulty breathing', 'Wheezing', 'Swelling of face/lips', 'Nausea', 'Vomiting', 
    'Diarrhea', 'Dizziness', 'Rapid heartbeat', 'Fever'
  ];

  const handleSymptomSliderChange = (symptom: string, value: number[]) => {
    setFormData(prev => ({
      ...prev,
      symptoms: {
        ...prev.symptoms,
        [symptom]: value[0]
      }
    }));
  };

  const handleTriggerToggle = (category: keyof typeof formData.triggers, item: string) => {
    if (category === 'other') return;
    
    setFormData(prev => ({
      ...prev,
      triggers: {
        ...prev.triggers,
        [category]: prev.triggers[category].includes(item)
          ? prev.triggers[category].filter(t => t !== item)
          : [...prev.triggers[category], item]
      }
    }));
  };

  const handleAssociatedSymptomToggle = (symptom: string) => {
    setFormData(prev => ({
      ...prev,
      associatedSymptoms: prev.associatedSymptoms.includes(symptom)
        ? prev.associatedSymptoms.filter(s => s !== symptom)
        : [...prev.associatedSymptoms, symptom]
    }));
  };

  const handleSubmit = () => {
    const symptomData = {
      ...formData,
      completedAt: new Date().toISOString(),
      totalSeverityScore: Object.values(formData.symptoms).reduce((a, b) => a + b, 0) / Object.values(formData.symptoms).length
    };

    onDataComplete?.(symptomData);
    
    toast({
      title: "Symptoms Recorded",
      description: "Your symptom data has been saved successfully.",
    });
  };

  const getSeverityColor = (value: number) => {
    if (value <= 3) return 'text-green-600';
    if (value <= 6) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getSeverityLabel = (value: number) => {
    if (value === 0) return 'None';
    if (value <= 3) return 'Mild';
    if (value <= 6) return 'Moderate';
    return 'Severe';
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Stethoscope className="h-5 w-5" />
            Symptom & Trigger Assessment
            <Badge variant="outline" className="text-blue-700">
              Clinical Questionnaire
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Symptom Severity Assessment */}
          <div>
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Thermometer className="h-4 w-4" />
              Symptom Severity (0 = None, 10 = Severe)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(formData.symptoms).map(([symptom, value]) => (
                <div key={symptom} className="space-y-2">
                  <div className="flex justify-between items-center">
                    <Label className="capitalize">{symptom}</Label>
                    <Badge variant="outline" className={getSeverityColor(value)}>
                      {value}/10 - {getSeverityLabel(value)}
                    </Badge>
                  </div>
                  <Slider
                    value={[value]}
                    onValueChange={(newValue) => handleSymptomSliderChange(symptom, newValue)}
                    max={10}
                    step={1}
                    className="w-full"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Timeline */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="duration" className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                Duration
              </Label>
              <RadioGroup
                value={formData.duration}
                onValueChange={(value) => setFormData(prev => ({ ...prev, duration: value }))}
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="hours" id="hours" />
                  <Label htmlFor="hours" className="text-sm">Hours</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="days" id="days" />
                  <Label htmlFor="days" className="text-sm">Days</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="weeks" id="weeks" />
                  <Label htmlFor="weeks" className="text-sm">Weeks</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="months" id="months" />
                  <Label htmlFor="months" className="text-sm">Months</Label>
                </div>
              </RadioGroup>
            </div>

            <div>
              <Label htmlFor="spread" className="flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                Spread Pattern
              </Label>
              <RadioGroup
                value={formData.spread}
                onValueChange={(value) => setFormData(prev => ({ ...prev, spread: value }))}
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="localized" id="localized" />
                  <Label htmlFor="localized" className="text-sm">Localized</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="spreading" id="spreading" />
                  <Label htmlFor="spreading" className="text-sm">Spreading</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="widespread" id="widespread" />
                  <Label htmlFor="widespread" className="text-sm">Widespread</Label>
                </div>
              </RadioGroup>
            </div>

            <div>
              <Label htmlFor="onset" className="flex items-center gap-1">
                <Zap className="h-3 w-3" />
                Onset
              </Label>
              <RadioGroup
                value={formData.onset}
                onValueChange={(value) => setFormData(prev => ({ ...prev, onset: value }))}
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="immediate" id="immediate" />
                  <Label htmlFor="immediate" className="text-sm">Immediate (&lt;1hr)</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="delayed" id="delayed" />
                  <Label htmlFor="delayed" className="text-sm">Delayed (1-24hr)</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="gradual" id="gradual" />
                  <Label htmlFor="gradual" className="text-sm">Gradual (&gt;24hr)</Label>
                </div>
              </RadioGroup>
            </div>
          </div>

          {/* Trigger Mapping */}
          <div>
            <h3 className="font-semibold mb-4">Potential Triggers</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="font-medium">Food Triggers</Label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {commonFoodTriggers.map(food => (
                    <div key={food} className="flex items-center space-x-2">
                      <Checkbox
                        id={`food-${food}`}
                        checked={formData.triggers.foods.includes(food)}
                        onCheckedChange={() => handleTriggerToggle('foods', food)}
                      />
                      <Label htmlFor={`food-${food}`} className="text-sm">{food}</Label>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <Label className="font-medium">Medications</Label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {commonMedications.map(med => (
                    <div key={med} className="flex items-center space-x-2">
                      <Checkbox
                        id={`med-${med}`}
                        checked={formData.triggers.medications.includes(med)}
                        onCheckedChange={() => handleTriggerToggle('medications', med)}
                      />
                      <Label htmlFor={`med-${med}`} className="text-sm">{med}</Label>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <Label className="font-medium">Environmental</Label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {environmentalTriggers.map(env => (
                    <div key={env} className="flex items-center space-x-2">
                      <Checkbox
                        id={`env-${env}`}
                        checked={formData.triggers.environmental.includes(env)}
                        onCheckedChange={() => handleTriggerToggle('environmental', env)}
                      />
                      <Label htmlFor={`env-${env}`} className="text-sm">{env}</Label>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <Label className="font-medium">Cosmetics/Personal Care</Label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {cosmeticTriggers.map(cosmetic => (
                    <div key={cosmetic} className="flex items-center space-x-2">
                      <Checkbox
                        id={`cosmetic-${cosmetic}`}
                        checked={formData.triggers.cosmetics.includes(cosmetic)}
                        onCheckedChange={() => handleTriggerToggle('cosmetics', cosmetic)}
                      />
                      <Label htmlFor={`cosmetic-${cosmetic}`} className="text-sm">{cosmetic}</Label>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4">
              <Label htmlFor="other-triggers">Other Triggers</Label>
              <Input
                id="other-triggers"
                placeholder="Describe any other suspected triggers..."
                value={formData.triggers.other}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  triggers: { ...prev.triggers, other: e.target.value }
                }))}
              />
            </div>
          </div>

          {/* Associated Symptoms */}
          <div>
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Heart className="h-4 w-4" />
              Associated Systemic Symptoms
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {associatedSymptomsList.map(symptom => (
                <div key={symptom} className="flex items-center space-x-2">
                  <Checkbox
                    id={`assoc-${symptom}`}
                    checked={formData.associatedSymptoms.includes(symptom)}
                    onCheckedChange={() => handleAssociatedSymptomToggle(symptom)}
                  />
                  <Label htmlFor={`assoc-${symptom}`} className="text-sm">{symptom}</Label>
                </div>
              ))}
            </div>
          </div>

          {/* Additional Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="previous-episodes">Previous Episodes</Label>
              <Textarea
                id="previous-episodes"
                placeholder="Describe any previous similar episodes..."
                value={formData.previousEpisodes}
                onChange={(e) => setFormData(prev => ({ ...prev, previousEpisodes: e.target.value }))}
              />
            </div>

            <div>
              <Label htmlFor="family-history">Family History of Allergies</Label>
              <Textarea
                id="family-history"
                placeholder="Any family history of allergies or similar conditions..."
                value={formData.familyHistory}
                onChange={(e) => setFormData(prev => ({ ...prev, familyHistory: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="notes">Additional Notes</Label>
            <Textarea
              id="notes"
              placeholder="Any additional information you'd like to share..."
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
            />
          </div>

          <Button onClick={handleSubmit} className="w-full">
            Save Symptom Data
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};