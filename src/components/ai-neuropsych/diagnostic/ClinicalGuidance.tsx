import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Brain, Heart, Zap, Stethoscope } from 'lucide-react';

interface GuidanceItem {
  category: string;
  icon: React.ReactNode;
  items: Array<{
    title: string;
    description: string;
    priority: 'high' | 'medium' | 'low';
    actioned: boolean;
  }>;
}

export const ClinicalGuidance: React.FC = () => {
  const guidanceCategories: GuidanceItem[] = [
    {
      category: 'Cognitive Health',
      icon: <Brain className="h-4 w-4" />,
      items: [
        {
          title: 'Cognitive Load Assessment',
          description: 'Elevated theta/beta ratio suggests attention modulation assessment needed',
          priority: 'medium',
          actioned: false
        }
      ]
    },
    {
      category: 'Affective Health',
      icon: <Heart className="h-4 w-4" />,
      items: [
        {
          title: 'Stress Management Intervention',
          description: 'HRV reduction and facial stress markers indicate need for stress reduction',
          priority: 'high',
          actioned: false
        }
      ]
    },
    {
      category: 'Neural Health',
      icon: <Zap className="h-4 w-4" />,
      items: [
        {
          title: 'EEG Follow-up',
          description: 'Monitor cognitive load patterns in 2-week interval',
          priority: 'medium',
          actioned: false
        }
      ]
    },
    {
      category: 'Next Steps',
      icon: <Stethoscope className="h-4 w-4" />,
      items: [
        {
          title: 'Lifestyle Counseling',
          description: 'Sleep hygiene, exercise routine for HRV improvement',
          priority: 'medium',
          actioned: false
        },
        {
          title: 'Medication Review',
          description: 'Consider if current medications affecting cognitive performance',
          priority: 'low',
          actioned: false
        }
      ]
    }
  ];

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'destructive';
      case 'medium': return 'default';
      default: return 'secondary';
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base sm:text-lg">Clinical Guidance & Recommendations</CardTitle>
        <CardDescription className="text-xs sm:text-sm">
          LLM-generated clinical action items
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {guidanceCategories.map((category, catIdx) => (
          <div key={catIdx} className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold">
              {category.icon}
              <span>{category.category}</span>
            </div>
            <div className="space-y-2 pl-6 border-l-2 border-muted">
              {category.items.map((item, itemIdx) => (
                <div key={itemIdx} className="space-y-2 pb-3">
                  <div className="flex items-start gap-3">
                    <Checkbox 
                      id={`item-${catIdx}-${itemIdx}`}
                      checked={item.actioned}
                      className="mt-1"
                    />
                    <div className="flex-1 space-y-1">
                      <label 
                        htmlFor={`item-${catIdx}-${itemIdx}`}
                        className="text-sm font-medium leading-none cursor-pointer flex items-center gap-2 flex-wrap"
                      >
                        {item.title}
                        <Badge variant={getPriorityColor(item.priority)} className="text-xs">
                          {item.priority}
                        </Badge>
                      </label>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};
