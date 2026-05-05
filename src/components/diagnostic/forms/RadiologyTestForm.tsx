
import React, { useState } from 'react';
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
import { RadiologyTest } from '@/models/diagnosticTypes';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { CalendarIcon } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';

interface RadiologyTestFormProps {
  onSubmit: (data: Omit<RadiologyTest, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => void;
  onCancel: () => void;
  initialData?: Partial<RadiologyTest>;
}

const radiologyTestTypes = [
  'Ultrasound (USG) - Abdominal',
  'CT Scan - Abdomen and Pelvis',
  'MRI - Liver',
  'Chest X-Ray',
  'CT Chest (HRCT)',
  'Ultrasound - Pelvis (Females)',
  'Mammography',
  'DEXA (Bone Mineral Density)',
  'CT Brain',
  'MRI Brain',
  'CT Angiography',
  'Nuclear Medicine Scan',
  'Other'
];

const fattyLiverStages = [
  'Grade 1 (Mild)',
  'Grade 2 (Moderate)', 
  'Grade 3 (Severe)',
  'Not Assessed'
];

const RadiologyTestForm: React.FC<RadiologyTestFormProps> = ({ 
  onSubmit, 
  onCancel, 
  initialData 
}) => {
  const [isLiverImaging, setIsLiverImaging] = useState<boolean>(
    initialData?.is_liver_imaging || false
  );
  
  const form = useForm<Omit<RadiologyTest, 'id' | 'user_id' | 'created_at' | 'updated_at'>>({
    defaultValues: {
      test_name: initialData?.test_name || '',
      test_date: initialData?.test_date || format(new Date(), 'yyyy-MM-dd'),
      results: initialData?.results || '',
      diagnosis: initialData?.diagnosis || '',
      icd_code: initialData?.icd_code || '',
      is_liver_imaging: initialData?.is_liver_imaging || false,
      fatty_liver_present: initialData?.fatty_liver_present || false,
      fatty_liver_stage: initialData?.fatty_liver_stage || '',
      referring_physician: initialData?.referring_physician || '',
      notes: initialData?.notes || '',
      source: initialData?.source || 'patient',
    }
  });

  const handleLiverImagingChange = (checked: boolean) => {
    setIsLiverImaging(checked);
    form.setValue('is_liver_imaging', checked);
    if (!checked) {
      form.setValue('fatty_liver_present', false);
      form.setValue('fatty_liver_stage', '');
    }
  };
  
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="test_name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Test Name</FormLabel>
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select test type" />
                  </SelectTrigger>
                  <SelectContent className="max-h-[300px]">
                    {radiologyTestTypes.map((test) => (
                      <SelectItem key={test} value={test}>
                        {test}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="test_date"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>Test Date</FormLabel>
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
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="referring_physician"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Referring Physician</FormLabel>
                <FormControl>
                  <Input placeholder="Dr. Smith" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="icd_code"
            render={({ field }) => (
              <FormItem>
                <FormLabel>ICD Code (optional)</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. K76.0" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="results"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Test Results</FormLabel>
              <FormControl>
                <Textarea 
                  placeholder="Describe the test results and findings"
                  {...field} 
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="diagnosis"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Diagnosis</FormLabel>
              <FormControl>
                <Textarea 
                  placeholder="Clinical diagnosis based on imaging"
                  {...field} 
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Liver Imaging Section */}
        <div className="space-y-4 p-4 border rounded-lg">
          <FormField
            control={form.control}
            name="is_liver_imaging"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={handleLiverImagingChange}
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel>
                    This is liver imaging (includes fatty liver assessment)
                  </FormLabel>
                </div>
              </FormItem>
            )}
          />

          {isLiverImaging && (
            <div className="space-y-4 ml-6">
              <FormField
                control={form.control}
                name="fatty_liver_present"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>
                        Fatty liver disease present
                      </FormLabel>
                    </div>
                  </FormItem>
                )}
              />

              {form.watch('fatty_liver_present') && (
                <FormField
                  control={form.control}
                  name="fatty_liver_stage"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Fatty Liver Stage</FormLabel>
                      <Select
                        value={field.value || ''}
                        onValueChange={field.onChange}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select stage" />
                        </SelectTrigger>
                        <SelectContent>
                          {fattyLiverStages.map((stage) => (
                            <SelectItem key={stage} value={stage}>
                              {stage}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>
          )}
        </div>
        
        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Additional Notes</FormLabel>
              <FormControl>
                <Textarea 
                  placeholder="Any additional observations or notes"
                  {...field} 
                />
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
            {initialData ? "Update" : "Add"} Radiology Test
          </Button>
        </div>
      </form>
    </Form>
  );
};

export default RadiologyTestForm;
