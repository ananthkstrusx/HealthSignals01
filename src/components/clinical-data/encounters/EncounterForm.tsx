
import React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

const encounterSchema = z.object({
  provider_name: z.string().min(2, {
    message: 'Provider name must be at least 2 characters.',
  }),
  encounter_type: z.string().min(1, {
    message: 'Encounter type is required.',
  }),
  encounter_date: z.date({
    required_error: 'Please select a date.',
  }),
  location: z.string().optional(),
  reason: z.string().min(3, {
    message: 'Reason must be at least 3 characters.',
  }),
  summary: z.string().optional(),
});

interface EncounterFormProps {
  onSuccess?: () => void;
}

const EncounterForm: React.FC<EncounterFormProps> = ({ onSuccess }) => {
  const { user } = useAuth();

  const form = useForm<z.infer<typeof encounterSchema>>({
    resolver: zodResolver(encounterSchema),
    defaultValues: {
      provider_name: '',
      encounter_type: '',
      encounter_date: new Date(),
      location: '',
      reason: '',
      summary: '',
    },
  });

  async function onSubmit(values: z.infer<typeof encounterSchema>) {
    if (!user) return;

    try {
      const { error } = await supabase.functions.invoke('insert_encounter', {
        body: {
          user_id_param: user.id,
          provider_name_param: values.provider_name,
          encounter_type_param: values.encounter_type,
          encounter_date_param: values.encounter_date,
          location_param: values.location || null,
          reason_param: values.reason,
          summary_param: values.summary || null,
          source_param: 'patient'
        }
      });

      if (error) throw error;

      form.reset();
      if (onSuccess) onSuccess();
    } catch (error) {
      console.error('Error saving encounter:', error);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="provider_name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Provider Name</FormLabel>
              <FormControl>
                <Input placeholder="Dr. Jane Smith" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="encounter_type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Encounter Type</FormLabel>
              <FormControl>
                <Input placeholder="Annual Check-up, Emergency Visit, etc." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="encounter_date"
          render={({ field }) => (
            <FormItem className="flex flex-col">
              <FormLabel>Date of Encounter</FormLabel>
              <Popover>
                <PopoverTrigger asChild>
                  <FormControl>
                    <Button
                      variant={"outline"}
                      className={cn(
                        "w-full pl-3 text-left font-normal",
                        !field.value && "text-muted-foreground"
                      )}
                    >
                      {field.value ? (
                        format(field.value, "PPP")
                      ) : (
                        <span>Pick a date</span>
                      )}
                      <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                    </Button>
                  </FormControl>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={field.value}
                    onSelect={field.onChange}
                    disabled={(date) =>
                      date > new Date() || date < new Date("1900-01-01")
                    }
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="location"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Location</FormLabel>
              <FormControl>
                <Input placeholder="City Hospital, Community Clinic, etc." {...field} />
              </FormControl>
              <FormDescription>Optional: Where the encounter took place</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="reason"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Reason for Visit</FormLabel>
              <FormControl>
                <Input placeholder="Annual check-up, Illness, Follow-up, etc." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="summary"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Summary</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Brief summary of the encounter"
                  className="resize-none"
                  {...field}
                />
              </FormControl>
              <FormDescription>Optional: Provide any additional details</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" className="bg-united-navy hover:bg-united-navy/90 text-white">Save Encounter</Button>
      </form>
    </Form>
  );
};

export default EncounterForm;
