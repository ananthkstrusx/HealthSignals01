/**
 * CaregiverLinkingStep — Checks if caregiver is linked to patient via caregiver_seniors table.
 * Blocks scan if consent is not granted.
 */

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ShieldAlert, CheckCircle2, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface CaregiverLinkingStepProps {
  caregiverId: string;
  onLinked: () => void;
  onBack: () => void;
}

export function CaregiverLinkingStep({ caregiverId, onLinked, onBack }: CaregiverLinkingStepProps) {
  const [checking, setChecking] = useState(true);
  const [isLinked, setIsLinked] = useState(false);

  useEffect(() => {
    const checkLink = async () => {
      setChecking(true);
      try {
        const { data } = await supabase
          .from('caregiver_seniors')
          .select('consent_status')
          .eq('caregiver_id', caregiverId)
          .eq('consent_status', 'active')
          .limit(1);

        setIsLinked(!!(data && data.length > 0));
      } catch {
        setIsLinked(false);
      }
      setChecking(false);
    };
    checkLink();
  }, [caregiverId]);

  if (checking) {
    return (
      <Card className="border-[hsl(var(--united-gold))]/30">
        <CardContent className="py-12 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-[hsl(var(--united-gold))] mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">Checking caregiver-patient link…</p>
        </CardContent>
      </Card>
    );
  }

  if (isLinked) {
    return (
      <Card className="border-green-500/30">
        <CardContent className="py-8 text-center space-y-3">
          <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto" />
          <p className="font-semibold text-foreground">Patient consent verified</p>
          <Badge className="bg-green-600 text-white">🟨 Assisted Session</Badge>
          <p className="text-sm text-muted-foreground">You are authorized to assist with this scan.</p>
          <Button onClick={onLinked} className="bg-[hsl(var(--united-navy))] hover:bg-[hsl(var(--united-navy))]/90">
            Continue
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-destructive/30">
      <CardContent className="py-8 text-center space-y-3">
        <ShieldAlert className="h-12 w-12 text-destructive mx-auto" />
        <p className="font-semibold text-foreground">Patient consent required</p>
        <p className="text-sm text-muted-foreground max-w-sm mx-auto">
          The patient must grant you permission before you can assist. Please ask the patient to link you from their Senior Care consent panel.
        </p>
        <Button variant="outline" onClick={onBack}>← Go Back</Button>
      </CardContent>
    </Card>
  );
}
