import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Trash2, AlertTriangle, Shield, Clock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface DataDeletionRequestProps {
  userId: string;
  userEmail: string;
}

export const DataDeletionRequest: React.FC<DataDeletionRequestProps> = ({ userId, userEmail }) => {
  const [confirmEmail, setConfirmEmail] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [understood, setUnderstood] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();

  const handleRequestDeletion = async () => {
    if (confirmEmail !== userEmail) {
      toast({
        title: 'Email Mismatch',
        description: 'Please enter your correct email address to confirm',
        variant: 'destructive',
      });
      return;
    }

    if (!confirmPassword) {
      toast({
        title: 'Password Required',
        description: 'Please enter your password to confirm deletion',
        variant: 'destructive',
      });
      return;
    }

    if (!understood) {
      toast({
        title: 'Confirmation Required',
        description: 'Please check the confirmation box',
        variant: 'destructive',
      });
      return;
    }

    setShowConfirmDialog(true);
  };

  const confirmDeletion = async () => {
    setIsProcessing(true);

    try {
      // Verify password first
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: userEmail,
        password: confirmPassword,
      });

      if (authError) {
        toast({
          title: 'Authentication Failed',
          description: 'Incorrect password. Please try again.',
          variant: 'destructive',
        });
        setIsProcessing(false);
        return;
      }

      // Call edge function to handle deletion request
      const { data, error } = await supabase.functions.invoke('delete-user-data', {
        body: {
          userId,
          requestType: 'soft_delete', // 30-day grace period
        },
      });

      if (error) throw error;

      toast({
        title: 'Deletion Request Submitted',
        description: `Your data will be permanently deleted on ${new Date(
          data.scheduled_deletion_date
        ).toLocaleDateString()}. You have 30 days to cancel this request.`,
      });

      setShowConfirmDialog(false);
      setConfirmEmail('');
      setConfirmPassword('');
      setUnderstood(false);
    } catch (error) {
      console.error('Deletion request error:', error);
      toast({
        title: 'Request Failed',
        description: error instanceof Error ? error.message : 'Failed to submit deletion request',
        variant: 'destructive',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <>
      <Card className="border-destructive/50">
        <CardHeader className="px-3 sm:px-6 pt-4 sm:pt-6 pb-3 sm:pb-4">
          <CardTitle className="flex items-center gap-2 text-destructive text-base sm:text-lg">
            <Trash2 className="h-4 w-4 sm:h-5 sm:w-5 flex-shrink-0" />
            <span className="truncate">Delete My Data (Right to Erasure)</span>
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Request permanent deletion of all your personal health information. Complies with PDPA, DPDPA, and HIPAA.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-3 sm:px-6 pb-4 sm:pb-6 space-y-4 sm:space-y-6">
          {/* What Will Be Deleted */}
          <Alert>
            <AlertTriangle className="h-3 w-3 sm:h-4 sm:w-4" />
            <AlertDescription className="text-xs sm:text-sm">
              <strong className="block mb-1 sm:mb-2">What Will Be Deleted:</strong>
              <ul className="list-disc list-inside space-y-0.5 sm:space-y-1 ml-1 sm:ml-2 text-[10px] sm:text-sm">
                <li>Profile information and contact details</li>
                <li>All medical records, test results, and diagnoses</li>
                <li>Biometric readings and AI analysis history</li>
                <li>Consent history (except audit trail)</li>
                <li>Appointments, prescriptions, and treatment plans</li>
                <li>Uploaded documents and medical images</li>
                <li>Cached data in your browser</li>
              </ul>
            </AlertDescription>
          </Alert>

          {/* What Will Be Retained */}
          <Alert>
            <Shield className="h-3 w-3 sm:h-4 sm:w-4" />
            <AlertDescription className="text-xs sm:text-sm">
              <strong className="block mb-1 sm:mb-2">What Will Be Retained (Legal Requirement):</strong>
              <ul className="list-disc list-inside space-y-0.5 sm:space-y-1 ml-1 sm:ml-2 text-[10px] sm:text-sm">
                <li>Audit logs (anonymized) - required for 7 years</li>
                <li>Billing records - required for tax and legal compliance</li>
                <li>Anonymized research data (if you consented)</li>
              </ul>
              <p className="text-[9px] sm:text-xs mt-1 sm:mt-2 text-muted-foreground">
                These records cannot identify you and are kept only for compliance.
              </p>
            </AlertDescription>
          </Alert>

          {/* Grace Period */}
          <Alert>
            <Clock className="h-3 w-3 sm:h-4 sm:w-4" />
            <AlertDescription className="text-xs sm:text-sm">
              <strong className="block mb-1 sm:mb-2">30-Day Grace Period:</strong>
              <p className="text-[10px] sm:text-sm">
                Your data will be marked for deletion but not permanently removed for 30 days. 
                During this period, you can cancel the request. After 30 days, deletion is permanent.
              </p>
            </AlertDescription>
          </Alert>

          {/* Confirmation Fields */}
          <div className="space-y-3 sm:space-y-4 pt-3 sm:pt-4 border-t">
            <div className="space-y-1.5 sm:space-y-2">
              <Label htmlFor="confirm-email" className="text-xs sm:text-sm">Confirm Your Email</Label>
              <Input
                id="confirm-email"
                type="email"
                placeholder="Enter your email address"
                value={confirmEmail}
                onChange={(e) => setConfirmEmail(e.target.value)}
                className="min-h-[44px] text-sm"
              />
            </div>

            <div className="space-y-1.5 sm:space-y-2">
              <Label htmlFor="confirm-password" className="text-xs sm:text-sm">Confirm Your Password</Label>
              <Input
                id="confirm-password"
                type="password"
                placeholder="Enter your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="min-h-[44px] text-sm"
              />
            </div>

            <div className="flex items-start space-x-2 sm:space-x-3">
              <Checkbox
                id="understood"
                checked={understood}
                onCheckedChange={(checked) => setUnderstood(checked === true)}
                className="mt-0.5"
              />
              <label
                htmlFor="understood"
                className="text-xs sm:text-sm leading-relaxed cursor-pointer"
              >
                I understand that this action will permanently delete all my health data after 30 days, 
                and this cannot be undone. I have downloaded any data I want to keep.
              </label>
            </div>
          </div>

          <Button
            variant="destructive"
            className="w-full min-h-[44px]"
            onClick={handleRequestDeletion}
            disabled={!confirmEmail || !confirmPassword || !understood}
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Submit Deletion Request
          </Button>
        </CardContent>
      </Card>

      {/* Confirmation Dialog */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent className="max-w-[90vw] sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive text-base sm:text-lg">
              <AlertTriangle className="h-4 w-4 sm:h-5 sm:w-5 flex-shrink-0" />
              Final Confirmation Required
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm">
              Are you absolutely sure you want to delete all your health data? This action cannot be undone after 30 days.
            </DialogDescription>
          </DialogHeader>
          <div className="py-3 sm:py-4">
            <p className="text-xs sm:text-sm text-muted-foreground">
              Your data will be permanently deleted on:{' '}
              <strong>{new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString()}</strong>
            </p>
            <p className="text-xs sm:text-sm text-muted-foreground mt-2">
              You will receive a confirmation email and can cancel within 30 days.
            </p>
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setShowConfirmDialog(false)} className="w-full sm:w-auto min-h-[44px]">
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDeletion} disabled={isProcessing} className="w-full sm:w-auto min-h-[44px]">
              {isProcessing ? 'Processing...' : 'Yes, Delete My Data'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
