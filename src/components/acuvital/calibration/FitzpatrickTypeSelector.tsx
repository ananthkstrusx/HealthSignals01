/**
 * Fitzpatrick Type Selector Component
 * 
 * Allows users to select their Fitzpatrick skin type for optical normalization.
 * This improves rPPG signal accuracy across different skin tones.
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Palette, Check, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

// Fitzpatrick skin type definitions
const FITZPATRICK_TYPES = [
  { 
    type: 'I', 
    label: 'Type I', 
    description: 'Very fair, always burns, never tans',
    color: 'bg-[#FFE5D9]',
    textColor: 'text-gray-900',
  },
  { 
    type: 'II', 
    label: 'Type II', 
    description: 'Fair, usually burns, tans minimally',
    color: 'bg-[#FFD4C4]',
    textColor: 'text-gray-900',
  },
  { 
    type: 'III', 
    label: 'Type III', 
    description: 'Medium, sometimes burns, tans uniformly',
    color: 'bg-[#E0B89D]',
    textColor: 'text-gray-900',
  },
  { 
    type: 'IV', 
    label: 'Type IV', 
    description: 'Olive, rarely burns, tans easily',
    color: 'bg-[#C99B72]',
    textColor: 'text-white',
  },
  { 
    type: 'V', 
    label: 'Type V', 
    description: 'Brown, very rarely burns, tans very easily',
    color: 'bg-[#8D5524]',
    textColor: 'text-white',
  },
  { 
    type: 'VI', 
    label: 'Type VI', 
    description: 'Dark brown/black, never burns',
    color: 'bg-[#3D2314]',
    textColor: 'text-white',
  },
];

interface FitzpatrickTypeSelectorProps {
  onSaved?: () => void;
}

export function FitzpatrickTypeSelector({ onSaved }: FitzpatrickTypeSelectorProps) {
  const { user } = useAuth();
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [savedType, setSavedType] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Load existing selection
  useEffect(() => {
    const loadSavedType = async () => {
      if (!user?.id) {
        setIsLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('acuvital_calibrations')
          .select('reference_value')
          .eq('user_id', user.id)
          .eq('metric_type', 'fitzpatrick_type')
          .maybeSingle();

        if (!error && data?.reference_value) {
          const type = `${data.reference_value}`;
          setSelectedType(type);
          setSavedType(type);
        }
      } catch (err) {
        console.error('[FitzpatrickSelector] Load error:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadSavedType();
  }, [user?.id]);

  const handleSave = async () => {
    if (!user?.id || !selectedType) {
      toast.error('Please select a skin type');
      return;
    }

    setIsSaving(true);

    try {
      const { error } = await supabase.from('acuvital_calibrations').upsert({
        user_id: user.id,
        metric_type: 'fitzpatrick_type',
        reference_value: parseInt(selectedType.replace('I', '').length > 0 ? 
          (selectedType === 'I' ? 1 : selectedType === 'II' ? 2 : selectedType === 'III' ? 3 : 
           selectedType === 'IV' ? 4 : selectedType === 'V' ? 5 : 6).toString() : '1'),
        calibration_type: 'skin_type',
        source: 'user_selection',
        created_at: new Date().toISOString(),
      }, {
        onConflict: 'user_id,metric_type',
      });

      if (error) throw error;

      setSavedType(selectedType);
      toast.success('Fitzpatrick type saved');
      
      // Dispatch event
      window.dispatchEvent(new CustomEvent('acuvital-calibration-updated', {
        detail: { metrics: ['fitzpatrick_type'], source: 'fitzpatrick_selector' }
      }));

      onSaved?.();
    } catch (err) {
      console.error('[FitzpatrickSelector] Save error:', err);
      toast.error('Failed to save skin type');
    } finally {
      setIsSaving(false);
    }
  };

  const hasUnsavedChanges = selectedType !== savedType;

  return (
    <Card className="border-united-gold/30">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Palette className="h-5 w-5 text-united-gold" />
            <div>
              <CardTitle className="text-lg text-united-navy">
                Fitzpatrick Skin Type
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Improves optical signal accuracy for rPPG measurements
              </CardDescription>
            </div>
          </div>
          {savedType && (
            <Badge 
              variant="outline" 
              className="bg-united-gold/20 text-united-navy border-united-gold"
            >
              <Check className="h-3 w-3 mr-1" />
              Calibrated
            </Badge>
          )}
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Info banner */}
        <div className="p-3 bg-united-blue-muted/30 rounded-lg flex items-start gap-2">
          <Info className="h-4 w-4 text-united-navy mt-0.5 flex-shrink-0" />
          <p className="text-xs text-muted-foreground">
            Melanin affects how light is absorbed by skin. Selecting your Fitzpatrick type 
            helps the ML model normalize optical signals for more accurate vital estimates.
          </p>
        </div>

        {/* Type selector */}
        <RadioGroup
          value={selectedType || ''}
          onValueChange={setSelectedType}
          className="grid grid-cols-2 sm:grid-cols-3 gap-3"
          disabled={isLoading}
        >
          {FITZPATRICK_TYPES.map((ft) => (
            <div key={ft.type}>
              <RadioGroupItem
                value={ft.type}
                id={`fitz-${ft.type}`}
                className="peer sr-only"
              />
              <Label
                htmlFor={`fitz-${ft.type}`}
                className={cn(
                  "flex flex-col items-center gap-2 p-3 rounded-lg border-2 cursor-pointer transition-all",
                  "hover:border-united-gold/50",
                  selectedType === ft.type 
                    ? "border-united-gold bg-united-gold/10" 
                    : "border-muted"
                )}
              >
                <div 
                  className={cn(
                    "w-12 h-12 rounded-full flex items-center justify-center font-bold",
                    ft.color,
                    ft.textColor
                  )}
                >
                  {ft.type}
                </div>
                <span className="text-xs font-medium text-united-navy">
                  {ft.label}
                </span>
                <span className="text-[10px] text-muted-foreground text-center leading-tight">
                  {ft.description}
                </span>
              </Label>
            </div>
          ))}
        </RadioGroup>

        {/* Save button */}
        <div className="flex justify-end pt-2 border-t">
          <Button
            size="sm"
            onClick={handleSave}
            disabled={isSaving || !selectedType || !hasUnsavedChanges}
            className="gap-1 bg-united-gold text-united-navy hover:bg-united-gold/90"
          >
            <Check className="h-3 w-3" />
            {isSaving ? 'Saving...' : savedType ? 'Update' : 'Save'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default FitzpatrickTypeSelector;
