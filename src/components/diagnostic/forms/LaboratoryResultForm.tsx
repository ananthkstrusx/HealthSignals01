import { useState } from 'react';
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
import { Checkbox } from '@/components/ui/checkbox';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { LaboratoryCategory, LaboratoryGroup, LaboratoryResult, LaboratoryTest } from '@/hooks/useDiagnosticData';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { CalendarIcon, Search } from 'lucide-react';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

interface LaboratoryResultFormProps {
  onSubmit: (data: Omit<LaboratoryResult, 'id' | 'user_id' | 'test'>) => void;
  onCancel: () => void;
  initialData?: Partial<LaboratoryResult>;
  categories: LaboratoryCategory[];
  groups: LaboratoryGroup[];
  tests: LaboratoryTest[];
}

const LaboratoryResultForm: React.FC<LaboratoryResultFormProps> = ({ 
  onSubmit, 
  onCancel, 
  initialData,
  categories,
  groups,
  tests 
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>(
    initialData?.test?.group_id ? 
      groups.find(g => g.id === tests.find(t => t.id === initialData.test_id)?.group_id)?.category_id || '' :
      ''
  );
  
  const [selectedGroup, setSelectedGroup] = useState<string>(
    initialData?.test?.group_id || ''
  );
  
  const [searchQuery, setSearchQuery] = useState('');
  const [resultType, setResultType] = useState<'numeric' | 'qualitative'>(
    initialData?.numeric_value !== undefined && initialData?.numeric_value !== null ? 'numeric' : 'qualitative'
  );
  
  const form = useForm<Omit<LaboratoryResult, 'id' | 'user_id' | 'test'>>({
    defaultValues: {
      test_id: initialData?.test_id || '',
      test_date: initialData?.test_date || format(new Date(), 'yyyy-MM-dd'),
      numeric_value: initialData?.numeric_value || undefined,
      result_text: initialData?.result_text || '',
      unit: initialData?.unit || '',
      is_abnormal: initialData?.is_abnormal || false,
      notes: initialData?.notes || '',
      status: initialData?.status || 'Normal',
    }
  });
  
  // Filter groups based on selected category
  const filteredGroups = selectedCategory ? 
    groups.filter(group => group.category_id === selectedCategory) : 
    [];
  
  // Filter tests based on selected group and search query
  const filteredTests = selectedGroup ? 
    tests.filter(test => {
      if (test.group_id !== selectedGroup) return false;
      
      if (!searchQuery.trim()) return true;
      
      return test.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
             (test.abbreviation && test.abbreviation.toLowerCase().includes(searchQuery.toLowerCase()));
    }) : 
    [];
  
  // Handle category change
  const handleCategoryChange = (categoryId: string) => {
    setSelectedCategory(categoryId);
    setSelectedGroup('');
    form.setValue('test_id', '');
  };
  
  // Handle group change
  const handleGroupChange = (groupId: string) => {
    console.log('=== Group Selection Debug ===');
    console.log('Selected group ID:', groupId);
    const selectedGroupObj = groups.find(g => g.id === groupId);
    console.log('Selected group name:', selectedGroupObj?.name);
    
    const testsForGroup = tests.filter(t => t.group_id === groupId);
    console.log(`Tests available for "${selectedGroupObj?.name}":`, testsForGroup.length);
    console.log('Test names:', testsForGroup.map(t => t.name));
    
    // Check specifically for electrolyte tests
    if (selectedGroupObj?.name === 'Electrolytes') {
      const expectedElectrolytes = ['Sodium', 'Potassium', 'Chloride', 'Calcium', 'Magnesium', 'Phosphorus', 'Bicarbonate'];
      expectedElectrolytes.forEach(name => {
        const found = testsForGroup.find(t => t.name.includes(name));
        console.log(`  - ${name}: ${found ? '✓ Found' : '✗ MISSING'}`);
      });
    }
    
    setSelectedGroup(groupId);
    form.setValue('test_id', '');
  };
  
  // Handle test change
  const handleTestChange = (testId: string) => {
    const selectedTest = tests.find(test => test.id === testId);
    if (selectedTest?.unit) {
      form.setValue('unit', selectedTest.unit);
    }
    
    // If it's a pathogen marker, default to qualitative results
    if (selectedTest?.is_pathogen_marker) {
      setResultType('qualitative');
    }
  };

  const handleResultTypeChange = (type: 'numeric' | 'qualitative') => {
    setResultType(type);
    if (type === 'numeric') {
      form.setValue('result_text', '');
    } else {
      form.setValue('numeric_value', undefined);
      form.setValue('unit', '');
    }
  };
  
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        {/* Test Date */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                        {field.value ? format(new Date(field.value + 'T00:00:00'), "PPP") : <span>Pick a date</span>}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={field.value ? new Date(field.value + 'T00:00:00') : undefined}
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
            name="status"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Status</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Normal">Normal</SelectItem>
                    <SelectItem value="Abnormal">Abnormal</SelectItem>
                    <SelectItem value="Pending">Pending</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        
        {/* Category and Group Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <FormLabel>Test Category</FormLabel>
            <Select value={selectedCategory} onValueChange={handleCategoryChange}>
              <SelectTrigger>
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div>
            <FormLabel>Test Group</FormLabel>
            <Select 
              value={selectedGroup} 
              onValueChange={handleGroupChange}
              disabled={!selectedCategory}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a group" />
              </SelectTrigger>
              <SelectContent>
                {filteredGroups.map((group) => (
                  <SelectItem key={group.id} value={group.id}>
                    {group.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        
        {/* Test Search and Selection */}
        <div className="space-y-2">
          <FormLabel htmlFor="test-search">Search Tests</FormLabel>
          <div className="relative">
            <Search className="absolute left-2 top-3 h-4 w-4 text-muted-foreground" />
            <Input 
              id="test-search"
              placeholder="Search for a test..." 
              className="pl-8" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              disabled={!selectedGroup}
            />
          </div>
          
          <FormField
            control={form.control}
            name="test_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Test</FormLabel>
                <Select 
                  value={field.value} 
                  onValueChange={(value) => {
                    field.onChange(value);
                    handleTestChange(value);
                  }}
                  disabled={!selectedGroup}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a test" />
                  </SelectTrigger>
                  <SelectContent className="max-h-[300px]">
                    {filteredTests.length === 0 ? (
                      <div className="p-2 text-center text-muted-foreground">
                        {searchQuery ? "No tests match your search" : "No tests available for this group"}
                      </div>
                    ) : (
                      filteredTests.map((test) => (
                        <SelectItem key={test.id} value={test.id} className="py-2">
                          <div className="flex flex-col">
                            <span>{test.name}</span>
                            {test.abbreviation && (
                              <span className="text-xs text-muted-foreground">{test.abbreviation}</span>
                            )}
                            {test.is_pathogen_marker && (
                              <span className="text-xs text-blue-500">Pathogen Marker</span>
                            )}
                          </div>
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        
        {/* Result Type Selection */}
        <div className="space-y-2">
          <FormLabel>Result Type</FormLabel>
          <RadioGroup 
            value={resultType} 
            onValueChange={(value) => handleResultTypeChange(value as 'numeric' | 'qualitative')}
            className="flex space-x-4"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="numeric" id="numeric" />
              <label htmlFor="numeric" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                Numeric Value
              </label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="qualitative" id="qualitative" />
              <label htmlFor="qualitative" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                Qualitative Result (Positive/Negative)
              </label>
            </div>
          </RadioGroup>
        </div>
        
        {/* Numeric Results */}
        {resultType === 'numeric' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="numeric_value"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Numeric Value</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      step="0.01" 
                      placeholder="Enter result value" 
                      {...field} 
                      value={field.value === undefined ? "" : field.value}
                      onChange={(e) => {
                        const value = e.target.value ? parseFloat(e.target.value) : undefined;
                        field.onChange(value);
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="unit"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Unit</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. mg/dL" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        )}
        
        {/* Qualitative Results */}
        {resultType === 'qualitative' && (
          <FormField
            control={form.control}
            name="result_text"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Result</FormLabel>
                <Select 
                  value={field.value || ""} 
                  onValueChange={field.onChange}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select result" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Positive">Positive</SelectItem>
                    <SelectItem value="Negative">Negative</SelectItem>
                    <SelectItem value="Unable to measure">Unable to measure</SelectItem>
                    <SelectItem value="Borderline">Borderline</SelectItem>
                    <SelectItem value="Not detected">Not detected</SelectItem>
                    <SelectItem value="Detected">Detected</SelectItem>
                    <SelectItem value="Inconclusive">Inconclusive</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
        
        <FormField
          control={form.control}
          name="is_abnormal"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center space-x-2 space-y-0">
              <FormControl>
                <Checkbox 
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
              <FormLabel className="font-normal text-sm">Mark as abnormal result</FormLabel>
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
                <Textarea placeholder="Additional notes or observations" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit">
            {initialData ? "Update" : "Add"} Lab Result
          </Button>
        </div>
      </form>
    </Form>
  );
};

export default LaboratoryResultForm;
