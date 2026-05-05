import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';

interface PatientSelectorProps {
  selectedPatient: string;
  onSelectPatient: (patientId: string) => void;
}

export const PatientSelector = ({ selectedPatient, onSelectPatient }: PatientSelectorProps) => {
  const [patients, setPatients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    const fetchPatients = async () => {
      try {
        // For physicians/admins, get all patients they can access
        const { data, error } = await supabase
          .from('profiles')
          .select('id, first_name, last_name')
          .order('last_name', { ascending: true })
          .limit(100);

        if (error) throw error;

        setPatients(data || []);

        // Auto-select current user if they're a patient
        if (data && data.length === 1 && data[0].id === user?.id) {
          onSelectPatient(data[0].id);
        }
      } catch (error) {
        console.error('Error fetching patients:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchPatients();
  }, [user]);

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center p-6">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Select Patient</CardTitle>
        <CardDescription>
          Choose the patient for this report
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Select value={selectedPatient} onValueChange={onSelectPatient}>
          <SelectTrigger>
            <SelectValue placeholder="Select a patient" />
          </SelectTrigger>
          <SelectContent>
            {patients.map((patient) => (
              <SelectItem key={patient.id} value={patient.id}>
                {patient.first_name && patient.last_name
                  ? `${patient.first_name} ${patient.last_name}`
                  : patient.id}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {patients.length === 0 && (
          <p className="text-center text-muted-foreground py-4 text-sm">
            No patients available
          </p>
        )}
      </CardContent>
    </Card>
  );
};
