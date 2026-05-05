/**
 * TrialProtocolConfigDialog Component
 * Dialog for creating and editing trial protocols
 * Restricted to authorized controllers
 */

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FlaskConical, Save, X, Calendar } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { TrialProtocol } from '@/hooks/useCTMData';

const protocolFormSchema = z.object({
  protocol_id: z
    .string()
    .min(3, 'Protocol ID must be at least 3 characters')
    .max(50, 'Protocol ID must be less than 50 characters')
    .regex(/^[A-Z0-9-]+$/, 'Protocol ID must be uppercase letters, numbers, and hyphens only'),
  protocol_name: z
    .string()
    .min(5, 'Protocol name must be at least 5 characters')
    .max(200, 'Protocol name must be less than 200 characters'),
  study_phase: z.enum(['Phase I', 'Phase II', 'Phase III', 'Phase IV']),
  trial_start_date: z.string().min(1, 'Trial start date is required'),
  trial_end_date: z.string().optional(),
  sponsor_name: z.string().optional(),
  principal_investigator: z.string().optional(),
  irb_approval_number: z.string().optional(),
  description: z.string().optional(),
}).refine(
  (data) => {
    if (data.trial_end_date && data.trial_start_date) {
      return new Date(data.trial_end_date) > new Date(data.trial_start_date);
    }
    return true;
  },
  {
    message: 'End date must be after start date',
    path: ['trial_end_date'],
  }
);

type ProtocolFormValues = z.infer<typeof protocolFormSchema>;

interface TrialProtocolConfigDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  protocol?: TrialProtocol | null;
  onSave: (data: ProtocolFormValues, isEdit: boolean) => Promise<void>;
  isSaving?: boolean;
}

export const TrialProtocolConfigDialog = ({
  open,
  onOpenChange,
  protocol,
  onSave,
  isSaving = false,
}: TrialProtocolConfigDialogProps) => {
  const isEditMode = !!protocol;
  
  const form = useForm<ProtocolFormValues>({
    resolver: zodResolver(protocolFormSchema),
    defaultValues: {
      protocol_id: '',
      protocol_name: '',
      study_phase: 'Phase I',
      trial_start_date: '',
      trial_end_date: '',
      sponsor_name: '',
      principal_investigator: '',
      irb_approval_number: '',
      description: '',
    },
  });

  useEffect(() => {
    if (protocol) {
      form.reset({
        protocol_id: protocol.protocol_id,
        protocol_name: protocol.protocol_name,
        study_phase: protocol.study_phase as 'Phase I' | 'Phase II' | 'Phase III' | 'Phase IV',
        trial_start_date: protocol.trial_start_date?.split('T')[0] || '',
        trial_end_date: protocol.trial_end_date?.split('T')[0] || '',
        sponsor_name: protocol.sponsor_name || '',
        principal_investigator: protocol.principal_investigator || '',
        irb_approval_number: protocol.irb_approval_number || '',
        description: protocol.description || '',
      });
    } else {
      form.reset({
        protocol_id: '',
        protocol_name: '',
        study_phase: 'Phase I',
        trial_start_date: new Date().toISOString().split('T')[0],
        trial_end_date: '',
        sponsor_name: '',
        principal_investigator: '',
        irb_approval_number: '',
        description: '',
      });
    }
  }, [protocol, open, form]);

  const handleSubmit = async (values: ProtocolFormValues) => {
    await onSave(values, isEditMode);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FlaskConical className="h-5 w-5 text-primary" />
            {isEditMode ? 'Edit Trial Protocol' : 'Create New Trial Protocol'}
          </DialogTitle>
          <DialogDescription>
            {isEditMode
              ? 'Modify the trial protocol details. Changes will be logged in the audit trail.'
              : 'Define a new clinical trial protocol. All fields with * are required.'}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="protocol_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Protocol ID *</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="CTM-2025-001"
                        {...field}
                        className="font-mono uppercase"
                        disabled={isEditMode}
                      />
                    </FormControl>
                    <FormDescription className="text-xs">
                      Unique identifier (cannot be changed after creation)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="study_phase"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Study Phase *</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select phase" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Phase I">Phase I</SelectItem>
                        <SelectItem value="Phase II">Phase II</SelectItem>
                        <SelectItem value="Phase III">Phase III</SelectItem>
                        <SelectItem value="Phase IV">Phase IV</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="protocol_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Protocol Name *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Forecura TwinSphere Clinical Validation Study"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="trial_start_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      Trial Start Date *
                    </FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="trial_end_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      Trial End Date
                    </FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormDescription className="text-xs">
                      Leave empty for ongoing trials
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="sponsor_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sponsor Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Forecura Inc." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="principal_investigator"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Principal Investigator</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Dr. Jane Smith" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="irb_approval_number"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>IRB Approval Number</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., IRB-2025-0001" className="font-mono" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Brief description of the trial objectives and scope..."
                      className="min-h-[80px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter className="pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSaving}
              >
                <X className="h-4 w-4 mr-2" />
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                <Save className="h-4 w-4 mr-2" />
                {isSaving ? 'Saving...' : isEditMode ? 'Update Protocol' : 'Create Protocol'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default TrialProtocolConfigDialog;
