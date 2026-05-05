import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle2, XCircle, Loader2, Copy, AlertTriangle, RefreshCw } from 'lucide-react';
import { OrganizationDomain, DomainVerificationInstructions } from '@/types/domain';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

interface DomainVerificationDialogProps {
  domain: OrganizationDomain | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onVerificationComplete: () => void;
}

export const DomainVerificationDialog: React.FC<DomainVerificationDialogProps> = ({
  domain,
  open,
  onOpenChange,
  onVerificationComplete
}) => {
  const [isVerifying, setIsVerifying] = useState(false);

  if (!domain) return null;

  const getVerificationInstructions = (): DomainVerificationInstructions => {
    return {
      recordType: 'TXT',
      recordName: `_lovable-verify.${domain.domain}`,
      recordValue: domain.verification_token,
      description: 'Add this TXT record to your DNS settings to verify domain ownership.'
    };
  };

  const instructions = getVerificationInstructions();

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard`);
  };

  const handleVerify = async () => {
    setIsVerifying(true);
    try {
      const { data, error } = await supabase.functions.invoke('verify-domain', {
        body: { domainId: domain.id }
      });

      if (error) {
        console.error('Verification error:', error);
        toast.error('Failed to verify domain. Please try again.');
        return;
      }

      if (data.verified) {
        toast.success('Domain verified successfully!');
        onVerificationComplete();
        onOpenChange(false);
      } else {
        toast.error(data.message || 'Domain verification failed');
      }
    } catch (error) {
      console.error('Verification error:', error);
      toast.error('Failed to verify domain. Please try again.');
    } finally {
      setIsVerifying(false);
    }
  };

  const getStatusBadge = () => {
    switch (domain.status) {
      case 'verified':
        return <Badge className="bg-green-500"><CheckCircle2 className="h-3 w-3 mr-1" />Verified</Badge>;
      case 'verifying':
        return <Badge className="bg-blue-500"><Loader2 className="h-3 w-3 mr-1 animate-spin" />Verifying</Badge>;
      case 'failed':
        return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" />Failed</Badge>;
      default:
        return <Badge variant="secondary"><AlertTriangle className="h-3 w-3 mr-1" />Pending</Badge>;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle>Verify Domain</DialogTitle>
            {getStatusBadge()}
          </div>
          <DialogDescription>
            Follow these instructions to verify ownership of {domain.domain}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {domain.status === 'failed' && domain.failure_reason && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{domain.failure_reason}</AlertDescription>
            </Alert>
          )}

          {domain.status === 'verified' && domain.verified_at && (
            <Alert className="border-green-500 bg-green-50">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800">
                Domain verified on {new Date(domain.verified_at).toLocaleDateString()}
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-3">
            <h4 className="font-medium text-sm">DNS Configuration Required</h4>
            <p className="text-sm text-muted-foreground">{instructions.description}</p>

            <div className="space-y-3 bg-muted/50 p-4 rounded-lg">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Record Type:</span>
                  <div className="flex items-center gap-2">
                    <code className="text-sm bg-background px-2 py-1 rounded">{instructions.recordType}</code>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(instructions.recordType, 'Record type')}
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Record Name:</span>
                  <div className="flex items-center gap-2">
                    <code className="text-sm bg-background px-2 py-1 rounded break-all max-w-xs">
                      {instructions.recordName}
                    </code>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(instructions.recordName, 'Record name')}
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  </div>
                </div>

                <div className="flex items-start justify-between">
                  <span className="text-sm font-medium">Record Value:</span>
                  <div className="flex items-center gap-2">
                    <code className="text-sm bg-background px-2 py-1 rounded break-all max-w-xs">
                      {instructions.recordValue}
                    </code>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(instructions.recordValue, 'Record value')}
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            <Alert>
              <AlertDescription className="text-sm">
                <strong>Important:</strong> DNS changes can take up to 72 hours to propagate, but typically 
                take 15-30 minutes. After adding the record, click "Verify Domain" to check the configuration.
              </AlertDescription>
            </Alert>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          {domain.status !== 'verified' && (
            <Button onClick={handleVerify} disabled={isVerifying}>
              {isVerifying ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Verify Domain
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
