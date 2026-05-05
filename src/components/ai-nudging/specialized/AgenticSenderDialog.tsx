import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { SeniorSelector } from './SeniorSelector';
import { SpecializedAgentsService } from '@/services/specializedAgentsService';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, Send } from 'lucide-react';
import type { SpecializedAgent } from '@/types/specializedAgents';

interface AgenticSenderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  agent: SpecializedAgent;
}

export const AgenticSenderDialog: React.FC<AgenticSenderDialogProps> = ({
  open,
  onOpenChange,
  agent,
}) => {
  const [selectedSeniorIds, setSelectedSeniorIds] = useState<string[]>([]);
  const [context, setContext] = useState('');
  const [sending, setSending] = useState(false);
  const { toast } = useToast();

  // Determine if agent is faith-based and which faith
  const isFaithBased = agent.category === 'cultural_nudge_engine';
  const faithFilter = isFaithBased && agent.id === 'noor-guide' ? 'islam' : undefined;

  const handleSendNudges = async () => {
    if (selectedSeniorIds.length === 0) {
      toast({
        title: 'No Seniors Selected',
        description: 'Please select at least one senior to send nudges to',
        variant: 'destructive',
      });
      return;
    }

    if (!context.trim()) {
      toast({
        title: 'Context Required',
        description: 'Please provide context for the AI to generate personalized nudges',
        variant: 'destructive',
      });
      return;
    }

    try {
      setSending(true);

      const result = await SpecializedAgentsService.createAgenticNudgeForSeniors(
        agent.id,
        selectedSeniorIds,
        context
      );

      toast({
        title: '✅ Nudges Sent Successfully',
        description: `Sent ${result.totalSent} AI-generated nudges to ${selectedSeniorIds.length} senior(s)`,
      });

      // Reset and close
      setSelectedSeniorIds([]);
      setContext('');
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error sending agentic nudges:', error);
      toast({
        title: 'Error Sending Nudges',
        description: error.message || 'Failed to send AI nudges',
        variant: 'destructive',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Send AI Nudges: {agent.name}</DialogTitle>
          <DialogDescription>{agent.description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Senior Selection */}
          <SeniorSelector
            selectedSeniorIds={selectedSeniorIds}
            onSelectionChange={setSelectedSeniorIds}
            filterByFaith={faithFilter}
          />

          {/* Context Input */}
          <div className="space-y-2">
            <Label htmlFor="context">Context for AI Nudge Generation *</Label>
            <Textarea
              id="context"
              placeholder={`Example: "Reminder to take morning medication" or "Encourage 15-minute walk after breakfast"`}
              value={context}
              onChange={(e) => setContext(e.target.value)}
              rows={4}
              disabled={sending}
            />
            <p className="text-xs text-muted-foreground">
              The AI will personalize the nudge for each senior based on their profile, age, and cultural context
            </p>
          </div>

          {/* Faith-based notice */}
          {isFaithBased && faithFilter && (
            <div className="p-3 bg-purple-50 dark:bg-purple-950 border border-purple-200 dark:border-purple-800 rounded-md">
              <p className="text-sm text-purple-800 dark:text-purple-200">
                <strong>Faith-Based Agent:</strong> This agent is filtered to only show seniors who have disclosed their faith as{' '}
                <strong>{faithFilter}</strong>. Messages will be culturally appropriate.
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={sending}>
            Cancel
          </Button>
          <Button
            onClick={handleSendNudges}
            disabled={sending || selectedSeniorIds.length === 0 || !context.trim()}
          >
            {sending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Sending AI Nudges...
              </>
            ) : (
              <>
                <Send className="mr-2 h-4 w-4" />
                Send to {selectedSeniorIds.length} Senior(s)
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
