/**
 * WindowLockConfirmDialog Component
 * Confirmation dialog for locking observation windows (irreversible action)
 */

import { useState } from 'react';
import { Lock, AlertTriangle, Clock } from 'lucide-react';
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
import { ObservationWindow } from '@/hooks/useCTMData';

interface WindowLockConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  window: ObservationWindow | null;
  onConfirmLock: (windowId: string, reason: string) => Promise<void>;
  isLocking?: boolean;
}

export const WindowLockConfirmDialog = ({
  open,
  onOpenChange,
  window: observationWindow,
  onConfirmLock,
  isLocking = false,
}: WindowLockConfirmDialogProps) => {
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
    if (!observationWindow || !reason.trim() || !acknowledged || confirmText !== 'LOCK') return;
    await onConfirmLock(observationWindow.id, reason.trim());
    handleClose();
  };

  const canLock = reason.trim().length >= 10 && acknowledged && confirmText === 'LOCK';

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="sm:max-w-[500px]">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-amber-600">
            <AlertTriangle className="h-5 w-5" />
            Lock Observation Window - Irreversible Action
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-3">
              <p>
                You are about to lock observation window{' '}
                <span className="font-semibold text-foreground">
                  "{observationWindow?.window_name}"
                </span>
                . This action is <strong>permanent and cannot be undone</strong>.
              </p>
              
              {observationWindow && (
                <div className="p-2 bg-muted/50 rounded-lg text-xs space-y-1">
                  <div className="flex items-center gap-2">
                    <Clock className="h-3 w-3 text-muted-foreground" />
                    <span>
                      {new Date(observationWindow.window_start_date).toLocaleDateString()} –{' '}
                      {new Date(observationWindow.window_end_date).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-muted-foreground">
                    Duration: {observationWindow.window_duration_days} days • 
                    Data Points: {observationWindow.data_points_count}
                  </p>
                </div>
              )}
              
              <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg text-sm">
                <p className="font-medium text-amber-600 mb-2">Once locked:</p>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                  <li>Window dates cannot be modified</li>
                  <li>All data within this window becomes read-only</li>
                  <li>New data points cannot be added to this window</li>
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
              placeholder="Provide a detailed reason for locking this observation window (minimum 10 characters)..."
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
              id="acknowledge-window-lock"
              checked={acknowledged}
              onCheckedChange={(checked) => setAcknowledged(checked === true)}
            />
            <Label htmlFor="acknowledge-window-lock" className="text-sm leading-relaxed cursor-pointer">
              I understand that locking this observation window is permanent and cannot be reversed. 
              All data within this window will become read-only.
            </Label>
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirm-window-lock">
              Type <span className="font-mono font-bold">LOCK</span> to confirm
            </Label>
            <Input
              id="confirm-window-lock"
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
            {isLocking ? 'Locking...' : 'Lock Window'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default WindowLockConfirmDialog;
