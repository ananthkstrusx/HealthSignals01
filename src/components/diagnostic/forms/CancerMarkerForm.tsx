
import React, { useState, useEffect } from 'react';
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
import { CancerMarker } from '@/models/diagnosticTypes';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { CalendarIcon } from 'lucide-react';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cancerMarkerCategories, testResultTypes } from '@/data/laboratoryTestsData';

interface CancerMarkerFormProps {
  onSubmit: (data: Omit<CancerMarker, 'id' | 'user_id'>) => void;
  onCancel: () => void;
  initialData?: Partial<CancerMarker>;
}

const CancerMarkerForm: React.FC<CancerMarkerFormProps> = ({ 
  onSubmit, 
  onCancel, 
  initialData 
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>(initialData?.category || '');
  const [availableMarkers, setAvailableMarkers] = useState<string[]>([]);
  
  const form = useForm<Omit<CancerMarker, 'id' | 'user_id'>>({
    defaultValues: {
      name: initialData?.name || '',
      marker_value: initialData?.marker_value || '',
      detection_date: initialData?.detection_date || format(new Date(), 'yyyy-MM-dd'),
      icd_code: initialData?.icd_code || '',
      description: initialData?.description || '',
      notes: initialData?.notes || '',
      category: initialData?.category || '',
    }
  });

  // When category changes, update available markers
  useEffect(() => {
    if (selectedCategory) {
      const category = cancerMarkerCategories.find(cat => cat.name === selectedCategory);
      if (category) {
        setAvailableMarkers(category.markers);
      }
    } else {
      setAvailableMarkers([]);
    }
  }, [selectedCategory]);

  // Handle category change
  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
    form.setValue('category', category);
    form.setValue('name', ''); // Reset marker name when category changes
  };
  
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Category</FormLabel>
                <Select 
                  value={field.value} 
                  onValueChange={(value) => handleCategoryChange(value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {cancerMarkerCategories.map((category) => (
                      <SelectItem key={category.name} value={category.name}>
                        <div className="flex flex-col">
                          <span className="font-medium">{category.name}</span>
                          <span className="text-xs text-muted-foreground">{category.description}</span>
                        </div>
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
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Marker Name</FormLabel>
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={!selectedCategory}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select marker" />
                  </SelectTrigger>
                  <SelectContent className="max-h-[300px]">
                    {availableMarkers.map((marker) => (
                      <SelectItem key={marker} value={marker}>
                        {marker}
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
            name="marker_value"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Result Value</FormLabel>
                <Select
                  value={field.value || ''}
                  onValueChange={field.onChange}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select result" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectLabel>Standard Results</SelectLabel>
                      {testResultTypes.map((result) => (
                        <SelectItem key={result} value={result}>
                          {result}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                    <SelectGroup>
                      <SelectLabel>Custom Value</SelectLabel>
                      <SelectItem value="custom">Enter custom value</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
                {field.value === 'custom' && (
                  <Input 
                    className="mt-2" 
                    placeholder="Enter value and unit (e.g. 4.2 ng/mL)"
                    onChange={(e) => field.onChange(e.target.value)}
                    value={field.value === 'custom' ? '' : field.value}
                  />
                )}
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="detection_date"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>Detection Date</FormLabel>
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
        
        <FormField
          control={form.control}
          name="icd_code"
          render={({ field }) => (
            <FormItem>
              <FormLabel>ICD Code (optional)</FormLabel>
              <FormControl>
                <Input placeholder="e.g. C61" {...field} />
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
                <Textarea placeholder="Description of the marker and what it indicates" {...field} />
              </FormControl>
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
                <Textarea placeholder="Additional notes about results, reference ranges, etc." {...field} />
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
            {initialData ? "Update" : "Add"} Cancer Marker
          </Button>
        </div>
      </form>
    </Form>
  );
};

export default CancerMarkerForm;
