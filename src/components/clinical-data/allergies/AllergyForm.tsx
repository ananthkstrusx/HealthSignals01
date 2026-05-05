
import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { AlertCircle, X } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from '@/components/ui/textarea';
import { standardAllergens, allergenCategories, AllergyStatus, AllergySeverity } from './allergen-data';
import { DataSource } from '../DataSourceBadge';

interface AllergyFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface FormValues {
  category: string;
  allergenName: string;
  reaction: string;
  severity: AllergySeverity;
  status: AllergyStatus;
  identifiedDate: string;
  notes: string;
}

export default function AllergyForm({ isOpen, onClose, onSuccess }: AllergyFormProps) {
  const { user } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [filteredAllergens, setFilteredAllergens] = useState(standardAllergens);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<FormValues>({
    defaultValues: {
      category: '',
      allergenName: '',
      reaction: '',
      severity: 'Moderate',
      status: 'Active',
      identifiedDate: format(new Date(), 'yyyy-MM-dd'),
      notes: '',
    }
  });

  // Filter allergens based on selected category
  useEffect(() => {
    if (selectedCategory) {
      setFilteredAllergens(standardAllergens.filter(a => a.category === selectedCategory));
    } else {
      setFilteredAllergens(standardAllergens);
    }
  }, [selectedCategory]);

  // Update form values when an allergen is selected
  const handleAllergenSelect = (allergenName: string) => {
    const selectedAllergen = standardAllergens.find(a => a.name === allergenName);
    if (selectedAllergen) {
      form.setValue('reaction', selectedAllergen.reactionType);
      form.setValue('severity', selectedAllergen.severity as AllergySeverity);
    }
  };

  const onSubmit = async (data: FormValues) => {
    if (!user) {
      toast.error("You must be logged in to add an allergy");
      return;
    }

    setIsSubmitting(true);

    try {
      // Map the form values to match the database schema exactly
      const allergyData = {
        user_id: user.id,
        name: data.allergenName,
        type: data.category,
        reaction: data.reaction,
        severity: data.severity,
        status: data.status,
        onset_date: data.identifiedDate,
        notes: data.notes || null,
        source: 'patient'
      };

      console.log('Submitting allergy data:', allergyData);

      const { error } = await supabase
        .from('allergies')
        .insert(allergyData);

      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }

      toast.success("Allergy added successfully");
      form.reset();
      onSuccess();
      onClose();
    } catch (error: any) {
      console.error("Error adding allergy:", error);
      toast.error(`Failed to add allergy: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-amber-500" />
            <span>Add Allergy</span>
          </DialogTitle>
          <Button variant="ghost" size="icon" className="absolute right-4 top-4" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Allergen Category</FormLabel>
                  <Select 
                    onValueChange={(value) => {
                      field.onChange(value);
                      setSelectedCategory(value);
                      form.setValue('allergenName', '');
                    }} 
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {allergenCategories.map(category => (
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

            <FormField
              control={form.control}
              name="allergenName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Allergen Name</FormLabel>
                  <Select 
                    onValueChange={(value) => {
                      field.onChange(value);
                      handleAllergenSelect(value);
                    }} 
                    value={field.value}
                    disabled={!form.getValues('category')}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select allergen" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {filteredAllergens.map(allergen => (
                        <SelectItem key={allergen.name} value={allergen.name}>
                          {allergen.name}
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
              name="reaction"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reaction</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormDescription>
                    Describe the reaction (e.g., rash, hives, anaphylaxis)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="severity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Severity</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select severity" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Mild">Mild</SelectItem>
                        <SelectItem value="Mild to Moderate">Mild to Moderate</SelectItem>
                        <SelectItem value="Moderate">Moderate</SelectItem>
                        <SelectItem value="Moderate to Severe">Moderate to Severe</SelectItem>
                        <SelectItem value="Severe">Severe</SelectItem>
                      </SelectContent>
                    </Select>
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
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Active">Active</SelectItem>
                        <SelectItem value="Resolved">Resolved</SelectItem>
                        <SelectItem value="Inactive">Inactive</SelectItem>
                        <SelectItem value="Unknown">Unknown</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="identifiedDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Date Identified</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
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
                    <Textarea 
                      placeholder="Add any additional details about this allergy" 
                      className="resize-none" 
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button variant="outline" type="button" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Saving...' : 'Save Allergy'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
