/**
 * ProtocolLockConfirmDialog Component
 * Confirmation dialog for locking protocols (irreversible action)
 */

import { useState } from 'react';
import { Lock, AlertTriangle } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { TrialProtocol } from '@/hooks/useCTMData';

interface ProtocolLockConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  protocol: TrialProtocol | null;
  onConfirmLock: (protocolId: string, reason: string) => Promise<void>;
  isLocking?: boolean;
}

export const ProtocolLockConfirmDialog = ({
  open,
  onOpenChange,
  protocol,
  onConfirmLock,
  isLocking = false,
}: ProtocolLockConfirmDialogProps) => {
  const [reason, setReason] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [confirmText, setConfirmText] = useState('');

  const handleClose = () => {
    setReason('');
    setAcknowledged(false);
    setConfirmText('');
    onOpenChange(false);
  };

  const handleConfirm = async () => {
    if (!protocol || !reason.trim() || !acknowledged || confirmText !== 'LOCK') return;
    await onConfirmLock(protocol.id, reason.trim());
    handleClose();
  };

  const canLock = reason.trim().length >= 10 && acknowledged && confirmText === 'LOCK';

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="sm:max-w-[500px]">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-amber-600">
            <AlertTriangle className="h-5 w-5" />
            Lock Protocol - Irreversible Action
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-3">
              <p>
                You are about to lock protocol{' '}
                <span className="font-mono font-semibold text-foreground">
                  {protocol?.protocol_id}
                </span>
                . This action is <strong>permanent and cannot be undone</strong>.
              </p>
              <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg text-sm">
                <p className="font-medium text-amber-600 mb-2">Once locked:</p>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  <li>Protocol details cannot be modified</li>
                  <li>Associated observation windows will be locked</li>
                  <li>All data becomes read-only</li>
                  <li>Action will be recorded in the audit log</li>
                </ul>
              </div>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="lock-reason">
              Reason for locking <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="lock-reason"
              placeholder="Provide a detailed reason for locking this protocol (minimum 10 characters)..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="min-h-[80px]"
            />
            <p className="text-xs text-muted-foreground">
              {reason.length}/10 minimum characters required
            </p>
          </div>

          <div className="flex items-start space-x-3">
            <Checkbox
              id="acknowledge-lock"
              checked={acknowledged}
              onCheckedChange={(checked) => setAcknowledged(checked === true)}
            />
            <Label htmlFor="acknowledge-lock" className="text-sm leading-relaxed cursor-pointer">
              I understand that locking this protocol is permanent and cannot be reversed. 
              All associated data will become read-only.
            </Label>
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirm-lock">
              Type <span className="font-mono font-bold">LOCK</span> to confirm
            </Label>
            <Input
              id="confirm-lock"
              placeholder="Type LOCK here"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value.toUpperCase())}
              className="font-mono"
            />
          </div>
        </div>

        <AlertDialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={isLocking}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleConfirm}
            disabled={!canLock || isLocking}
            className="bg-amber-600 hover:bg-amber-700"
          >
            <Lock className="h-4 w-4 mr-2" />
            {isLocking ? 'Locking...' : 'Lock Protocol'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default ProtocolLockConfirmDialog;
