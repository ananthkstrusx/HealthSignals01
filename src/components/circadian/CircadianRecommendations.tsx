
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Lightbulb, Sun, Moon, Activity, Clock, Zap, Heart, Brain } from 'lucide-react';
import { CircadianSignatureVector, RhythmAlignmentScore, UserChronotype } from '@/types/circadian';

interface CircadianRecommendationsProps {
  csvData: CircadianSignatureVector | null;
  raiScore: RhythmAlignmentScore | null;
  chronotype: UserChronotype | null;
}

const CircadianRecommendations: React.FC<CircadianRecommendationsProps> = ({
  csvData,
  raiScore,
  chronotype
}) => {
  const generateRecommendations = () => {
    const recommendations = [];

    // RAI Score based recommendations
    if (raiScore) {
      if (raiScore.rai_score < 0.6) {
        recommendations.push({
          category: 'Sleep Optimization',
          icon: Moon,
          priority: 'high',
          title: 'Establish Consistent Sleep Schedule',
          description: 'Your rhythm alignment is below optimal. Try going to bed and waking up at the same time every day, even on weekends.',
          actionItems: [
            'Set a fixed bedtime and wake time',
            'Create a relaxing bedtime routine',
            'Avoid screens 1 hour before bed'
          ]
        });
      }

      if (raiScore.rai_drift > 0.3) {
        recommendations.push({
          category: 'Rhythm Stability',
          icon: Clock,
          priority: 'high',
          title: 'Reduce Rhythm Drift',
          description: 'Your circadian rhythm is showing significant drift, which can impact sleep quality and energy levels.',
          actionItems: [
            'Maintain consistent meal times',
            'Limit caffeine after 2 PM',
            'Get 15-20 minutes of morning sunlight'
          ]
        });
      }

      if (raiScore.time_sparsity < 0.5) {
        recommendations.push({
          category: 'Activity Timing',
          icon: Activity,
          priority: 'medium',
          title: 'Optimize Activity Timing',
          description: 'Your daily activities show irregular timing patterns that may be disrupting your circadian rhythm.',
          actionItems: [
            'Schedule workouts at consistent times',
            'Take regular breaks during work',
            'Plan meals at regular intervals'
          ]
        });
      }
    }

    // CSV Data based recommendations
    if (csvData) {
      if (csvData.hrv_phase_drift > 0.25) {
        recommendations.push({
          category: 'Stress Management',
          icon: Heart,
          priority: 'medium',
          title: 'Improve Autonomic Balance',
          description: 'High HRV phase drift suggests autonomic nervous system stress. Focus on stress reduction techniques.',
          actionItems: [
            'Practice deep breathing exercises',
            'Try meditation or mindfulness',
            'Reduce caffeine intake'
          ]
        });
      }

      if (csvData.pulse_amplitude_variability > 0.35) {
        recommendations.push({
          category: 'Cardiovascular Health',
          icon: Heart,
          priority: 'medium',
          title: 'Support Cardiovascular Rhythm',
          description: 'High pulse amplitude variability may indicate cardiovascular stress affecting your circadian rhythm.',
          actionItems: [
            'Incorporate regular aerobic exercise',
            'Monitor blood pressure regularly',
            'Limit alcohol consumption'
          ]
        });
      }

      if (csvData.time_of_day_entropy > 0.40) {
        recommendations.push({
          category: 'Routine Optimization',
          icon: Clock,
          priority: 'high',
          title: 'Create Predictable Daily Patterns',
          description: 'High entropy indicates irregular daily patterns that disrupt circadian rhythm consistency.',
          actionItems: [
            'Establish fixed meal times',
            'Create consistent work schedules',
            'Maintain regular social activities'
          ]
        });
      }
    }

    // Chronotype-specific recommendations
    if (chronotype) {
      if (chronotype.chronotype_class === 'morning') {
        recommendations.push({
          category: 'Morning Chronotype',
          icon: Sun,
          priority: 'low',
          title: 'Optimize Your Morning Peak',
          description: 'As a morning person, maximize your natural energy patterns.',
          actionItems: [
            'Schedule important tasks before 10 AM',
            'Get bright light exposure immediately upon waking',
            'Avoid late evening commitments'
          ]
        });
      } else if (chronotype.chronotype_class === 'evening') {
        recommendations.push({
          category: 'Evening Chronotype',
          icon: Moon,
          priority: 'low',
          title: 'Work with Your Natural Rhythm',
          description: 'As an evening person, align your schedule with your natural energy peaks.',
          actionItems: [
            'Schedule important tasks for late morning/afternoon',
            'Use bright light therapy in the morning',
            'Maintain consistent sleep schedule despite late preference'
          ]
        });
      }
    }

    // General recommendations if no specific issues
    if (recommendations.length === 0) {
      recommendations.push({
        category: 'Maintenance',
        icon: Zap,
        priority: 'low',
        title: 'Maintain Your Excellent Rhythm',
        description: 'Your circadian rhythm is well-aligned. Continue your current healthy habits.',
        actionItems: [
          'Continue consistent sleep schedule',
          'Maintain regular exercise routine',
          'Keep up with healthy light exposure patterns'
        ]
      });
    }

    return recommendations;
  };

  const recommendations = generateRecommendations();

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Lightbulb className="h-5 w-5 text-yellow-600" />
          Personalized Recommendations
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {recommendations.map((rec, index) => {
            const IconComponent = rec.icon;
            return (
              <div key={index} className="border rounded-lg p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <IconComponent className="h-5 w-5 text-blue-600" />
                    <div>
                      <h4 className="font-medium">{rec.title}</h4>
                      <p className="text-sm text-gray-600">{rec.category}</p>
                    </div>
                  </div>
                  <Badge className={getPriorityColor(rec.priority)}>
                    {rec.priority} priority
                  </Badge>
                </div>
                
                <p className="text-sm text-gray-700">{rec.description}</p>
                
                <div className="space-y-2">
                  <h5 className="text-sm font-medium">Action Items:</h5>
                  <ul className="text-sm text-gray-600 space-y-1">
                    {rec.actionItems.map((item, itemIndex) => (
                      <li key={itemIndex} className="flex items-start gap-2">
                        <span className="text-blue-600">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};

export default CircadianRecommendations;
