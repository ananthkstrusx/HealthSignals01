import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useRespiratoryPatients } from '@/hooks/useRespiratoryPatients';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2, Search, User, UserPlus, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

interface AddRespiratoryPatientDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface TenantPatient {
  id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string | null;
  gender: string | null;
  medical_id: string | null;
  organization_id: string;
}

const RESPIRATORY_CONDITIONS = [
  { id: 'asthma', label: 'Asthma' },
  { id: 'copd', label: 'COPD' },
  { id: 'bronchitis', label: 'Bronchitis' },
  { id: 'emphysema', label: 'Emphysema' },
  { id: 'sleep_apnea', label: 'Sleep Apnea' },
  { id: 'pneumonia', label: 'Pneumonia (History)' },
  { id: 'pulmonary_fibrosis', label: 'Pulmonary Fibrosis' },
  { id: 'tuberculosis', label: 'Tuberculosis (History)' },
  { id: 'lung_cancer', label: 'Lung Cancer' },
  { id: 'other', label: 'Other' }
];

export const AddRespiratoryPatientDialog: React.FC<AddRespiratoryPatientDialogProps> = ({
  open,
  onOpenChange
}) => {
  const { user } = useAuth();
  const { createPatient, patients: existingPatients } = useRespiratoryPatients();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<TenantPatient | null>(null);
  const [selectedConditions, setSelectedConditions] = useState<string[]>([]);
  const [smokingHistory, setSmokingHistory] = useState<string>('');
  const [isEnrolling, setIsEnrolling] = useState(false);

  // Fetch current user's organization
  const { data: userOrg } = useQuery({
    queryKey: ['user-organization', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data } = await supabase
        .from('profiles')
        .select('organization_id')
        .eq('id', user.id)
        .maybeSingle();
      return data?.organization_id || null;
    },
    enabled: !!user?.id
  });

  // Fetch patients from the tenant (users with 'patient' role in same organization)
  const { data: tenantPatients, isLoading: loadingPatients } = useQuery({
    queryKey: ['tenant-patients', userOrg],
    queryFn: async () => {
      if (!userOrg) return [];
      
      // Get all users with patient role in this organization
      const { data, error } = await supabase
        .from('profiles')
        .select(`
          id,
          first_name,
          last_name,
          date_of_birth,
          gender,
          medical_id,
          organization_id
        `)
        .eq('organization_id', userOrg);

      if (error) throw error;

      // Filter to only patients (check user_roles)
      const patientIds = new Set<string>();
      const { data: roles } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'patient');
      
      roles?.forEach(r => patientIds.add(r.user_id));

      return (data || []).filter(p => patientIds.has(p.id)) as TenantPatient[];
    },
    enabled: !!userOrg && open
  });

  // Filter patients already enrolled in respiratory
  const enrolledPatientIds = new Set(existingPatients.map(p => p.patient_id));
  
  const availablePatients = (tenantPatients || []).filter(p => 
    !enrolledPatientIds.has(p.id) &&
    (`${p.first_name} ${p.last_name}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
     (p.medical_id?.toLowerCase().includes(searchQuery.toLowerCase())))
  );

  const toggleCondition = (conditionId: string) => {
    setSelectedConditions(prev => 
      prev.includes(conditionId)
        ? prev.filter(c => c !== conditionId)
        : [...prev, conditionId]
    );
  };

  const handleEnrollPatient = async () => {
    if (!selectedPatient) {
      toast.error('Please select a patient to enroll');
      return;
    }

    setIsEnrolling(true);
    try {
      await createPatient.mutateAsync({
        patient_name: `${selectedPatient.first_name} ${selectedPatient.last_name}`,
        patient_id: selectedPatient.id,
        date_of_birth: selectedPatient.date_of_birth || undefined,
        gender: selectedPatient.gender || undefined,
        smoking_history: smokingHistory || undefined,
        respiratory_conditions: selectedConditions.length > 0 
          ? selectedConditions.map(id => RESPIRATORY_CONDITIONS.find(c => c.id === id)?.label || id)
          : undefined
      });
      
      toast.success(`${selectedPatient.first_name} ${selectedPatient.last_name} enrolled in respiratory monitoring`);
      handleClose();
    } catch (error) {
      toast.error('Failed to enroll patient');
    } finally {
      setIsEnrolling(false);
    }
  };

  const handleClose = () => {
    setSearchQuery('');
    setSelectedPatient(null);
    setSelectedConditions([]);
    setSmokingHistory('');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5" />
            Enroll Patient for Respiratory Monitoring
          </DialogTitle>
          <DialogDescription>
            Select a patient from your organization to enroll in respiratory dynamics monitoring
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search patients by name or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          {/* Patient List */}
          <div className="space-y-2">
            <Label>Select Patient</Label>
            {loadingPatients ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : availablePatients.length === 0 ? (
              <div className="text-center py-8 border rounded-lg bg-muted/30">
                <User className="h-8 w-8 mx-auto mb-2 text-muted-foreground opacity-50" />
                <p className="text-sm text-muted-foreground">
                  {searchQuery ? 'No matching patients found' : 'All patients are already enrolled'}
                </p>
              </div>
            ) : (
              <ScrollArea className="h-[200px] border rounded-lg">
                <div className="p-2 space-y-1">
                  {availablePatients.map((patient) => (
                    <button
                      key={patient.id}
                      type="button"
                      onClick={() => setSelectedPatient(patient)}
                      className={`w-full text-left p-3 rounded-lg transition-colors flex items-center justify-between ${
                        selectedPatient?.id === patient.id
                          ? 'bg-primary/10 border border-primary/30'
                          : 'hover:bg-muted/50 border border-transparent'
                      }`}
                    >
                      <div>
                        <p className="font-medium">
                          {patient.first_name} {patient.last_name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {patient.medical_id || patient.id.slice(0, 8)}
                          {patient.date_of_birth && ` • DOB: ${patient.date_of_birth}`}
                        </p>
                      </div>
                      {selectedPatient?.id === patient.id && (
                        <CheckCircle className="h-5 w-5 text-primary" />
                      )}
                    </button>
                  ))}
                </div>
              </ScrollArea>
            )}
          </div>

          {/* Selected Patient Info */}
          {selectedPatient && (
            <div className="p-3 border rounded-lg bg-primary/5">
              <p className="text-sm font-medium">Selected: {selectedPatient.first_name} {selectedPatient.last_name}</p>
              <div className="flex gap-2 mt-1">
                {selectedPatient.gender && (
                  <Badge variant="outline" className="text-xs capitalize">{selectedPatient.gender}</Badge>
                )}
                {selectedPatient.date_of_birth && (
                  <Badge variant="outline" className="text-xs">DOB: {selectedPatient.date_of_birth}</Badge>
                )}
              </div>
            </div>
          )}

          {/* Smoking History */}
          <div className="space-y-2">
            <Label>Smoking History</Label>
            <Select value={smokingHistory} onValueChange={setSmokingHistory}>
              <SelectTrigger>
                <SelectValue placeholder="Select smoking history" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="never">Never Smoked</SelectItem>
                <SelectItem value="former">Former Smoker</SelectItem>
                <SelectItem value="current">Current Smoker</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Respiratory Conditions */}
          <div className="space-y-3">
            <Label>Respiratory Conditions (Optional)</Label>
            <div className="grid grid-cols-2 gap-2 p-3 border rounded-lg bg-muted/30">
              {RESPIRATORY_CONDITIONS.map((condition) => (
                <div key={condition.id} className="flex items-center space-x-2">
                  <Checkbox
                    id={condition.id}
                    checked={selectedConditions.includes(condition.id)}
                    onCheckedChange={() => toggleCondition(condition.id)}
                  />
                  <label
                    htmlFor={condition.id}
                    className="text-sm font-medium leading-none cursor-pointer"
                  >
                    {condition.label}
                  </label>
                </div>
              ))}
            </div>
            {selectedConditions.length > 0 && (
              <p className="text-xs text-muted-foreground">
                {selectedConditions.length} condition(s) selected
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button 
              onClick={handleEnrollPatient} 
              disabled={!selectedPatient || isEnrolling}
            >
              {isEnrolling && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Enroll Patient
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
