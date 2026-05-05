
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const noteSchema = z.object({
  title: z.string().min(2, {
    message: 'Title must be at least 2 characters.',
  }),
  content: z.string().min(5, {
    message: 'Content must be at least 5 characters.',
  }),
  note_date: z.date({
    required_error: 'Please select a date.',
  }),
  author: z.string().min(2, {
    message: 'Author name must be at least 2 characters.',
  }),
  category: z.string().min(1, {
    message: 'Category is required.',
  }),
});

interface ClinicalNoteFormProps {
  onSuccess?: () => void;
}

const ClinicalNoteForm: React.FC<ClinicalNoteFormProps> = ({ onSuccess }) => {
  const { user } = useAuth();

  const form = useForm<z.infer<typeof noteSchema>>({
    resolver: zodResolver(noteSchema),
    defaultValues: {
      title: '',
      content: '',
      note_date: new Date(),
      author: '',
      category: 'Progress Note',
    },
  });

  async function onSubmit(values: z.infer<typeof noteSchema>) {
    if (!user) return;

    try {
      const { error } = await supabase.functions.invoke('insert_clinical_note', {
        body: {
          user_id_param: user.id,
          title_param: values.title,
          content_param: values.content,
          note_date_param: values.note_date,
          author_param: values.author,
          category_param: values.category,
          source_param: 'patient'
        }
      });

      if (error) throw error;

      form.reset();
      if (onSuccess) onSuccess();
    } catch (error) {
      console.error('Error saving clinical note:', error);
    }
  }

  const noteCategories = [
    "Progress Note", 
    "Consultation Note", 
    "Discharge Summary",
    "Procedure Note", 
    "History and Physical", 
    "Emergency Department Note",
    "Operative Report", 
    "Pathology Report", 
    "Radiology Report",
    "Nursing Note", 
    "Therapy Note", 
    "Other"
  ];

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input placeholder="Progress Note, Follow-up Assessment, etc." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="category"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Note Category</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {noteCategories.map(category => (
                    <SelectItem key={category} value={category}>{category}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="note_date"
          render={({ field }) => (
            <FormItem className="flex flex-col">
              <FormLabel>Note Date</FormLabel>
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
          name="author"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Author</FormLabel>
              <FormControl>
                <Input placeholder="Dr. Jane Smith, Jane Doe, RN, etc." {...field} />
              </FormControl>
              <FormDescription>Name of the person who wrote this note</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="content"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Content</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Enter the content of the clinical note"
                  className="min-h-[150px] resize-none"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" className="bg-united-navy hover:bg-united-navy/90 text-white">Save Clinical Note</Button>
      </form>
    </Form>
  );
};

export default ClinicalNoteForm;
