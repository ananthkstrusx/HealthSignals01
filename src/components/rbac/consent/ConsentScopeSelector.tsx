
import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';

export type ConsentScope = 'clinical' | 'family' | 'research' | 'request' | 'full' | 'vitals_only' | 'notes_only' | 'limited_time';

interface ConsentScopeSelectorProps {
  value: ConsentScope;
  onValueChange: (value: ConsentScope) => void;
}

const SCOPE_DESCRIPTIONS: Record<ConsentScope, string> = {
  clinical: 'Clinical Access — Vitals, metabolic, circadian, neuro/cognitive data for care',
  family: 'Family Access — Read-only health status, vitals, and wellness indicators',
  research: 'Research — Anonymized data for healthcare improvement',
  request: 'Request Consent — Physician-initiated access request',
  full: 'Full Access',
  vitals_only: 'Vitals Only',
  notes_only: 'Notes Only',
  limited_time: 'Limited Time',
};

export const ConsentScopeSelector: React.FC<ConsentScopeSelectorProps> = ({
  value,
  onValueChange
}) => {
  return (
    <div className="space-y-2">
      <Label htmlFor="consent-type">Consent Type</Label>
      <Select value={value} onValueChange={onValueChange}>
        <SelectTrigger>
          <SelectValue placeholder="Select consent scope" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="clinical">Clinical Access</SelectItem>
          <SelectItem value="family">Family / Caregiver Access</SelectItem>
          <SelectItem value="research">Research (Anonymized)</SelectItem>
          <SelectItem value="request">Physician Request</SelectItem>
          <SelectItem value="full">Full Access</SelectItem>
          <SelectItem value="vitals_only">Vitals Only</SelectItem>
          <SelectItem value="notes_only">Notes Only</SelectItem>
          <SelectItem value="limited_time">Limited Time</SelectItem>
        </SelectContent>
      </Select>
      {value && (
        <p className="text-xs text-muted-foreground">{SCOPE_DESCRIPTIONS[value]}</p>
      )}
    </div>
  );
};
