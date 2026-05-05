/**
 * Nudging Panel
 * 
 * Displays gentle circadian rhythm recommendations
 * No clinical language - behavioral suggestions only
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Lightbulb, 
  Sun, 
  Moon, 
  Activity, 
  Heart,
  ThumbsUp,
  ThumbsDown,
  Shield,
  Sparkles
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { CircadianNudgingRecommendation, RhythmAlignmentScore } from '@/types/circadian';

interface NudgingPanelProps {
  nudges: CircadianNudgingRecommendation[];
  raiScore: RhythmAlignmentScore | null;
  onNudgeResponse?: (nudgeId: string, response: 'helpful' | 'not_helpful') => void;
}

const typeConfig: Record<string, { icon: typeof Sun; color: string }> = {
  light_exposure: { icon: Sun, color: 'bg-amber-100 text-amber-700' },
  sleep_hygiene: { icon: Moon, color: 'bg-indigo-100 text-indigo-700' },
  activity_timing: { icon: Activity, color: 'bg-blue-100 text-blue-700' },
  mood_support: { icon: Heart, color: 'bg-pink-100 text-pink-700' },
};

export function NudgingPanel({ nudges, raiScore, onNudgeResponse }: NudgingPanelProps) {
  const [respondedNudges, setRespondedNudges] = useState<Set<string>>(new Set());
  
  // Filter active nudges and sort by priority
  const activeNudges = nudges
    .filter(n => n.is_active)
    .sort((a, b) => b.priority - a.priority);
  
  const handleResponse = (nudgeId: string, response: 'helpful' | 'not_helpful') => {
    setRespondedNudges(prev => new Set([...prev, nudgeId]));
    onNudgeResponse?.(nudgeId, response);
  };

  // Generate contextual nudges based on RAI if no active nudges
  const getContextualNudges = () => {
    if (!raiScore) return [];
    
    const contextual = [];
    
    if (raiScore.rai_score < 0.5) {
      contextual.push({
        id: 'ctx-1',
        type: 'light_exposure',
        description: 'Consider getting natural light exposure within the first hour of waking',
        priority: 3,
        category: 'Morning Routine'
      });
    }
    
    if (raiScore.chronotype_class === 'evening') {
      contextual.push({
        id: 'ctx-2',
        type: 'sleep_hygiene',
        description: 'Dim screens and bright lights 1-2 hours before your target sleep time',
        priority: 2,
        category: 'Evening Wind-Down'
      });
    }
    
    return contextual;
  };
  
  const contextualNudges = activeNudges.length === 0 ? getContextualNudges() : [];
  const displayNudges = activeNudges.length > 0 ? activeNudges : contextualNudges;

  return (
    <div className="space-y-4">
      {/* Header */}
      <Card className="border-united-gold/30 bg-united-blue-muted/20">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-lg text-united-navy flex items-center gap-2">
                <Lightbulb className="h-5 w-5 text-united-gold" />
                Rhythm Nudges
              </CardTitle>
              <CardDescription className="text-xs mt-1">
                Gentle suggestions to support your natural rhythms
              </CardDescription>
            </div>
            {activeNudges.length > 0 && (
              <Badge variant="outline" className="border-united-gold">
                {activeNudges.length} Active
              </Badge>
            )}
          </div>
        </CardHeader>
      </Card>

      {/* Nudge Cards */}
      {displayNudges.length === 0 ? (
        <Card className="border-united-blue-light/50">
          <CardContent className="py-8 text-center">
            <Sparkles className="h-12 w-12 mx-auto text-united-gold/30 mb-3" />
            <p className="text-sm text-muted-foreground">Your rhythms are well-aligned</p>
            <p className="text-xs text-muted-foreground mt-1">
              No specific nudges needed at this time
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {displayNudges.map((nudge: any) => {
            const config = typeConfig[nudge.recommendation_type || nudge.type] || typeConfig.light_exposure;
            const Icon = config.icon;
            const hasResponded = respondedNudges.has(nudge.id);
            
            return (
              <Card 
                key={nudge.id} 
                className={cn(
                  "border-united-blue-light/50 transition-all",
                  hasResponded && "opacity-60"
                )}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    {/* Type Icon */}
                    <div className={cn("p-2 rounded-lg shrink-0", config.color.split(' ')[0])}>
                      <Icon className={cn("h-4 w-4", config.color.split(' ')[1])} />
                    </div>
                    
                    {/* Nudge Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge 
                          variant="outline" 
                          className="text-xs capitalize"
                        >
                          {(nudge.behavioral_category || nudge.category || nudge.recommendation_type || nudge.type).replace('_', ' ')}
                        </Badge>
                        {nudge.priority >= 3 && (
                          <Badge className="text-xs bg-united-gold text-united-navy">
                            Priority
                          </Badge>
                        )}
                      </div>
                      
                      <p className="text-sm text-united-navy dark:text-foreground">
                        {nudge.description}
                      </p>
                      
                      {/* Response Buttons */}
                      {!hasResponded && onNudgeResponse && (
                        <div className="flex items-center gap-2 mt-3">
                          <span className="text-xs text-muted-foreground">Was this helpful?</span>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 px-2 gap-1"
                            onClick={() => handleResponse(nudge.id, 'helpful')}
                          >
                            <ThumbsUp className="h-3 w-3" />
                            Yes
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 px-2 gap-1"
                            onClick={() => handleResponse(nudge.id, 'not_helpful')}
                          >
                            <ThumbsDown className="h-3 w-3" />
                            No
                          </Button>
                        </div>
                      )}
                      
                      {hasResponded && (
                        <p className="text-xs text-green-600 mt-2">
                          Thank you for your feedback
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Compliance Footer */}
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground px-1">
        <Shield className="h-3 w-3" />
        <span>AI Estimate – Not for Diagnostics. These are behavioral suggestions only.</span>
      </div>
    </div>
  );
}

export default NudgingPanel;
