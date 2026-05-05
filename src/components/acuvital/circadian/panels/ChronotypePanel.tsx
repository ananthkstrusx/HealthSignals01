/**
 * Chronotype Panel
 * 
 * Chronotype assessment and modulation controls
 * Visual indicators with Sun/Moon icons
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Sun, Moon, Sunrise, Shield, Calendar, Globe } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { UserChronotype, CircadianRhythmSession } from '@/types/circadian';
import type { ChronotypeClass } from '../types/CircadianTileTypes';

interface ChronotypePanelProps {
  chronotype: UserChronotype | null;
  sessions: CircadianRhythmSession[];
  onChronotypeUpdate?: (chronotype: ChronotypeClass) => Promise<void>;
}

const chronotypeOptions: { value: ChronotypeClass; label: string; icon: typeof Sun; color: string }[] = [
  { value: 'morning', label: 'Morning Lark', icon: Sunrise, color: 'text-amber-500' },
  { value: 'intermediate', label: 'Intermediate', icon: Sun, color: 'text-blue-500' },
  { value: 'evening', label: 'Night Owl', icon: Moon, color: 'text-indigo-500' },
];

export function ChronotypePanel({ chronotype, sessions, onChronotypeUpdate }: ChronotypePanelProps) {
  const [isUpdating, setIsUpdating] = useState(false);
  const [culturalMode, setCulturalMode] = useState<string | null>(null);
  
  const currentChronotype = chronotype?.chronotype_class || 'intermediate';
  
  // Calculate session distribution
  const sessionDistribution = {
    morning: sessions.filter(s => s.session_type === 'morning').length,
    midday: sessions.filter(s => s.session_type === 'midday').length,
    evening: sessions.filter(s => s.session_type === 'evening').length,
  };
  
  const totalSessions = sessions.length || 1;
  
  const handleChronotypeChange = async (newChronotype: ChronotypeClass) => {
    if (!onChronotypeUpdate || newChronotype === currentChronotype) return;
    
    setIsUpdating(true);
    try {
      await onChronotypeUpdate(newChronotype);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Current Chronotype */}
      <Card className="border-united-gold/30 bg-united-blue-muted/20">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-lg text-united-navy flex items-center gap-2">
                <Moon className="h-5 w-5 text-united-gold" />
                Chronotype Assessment
              </CardTitle>
              <CardDescription className="text-xs mt-1">
                Your natural rhythm pattern based on 7-day Bayesian clustering
              </CardDescription>
            </div>
            {chronotype?.confidence_score && (
              <Badge variant="outline" className="border-united-gold text-xs">
                {chronotype.confidence_score >= 0.7 ? 'High' : 
                 chronotype.confidence_score >= 0.4 ? 'Medium' : 'Low'} Confidence
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {/* Chronotype Selection */}
          <div className="grid grid-cols-3 gap-2 mb-4">
            {chronotypeOptions.map((option) => {
              const Icon = option.icon;
              const isSelected = currentChronotype === option.value;
              
              return (
                <button
                  key={option.value}
                  onClick={() => handleChronotypeChange(option.value)}
                  disabled={isUpdating}
                  className={cn(
                    "flex flex-col items-center p-4 rounded-lg border-2 transition-all",
                    "hover:shadow-md focus:outline-none focus:ring-2 focus:ring-united-gold/50",
                    isSelected
                      ? "bg-united-navy text-white border-united-gold"
                      : "bg-white dark:bg-card border-united-blue-light hover:border-united-gold",
                    isUpdating && "opacity-50 cursor-wait"
                  )}
                >
                  <Icon className={cn(
                    "h-8 w-8 mb-2",
                    isSelected ? "text-united-gold" : option.color
                  )} />
                  <span className={cn(
                    "text-sm font-medium text-center",
                    isSelected ? "text-white" : "text-united-navy dark:text-foreground"
                  )}>
                    {option.label}
                  </span>
                </button>
              );
            })}
          </div>
          
          {chronotype?.last_assessment_date && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Calendar className="h-3 w-3" />
              <span>Last assessed: {new Date(chronotype.last_assessment_date).toLocaleDateString()}</span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Session Distribution */}
      <Card className="border-united-blue-light/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-united-navy flex items-center gap-2">
            <Sun className="h-4 w-4 text-united-gold" />
            Session Distribution
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {/* Morning */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="flex items-center gap-1.5">
                  <Sunrise className="h-3 w-3 text-amber-500" />
                  Morning (Before 12 PM)
                </span>
                <span className="text-muted-foreground">{sessionDistribution.morning} sessions</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-amber-400 rounded-full transition-all"
                  style={{ width: `${(sessionDistribution.morning / totalSessions) * 100}%` }}
                />
              </div>
            </div>
            
            {/* Midday */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="flex items-center gap-1.5">
                  <Sun className="h-3 w-3 text-blue-500" />
                  Midday (12 PM - 6 PM)
                </span>
                <span className="text-muted-foreground">{sessionDistribution.midday} sessions</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-blue-400 rounded-full transition-all"
                  style={{ width: `${(sessionDistribution.midday / totalSessions) * 100}%` }}
                />
              </div>
            </div>
            
            {/* Evening */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="flex items-center gap-1.5">
                  <Moon className="h-3 w-3 text-indigo-500" />
                  Evening (After 6 PM)
                </span>
                <span className="text-muted-foreground">{sessionDistribution.evening} sessions</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-indigo-400 rounded-full transition-all"
                  style={{ width: `${(sessionDistribution.evening / totalSessions) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Cultural/Faith Adjustments */}
      <Card className="border-united-blue-light/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-united-navy flex items-center gap-2">
            <Globe className="h-4 w-4 text-united-gold" />
            Cultural Adjustments
          </CardTitle>
          <CardDescription className="text-xs">
            Shift ideal phase windows for structured routines
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label htmlFor="ramadan-mode" className="text-sm">Ramadan Mode</Label>
              <Switch 
                id="ramadan-mode"
                checked={culturalMode === 'ramadan'}
                onCheckedChange={(checked) => setCulturalMode(checked ? 'ramadan' : null)}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="sabbath-mode" className="text-sm">Sabbath Mode</Label>
              <Switch 
                id="sabbath-mode"
                checked={culturalMode === 'sabbath'}
                onCheckedChange={(checked) => setCulturalMode(checked ? 'sabbath' : null)}
              />
            </div>
            {culturalMode && (
              <p className="text-xs text-muted-foreground bg-united-blue-muted/30 p-2 rounded">
                Template phase windows adjusted for {culturalMode === 'ramadan' ? 'Ramadan' : 'Sabbath'} routines.
                Physiological expectations preserved without health judgments.
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Compliance Footer */}
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground px-1">
        <Shield className="h-3 w-3" />
        <span>AI Estimate – Not for Diagnostics</span>
      </div>
    </div>
  );
}

export default ChronotypePanel;
