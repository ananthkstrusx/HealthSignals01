
import { useForm } from 'react-hook-form';
import { 
  Form, 
  FormControl, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage 
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Comorbidity } from '@/hooks/useDiagnosticData';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { CalendarIcon } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface ComorbidityFormProps {
  onSubmit: (data: Omit<Comorbidity, 'id' | 'user_id'>) => void;
  onCancel: () => void;
  initialData?: Partial<Comorbidity>;
}

const COMORBIDITY_CATEGORIES = [
  "Cardiovascular",
  "Respiratory",
  "Endocrine",
  "Gastrointestinal",
  "Neurological",
  "Musculoskeletal",
  "Renal",
  "Psychiatric",
  "Hematologic",
  "Other"
];

const COMORBIDITY_STATUSES = [
  "Diagnosed",
  "Active",
  "Resolved",
  "In Remission",
  "Chronic"
];

const ComorbidityForm: React.FC<ComorbidityFormProps> = ({ 
  onSubmit, 
  onCancel, 
  initialData 
}) => {
  const form = useForm<Omit<Comorbidity, 'id' | 'user_id'>>({
    defaultValues: {
      name: initialData?.name || '',
      icd10: initialData?.icd10 || '',
      category: initialData?.category || '',
      diagnosed_on: initialData?.diagnosed_on || format(new Date(), 'yyyy-MM-dd'),
      status: initialData?.status || 'Diagnosed',
      notes: initialData?.notes || '',
    }
  });
  
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Condition Name</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Hypertension, Type 2 Diabetes" {...field} />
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
                <FormLabel>Category</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {COMORBIDITY_CATEGORIES.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="icd10"
            render={({ field }) => (
              <FormItem>
                <FormLabel>ICD-10 Code (optional)</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. I10, E11.9" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="status"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Status</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    {COMORBIDITY_STATUSES.map((status) => (
                      <SelectItem key={status} value={status}>
                        {status}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        
        <FormField
          control={form.control}
          name="diagnosed_on"
          render={({ field }) => (
            <FormItem className="flex flex-col">
              <FormLabel>Diagnosed On</FormLabel>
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
                      {field.value ? format(new Date(field.value), "PPP") : <span>Pick a date</span>}
                      <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                    </Button>
                  </FormControl>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={field.value ? new Date(field.value) : undefined}
                    onSelect={(date) => field.onChange(date ? format(date, 'yyyy-MM-dd') : '')}
                    disabled={(date) => date > new Date()}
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
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes</FormLabel>
              <FormControl>
                <Textarea placeholder="Additional notes about the condition" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit">
            {initialData ? "Update" : "Add"} Comorbidity
          </Button>
        </div>
      </form>
    </Form>
  );
};

export default ComorbidityForm;
