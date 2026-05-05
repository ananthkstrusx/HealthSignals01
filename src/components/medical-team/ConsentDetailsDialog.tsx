import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { MedicalTeamMember } from '@/hooks/useMedicalTeams';
import { Shield, Calendar } from 'lucide-react';

interface ConsentDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teamMember: MedicalTeamMember | null;
  onSubmit: (consentData: any) => Promise<void>;
}

export const ConsentDetailsDialog: React.FC<ConsentDetailsDialogProps> = ({
  open,
  onOpenChange,
  teamMember,
  onSubmit,
}) => {
  const [consentType, setConsentType] = useState<'full_access' | 'limited_access' | 'emergency_only'>('full_access');
  const [dataCategories, setDataCategories] = useState<string[]>(['health_data', 'appointments', 'prescriptions', 'test_results']);
  const [notes, setNotes] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const availableCategories = [
    { id: 'health_data', label: 'Health Data & Vitals' },
    { id: 'appointments', label: 'Appointments & Schedules' },
    { id: 'prescriptions', label: 'Prescriptions & Medications' },
    { id: 'test_results', label: 'Test Results & Lab Reports' },
    { id: 'medical_history', label: 'Medical History' },
    { id: 'allergies', label: 'Allergies & Conditions' },
  ];

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      await onSubmit({
        consent_type: consentType,
        data_categories: dataCategories,
        notes: notes || undefined,
        expires_at: expiresAt || undefined,
      });
      // Reset form
      setConsentType('full_access');
      setDataCategories(['health_data', 'appointments', 'prescriptions', 'test_results']);
      setNotes('');
      setExpiresAt('');
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleCategory = (categoryId: string) => {
    setDataCategories(prev => 
      prev.includes(categoryId)
        ? prev.filter(id => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  if (!teamMember) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Grant Data Access Consent
          </DialogTitle>
          <DialogDescription>
            Configure data sharing permissions for <strong>{teamMember.name}</strong>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Consent Type */}
          <div className="space-y-3">
            <Label>Access Level</Label>
            <RadioGroup value={consentType} onValueChange={(value: any) => setConsentType(value)}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="full_access" id="full_access" />
                <Label htmlFor="full_access" className="font-normal cursor-pointer">
                  <div>
                    <div className="font-medium">Full Access</div>
                    <div className="text-xs text-muted-foreground">Access to all selected data categories</div>
                  </div>
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="limited_access" id="limited_access" />
                <Label htmlFor="limited_access" className="font-normal cursor-pointer">
                  <div>
                    <div className="font-medium">Limited Access</div>
                    <div className="text-xs text-muted-foreground">View-only access to selected categories</div>
                  </div>
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="emergency_only" id="emergency_only" />
                <Label htmlFor="emergency_only" className="font-normal cursor-pointer">
                  <div>
                    <div className="font-medium">Emergency Only</div>
                    <div className="text-xs text-muted-foreground">Access only during medical emergencies</div>
                  </div>
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* Data Categories */}
          <div className="space-y-3">
            <Label>Data Categories to Share</Label>
            <div className="space-y-2 border rounded-lg p-3 max-h-[200px] overflow-y-auto">
              {availableCategories.map((category) => (
                <div key={category.id} className="flex items-center space-x-2">
                  <Checkbox
                    id={category.id}
                    checked={dataCategories.includes(category.id)}
                    onCheckedChange={() => toggleCategory(category.id)}
                  />
                  <Label
                    htmlFor={category.id}
                    className="text-sm font-normal cursor-pointer"
                  >
                    {category.label}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          {/* Expiration Date */}
          <div className="space-y-2">
            <Label htmlFor="expires_at" className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Consent Expiration (Optional)
            </Label>
            <Input
              id="expires_at"
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              min={new Date().toISOString().split('T')[0]}
            />
            <p className="text-xs text-muted-foreground">
              Leave blank for indefinite consent
            </p>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Additional Notes (Optional)</Label>
            <Textarea
              id="notes"
              placeholder="Add any specific conditions or notes about this consent..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              maxLength={500}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={isSubmitting || dataCategories.length === 0}
          >
            {isSubmitting ? 'Granting...' : 'Grant Consent'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
