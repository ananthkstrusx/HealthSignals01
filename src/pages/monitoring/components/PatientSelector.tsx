import React from 'react';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Building2, Clock, MapPin, User } from 'lucide-react';
import { PatientAdmission, calculateAge } from '@/services/monitoring/patientMonitoringService';
import { format } from 'date-fns';

interface PatientSelectorProps {
  patients: PatientAdmission[];
  selectedPatientId?: string;
  onPatientSelect: (patientId: string) => void;
  mode: 'inpatient' | 'outpatient';
  isLoading?: boolean;
  className?: string;
}

export function PatientSelector({
  patients,
  selectedPatientId,
  onPatientSelect,
  mode,
  isLoading,
  className,
}: PatientSelectorProps) {
  const getPatientDisplayInfo = (patient: PatientAdmission) => {
    const profile = patient.patient_profile;
    const name = profile
      ? `${profile.first_name} ${profile.last_name}`
      : 'Unknown Patient';
    
    const age = profile?.date_of_birth
      ? calculateAge(profile.date_of_birth)
      : null;
    
    const gender = profile?.gender?.charAt(0).toUpperCase() || '';
    
    if (mode === 'inpatient') {
      const location = [patient.bed_number, patient.room_number, patient.ward]
        .filter(Boolean)
        .join(' | ');
      return {
        name,
        age,
        gender,
        subtitle: location || 'No bed assigned',
        icon: <Building2 className="h-4 w-4 text-muted-foreground" />,
      };
    } else {
      const appointmentTime = patient.appointment_time
        ? format(new Date(patient.appointment_time), 'h:mm a')
        : 'No time set';
      const location = patient.clinic_name || 'No clinic assigned';
      return {
        name,
        age,
        gender,
        subtitle: `${location}, ${appointmentTime}`,
        icon: <Clock className="h-4 w-4 text-muted-foreground" />,
      };
    }
  };

  const selectedPatient = patients.find(p => p.id === selectedPatientId);

  return (
    <div className={cn('w-full', className)}>
      <label className="text-sm font-medium text-muted-foreground mb-2 block">
        {mode === 'inpatient' ? 'Select Inpatient' : 'Select Outpatient'}
      </label>
      <Select
        value={selectedPatientId}
        onValueChange={onPatientSelect}
        disabled={isLoading}
      >
        <SelectTrigger className="w-full h-auto py-3">
          <SelectValue placeholder={`Select a ${mode} patient...`}>
            {selectedPatient && (
              <div className="flex items-center gap-3">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={selectedPatient.patient_profile?.avatar_url} />
                  <AvatarFallback>
                    {selectedPatient.patient_profile?.first_name?.charAt(0)}
                    {selectedPatient.patient_profile?.last_name?.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col items-start">
                  <span className="font-medium">
                    {getPatientDisplayInfo(selectedPatient).name}
                    {getPatientDisplayInfo(selectedPatient).age && (
                      <span className="text-muted-foreground ml-1">
                        ({getPatientDisplayInfo(selectedPatient).age}{getPatientDisplayInfo(selectedPatient).gender})
                      </span>
                    )}
                  </span>
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    {getPatientDisplayInfo(selectedPatient).icon}
                    {getPatientDisplayInfo(selectedPatient).subtitle}
                  </span>
                </div>
              </div>
            )}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {patients.length === 0 ? (
            <div className="p-4 text-center text-muted-foreground">
              No {mode} patients found
            </div>
          ) : (
            patients.map((patient) => {
              const info = getPatientDisplayInfo(patient);
              return (
                <SelectItem key={patient.id} value={patient.id} className="py-3">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={patient.patient_profile?.avatar_url} />
                      <AvatarFallback>
                        {patient.patient_profile?.first_name?.charAt(0)}
                        {patient.patient_profile?.last_name?.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col">
                      <span className="font-medium">
                        {info.name}
                        {info.age && (
                          <span className="text-muted-foreground ml-1">
                            ({info.age}{info.gender})
                          </span>
                        )}
                      </span>
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        {info.icon}
                        {info.subtitle}
                      </span>
                    </div>
                    {patient.acuity_level && (
                      <Badge
                        variant={
                          patient.acuity_level === 'critical' || patient.acuity_level === 'serious' 
                            ? 'destructive' 
                            : 'secondary'
                        }
                        className="ml-auto"
                      >
                        {patient.acuity_level}
                      </Badge>
                    )}
                  </div>
                </SelectItem>
              );
            })
          )}
        </SelectContent>
      </Select>
    </div>
  );
}
