
import React, { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Plus, Clock, Bell } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { fetchReminders, addReminder } from '@/services/reminderService';
import ReminderForm from '../forms/ReminderForm';
import { MedicationReminder } from '@/models/medicationTypes';

const RemindersTab: React.FC = () => {
  const { user } = useAuth();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reminders, setReminders] = useState<MedicationReminder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  const loadReminders = async () => {
    if (!user?.id) return;
    setIsLoading(true);
    try {
      const data = await fetchReminders(user.id);
      setReminders(data);
    } catch (error) {
      console.error('Error loading reminders:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReminders();
  }, [user?.id]);

  const handleAddReminder = async (data: any) => {
    if (!user?.id) return;
    
    setIsSubmitting(true);
    try {
      const result = await addReminder(user.id, data);
      if (result) {
        toast({
          title: "Success",
          description: "Reminder added successfully",
        });
        setIsAddDialogOpen(false);
        await loadReminders();
      }
    } catch (error) {
      console.error("Error adding reminder:", error);
      toast({
        title: "Error",
        description: "Failed to add reminder",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getDayNames = (days: number[]) => {
    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return days.map(day => dayNames[day - 1]).join(', ');
  };

  if (isLoading) {
    return <div className="p-4">Loading reminders...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-united-navy dark:text-white">Medication Reminders</h2>
        <Button onClick={() => setIsAddDialogOpen(true)} className="bg-united-navy hover:bg-united-navy/90 text-white">
          <Plus className="mr-2 h-4 w-4" />
          Add Reminder
        </Button>
      </div>

      {reminders.length === 0 ? (
        <Card className="p-6 text-center text-muted-foreground">
          <Bell className="mx-auto h-12 w-12 mb-4 opacity-50" />
          <p>No reminders set up yet.</p>
          <p className="text-sm">Add reminders to help you stay on track with your medications.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {reminders.map((reminder) => (
            <Card key={reminder.id} className="p-4">
              <div className="flex items-center justify-between mb-2">
                <Clock className="h-5 w-5 text-united-navy" />
                <span className={`text-xs px-2 py-1 rounded ${reminder.is_active ? 'bg-united-navy/10 text-united-navy' : 'bg-gray-100 text-gray-800'}`}>
                  {reminder.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
              
              <div className="space-y-2">
                <div className="text-lg font-semibold">{reminder.reminder_time}</div>
                <div className="text-sm text-muted-foreground">
                  {getDayNames(reminder.days_of_week)}
                </div>
                
                {reminder.dosage_amount && (
                  <div className="text-sm">
                    <strong>Dosage:</strong> {reminder.dosage_amount}
                  </div>
                )}
                
                <div className="text-sm">
                  <strong>Type:</strong> {reminder.reminder_type}
                </div>
                
                {reminder.notes && (
                  <div className="text-sm text-muted-foreground">
                    {reminder.notes}
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add Reminder Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Add Medication Reminder</DialogTitle>
          </DialogHeader>
          <ReminderForm 
            onSubmit={handleAddReminder}
            onCancel={() => setIsAddDialogOpen(false)}
            isSubmitting={isSubmitting}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default RemindersTab;
