
import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { CheckCircle } from 'lucide-react';
import { ConsentDialogProps } from './types';

export const ConsentGrantDialog: React.FC<ConsentDialogProps> = ({
  open,
  onOpenChange,
  onGrantConsent,
  consentNotes,
  setConsentNotes,
  expiryDate,
  setExpiryDate,
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Grant Page Access</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label htmlFor="consent-notes">Notes (Optional)</Label>
            <Textarea
              id="consent-notes"
              value={consentNotes}
              onChange={(e) => setConsentNotes(e.target.value)}
              placeholder="Add any notes about this consent..."
              rows={3}
            />
          </div>
          
          <div>
            <Label htmlFor="expiry-date">Expiry Date (Optional)</Label>
            <Input
              id="expiry-date"
              type="datetime-local"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
            />
          </div>
          
          <div className="flex gap-2 pt-4">
            <Button onClick={onGrantConsent} className="flex-1">
              <CheckCircle className="h-4 w-4 mr-2" />
              Grant Access
            </Button>
            <Button 
              variant="outline" 
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
