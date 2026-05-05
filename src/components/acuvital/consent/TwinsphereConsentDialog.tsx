/**
 * Twinsphere Consent Dialog
 * 
 * Implements Prompt 3: Consent & Governance Engine
 * 
 * Features:
 * - Explicit opt-in for Twinsphere modeling
 * - Category-level consent controls
 * - Clear explanations of what data is shared
 * - Time-bound consent option
 * - Mobile-optimized, United Airlines themed
 */

import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Brain,
  Shield,
  Eye,
  Heart,
  Activity,
  Zap,
  Clock,
  Info,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// =====================================================
// TYPES
// =====================================================

export interface ConsentOptions {
  categories: string[];
  allowLongitudinalLearning: boolean;
  allowModeledInsights: boolean;
  allowAiInterpretation: boolean;
  expiresAt?: string;
}

interface TwinsphereConsentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGrant: (options: ConsentOptions) => void;
  isLoading?: boolean;
}

// =====================================================
// CATEGORY CONFIG
// =====================================================

const CONSENT_CATEGORIES = [
  {
    id: 'vital',
    label: 'Vital Signs',
    description: 'Heart rate, blood pressure, SpO2, respiratory rate, temperature',
    icon: Heart,
    recommended: true,
  },
  {
    id: 'metabolic',
    label: 'Metabolic Markers',
    description: 'Glucose, HbA1c, cholesterol estimates',
    icon: Activity,
    recommended: true,
  },
  {
    id: 'derived',
    label: 'Derived Signals (HRV)',
    description: 'Heart rate variability, autonomic indices',
    icon: Zap,
    recommended: true,
  },
  {
    id: 'composite',
    label: 'Composite Indices',
    description: 'Stress, recovery, fatigue, cardiovascular strain',
    icon: Brain,
    recommended: false,
  },
  {
    id: 'contextual',
    label: 'Contextual Data',
    description: 'Activity-adjusted baselines, circadian patterns',
    icon: Clock,
    recommended: false,
  },
];

// =====================================================
// COMPONENT
// =====================================================

export function TwinsphereConsentDialog({
  open,
  onOpenChange,
  onGrant,
  isLoading,
}: TwinsphereConsentDialogProps) {
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    CONSENT_CATEGORIES.filter(c => c.recommended).map(c => c.id)
  );
  const [allowLongitudinal, setAllowLongitudinal] = useState(true);
  const [allowInsights, setAllowInsights] = useState(true);
  const [allowAI, setAllowAI] = useState(true);
  const [timeBound, setTimeBound] = useState(false);
  
  const toggleCategory = (categoryId: string) => {
    setSelectedCategories(prev =>
      prev.includes(categoryId)
        ? prev.filter(c => c !== categoryId)
        : [...prev, categoryId]
    );
  };
  
  const handleGrant = () => {
    const expiresAt = timeBound
      ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30 days
      : undefined;
    
    onGrant({
      categories: selectedCategories,
      allowLongitudinalLearning: allowLongitudinal,
      allowModeledInsights: allowInsights,
      allowAiInterpretation: allowAI,
      expiresAt,
    });
  };
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] p-0">
        {/* Header */}
        <DialogHeader className="p-6 pb-4 bg-gradient-to-br from-[hsl(var(--united-navy))] to-[hsl(var(--united-navy))]/90 text-white rounded-t-lg">
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Brain className="h-5 w-5 text-[hsl(var(--united-gold))]" />
            Enable Digital Twin
          </DialogTitle>
          <DialogDescription className="text-white/80 text-sm">
            Twinsphere creates a personalized health model from your calibrated AcuVital One data.
          </DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="max-h-[60vh]">
          <div className="p-6 space-y-6">
            {/* Safety Notice */}
            <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800">
              <div className="flex gap-2">
                <Shield className="h-4 w-4 text-blue-600 flex-shrink-0 mt-0.5" />
                <div className="text-xs text-blue-800 dark:text-blue-300">
                  <p className="font-medium mb-1">What This Means</p>
                  <ul className="space-y-1 text-blue-600 dark:text-blue-400">
                    <li>• Only calibrated data with confidence scores is shared</li>
                    <li>• All outputs are modeled and advisory only</li>
                    <li>• You can disable or delete anytime</li>
                    <li>• Your data is never shared with third parties</li>
                  </ul>
                </div>
              </div>
            </div>
            
            {/* Category Selection */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium">Data Categories</h4>
                <Badge variant="secondary" className="text-xs">
                  {selectedCategories.length} selected
                </Badge>
              </div>
              
              <div className="space-y-2">
                {CONSENT_CATEGORIES.map((category) => {
                  const Icon = category.icon;
                  const isSelected = selectedCategories.includes(category.id);
                  
                  return (
                    <button
                      key={category.id}
                      onClick={() => toggleCategory(category.id)}
                      className={cn(
                        "w-full p-3 rounded-lg border text-left transition-all",
                        isSelected
                          ? "border-[hsl(var(--united-gold))] bg-[hsl(var(--united-gold))]/5"
                          : "border-muted hover:border-muted-foreground/30"
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <div className={cn(
                          "p-1.5 rounded",
                          isSelected ? "bg-[hsl(var(--united-gold))]/20" : "bg-muted"
                        )}>
                          <Icon className={cn(
                            "h-4 w-4",
                            isSelected ? "text-[hsl(var(--united-gold))]" : "text-muted-foreground"
                          )} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">{category.label}</span>
                            {category.recommended && (
                              <Badge variant="outline" className="text-[10px]">Recommended</Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {category.description}
                          </p>
                        </div>
                        <div className="flex-shrink-0">
                          {isSelected ? (
                            <CheckCircle2 className="h-5 w-5 text-[hsl(var(--united-gold))]" />
                          ) : (
                            <div className="h-5 w-5 rounded-full border-2 border-muted" />
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
            
            <Separator />
            
            {/* Advanced Options */}
            <div className="space-y-4">
              <h4 className="text-sm font-medium">Advanced Options</h4>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <div className="flex items-center gap-2">
                    <Eye className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <Label className="text-sm">Longitudinal Learning</Label>
                      <p className="text-xs text-muted-foreground">
                        Improve model over time
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={allowLongitudinal}
                    onCheckedChange={setAllowLongitudinal}
                  />
                </div>
                
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <div className="flex items-center gap-2">
                    <Info className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <Label className="text-sm">Modeled Insights</Label>
                      <p className="text-xs text-muted-foreground">
                        Receive advisory interpretations
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={allowInsights}
                    onCheckedChange={setAllowInsights}
                  />
                </div>
                
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <div className="flex items-center gap-2">
                    <Brain className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <Label className="text-sm">AI Interpretation</Label>
                      <p className="text-xs text-muted-foreground">
                        Enhanced explanations
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={allowAI}
                    onCheckedChange={setAllowAI}
                  />
                </div>
                
                <div className="flex items-center justify-between p-3 rounded-lg border border-dashed">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <Label className="text-sm">Time-Bound (30 days)</Label>
                      <p className="text-xs text-muted-foreground">
                        Auto-expires after 30 days
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={timeBound}
                    onCheckedChange={setTimeBound}
                  />
                </div>
              </div>
            </div>
          </div>
        </ScrollArea>
        
        {/* Footer */}
        <DialogFooter className="p-6 pt-4 border-t">
          <div className="w-full space-y-3">
            {selectedCategories.length === 0 && (
              <div className="flex items-center gap-2 text-amber-600 text-xs">
                <AlertTriangle className="h-4 w-4" />
                Select at least one category to enable
              </div>
            )}
            
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 bg-[hsl(var(--united-navy))] hover:bg-[hsl(var(--united-navy))]/90"
                onClick={handleGrant}
                disabled={selectedCategories.length === 0 || isLoading}
              >
                {isLoading ? 'Enabling...' : 'Enable Digital Twin'}
              </Button>
            </div>
            
            <p className="text-center text-[10px] text-muted-foreground">
              By enabling, you agree to our Digital Twin Terms of Service
            </p>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default TwinsphereConsentDialog;
