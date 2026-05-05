
import React from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

interface PrimaryCareProviderProps {
  provider: {
    name: string;
    facility: string;
    contact: string;
  };
  onChange: (field: string, value: string) => void;
  isLoading: boolean;
  submitting: boolean;
}

const PrimaryCareProvider: React.FC<PrimaryCareProviderProps> = ({
  provider,
  onChange,
  isLoading,
  submitting
}) => {
  return (
    <div>
      <Label className="text-lg font-medium">Primary Care Provider</Label>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-2">
        <div>
          <Label htmlFor="provider_name">Provider Name</Label>
          <Input
            id="provider_name"
            value={provider.name}
            onChange={(e) => onChange('name', e.target.value)}
            disabled={isLoading || submitting}
          />
        </div>
        <div>
          <Label htmlFor="provider_facility">Facility</Label>
          <Input
            id="provider_facility"
            value={provider.facility}
            onChange={(e) => onChange('facility', e.target.value)}
            disabled={isLoading || submitting}
          />
        </div>
        <div>
          <Label htmlFor="provider_contact">Contact Info</Label>
          <Input
            id="provider_contact"
            value={provider.contact}
            onChange={(e) => onChange('contact', e.target.value)}
            disabled={isLoading || submitting}
          />
        </div>
      </div>
    </div>
  );
};

export default PrimaryCareProvider;
