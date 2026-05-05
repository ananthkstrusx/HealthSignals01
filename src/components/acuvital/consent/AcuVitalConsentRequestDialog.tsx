/**
 * AcuVital Consent Request Dialog
 * 
 * Dialog for clinicians to request consent from patients.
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { UserPlus, Send } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { VITAL_CATEGORIES } from '@/services/acuvital/rbacPermissions';
import { toast } from 'sonner';

interface AcuVitalConsentRequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  requestorId: string;
  requestorRole: string;
  onRequestSent?: () => void;
}

export function AcuVitalConsentRequestDialog({
  open,
  onOpenChange,
  requestorId,
  requestorRole,
  onRequestSent,
}: AcuVitalConsentRequestDialogProps) {
  const [patientId, setPatientId] = useState('');
  const [consentType, setConsentType] = useState<string>('read_only');
  const [selectedCategories, setSelectedCategories] = useState<string[]>(['vitals']);
  const [duration, setDuration] = useState<string>('7d');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCategoryToggle = (categoryId: string, checked: boolean) => {
    if (checked) {
      setSelectedCategories([...selectedCategories, categoryId]);
    } else {
      setSelectedCategories(selectedCategories.filter(c => c !== categoryId));
    }
  };

  const handleSubmit = async () => {
    if (!patientId || selectedCategories.length === 0) {
      toast.error('Please provide patient ID and select categories');
      return;
    }

    setLoading(true);

    // Calculate expiry for the request itself
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    const { error } = await supabase
      .from('acuvital_consent_requests')
      .insert({
        requestor_id: requestorId,
        requestor_role: requestorRole,
        patient_id: patientId,
        requested_consent_type: consentType,
        requested_categories: selectedCategories,
        requested_duration: duration,
        request_reason: reason || null,
        status: 'pending',
        expires_at: expiresAt,
      });

    setLoading(false);

    if (error) {
      toast.error('Failed to send request', {
        description: error.message,
      });
    } else {
      toast.success('Consent request sent', {
        description: 'The patient will be notified of your request.',
      });
      onOpenChange(false);
      onRequestSent?.();

      // Reset form
      setPatientId('');
      setSelectedCategories(['vitals']);
      setConsentType('read_only');
      setDuration('7d');
      setReason('');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-united-gold" />
            Request Patient Consent
          </DialogTitle>
          <DialogDescription>
            Send a consent request to a patient. They will be notified and can approve or deny.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Patient ID */}
          <div className="space-y-2">
            <Label>Patient ID</Label>
            <Input
              placeholder="Enter patient's user ID"
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              The patient's unique identifier
            </p>
          </div>

          {/* Access Type */}
          <div className="space-y-2">
            <Label>Requested access type</Label>
            <Select value={consentType} onValueChange={setConsentType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="read_only">View Only</SelectItem>
                <SelectItem value="read_annotate">View + Annotate</SelectItem>
                <SelectItem value="full_access">Full Access</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Categories */}
          <div className="space-y-3">
            <Label>Data categories needed</Label>
            <div className="grid grid-cols-2 gap-2">
              {VITAL_CATEGORIES.map((category) => (
                <div
                  key={category.id}
                  className="flex items-start space-x-2 p-2 rounded border"
                >
                  <Checkbox
                    id={`req-${category.id}`}
                    checked={selectedCategories.includes(category.id)}
                    onCheckedChange={(checked) => 
                      handleCategoryToggle(category.id, checked as boolean)
                    }
                  />
                  <div>
                    <Label htmlFor={`req-${category.id}`} className="text-sm font-medium">
                      {category.label}
                    </Label>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Duration */}
          <div className="space-y-2">
            <Label>Access duration</Label>
            <Select value={duration} onValueChange={setDuration}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="24h">24 hours</SelectItem>
                <SelectItem value="7d">7 days</SelectItem>
                <SelectItem value="30d">30 days</SelectItem>
                <SelectItem value="ongoing">Ongoing</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Reason */}
          <div className="space-y-2">
            <Label>Reason for request (optional)</Label>
            <Textarea
              placeholder="Explain why you need access to this patient's data..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
            />
            <p className="text-xs text-muted-foreground">
              This will be shown to the patient
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={loading || !patientId || selectedCategories.length === 0}
          >
            <Send className="h-4 w-4 mr-2" />
            {loading ? 'Sending...' : 'Send Request'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default AcuVitalConsentRequestDialog;
