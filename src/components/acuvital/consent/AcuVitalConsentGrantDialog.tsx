/**
 * AcuVital Consent Grant Dialog
 * 
 * Dialog for patients to grant consent to specific users.
 * Supports granular control over vital categories and time-bound access.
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
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Shield, AlertTriangle, Clock, FileCheck } from 'lucide-react';
import { AcuVitalConsentEnforcement } from '@/services/acuvital/consentEnforcement';
import { VITAL_CATEGORIES } from '@/services/acuvital/rbacPermissions';
import { toast } from 'sonner';

interface AcuVitalConsentGrantDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patientId: string;
  onConsentGranted?: () => void;
  // Optional: Pre-fill for consent request approval
  prefilledGranteeId?: string;
  prefilledRole?: string;
  prefilledCategories?: string[];
  prefilledDuration?: string;
}

export function AcuVitalConsentGrantDialog({
  open,
  onOpenChange,
  patientId,
  onConsentGranted,
  prefilledGranteeId,
  prefilledRole,
  prefilledCategories,
  prefilledDuration,
}: AcuVitalConsentGrantDialogProps) {
  const [granteeEmail, setGranteeEmail] = useState('');
  const [granteeId, setGranteeId] = useState(prefilledGranteeId || '');
  const [granteeRole, setGranteeRole] = useState<string>(prefilledRole || 'physician');
  const [consentType, setConsentType] = useState<'read_only' | 'read_annotate' | 'full_access'>('read_only');
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    prefilledCategories || ['vitals']
  );
  const [duration, setDuration] = useState<'24h' | '7d' | '30d' | 'ongoing'>(
    (prefilledDuration as any) || '7d'
  );
  const [loading, setLoading] = useState(false);

  const handleCategoryToggle = (categoryId: string, checked: boolean) => {
    if (checked) {
      setSelectedCategories([...selectedCategories, categoryId]);
    } else {
      setSelectedCategories(selectedCategories.filter(c => c !== categoryId));
    }
  };

  const handleSubmit = async () => {
    if (!granteeId || selectedCategories.length === 0) {
      toast.error('Please provide grantee information and select at least one category');
      return;
    }

    setLoading(true);

    const result = await AcuVitalConsentEnforcement.grantConsent({
      patientId,
      granteeId,
      granteeRole,
      consentType,
      vitalCategories: selectedCategories,
      duration,
    });

    setLoading(false);

    if (result.success) {
      toast.success('Access granted', {
        description: `Consent has been granted successfully.`,
      });
      onOpenChange(false);
      onConsentGranted?.();
      
      // Reset form
      setGranteeEmail('');
      setGranteeId('');
      setSelectedCategories(['vitals']);
      setConsentType('read_only');
      setDuration('7d');
    } else {
      toast.error('Failed to grant consent', {
        description: result.error,
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-united-gold" />
            Grant Data Access
          </DialogTitle>
          <DialogDescription>
            Choose who can access your health data and what they can see.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Recipient Selection */}
          <div className="space-y-2">
            <Label>Grant access to</Label>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">User ID</Label>
                <Input
                  placeholder="User ID"
                  value={granteeId}
                  onChange={(e) => setGranteeId(e.target.value)}
                  disabled={!!prefilledGranteeId}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">Role</Label>
                <Select value={granteeRole} onValueChange={setGranteeRole}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="physician">Physician</SelectItem>
                    <SelectItem value="nurse">Nurse</SelectItem>
                    <SelectItem value="family_member">Family Member</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Access Type */}
          <div className="space-y-3">
            <Label>Access type</Label>
            <RadioGroup value={consentType} onValueChange={(v) => setConsentType(v as any)}>
              <div className="flex items-start space-x-3 p-3 rounded-lg border hover:bg-muted/50">
                <RadioGroupItem value="read_only" id="read_only" />
                <div className="space-y-1">
                  <Label htmlFor="read_only" className="font-medium">View Only</Label>
                  <p className="text-xs text-muted-foreground">
                    Can view your health data but cannot make changes
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-3 p-3 rounded-lg border hover:bg-muted/50">
                <RadioGroupItem value="read_annotate" id="read_annotate" />
                <div className="space-y-1">
                  <Label htmlFor="read_annotate" className="font-medium">View + Annotate</Label>
                  <p className="text-xs text-muted-foreground">
                    Can view data and add clinical notes/flags
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-3 p-3 rounded-lg border hover:bg-muted/50">
                <RadioGroupItem value="full_access" id="full_access" />
                <div className="space-y-1">
                  <Label htmlFor="full_access" className="font-medium">Full Access</Label>
                  <p className="text-xs text-muted-foreground">
                    Can view, annotate, and export your data
                  </p>
                </div>
              </div>
            </RadioGroup>
          </div>

          {/* Vital Categories */}
          <div className="space-y-3">
            <Label>Data categories to share</Label>
            <div className="grid grid-cols-2 gap-2">
              {VITAL_CATEGORIES.map((category) => (
                <div
                  key={category.id}
                  className="flex items-start space-x-2 p-2 rounded border"
                >
                  <Checkbox
                    id={category.id}
                    checked={selectedCategories.includes(category.id)}
                    onCheckedChange={(checked) => 
                      handleCategoryToggle(category.id, checked as boolean)
                    }
                  />
                  <div>
                    <Label htmlFor={category.id} className="text-sm font-medium">
                      {category.label}
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      {category.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Duration */}
          <div className="space-y-2">
            <Label className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              Access duration
            </Label>
            <Select value={duration} onValueChange={(v) => setDuration(v as any)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="24h">24 hours</SelectItem>
                <SelectItem value="7d">7 days</SelectItem>
                <SelectItem value="30d">30 days</SelectItem>
                <SelectItem value="ongoing">Ongoing (until revoked)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Warning for ongoing access */}
          {duration === 'ongoing' && (
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Ongoing access will remain active until you manually revoke it.
                You can revoke access at any time from the Consent Manager.
              </AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={loading || !granteeId || selectedCategories.length === 0}
          >
            <FileCheck className="h-4 w-4 mr-2" />
            {loading ? 'Granting...' : 'Grant Access'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default AcuVitalConsentGrantDialog;
