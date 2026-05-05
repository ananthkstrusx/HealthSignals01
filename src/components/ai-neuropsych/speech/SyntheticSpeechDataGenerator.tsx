
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Database, Users, Brain } from 'lucide-react';

interface SpeechSample {
  id: string;
  transcript: string;
  duration: number;
  prosodic_features: {
    pitch_mean: number;
    pitch_variance: number;
    intensity_mean: number;
    pause_count: number;
    speech_rate: number;
  };
  emotional_markers: {
    valence: number;
    arousal: number;
    dominance: number;
    depression_indicators: string[];
    anxiety_indicators: string[];
  };
  linguistic_features: {
    negative_word_count: number;
    total_words: number;
    complexity_score: number;
    fluency_disruptions: number;
  };
  demographic_context: {
    age_group: string;
    gender: string;
    education_level: string;
    cultural_background: string;
  };
}

interface PopulationTemplate {
  ethnicity: string;
  skin_type: string;
  dietary_habits: string[];
  common_conditions: string[];
  speech_characteristics: {
    accent_markers: string[];
    prosodic_patterns: {
      pitch_range: [number, number];
      speech_rate_range: [number, number];
      pause_patterns: string[];
    };
  };
  biomarker_adjustments: {
    blood_pressure: { systolic: [number, number]; diastolic: [number, number] };
    hemoglobin: [number, number];
    hba1c: [number, number];
    cholesterol: [number, number];
    glucose: [number, number];
  };
}

const populationTemplates: PopulationTemplate[] = [
  {
    ethnicity: 'South Indian',
    skin_type: 'Type IV-V (Fitzpatrick)',
    dietary_habits: ['rice-based', 'spicy', 'coconut oil', 'legumes', 'vegetarian'],
    common_conditions: ['diabetes', 'cardiovascular'],
    speech_characteristics: {
      accent_markers: ['retroflex sounds', 'longer vowels'],
      prosodic_patterns: {
        pitch_range: [150, 280],
        speech_rate_range: [160, 200],
        pause_patterns: ['syllable-timed', 'longer pauses between clauses']
      }
    },
    biomarker_adjustments: {
      blood_pressure: { systolic: [110, 140], diastolic: [70, 90] },
      hemoglobin: [11.5, 15.5],
      hba1c: [5.5, 7.2],
      cholesterol: [170, 220],
      glucose: [90, 130]
    }
  },
  {
    ethnicity: 'North Indian',
    skin_type: 'Type III-IV (Fitzpatrick)',
    dietary_habits: ['wheat-based', 'dairy-rich', 'ghee', 'varied spices'],
    common_conditions: ['hypertension', 'metabolic syndrome'],
    speech_characteristics: {
      accent_markers: ['aspirated consonants', 'pitch variations'],
      prosodic_patterns: {
        pitch_range: [140, 270],
        speech_rate_range: [170, 210],
        pause_patterns: ['stress-timed', 'emphatic pauses']
      }
    },
    biomarker_adjustments: {
      blood_pressure: { systolic: [115, 145], diastolic: [75, 95] },
      hemoglobin: [12.0, 16.0],
      hba1c: [5.4, 7.0],
      cholesterol: [180, 240],
      glucose: [85, 125]
    }
  },
  {
    ethnicity: 'Chinese',
    skin_type: 'Type III-IV (Fitzpatrick)',
    dietary_habits: ['rice-based', 'soy products', 'green tea', 'seafood'],
    common_conditions: ['lactose intolerance', 'hepatitis B'],
    speech_characteristics: {
      accent_markers: ['tonal influences', 'consonant clusters'],
      prosodic_patterns: {
        pitch_range: [160, 300],
        speech_rate_range: [180, 220],
        pause_patterns: ['syllable-timed', 'rising intonation']
      }
    },
    biomarker_adjustments: {
      blood_pressure: { systolic: [105, 135], diastolic: [65, 85] },
      hemoglobin: [11.8, 15.8],
      hba1c: [5.2, 6.8],
      cholesterol: [160, 200],
      glucose: [80, 115]
    }
  },
  {
    ethnicity: 'European',
    skin_type: 'Type I-III (Fitzpatrick)',
    dietary_habits: ['varied', 'dairy-tolerant', 'processed foods', 'alcohol'],
    common_conditions: ['cardiovascular', 'skin cancer risk'],
    speech_characteristics: {
      accent_markers: ['varied by region', 'consonant precision'],
      prosodic_patterns: {
        pitch_range: [120, 250],
        speech_rate_range: [150, 190],
        pause_patterns: ['stress-timed', 'grammatical pauses']
      }
    },
    biomarker_adjustments: {
      blood_pressure: { systolic: [110, 140], diastolic: [70, 90] },
      hemoglobin: [12.5, 16.5],
      hba1c: [5.0, 6.5],
      cholesterol: [150, 220],
      glucose: [70, 110]
    }
  },
  {
    ethnicity: 'Middle Eastern',
    skin_type: 'Type III-V (Fitzpatrick)',
    dietary_habits: ['olive oil', 'legumes', 'grains', 'limited pork'],
    common_conditions: ['beta-thalassemia', 'glucose-6-phosphate dehydrogenase deficiency'],
    speech_characteristics: {
      accent_markers: ['pharyngeal sounds', 'emphatic consonants'],
      prosodic_patterns: {
        pitch_range: [130, 260],
        speech_rate_range: [160, 200],
        pause_patterns: ['stress-timed', 'dramatic pauses']
      }
    },
    biomarker_adjustments: {
      blood_pressure: { systolic: [112, 142], diastolic: [72, 92] },
      hemoglobin: [11.0, 15.0],
      hba1c: [5.3, 6.9],
      cholesterol: [165, 210],
      glucose: [85, 120]
    }
  },
  {
    ethnicity: 'Japanese',
    skin_type: 'Type III-IV (Fitzpatrick)',
    dietary_habits: ['seafood-rich', 'fermented foods', 'green tea', 'low dairy'],
    common_conditions: ['stomach cancer risk', 'osteoporosis risk'],
    speech_characteristics: {
      accent_markers: ['vowel length distinctions', 'pitch accent'],
      prosodic_patterns: {
        pitch_range: [140, 280],
        speech_rate_range: [170, 210],
        pause_patterns: ['mora-timed', 'respectful pauses']
      }
    },
    biomarker_adjustments: {
      blood_pressure: { systolic: [108, 138], diastolic: [68, 88] },
      hemoglobin: [12.0, 15.5],
      hba1c: [5.1, 6.7],
      cholesterol: [155, 195],
      glucose: [75, 110]
    }
  }
];

const conditions = [
  'depression', 'anxiety', 'bipolar_disorder', 'schizophrenia', 
  'adhd', 'ptsd', 'autism_spectrum', 'healthy_control'
];

const SyntheticSpeechDataGenerator: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedEthnicity, setSelectedEthnicity] = useState<string>('');
  const [selectedCondition, setSelectedCondition] = useState<string>('');
  const [sampleCount, setSampleCount] = useState<number>(100);
  const [isGenerating, setIsGenerating] = useState(false);

  const generateSpeechSample = (template: PopulationTemplate, condition: string): SpeechSample => {
    const baseTranscripts = {
      depression: [
        "I feel like nothing matters anymore. Every day is the same struggle.",
        "It's hard to find motivation for anything. I just want to stay in bed.",
        "I don't see the point in trying. Everything feels hopeless."
      ],
      anxiety: [
        "I can't stop worrying about what might happen tomorrow.",
        "My heart is racing and I feel like something terrible is about to occur.",
        "I keep thinking about all the things that could go wrong."
      ],
      healthy_control: [
        "I'm looking forward to the weekend. Planning to meet some friends.",
        "Work has been challenging but rewarding lately.",
        "I enjoyed that movie we watched last night."
      ]
    };

    const transcripts = baseTranscripts[condition as keyof typeof baseTranscripts] || baseTranscripts.healthy_control;
    const transcript = transcripts[Math.floor(Math.random() * transcripts.length)];

    // Generate prosodic features based on condition and ethnicity
    const basePitch = template.speech_characteristics.prosodic_patterns.pitch_range;
    const baseRate = template.speech_characteristics.prosodic_patterns.speech_rate_range;

    let pitchAdjustment = 1.0;
    let intensityAdjustment = 1.0;
    let pauseAdjustment = 1.0;

    if (condition === 'depression') {
      pitchAdjustment = 0.8; // Lower pitch
      intensityAdjustment = 0.7; // Lower intensity
      pauseAdjustment = 1.5; // More pauses
    } else if (condition === 'anxiety') {
      pitchAdjustment = 1.2; // Higher pitch
      intensityAdjustment = 1.1; // Slightly higher intensity
      pauseAdjustment = 0.8; // Fewer pauses, rushed speech
    }

    return {
      id: `sample_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      transcript,
      duration: 5 + Math.random() * 10,
      prosodic_features: {
        pitch_mean: (basePitch[0] + Math.random() * (basePitch[1] - basePitch[0])) * pitchAdjustment,
        pitch_variance: 15 + Math.random() * 25,
        intensity_mean: (50 + Math.random() * 30) * intensityAdjustment,
        pause_count: Math.floor((3 + Math.random() * 5) * pauseAdjustment),
        speech_rate: (baseRate[0] + Math.random() * (baseRate[1] - baseRate[0])) / pitchAdjustment
      },
      emotional_markers: {
        valence: condition === 'depression' ? -0.7 + Math.random() * 0.4 : 
                condition === 'anxiety' ? -0.3 + Math.random() * 0.6 : 
                0.2 + Math.random() * 0.6,
        arousal: condition === 'anxiety' ? 0.6 + Math.random() * 0.4 : 
                condition === 'depression' ? -0.4 + Math.random() * 0.4 : 
                -0.2 + Math.random() * 0.8,
        dominance: condition === 'depression' ? -0.6 + Math.random() * 0.3 : 
                  -0.1 + Math.random() * 0.6,
        depression_indicators: condition === 'depression' ? 
          ['monotone', 'low energy', 'long pauses', 'reduced prosody'] : [],
        anxiety_indicators: condition === 'anxiety' ? 
          ['rapid speech', 'higher pitch', 'voice tremor', 'interrupted speech'] : []
      },
      linguistic_features: {
        negative_word_count: condition === 'depression' ? 3 + Math.floor(Math.random() * 5) : 
                           condition === 'anxiety' ? 2 + Math.floor(Math.random() * 3) : 
                           Math.floor(Math.random() * 2),
        total_words: transcript.split(' ').length,
        complexity_score: 0.5 + Math.random() * 0.5,
        fluency_disruptions: condition === 'anxiety' ? 2 + Math.floor(Math.random() * 4) : 
                           Math.floor(Math.random() * 2)
      },
      demographic_context: {
        age_group: ['18-25', '26-35', '36-45', '46-55', '56-65', '65+'][Math.floor(Math.random() * 6)],
        gender: ['male', 'female', 'other'][Math.floor(Math.random() * 3)],
        education_level: ['high_school', 'bachelor', 'master', 'doctorate'][Math.floor(Math.random() * 4)],
        cultural_background: template.ethnicity
      }
    };
  };

  const generateDataset = async () => {
    if (!user?.id) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to generate synthetic data.",
        variant: "destructive"
      });
      return;
    }

    if (!selectedEthnicity || !selectedCondition) {
      toast({
        title: "Selection Required",
        description: "Please select both ethnicity and condition.",
        variant: "destructive"
      });
      return;
    }

    setIsGenerating(true);
    
    try {
      const template = populationTemplates.find(t => t.ethnicity === selectedEthnicity);
      if (!template) {
        throw new Error('Population template not found');
      }

      const samples: SpeechSample[] = [];
      for (let i = 0; i < sampleCount; i++) {
        samples.push(generateSpeechSample(template, selectedCondition));
      }

      const dataset = {
        samples,
        metadata: {
          template,
          generation_date: new Date().toISOString()
        }
      };

      const { error } = await supabase
        .from('synthetic_speech_training_data')
        .insert({
          user_id: user.id,
          ethnicity: selectedEthnicity,
          condition: selectedCondition,
          sample_count: sampleCount,
          dataset: dataset as any // Type assertion to handle JSONB conversion
        });

      if (error) throw error;

      toast({
        title: "Dataset Generated",
        description: `Successfully generated ${sampleCount} speech samples for ${selectedEthnicity} population with ${selectedCondition} condition.`
      });

    } catch (error) {
      console.error('Error generating synthetic data:', error);
      toast({
        title: "Generation Failed",
        description: error instanceof Error ? error.message : "Failed to generate synthetic data",
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="h-6 w-6 text-purple-600" />
          Synthetic Speech Training Data Generator
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="ethnicity">Population Ethnicity</Label>
            <Select value={selectedEthnicity} onValueChange={setSelectedEthnicity}>
              <SelectTrigger>
                <SelectValue placeholder="Select ethnicity" />
              </SelectTrigger>
              <SelectContent>
                {populationTemplates.map((template) => (
                  <SelectItem key={template.ethnicity} value={template.ethnicity}>
                    {template.ethnicity} ({template.skin_type})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="condition">Neuropsychiatric Condition</Label>
            <Select value={selectedCondition} onValueChange={setSelectedCondition}>
              <SelectTrigger>
                <SelectValue placeholder="Select condition" />
              </SelectTrigger>
              <SelectContent>
                {conditions.map((condition) => (
                  <SelectItem key={condition} value={condition}>
                    {condition.replace('_', ' ').toUpperCase()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="sampleCount">Sample Count</Label>
            <Input
              type="number"
              value={sampleCount}
              onChange={(e) => setSampleCount(parseInt(e.target.value) || 100)}
              min={10}
              max={1000}
            />
          </div>
        </div>

        {selectedEthnicity && (
          <div className="p-4 bg-blue-50 rounded-lg">
            <h4 className="font-medium text-blue-900 mb-2">Population Characteristics</h4>
            {(() => {
              const template = populationTemplates.find(t => t.ethnicity === selectedEthnicity);
              return template ? (
                <div className="text-sm text-blue-800 space-y-1">
                  <p><strong>Skin Type:</strong> {template.skin_type}</p>
                  <p><strong>Dietary Habits:</strong> {template.dietary_habits.join(', ')}</p>
                  <p><strong>Speech Characteristics:</strong> {template.speech_characteristics.accent_markers.join(', ')}</p>
                  <p><strong>Common Conditions:</strong> {template.common_conditions.join(', ')}</p>
                </div>
              ) : null;
            })()}
          </div>
        )}

        <Button 
          onClick={generateDataset} 
          disabled={isGenerating || !selectedEthnicity || !selectedCondition}
          className="w-full bg-purple-600 hover:bg-purple-700"
        >
          {isGenerating ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Generating Dataset...
            </>
          ) : (
            <>
              <Brain className="h-4 w-4 mr-2" />
              Generate Synthetic Speech Dataset
            </>
          )}
        </Button>

        <div className="text-xs text-gray-600 mt-4">
          <h4 className="font-medium mb-2">Generated Features Include:</h4>
          <ul className="space-y-1">
            <li>• Prosodic features (pitch, intensity, pause patterns)</li>
            <li>• Emotional markers (valence, arousal, dominance)</li>
            <li>• Linguistic features (complexity, fluency disruptions)</li>
            <li>• Demographic context (age, gender, education, cultural background)</li>
            <li>• Population-specific biomarker adjustments</li>
            <li>• Condition-specific speech pattern variations</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default SyntheticSpeechDataGenerator;
