/**
 * ObservationWindowConfigDialog Component
 * Dialog for creating and editing observation windows
 * Restricted to authorized controllers
 */

import { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Clock, Save, X, Calendar, Info } from 'lucide-react';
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
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ObservationWindow, TrialProtocol } from '@/hooks/useCTMData';

const windowFormSchema = z.object({
  window_name: z
    .string()
    .min(2, 'Window name must be at least 2 characters')
    .max(100, 'Window name must be less than 100 characters'),
  protocol_id: z.string().min(1, 'Protocol is required'),
  window_start_date: z.string().min(1, 'Start date is required'),
  window_end_date: z.string().min(1, 'End date is required'),
}).refine(
  (data) => {
    if (data.window_start_date && data.window_end_date) {
      return new Date(data.window_end_date) > new Date(data.window_start_date);
    }
    return true;
  },
  {
    message: 'End date must be after start date',
    path: ['window_end_date'],
  }
);

type WindowFormValues = z.infer<typeof windowFormSchema>;

interface ObservationWindowConfigDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  window?: ObservationWindow | null;
  protocols: TrialProtocol[];
  existingWindows: ObservationWindow[];
  onSave: (data: WindowFormValues, isEdit: boolean, windowId?: string) => Promise<void>;
  isSaving?: boolean;
}

export const ObservationWindowConfigDialog = ({
  open,
  onOpenChange,
  window: existingWindow,
  protocols,
  existingWindows,
  onSave,
  isSaving = false,
}: ObservationWindowConfigDialogProps) => {
  const isEditMode = !!existingWindow;
  
  const form = useForm<WindowFormValues>({
    resolver: zodResolver(windowFormSchema),
    defaultValues: {
      window_name: '',
      protocol_id: '',
      window_start_date: '',
      window_end_date: '',
    },
  });

  const selectedProtocolId = form.watch('protocol_id');
  const startDate = form.watch('window_start_date');
  const endDate = form.watch('window_end_date');

  // Get active protocols (not locked) for dropdown
  const availableProtocols = useMemo(() => {
    return protocols.filter(p => !p.is_locked || p.id === existingWindow?.protocol_id);
  }, [protocols, existingWindow]);

  // Get the selected protocol details
  const selectedProtocol = useMemo(() => {
    return protocols.find(p => p.id === selectedProtocolId);
  }, [protocols, selectedProtocolId]);

  // Calculate duration
  const calculatedDuration = useMemo(() => {
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      const diffTime = Math.abs(end.getTime() - start.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays;
    }
    return 0;
  }, [startDate, endDate]);

  // Validate dates against protocol range
  const dateValidationError = useMemo(() => {
    if (!selectedProtocol || !startDate || !endDate) return null;
    
    const protocolStart = new Date(selectedProtocol.trial_start_date);
    const windowStart = new Date(startDate);
    const windowEnd = new Date(endDate);
    
    if (windowStart < protocolStart) {
      return 'Window start date cannot be before protocol start date';
    }
    
    if (selectedProtocol.trial_end_date) {
      const protocolEnd = new Date(selectedProtocol.trial_end_date);
      if (windowEnd > protocolEnd) {
        return 'Window end date cannot be after protocol end date';
      }
    }
    
    return null;
  }, [selectedProtocol, startDate, endDate]);

  useEffect(() => {
    if (existingWindow) {
      form.reset({
        window_name: existingWindow.window_name,
        protocol_id: existingWindow.protocol_id,
        window_start_date: existingWindow.window_start_date?.split('T')[0] || '',
        window_end_date: existingWindow.window_end_date?.split('T')[0] || '',
      });
    } else {
      form.reset({
        window_name: '',
        protocol_id: availableProtocols[0]?.id || '',
        window_start_date: new Date().toISOString().split('T')[0],
        window_end_date: '',
      });
    }
  }, [existingWindow, open, form, availableProtocols]);

  const handleSubmit = async (values: WindowFormValues) => {
    if (dateValidationError) return;
    await onSave(values, isEditMode, existingWindow?.id);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            {isEditMode ? 'Edit Observation Window' : 'Create New Observation Window'}
          </DialogTitle>
          <DialogDescription>
            {isEditMode
              ? 'Modify the observation window details. Changes will be logged in the audit trail.'
              : 'Define a new observation window within a protocol. All fields with * are required.'}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="protocol_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Protocol *</FormLabel>
                  <Select 
                    onValueChange={field.onChange} 
                    value={field.value}
                    disabled={isEditMode}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select protocol" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {availableProtocols.map((protocol) => (
                        <SelectItem key={protocol.id} value={protocol.id}>
                          {protocol.protocol_id} - {protocol.protocol_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription className="text-xs">
                    {isEditMode ? 'Protocol cannot be changed after creation' : 'Select the parent protocol'}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {selectedProtocol && (
              <Alert className="border-primary/20 bg-primary/5">
                <Info className="h-4 w-4 text-primary" />
                <AlertDescription className="text-xs">
                  <span className="font-medium">Protocol Date Range:</span>{' '}
                  {new Date(selectedProtocol.trial_start_date).toLocaleDateString()}
                  {selectedProtocol.trial_end_date ? (
                    <> – {new Date(selectedProtocol.trial_end_date).toLocaleDateString()}</>
                  ) : (
                    ' (ongoing)'
                  )}
                </AlertDescription>
              </Alert>
            )}

            <FormField
              control={form.control}
              name="window_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Window Name *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., Baseline, Week 4, Month 3"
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
                name="window_start_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      Start Date *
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
                name="window_end_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      End Date *
                    </FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {calculatedDuration > 0 && (
              <div className="p-3 bg-muted/50 rounded-lg">
                <p className="text-sm">
                  <span className="text-muted-foreground">Calculated Duration:</span>{' '}
                  <span className="font-medium">{calculatedDuration} days</span>
                </p>
              </div>
            )}

            {dateValidationError && (
              <Alert variant="destructive">
                <AlertDescription className="text-xs">
                  {dateValidationError}
                </AlertDescription>
              </Alert>
            )}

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
              <Button type="submit" disabled={isSaving || !!dateValidationError}>
                <Save className="h-4 w-4 mr-2" />
                {isSaving ? 'Saving...' : isEditMode ? 'Update Window' : 'Create Window'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default ObservationWindowConfigDialog;
