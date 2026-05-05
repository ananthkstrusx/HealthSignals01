import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Shield, CheckCircle } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';

interface ConsentStepProps {
  onComplete: () => void;
}

export function ConsentStep({ onComplete }: ConsentStepProps) {
  const [clinicalAccess, setClinicalAccess] = useState(false);
  const [researchNoc, setResearchNoc] = useState(false);

  const canProceed = clinicalAccess;

  return (
    <Card className="border-[hsl(var(--united-navy))]/20 shadow-lg">
      <CardHeader className="bg-[hsl(var(--united-navy))] text-white rounded-t-lg">
        <div className="flex items-center gap-3">
          <Shield className="h-6 w-6 text-[hsl(var(--united-gold))]" />
          <div>
            <CardTitle className="text-lg">Allow Your Care Team to Access Your Health Data</CardTitle>
            <CardDescription className="text-white/70">
              One-time consent to use HealthLens health intelligence
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-6 space-y-5">
        <div className="space-y-4">
          <label className="flex items-start gap-3 cursor-pointer min-h-[44px]">
            <Checkbox
              checked={clinicalAccess}
              onCheckedChange={(checked) => setClinicalAccess(checked === true)}
              className="mt-0.5"
            />
            <div>
              <span className="text-sm font-medium">Clinical Access Consent</span>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                I authorize my selected healthcare provider(s) and their clinical team to access my health data 
                collected through HealthLens, including:
              </p>
              <ul className="text-xs text-muted-foreground mt-1 ml-4 list-disc space-y-0.5">
                <li>Vital signs and physiological measurements</li>
                <li>Metabolic health indicators</li>
                <li>Circadian rhythm and sleep-related data</li>
                <li>Neuro and cognitive wellness indicators (including stress, fatigue, and recovery)</li>
              </ul>
              <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
                I understand that:
              </p>
              <ul className="text-xs text-muted-foreground mt-1 ml-4 list-disc space-y-0.5">
                <li>This access is used for my care, monitoring, and clinical decision-making</li>
                <li>Only authorized members of my care team will have access</li>
                <li>I can revoke this access at any time from the Consent Manager</li>
              </ul>
            </div>
          </label>

          <label className="flex items-start gap-3 cursor-pointer min-h-[44px]">
            <Checkbox
              checked={researchNoc}
              onCheckedChange={(checked) => setResearchNoc(checked === true)}
              className="mt-0.5"
            />
            <div>
              <span className="text-sm font-medium">Research NOC (Optional)</span>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                I consent to the use of my health data in anonymized and aggregated form, including physiological, 
                circadian, and cognitive patterns, for research and improvement of healthcare services.
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                This is fully optional and can be revoked anytime.
              </p>
            </div>
          </label>
        </div>

        <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
          <CheckCircle className="h-4 w-4 text-[hsl(var(--united-gold))] shrink-0" />
          <span className="text-xs text-muted-foreground">
            Consent auto-revokes if your care team changes. You can revoke manually at any time from the Consent panel. 
            Compliant with HIPAA & PDPA.
          </span>
        </div>

        <Button
          onClick={onComplete}
          disabled={!canProceed}
          className="w-full bg-[hsl(var(--united-navy))] hover:bg-[hsl(var(--united-navy))]/90 text-white min-h-[44px]"
        >
          Grant Consent & Continue
        </Button>
      </CardContent>
    </Card>
  );
}
