import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ClipboardList, Pill, FileText, MessageSquare, AlertTriangle, Stethoscope, Activity, RefreshCw } from 'lucide-react';
import { ActionType, ActionCategory, logAction } from '@/services/monitoring/patientActionsService';
import { useToast } from '@/components/ui/use-toast';

interface LogActionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  admissionId: string;
  userId: string;
  onSuccess?: () => void;
}

const actionTypes: { value: ActionType; label: string; icon: React.ReactNode; category: ActionCategory }[] = [
  { value: 'vital_checked', label: 'Vital Check', icon: <ClipboardList className="h-4 w-4" />, category: 'nursing' },
  { value: 'medication_given', label: 'Medication', icon: <Pill className="h-4 w-4" />, category: 'nursing' },
  { value: 'assessment', label: 'Assessment', icon: <FileText className="h-4 w-4" />, category: 'nursing' },
  { value: 'intervention', label: 'Intervention', icon: <Activity className="h-4 w-4" />, category: 'nursing' },
  { value: 'procedure', label: 'Procedure', icon: <Stethoscope className="h-4 w-4" />, category: 'medical' },
  { value: 'observation', label: 'Observation', icon: <FileText className="h-4 w-4" />, category: 'nursing' },
  { value: 'communication', label: 'Communication', icon: <MessageSquare className="h-4 w-4" />, category: 'nursing' },
  { value: 'escalation', label: 'Escalation', icon: <AlertTriangle className="h-4 w-4" />, category: 'nursing' },
  { value: 'handoff', label: 'Handoff', icon: <RefreshCw className="h-4 w-4" />, category: 'nursing' },
];

export function LogActionDialog({
  open,
  onOpenChange,
  admissionId,
  userId,
  onSuccess,
}: LogActionDialogProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    action_type: '' as ActionType,
    title: '',
    description: '',
    priority: 'normal' as 'low' | 'normal' | 'high' | 'urgent',
    requires_verification: false,
    notes: '',
  });

  const selectedActionType = actionTypes.find(t => t.value === formData.action_type);

  const handleSubmit = async () => {
    if (!formData.action_type || !formData.title) {
      toast({
        title: 'Validation Error',
        description: 'Please select an action type and enter a title.',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await logAction({
        patient_admission_id: admissionId,
        action_type: formData.action_type,
        action_category: selectedActionType?.category || 'nursing',
        title: formData.title,
        description: formData.description,
        priority: formData.priority,
        status: 'completed',
        performed_by: userId,
        notes: formData.notes,
      });

      toast({
        title: 'Action Logged',
        description: 'Clinical action has been recorded successfully.',
      });

      onOpenChange(false);
      onSuccess?.();

      // Reset form
      setFormData({
        action_type: '' as ActionType,
        title: '',
        description: '',
        priority: 'normal',
        requires_verification: false,
        notes: '',
      });
    } catch (error) {
      console.error('Error logging action:', error);
      toast({
        title: 'Error',
        description: 'Failed to log action. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle>Log Clinical Action</DialogTitle>
          <DialogDescription>
            Record a clinical action or intervention performed for this patient.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto pr-2">
          <div className="space-y-4 py-4">
            {/* Action Type Selection */}
            <div className="space-y-2">
              <Label>Action Type</Label>
              <div className="grid grid-cols-3 gap-2">
                {actionTypes.map((type) => (
                  <Button
                    key={type.value}
                    type="button"
                    variant={formData.action_type === type.value ? 'default' : 'outline'}
                    className="h-auto py-3 flex flex-col items-center gap-1"
                    onClick={() => setFormData(prev => ({ ...prev, action_type: type.value }))}
                  >
                    {type.icon}
                    <span className="text-xs">{type.label}</span>
                  </Button>
                ))}
              </div>
            </div>

            {/* Title */}
            <div className="space-y-2">
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                placeholder="Brief description of the action"
                value={formData.title}
                onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              />
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Detailed description of the action performed..."
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              />
            </div>

            {/* Priority */}
            <div className="space-y-2">
              <Label>Priority</Label>
              <RadioGroup
                value={formData.priority}
                onValueChange={(value) => setFormData(prev => ({ ...prev, priority: value as any }))}
                className="flex flex-wrap gap-4"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="low" id="low" />
                  <Label htmlFor="low" className="font-normal">Low</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="normal" id="normal" />
                  <Label htmlFor="normal" className="font-normal">Normal</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="high" id="high" />
                  <Label htmlFor="high" className="font-normal">High</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="urgent" id="urgent" />
                  <Label htmlFor="urgent" className="font-normal">Urgent</Label>
                </div>
              </RadioGroup>
            </div>

            {/* Requires Verification */}
            <div className="flex items-center space-x-2">
              <Checkbox
                id="verification"
                checked={formData.requires_verification}
                onCheckedChange={(checked) => 
                  setFormData(prev => ({ ...prev, requires_verification: checked as boolean }))
                }
              />
              <Label htmlFor="verification" className="font-normal">
                Requires verification (double-sign)
              </Label>
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <Label htmlFor="notes">Additional Notes</Label>
              <Textarea
                id="notes"
                placeholder="Any additional notes..."
                rows={2}
                value={formData.notes}
                onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              />
            </div>
          </div>
        </div>

        <DialogFooter className="pt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? 'Logging...' : 'Log Action ✓'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
