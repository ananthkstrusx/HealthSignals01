import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Pill, Plus, Calendar, Clock, CheckCircle2, AlertCircle, Trash2 } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface MedicationsManagementTabProps {
  seniorId: string;
  seniorName?: string;
}

interface SeniorMedication {
  id: string;
  senior_id: string;
  medication_name: string;
  dosage: string;
  frequency: string;
  scheduled_time: string;
  prescribed_by: string;
  prescribed_by_name?: string;
  start_date: string;
  end_date?: string;
  is_active: boolean;
  notes?: string;
  created_at: string;
  updated_at: string;
}

interface MedicationCompliance {
  id: string;
  medication_id: string;
  senior_id: string;
  scheduled_time: string;
  taken_at?: string;
  confirmed_by: string;
  status: 'taken' | 'missed' | 'pending';
  notes?: string;
  created_at: string;
}

export const MedicationsManagementTab: React.FC<MedicationsManagementTabProps> = ({ 
  seniorId, 
  seniorName 
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  
  // Form state
  const [medicationName, setMedicationName] = useState('');
  const [dosage, setDosage] = useState('');
  const [frequency, setFrequency] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState('');
  const [notes, setNotes] = useState('');

  // Fetch active medications
  const { data: medications = [], isLoading: loadingMedications } = useQuery({
    queryKey: ['senior-medications', seniorId],
    queryFn: async () => {
      if (!seniorId) return [];
      
      // First, get medications
      const { data: medsData, error: medsError } = await supabase
        .from('senior_medications')
        .select('*')
        .eq('senior_id', seniorId)
        .eq('is_active', true)
        .order('scheduled_time');

      if (medsError) throw medsError;
      if (!medsData || medsData.length === 0) return [];

      // Then get prescriber profiles
      const prescriberIds = [...new Set(medsData.map(m => m.prescribed_by))];
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, contact_email')
        .in('id', prescriberIds);

      // Map medications with prescriber info
      return medsData.map((med: any) => {
        const profile = profilesData?.find(p => p.id === med.prescribed_by);
        return {
          ...med,
          prescribed_by_name: profile 
            ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || 'Unknown Provider'
            : 'Unknown Provider'
        };
      }) as SeniorMedication[];
    },
    enabled: !!seniorId
  });

  // Fetch today's compliance
  const { data: todayCompliance = [] } = useQuery({
    queryKey: ['medication-compliance-today', seniorId],
    queryFn: async () => {
      if (!seniorId) return [];
      
      const today = new Date().toISOString().split('T')[0];
      
      const { data, error } = await supabase
        .from('medication_compliance')
        .select('*')
        .eq('senior_id', seniorId)
        .gte('scheduled_time', today)
        .lt('scheduled_time', `${today}T23:59:59`);

      if (error) throw error;
      return data as MedicationCompliance[];
    },
    enabled: !!seniorId
  });

  // Add medication mutation
  const addMedicationMutation = useMutation({
    mutationFn: async (medicationData: {
      medication_name: string;
      dosage: string;
      frequency: string;
      scheduled_time: string;
      start_date: string;
      end_date?: string;
      notes?: string;
    }) => {
      const { data, error } = await supabase
        .from('senior_medications')
        .insert({
          senior_id: seniorId,
          prescribed_by: user!.id,
          is_active: true,
          medication_name: medicationData.medication_name,
          dosage: medicationData.dosage,
          frequency: medicationData.frequency,
          scheduled_time: medicationData.scheduled_time,
          start_date: medicationData.start_date,
          end_date: medicationData.end_date || null,
          notes: medicationData.notes || null
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['senior-medications'] });
      toast({
        title: 'Success',
        description: 'Medication added successfully',
      });
      setIsAddDialogOpen(false);
      resetForm();
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: `Failed to add medication: ${error.message}`,
        variant: 'destructive',
      });
    }
  });

  // Record compliance mutation
  const recordComplianceMutation = useMutation({
    mutationFn: async (params: {
      medication_id: string;
      scheduled_time: string;
      notes?: string;
    }) => {
      const { data, error } = await supabase
        .from('medication_compliance')
        .insert({
          medication_id: params.medication_id,
          senior_id: seniorId,
          scheduled_time: params.scheduled_time,
          taken_at: new Date().toISOString(),
          confirmed_by: user!.id,
          status: 'taken',
          notes: params.notes
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['medication-compliance-today'] });
      toast({
        title: 'Success',
        description: 'Medication compliance recorded',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: `Failed to record: ${error.message}`,
        variant: 'destructive',
      });
    }
  });

  // Delete medication mutation
  const deleteMedicationMutation = useMutation({
    mutationFn: async (medicationId: string) => {
      const { error } = await supabase
        .from('senior_medications')
        .update({ is_active: false })
        .eq('id', medicationId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['senior-medications'] });
      toast({
        title: 'Success',
        description: 'Medication deactivated successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: `Failed to deactivate: ${error.message}`,
        variant: 'destructive',
      });
    }
  });

  const resetForm = () => {
    setMedicationName('');
    setDosage('');
    setFrequency('');
    setScheduledTime('');
    setStartDate(new Date().toISOString().split('T')[0]);
    setEndDate('');
    setNotes('');
  };

  const handleAddMedication = () => {
    if (!medicationName || !dosage || !frequency || !scheduledTime || !startDate) {
      toast({
        title: 'Error',
        description: 'Please fill in all required fields',
        variant: 'destructive',
      });
      return;
    }

    addMedicationMutation.mutate({
      medication_name: medicationName,
      dosage,
      frequency,
      scheduled_time: scheduledTime,
      start_date: startDate,
      end_date: endDate || undefined,
      notes: notes || undefined
    });
  };

  const handleRecordCompliance = (medicationId: string) => {
    const today = new Date().toISOString().split('T')[0];
    const scheduledTime = `${today}T${new Date().toTimeString().split(' ')[0]}`;
    
    recordComplianceMutation.mutate({
      medication_id: medicationId,
      scheduled_time: scheduledTime
    });
  };

  const isMedicationTaken = (medId: string) => {
    return todayCompliance.some(c => c.medication_id === medId && c.status === 'taken');
  };

  return (
    <div className="space-y-4">
      <Tabs defaultValue="active" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="active">Active Medications</TabsTrigger>
          <TabsTrigger value="compliance">Compliance Tracking</TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-lg font-semibold">Active Medications</h3>
              <p className="text-sm text-muted-foreground">
                Manage medications for {seniorName || 'selected senior'}
              </p>
            </div>
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Medication
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Add New Medication</DialogTitle>
                  <DialogDescription>
                    Enter medication details for {seniorName || 'the senior'}
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="medication_name">
                      Medication Name (Generic) <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="medication_name"
                      placeholder="e.g., Metformin, Lisinopril"
                      value={medicationName}
                      onChange={(e) => setMedicationName(e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label htmlFor="dosage">
                        Dosage <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="dosage"
                        placeholder="e.g., 500mg, 10ml"
                        value={dosage}
                        onChange={(e) => setDosage(e.target.value)}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="frequency">
                        Frequency <span className="text-destructive">*</span>
                      </Label>
                      <Select value={frequency} onValueChange={setFrequency}>
                        <SelectTrigger id="frequency">
                          <SelectValue placeholder="Select frequency" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="once_daily">Once Daily</SelectItem>
                          <SelectItem value="twice_daily">Twice Daily</SelectItem>
                          <SelectItem value="three_times_daily">Three Times Daily</SelectItem>
                          <SelectItem value="four_times_daily">Four Times Daily</SelectItem>
                          <SelectItem value="every_other_day">Every Other Day</SelectItem>
                          <SelectItem value="weekly">Weekly</SelectItem>
                          <SelectItem value="as_needed">As Needed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="scheduled_time">
                      Scheduled Time <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="scheduled_time"
                      type="time"
                      value={scheduledTime}
                      onChange={(e) => setScheduledTime(e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label htmlFor="start_date">
                        Start Date <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="start_date"
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="end_date">End Date (Optional)</Label>
                      <Input
                        id="end_date"
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="notes">Notes</Label>
                    <Textarea
                      id="notes"
                      placeholder="Additional instructions or notes"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={3}
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleAddMedication} disabled={addMedicationMutation.isPending}>
                    {addMedicationMutation.isPending ? 'Adding...' : 'Add Medication'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {loadingMedications ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                Loading medications...
              </CardContent>
            </Card>
          ) : medications.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                No active medications. Click "Add Medication" to add one.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3">
              {medications.map((med) => (
                <Card key={med.id}>
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-2">
                          <Pill className="h-5 w-5 text-primary" />
                          <h4 className="font-semibold text-lg">{med.medication_name}</h4>
                          {isMedicationTaken(med.id) && (
                            <Badge variant="default" className="gap-1">
                              <CheckCircle2 className="h-3 w-3" />
                              Taken Today
                            </Badge>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div>
                            <span className="text-muted-foreground">Dosage:</span>{' '}
                            <span className="font-medium">{med.dosage}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Frequency:</span>{' '}
                            <span className="font-medium">{med.frequency.replace(/_/g, ' ')}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3 text-muted-foreground" />
                            <span className="font-medium">{med.scheduled_time}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3 text-muted-foreground" />
                            <span className="font-medium">
                              {new Date(med.start_date).toLocaleDateString()}
                              {med.end_date && ` - ${new Date(med.end_date).toLocaleDateString()}`}
                            </span>
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Prescribed by: {med.prescribed_by_name}
                        </div>
                        {med.notes && (
                          <div className="text-sm bg-muted p-2 rounded">
                            <span className="font-medium">Notes:</span> {med.notes}
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2">
                        {!isMedicationTaken(med.id) && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleRecordCompliance(med.id)}
                            disabled={recordComplianceMutation.isPending}
                          >
                            <CheckCircle2 className="h-4 w-4 mr-1" />
                            Confirm Taken
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => deleteMedicationMutation.mutate(med.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="compliance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Medication Compliance</CardTitle>
              <CardDescription>
                Track medication adherence for {seniorName || 'selected senior'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {todayCompliance.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No compliance records for today yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {todayCompliance.map((compliance) => {
                    const medication = medications.find(m => m.id === compliance.medication_id);
                    return (
                      <div
                        key={compliance.id}
                        className="flex items-center justify-between p-3 border rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          {compliance.status === 'taken' ? (
                            <CheckCircle2 className="h-5 w-5 text-green-600" />
                          ) : (
                            <AlertCircle className="h-5 w-5 text-amber-600" />
                          )}
                          <div>
                            <p className="font-medium">{medication?.medication_name || 'Unknown'}</p>
                            <p className="text-sm text-muted-foreground">
                              {compliance.taken_at
                                ? `Taken at ${new Date(compliance.taken_at).toLocaleTimeString()}`
                                : 'Pending'}
                            </p>
                          </div>
                        </div>
                        <Badge variant={compliance.status === 'taken' ? 'default' : 'secondary'}>
                          {compliance.status}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
