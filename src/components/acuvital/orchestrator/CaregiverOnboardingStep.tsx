/**
 * CaregiverOnboardingStep — 6-step mandatory caregiver onboarding form.
 * Matches spec section 5.3.
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck, AlertTriangle } from 'lucide-react';
import type { CaregiverOnboardingData } from '@/hooks/acuvital/useOrchestrationAgent';

interface CaregiverOnboardingStepProps {
  onComplete: (data: CaregiverOnboardingData) => void;
  onBack: () => void;
  saving?: boolean;
}

const SUB_STEPS = ['Identity', 'Context', 'Capability', 'Safety', 'Consent', 'Complete'];

export function CaregiverOnboardingStep({ onComplete, onBack, saving }: CaregiverOnboardingStepProps) {
  const [subStep, setSubStep] = useState(0);
  const [data, setData] = useState<CaregiverOnboardingData>({
    fullName: '',
    country: '',
    region: '',
    relationshipToPatient: '',
    facilityId: '',
    caregiverFrequency: '',
    careSetting: '',
    involvementLevel: '',
    comfortableInstructions: false,
    comfortablePositioning: false,
    comfortableStopping: false,
    safetyAcknowledged: false,
    consentBoundaryAcknowledged: false,
  });

  const update = (partial: Partial<CaregiverOnboardingData>) =>
    setData(d => ({ ...d, ...partial }));

  const canNext = (): boolean => {
    switch (subStep) {
      case 0: return data.fullName.trim().length > 0 && data.relationshipToPatient.length > 0;
      case 1: return true; // context is optional
      case 2: return true; // capability is optional (used for adaptation)
      case 3: return data.safetyAcknowledged;
      case 4: return data.consentBoundaryAcknowledged;
      default: return true;
    }
  };

  const handleNext = () => {
    if (subStep < SUB_STEPS.length - 1) {
      setSubStep(s => s + 1);
    }
  };

  const handleBack = () => {
    if (subStep > 0) {
      setSubStep(s => s - 1);
    } else {
      onBack();
    }
  };

  const handleFinish = () => {
    onComplete(data);
  };

  const progressPercent = ((subStep + 1) / SUB_STEPS.length) * 100;

  return (
    <Card className="border-[hsl(var(--united-gold))]/30">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg text-foreground">Caregiver Onboarding</CardTitle>
            <CardDescription>Step {subStep + 1} of {SUB_STEPS.length}: {SUB_STEPS[subStep]}</CardDescription>
          </div>
          <Badge variant="outline" className="border-[hsl(var(--united-gold))] text-foreground">
            🟦 Assistive Role
          </Badge>
        </div>
        <Progress value={progressPercent} className="h-1.5 mt-2" />
      </CardHeader>
      <CardContent className="space-y-4">
        {subStep === 0 && (
          <div className="space-y-4">
            <div>
              <Label htmlFor="fullName">Full Name (or Facility ID)</Label>
              <Input id="fullName" value={data.fullName} onChange={e => update({ fullName: e.target.value })} placeholder="Your full name" maxLength={100} />
            </div>
            <div>
              <Label htmlFor="country">Country / Region</Label>
              <div className="grid grid-cols-2 gap-2">
                <Input id="country" value={data.country ?? ''} onChange={e => update({ country: e.target.value })} placeholder="Country" maxLength={60} />
                <Input value={data.region ?? ''} onChange={e => update({ region: e.target.value })} placeholder="Region / State" maxLength={60} />
              </div>
            </div>
            <div>
              <Label>Relationship to Patient</Label>
              <Select value={data.relationshipToPatient} onValueChange={v => update({ relationshipToPatient: v })}>
                <SelectTrigger><SelectValue placeholder="Select relationship" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="family">Family Member</SelectItem>
                  <SelectItem value="friend">Friend</SelectItem>
                  <SelectItem value="paid_caregiver">Paid Caregiver</SelectItem>
                  <SelectItem value="facility_staff">Facility Staff</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {(data.relationshipToPatient === 'facility_staff' || data.relationshipToPatient === 'paid_caregiver') && (
              <div>
                <Label htmlFor="facilityId">Facility ID (optional)</Label>
                <Input id="facilityId" value={data.facilityId ?? ''} onChange={e => update({ facilityId: e.target.value })} placeholder="Facility identifier" maxLength={50} />
              </div>
            )}
          </div>
        )}

        {subStep === 1 && (
          <div className="space-y-4">
            <div>
              <Label>Caregiver Frequency</Label>
              <Select value={data.caregiverFrequency ?? ''} onValueChange={v => update({ caregiverFrequency: v })}>
                <SelectTrigger><SelectValue placeholder="Select frequency" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="primary">Primary Caregiver</SelectItem>
                  <SelectItem value="occasional">Occasional Caregiver</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Care Setting</Label>
              <Select value={data.careSetting ?? ''} onValueChange={v => update({ careSetting: v })}>
                <SelectTrigger><SelectValue placeholder="Select setting" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="home">Home</SelectItem>
                  <SelectItem value="assisted_living">Assisted Living</SelectItem>
                  <SelectItem value="senior_care_facility">Senior Care Facility</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Typical Involvement</Label>
              <Select value={data.involvementLevel ?? ''} onValueChange={v => update({ involvementLevel: v })}>
                <SelectTrigger><SelectValue placeholder="Select involvement" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="occasional">Occasional</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {subStep === 2 && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              These help us adapt the Scan Agent's guidance to your comfort level.
            </p>
            <div className="flex items-start gap-3">
              <Checkbox id="ci" checked={data.comfortableInstructions} onCheckedChange={v => update({ comfortableInstructions: !!v })} />
              <Label htmlFor="ci" className="text-sm leading-relaxed cursor-pointer">I'm comfortable following guided instructions on screen</Label>
            </div>
            <div className="flex items-start gap-3">
              <Checkbox id="cp" checked={data.comfortablePositioning} onCheckedChange={v => update({ comfortablePositioning: !!v })} />
              <Label htmlFor="cp" className="text-sm leading-relaxed cursor-pointer">I'm comfortable assisting with device positioning</Label>
            </div>
            <div className="flex items-start gap-3">
              <Checkbox id="cs" checked={data.comfortableStopping} onCheckedChange={v => update({ comfortableStopping: !!v })} />
              <Label htmlFor="cs" className="text-sm leading-relaxed cursor-pointer">I'm comfortable stopping if the patient is uncomfortable</Label>
            </div>
          </div>
        )}

        {subStep === 3 && (
          <div className="space-y-4">
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle className="h-5 w-5 text-destructive" />
                <span className="font-semibold text-foreground">Safety Acknowledgement</span>
              </div>
              <ul className="space-y-2 text-sm text-foreground/80">
                <li>• I am <strong>not</strong> a clinician and do not have medical authority</li>
                <li>• I <strong>cannot</strong> interpret medical results</li>
                <li>• I <strong>must stop</strong> if the patient shows distress</li>
                <li>• I <strong>cannot override</strong> patient decisions</li>
              </ul>
            </div>
            <div className="flex items-start gap-3">
              <Checkbox id="safety" checked={data.safetyAcknowledged} onCheckedChange={v => update({ safetyAcknowledged: !!v })} />
              <Label htmlFor="safety" className="text-sm leading-relaxed cursor-pointer font-medium">
                I acknowledge and agree to all safety conditions above
              </Label>
            </div>
          </div>
        )}

        {subStep === 4 && (
          <div className="space-y-4">
            <div className="rounded-lg border border-[hsl(var(--united-gold))]/30 bg-[hsl(var(--united-gold))]/5 p-4">
              <div className="flex items-center gap-2 mb-3">
                <ShieldCheck className="h-5 w-5 text-[hsl(var(--united-gold))]" />
                <span className="font-semibold text-foreground">Consent Boundary</span>
              </div>
              <p className="text-sm text-foreground/80">
                "I understand I cannot view, share, or control the patient's health data unless the patient allows it."
              </p>
            </div>
            <div className="flex items-start gap-3">
              <Checkbox id="consent" checked={data.consentBoundaryAcknowledged} onCheckedChange={v => update({ consentBoundaryAcknowledged: !!v })} />
              <Label htmlFor="consent" className="text-sm leading-relaxed cursor-pointer font-medium">
                I understand and agree to the consent boundary above
              </Label>
            </div>
          </div>
        )}

        {subStep === 5 && (
          <div className="text-center space-y-4 py-4">
            <CheckCircle2 className="h-16 w-16 text-green-500 mx-auto" />
            <p className="text-lg font-semibold text-foreground">Caregiver Onboarding Complete</p>
            <p className="text-sm text-muted-foreground">
              You are now onboarded as an assistive caregiver. Your role is limited to assisting — you cannot view or control the patient's health data without their explicit permission.
            </p>
            <Button onClick={handleFinish} disabled={saving} className="bg-[hsl(var(--united-navy))] hover:bg-[hsl(var(--united-navy))]/90">
              {saving ? 'Saving…' : 'Continue to Scan'}
            </Button>
          </div>
        )}

        {subStep < 5 && (
          <div className="flex justify-between pt-2">
            <Button variant="outline" size="sm" onClick={handleBack}>
              <ArrowLeft className="h-4 w-4 mr-1" /> Back
            </Button>
            <Button size="sm" onClick={handleNext} disabled={!canNext()} className="bg-[hsl(var(--united-navy))] hover:bg-[hsl(var(--united-navy))]/90">
              Next <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
