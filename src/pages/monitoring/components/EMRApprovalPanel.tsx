/**
 * EMRApprovalPanel – Right panel governance component
 * PRD §4: Ready-for-EMR indicator, Approve/Hold, confirmation modal, no auto-push
 */

import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { FileCheck, Pause, ShieldCheck, AlertTriangle } from 'lucide-react';

export interface EMRApprovalPanelProps {
  ready: boolean;
  discrepancies?: string[];
  lastAuditTimestamp?: string;
  onApprove: () => void;
  onHold: () => void;
  isSubmitting?: boolean;
  className?: string;
}

export function EMRApprovalPanel({
  ready,
  discrepancies = [],
  lastAuditTimestamp,
  onApprove,
  onHold,
  isSubmitting = false,
  className,
}: EMRApprovalPanelProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleApprove = () => {
    setConfirmOpen(false);
    onApprove();
  };

  return (
    <>
      <Card className={cn('p-4 space-y-4', className)}>
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <FileCheck className="h-4 w-4" />
            EMR Push
          </h4>
          <Badge
            variant={ready ? 'default' : 'secondary'}
            className={cn(ready ? 'bg-primary text-primary-foreground' : '')}
          >
            {ready ? 'Ready' : 'Not Ready'}
          </Badge>
        </div>

        {discrepancies.length > 0 && (
          <div className="space-y-1 p-2 rounded bg-destructive/5 border border-destructive/20">
            <p className="text-xs font-medium text-destructive flex items-center gap-1">
              <AlertTriangle className="h-3 w-3" />
              Discrepancies
            </p>
            {discrepancies.map((d, i) => (
              <p key={i} className="text-xs text-muted-foreground pl-4">• {d}</p>
            ))}
          </div>
        )}

        {lastAuditTimestamp && (
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <ShieldCheck className="h-3 w-3" />
            Last audit: {new Date(lastAuditTimestamp).toLocaleString()}
          </p>
        )}

        <div className="flex gap-2">
          <Button
            className="flex-1 min-h-[44px]"
            onClick={() => setConfirmOpen(true)}
            disabled={!ready || isSubmitting}
          >
            <FileCheck className="h-4 w-4 mr-2" />
            Approve
          </Button>
          <Button
            variant="outline"
            className="flex-1 min-h-[44px]"
            onClick={onHold}
            disabled={isSubmitting}
          >
            <Pause className="h-4 w-4 mr-2" />
            Hold
          </Button>
        </div>
      </Card>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm EMR Push</AlertDialogTitle>
            <AlertDialogDescription>
              This will push the validated summary to the EMR with your clinician approval and provenance metadata. Raw data will not be sent.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleApprove}>
              Confirm Push
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export default EMRApprovalPanel;
