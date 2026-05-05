import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Search, Pill, AlertTriangle, Clock, CheckCircle } from 'lucide-react';
import { 
  USPMedication, 
  MedicationAdministration, 
  searchMedications, 
  getUpcomingMedications,
  recordMedicationAdministration,
  updateMedicationAdministration
} from '@/services/monitoring/medicationService';
import { logAction } from '@/services/monitoring/patientActionsService';
import { useToast } from '@/components/ui/use-toast';
import { format } from 'date-fns';

interface MedicationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  admissionId: string;
  userId: string;
  onSuccess?: () => void;
}

export function MedicationDialog({
  open,
  onOpenChange,
  admissionId,
  userId,
  onSuccess,
}: MedicationDialogProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<USPMedication[]>([]);
  const [upcomingMeds, setUpcomingMeds] = useState<MedicationAdministration[]>([]);
  const [selectedScheduledMeds, setSelectedScheduledMeds] = useState<string[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const [prnMed, setPrnMed] = useState<{
    medication?: USPMedication;
    dose: string;
    route: string;
    notes: string;
  }>({
    dose: '',
    route: '',
    notes: '',
  });

  // Load upcoming medications
  useEffect(() => {
    if (open) {
      loadUpcomingMedications();
    }
  }, [open, admissionId]);

  const loadUpcomingMedications = async () => {
    try {
      const meds = await getUpcomingMedications(admissionId, 120); // Next 2 hours
      setUpcomingMeds(meds);
    } catch (error) {
      console.error('Error loading upcoming medications:', error);
    }
  };

  // Search medications
  useEffect(() => {
    const searchTimer = setTimeout(async () => {
      if (searchQuery.length >= 2) {
        setIsSearching(true);
        try {
          const results = await searchMedications(searchQuery);
          setSearchResults(results);
        } catch (error) {
          console.error('Error searching medications:', error);
        } finally {
          setIsSearching(false);
        }
      } else {
        setSearchResults([]);
      }
    }, 300);

    return () => clearTimeout(searchTimer);
  }, [searchQuery]);

  const handleScheduledMedToggle = (medId: string) => {
    setSelectedScheduledMeds(prev => 
      prev.includes(medId) 
        ? prev.filter(id => id !== medId)
        : [...prev, medId]
    );
  };

  const handleSubmit = async () => {
    if (selectedScheduledMeds.length === 0 && !prnMed.medication) {
      toast({
        title: 'No Medications Selected',
        description: 'Please select scheduled medications or add a PRN medication.',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      // Process scheduled medications
      for (const medId of selectedScheduledMeds) {
        const med = upcomingMeds.find(m => m.id === medId);
        if (med) {
          await updateMedicationAdministration(medId, {
            status: 'given',
            administered_time: new Date().toISOString(),
            administered_by: userId,
          });

          // Log action
          await logAction({
            patient_admission_id: admissionId,
            action_type: 'medication_given',
            action_category: 'nursing',
            title: `Administered ${med.medication_info?.generic_name || 'medication'}`,
            description: `Scheduled medication administered`,
            priority: 'normal',
            status: 'completed',
            performed_by: userId,
            medication_id: med.medication_id,
          });
        }
      }

      // Process PRN medication if added
      if (prnMed.medication) {
        await logAction({
          patient_admission_id: admissionId,
          action_type: 'medication_given',
          action_category: 'nursing',
          title: `Administered ${prnMed.medication.generic_name} (PRN)`,
          description: `PRN medication: ${prnMed.dose} ${prnMed.route}`,
          priority: 'normal',
          status: 'completed',
          performed_by: userId,
          medication_id: prnMed.medication.id,
          medication_dose: prnMed.dose,
          medication_route: prnMed.route,
          notes: prnMed.notes,
        });
      }

      toast({
        title: 'Medications Administered',
        description: 'Medication administration has been recorded.',
      });

      onOpenChange(false);
      onSuccess?.();

      // Reset form
      setSelectedScheduledMeds([]);
      setPrnMed({ dose: '', route: '', notes: '' });
      setSearchQuery('');
      setSearchResults([]);
    } catch (error) {
      console.error('Error recording medication:', error);
      toast({
        title: 'Error',
        description: 'Failed to record medication administration.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <Pill className="h-5 w-5" />
            Administer Medication
          </DialogTitle>
          <DialogDescription>
            Record medication administration for this patient.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto pr-2">
          <div className="space-y-6 py-4">
            {/* Scheduled Medications */}
            <div className="space-y-3">
              <Label className="text-sm font-medium">📋 SCHEDULED MEDICATIONS</Label>
              {upcomingMeds.length === 0 ? (
                <div className="text-sm text-muted-foreground p-3 bg-muted rounded-lg">
                  No scheduled medications due in the next 2 hours
                </div>
              ) : (
                <div className="space-y-2">
                  {upcomingMeds.map((med) => (
                    <div
                      key={med.id}
                      className={`flex items-center gap-3 p-3 rounded-lg border ${
                        selectedScheduledMeds.includes(med.id)
                          ? 'bg-primary/10 border-primary'
                          : 'bg-background'
                      }`}
                    >
                      <Checkbox
                        checked={selectedScheduledMeds.includes(med.id)}
                        onCheckedChange={() => handleScheduledMedToggle(med.id)}
                      />
                      <div className="flex-1">
                        <div className="font-medium">
                          {med.medication_info?.generic_name || 'Unknown'}{' '}
                          {med.medication_info?.strength}
                        </div>
                        <div className="text-sm text-muted-foreground flex items-center gap-2">
                          <Clock className="h-3 w-3" />
                          Due: {format(new Date(med.scheduled_time), 'h:mm a')}
                        </div>
                      </div>
                      {med.medication_info?.is_high_alert && (
                        <Badge variant="destructive">
                          <AlertTriangle className="h-3 w-3 mr-1" />
                          High Alert
                        </Badge>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* PRN Medication Search */}
            <div className="space-y-3 pt-4 border-t">
              <Label className="text-sm font-medium">💊 ADD PRN MEDICATION</Label>
              
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search medication by name or NDC..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>

              {/* Search Results */}
              {searchResults.length > 0 && (
                <ScrollArea className="h-[150px] border rounded-lg">
                  <div className="p-2 space-y-1">
                    {searchResults.map((med) => (
                      <div
                        key={med.id}
                        className={`p-2 rounded cursor-pointer hover:bg-muted ${
                          prnMed.medication?.id === med.id ? 'bg-primary/10' : ''
                        }`}
                        onClick={() => {
                          setPrnMed(prev => ({
                            ...prev,
                            medication: med,
                            route: med.route,
                          }));
                          setSearchQuery('');
                          setSearchResults([]);
                        }}
                      >
                        <div className="font-medium">{med.generic_name}</div>
                        <div className="text-sm text-muted-foreground">
                          {med.brand_name && `(${med.brand_name}) • `}
                          {med.strength} {med.dosage_form} • {med.route}
                        </div>
                        {med.is_high_alert && (
                          <Badge variant="destructive" className="mt-1">High Alert</Badge>
                        )}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}

              {/* Selected PRN Medication Details */}
              {prnMed.medication && (
                <div className="space-y-3 p-3 bg-muted rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium">{prnMed.medication.generic_name}</div>
                      <div className="text-sm text-muted-foreground">
                        {prnMed.medication.strength} {prnMed.medication.dosage_form}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setPrnMed({ dose: '', route: '', notes: '' })}
                    >
                      Remove
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Dose</Label>
                      <Input
                        placeholder={prnMed.medication.typical_dose_adult || 'Enter dose'}
                        value={prnMed.dose}
                        onChange={(e) => setPrnMed(prev => ({ ...prev, dose: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Route</Label>
                      <Select
                        value={prnMed.route}
                        onValueChange={(value) => setPrnMed(prev => ({ ...prev, route: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select route" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="PO">PO (Oral)</SelectItem>
                          <SelectItem value="IV">IV (Intravenous)</SelectItem>
                          <SelectItem value="IM">IM (Intramuscular)</SelectItem>
                          <SelectItem value="SC">SC (Subcutaneous)</SelectItem>
                          <SelectItem value="SL">SL (Sublingual)</SelectItem>
                          <SelectItem value="INH">INH (Inhaled)</SelectItem>
                          <SelectItem value="TOP">TOP (Topical)</SelectItem>
                          <SelectItem value="PR">PR (Rectal)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">Notes</Label>
                    <Textarea
                      placeholder="Reason for PRN, patient response, etc."
                      rows={2}
                      value={prnMed.notes}
                      onChange={(e) => setPrnMed(prev => ({ ...prev, notes: e.target.value }))}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Warning */}
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Verify patient identity and allergies before administering any medication.
              </AlertDescription>
            </Alert>
          </div>
        </div>

        <DialogFooter className="flex-shrink-0 pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? 'Recording...' : 'Administer & Log ✓'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
