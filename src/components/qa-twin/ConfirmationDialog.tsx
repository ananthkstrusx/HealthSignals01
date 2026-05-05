/**
 * QA Twin™ Confirmation Dialog
 * 
 * Displays: "Here is what I understood. Please confirm or edit."
 * Shows fully populated Test Intent Card.
 * Execution disabled until user clicks "Confirm".
 */

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle2, AlertTriangle, Play, Edit, XCircle } from 'lucide-react';
import { TestIntentCard, ClarificationQuestion } from '@/types/qaTwinTypes';
import { TestIntentCardDisplay } from './TestIntentCardDisplay';

interface ConfirmationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  card: Partial<TestIntentCard>;
  onCardUpdate: (updates: Partial<TestIntentCard>) => void;
  onConfirm: () => void;
  onCancel: () => void;
  missingFields: string[];
  clarificationQuestions: ClarificationQuestion[];
  isExecuting?: boolean;
}

export function ConfirmationDialog({
  open,
  onOpenChange,
  card,
  onCardUpdate,
  onConfirm,
  onCancel,
  missingFields,
  clarificationQuestions,
  isExecuting = false
}: ConfirmationDialogProps) {
  const isComplete = missingFields.length === 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            {isComplete ? (
              <CheckCircle2 className="h-6 w-6 text-green-500" />
            ) : (
              <AlertTriangle className="h-6 w-6 text-yellow-500" />
            )}
            {isComplete ? 'Confirm Test Intent' : 'Complete Test Intent Card'}
          </DialogTitle>
          <DialogDescription className="text-base">
            {isComplete 
              ? '"Here is what I understood. Please confirm or edit."'
              : 'The following fields are required before execution can proceed.'
            }
          </DialogDescription>
        </DialogHeader>

        {/* Missing Fields Alert */}
        {!isComplete && (
          <Alert variant="destructive" className="bg-yellow-500/10 border-yellow-500/50">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <p className="font-medium mb-2">Execution BLOCKED - Missing required fields:</p>
              <ul className="list-disc list-inside space-y-1">
                {missingFields.map((field, i) => (
                  <li key={i} className="text-sm">{field}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        {/* Clarification Questions */}
        {clarificationQuestions.length > 0 && (
          <div className="space-y-3 p-4 bg-muted/50 rounded-lg border">
            <p className="font-medium text-sm flex items-center gap-2">
              <Edit className="h-4 w-4" />
              I can run this test, but I need:
            </p>
            <ul className="space-y-2">
              {clarificationQuestions.map((q, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <Badge variant="outline" className="shrink-0 mt-0.5">
                    {q.required ? 'Required' : 'Optional'}
                  </Badge>
                  <span>{q.question}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Test Intent Card Display (Editable) */}
        <TestIntentCardDisplay
          card={card}
          onUpdate={onCardUpdate}
          readOnly={false}
        />

        {/* Execution Status */}
        {isComplete && (
          <Alert className="bg-green-500/10 border-green-500/50">
            <CheckCircle2 className="h-4 w-4 text-green-500" />
            <AlertDescription className="text-green-600">
              All required fields are populated. Test Intent Card is ready for execution.
            </AlertDescription>
          </Alert>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="outline"
            onClick={onCancel}
            disabled={isExecuting}
          >
            <XCircle className="h-4 w-4 mr-2" />
            Cancel
          </Button>
          <Button
            onClick={onConfirm}
            disabled={!isComplete || isExecuting}
            className={isComplete ? 'bg-green-600 hover:bg-green-700' : ''}
          >
            {isExecuting ? (
              <>
                <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                Executing...
              </>
            ) : (
              <>
                <Play className="h-4 w-4 mr-2" />
                Confirm & Execute
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
