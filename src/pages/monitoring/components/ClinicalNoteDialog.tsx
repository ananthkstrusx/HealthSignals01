import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { FileText, Pin, Lock } from 'lucide-react';
import { NoteType, createNote, getNoteTypeIcon, getNoteTypeLabel } from '@/services/monitoring/clinicalNotesService';
import { useToast } from '@/components/ui/use-toast';

interface ClinicalNoteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  admissionId: string;
  userId: string;
  userRole?: string;
  onSuccess?: () => void;
}

const noteTypes: NoteType[] = [
  'progress_note',
  'nursing_note',
  'physician_order',
  'consult_note',
  'handoff_note',
  'family_communication',
  'procedure_note',
  'discharge_summary',
];

export function ClinicalNoteDialog({
  open,
  onOpenChange,
  admissionId,
  userId,
  userRole,
  onSuccess,
}: ClinicalNoteDialogProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    note_type: '' as NoteType,
    title: '',
    content: '',
    priority: 'normal' as 'low' | 'normal' | 'high' | 'urgent',
    is_pinned: false,
    is_confidential: false,
    requires_cosign: false,
  });

  const handleSubmit = async () => {
    if (!formData.note_type || !formData.content) {
      toast({
        title: 'Validation Error',
        description: 'Please select a note type and enter content.',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await createNote({
        patient_admission_id: admissionId,
        note_type: formData.note_type,
        title: formData.title || undefined,
        content: formData.content,
        priority: formData.priority,
        author_id: userId,
        author_role: userRole,
        is_pinned: formData.is_pinned,
        is_confidential: formData.is_confidential,
        requires_cosign: formData.requires_cosign,
      });

      toast({
        title: 'Note Saved',
        description: 'Clinical note has been recorded successfully.',
      });

      onOpenChange(false);
      onSuccess?.();

      // Reset form
      setFormData({
        note_type: '' as NoteType,
        title: '',
        content: '',
        priority: 'normal',
        is_pinned: false,
        is_confidential: false,
        requires_cosign: false,
      });
    } catch (error) {
      console.error('Error saving note:', error);
      toast({
        title: 'Error',
        description: 'Failed to save note. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Add Clinical Note
          </DialogTitle>
          <DialogDescription>
            Create a clinical note or documentation for this patient.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto pr-2 space-y-4 py-4">
          {/* Note Type */}
          <div className="space-y-2">
            <Label>Note Type *</Label>
            <Select
              value={formData.note_type}
              onValueChange={(value) => setFormData(prev => ({ ...prev, note_type: value as NoteType }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select note type..." />
              </SelectTrigger>
              <SelectContent>
                {noteTypes.map((type) => (
                  <SelectItem key={type} value={type}>
                    <span className="flex items-center gap-2">
                      <span>{getNoteTypeIcon(type)}</span>
                      <span>{getNoteTypeLabel(type)}</span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Title (optional) */}
          <div className="space-y-2">
            <Label htmlFor="title">Title (optional)</Label>
            <Input
              id="title"
              placeholder="Brief title for the note"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
            />
          </div>

          {/* Content */}
          <div className="space-y-2">
            <Label htmlFor="content">Note Content *</Label>
            <Textarea
              id="content"
              placeholder="Enter clinical note content..."
              rows={8}
              value={formData.content}
              onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
              className="resize-none"
            />
          </div>

          {/* Priority */}
          <div className="space-y-2">
            <Label>Priority</Label>
            <Select
              value={formData.priority}
              onValueChange={(value) => setFormData(prev => ({ ...prev, priority: value as any }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="normal">Normal</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="urgent">Urgent</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Flags */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="pinned"
                checked={formData.is_pinned}
                onCheckedChange={(checked) => 
                  setFormData(prev => ({ ...prev, is_pinned: checked as boolean }))
                }
              />
              <Label htmlFor="pinned" className="font-normal flex items-center gap-2">
                <Pin className="h-4 w-4" />
                Pin this note (appears at top)
              </Label>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="confidential"
                checked={formData.is_confidential}
                onCheckedChange={(checked) => 
                  setFormData(prev => ({ ...prev, is_confidential: checked as boolean }))
                }
              />
              <Label htmlFor="confidential" className="font-normal flex items-center gap-2">
                <Lock className="h-4 w-4" />
                Mark as confidential
              </Label>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="cosign"
                checked={formData.requires_cosign}
                onCheckedChange={(checked) => 
                  setFormData(prev => ({ ...prev, requires_cosign: checked as boolean }))
                }
              />
              <Label htmlFor="cosign" className="font-normal">
                Requires co-signature
              </Label>
            </div>
          </div>
        </div>

        <DialogFooter className="flex-shrink-0 pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Save Note ✓'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
