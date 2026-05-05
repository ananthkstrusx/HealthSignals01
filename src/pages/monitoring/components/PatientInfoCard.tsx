import React from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  Building2, 
  Calendar, 
  Clock, 
  FileText, 
  AlertTriangle,
  Bed,
  MapPin,
  User,
  Shield,
  Activity
} from 'lucide-react';
import { PatientAdmission, calculateAge, calculateLengthOfStay } from '@/services/monitoring/patientMonitoringService';
import { format } from 'date-fns';

interface PatientInfoCardProps {
  patient: PatientAdmission;
  mode: 'inpatient' | 'outpatient';
  className?: string;
}

export function PatientInfoCard({ patient, mode, className }: PatientInfoCardProps) {
  const profile = patient.patient_profile;
  const name = profile
    ? `${profile.first_name} ${profile.last_name}`
    : 'Unknown Patient';
  
  const age = profile?.date_of_birth ? calculateAge(profile.date_of_birth) : null;
  const gender = profile?.gender?.charAt(0).toUpperCase() || '';
  const los = calculateLengthOfStay(patient.admission_date);

  const getAcuityColor = (acuity?: string) => {
    switch (acuity) {
      case 'critical': return 'destructive';
      case 'serious': return 'warning';
      case 'fair': return 'secondary';
      case 'good':
      case 'stable': return 'default';
      default: return 'outline';
    }
  };

  const getCodeStatusColor = (status?: string) => {
    switch (status) {
      case 'full': return 'default';
      case 'DNR': return 'warning';
      case 'DNI': return 'warning';
      case 'comfort': return 'secondary';
      default: return 'outline';
    }
  };

  return (
    <Card className={cn('', className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            {mode === 'inpatient' ? 'PATIENT INFO (Inpatient)' : 'PATIENT INFO (Outpatient)'}
          </CardTitle>
          {patient.acuity_level && (
            <Badge variant={getAcuityColor(patient.acuity_level) as any}>
              {patient.acuity_level}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Patient Name & Demographics */}
        <div className="flex items-center gap-3">
          <Avatar className="h-12 w-12">
            <AvatarImage src={profile?.avatar_url} />
            <AvatarFallback className="text-lg">
              {profile?.first_name?.charAt(0)}{profile?.last_name?.charAt(0)}
            </AvatarFallback>
          </Avatar>
          <div>
            <h3 className="font-semibold text-lg">{name}</h3>
            {age && (
              <p className="text-sm text-muted-foreground">
                {age}{gender} years old
              </p>
            )}
          </div>
        </div>

        {/* Location Info */}
        {mode === 'inpatient' ? (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <Bed className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium">Bed:</span>
              <span>{patient.bed_number || 'Not assigned'}</span>
              {patient.room_number && (
                <>
                  <span className="text-muted-foreground">|</span>
                  <span>Room {patient.room_number}</span>
                </>
              )}
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Building2 className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium">Ward:</span>
              <span>{patient.ward || 'Not assigned'}</span>
              {patient.unit_type && (
                <Badge variant="outline" className="ml-2">{patient.unit_type}</Badge>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium">Clinic:</span>
              <span>{patient.clinic_name || 'Not assigned'}</span>
            </div>
            {patient.exam_room && (
              <div className="flex items-center gap-2 text-sm">
                <Building2 className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">Exam Room:</span>
                <span>{patient.exam_room}</span>
              </div>
            )}
            {patient.appointment_time && (
              <div className="flex items-center gap-2 text-sm">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">Visit:</span>
                <span>{format(new Date(patient.appointment_time), 'MMM d, yyyy @ h:mm a')}</span>
              </div>
            )}
          </div>
        )}

        {/* Admission/Visit Info */}
        <div className="space-y-2 pt-2 border-t">
          <div className="flex items-center gap-2 text-sm">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">
              {mode === 'inpatient' ? 'Admitted:' : 'Visit:'}
            </span>
            <span>{format(new Date(patient.admission_date), 'MMM d, yyyy')}</span>
            {mode === 'inpatient' && (
              <Badge variant="outline" className="ml-2">Day {los}</Badge>
            )}
          </div>
          
          {/* Diagnosis */}
          {(patient.admitting_diagnosis_text || patient.diagnosis_info) && (
            <div className="flex items-start gap-2 text-sm">
              <FileText className="h-4 w-4 text-muted-foreground mt-0.5" />
              <span className="font-medium">Dx:</span>
              <span className="flex-1">
                {patient.admitting_diagnosis_text || patient.diagnosis_info?.description}
                {patient.admitting_diagnosis_code && (
                  <Badge variant="outline" className="ml-2 text-xs">
                    {patient.admitting_diagnosis_code}
                  </Badge>
                )}
              </span>
            </div>
          )}

          {/* Visit Reason (Outpatient) */}
          {mode === 'outpatient' && patient.visit_reason && (
            <div className="flex items-start gap-2 text-sm">
              <FileText className="h-4 w-4 text-muted-foreground mt-0.5" />
              <span className="font-medium">Reason:</span>
              <span>{patient.visit_reason}</span>
            </div>
          )}
        </div>

        {/* Status Badges */}
        <div className="flex flex-wrap gap-2 pt-2 border-t">
          {patient.code_status && (
            <Badge variant={getCodeStatusColor(patient.code_status) as any} className="flex items-center gap-1">
              <Shield className="h-3 w-3" />
              {patient.code_status === 'full' ? 'Full Code' : patient.code_status}
            </Badge>
          )}
          {patient.isolation_type && (
            <Badge variant="destructive" className="flex items-center gap-1">
              <AlertTriangle className="h-3 w-3" />
              {patient.isolation_type}
            </Badge>
          )}
          {patient.fall_risk_level && (
            <Badge variant="secondary" className="flex items-center gap-1">
              <Activity className="h-3 w-3" />
              Fall Risk: {patient.fall_risk_level}
            </Badge>
          )}
        </div>

        {/* Allergies */}
        {patient.allergies && (patient.allergies as string[]).length > 0 && (
          <div className="pt-2 border-t">
            <div className="flex items-center gap-2 text-sm text-destructive">
              <AlertTriangle className="h-4 w-4" />
              <span className="font-medium">Allergies:</span>
              <span>{(patient.allergies as string[]).join(', ')}</span>
            </div>
          </div>
        )}

        {/* Expected Discharge (Inpatient) */}
        {mode === 'inpatient' && patient.expected_discharge && (
          <div className="pt-2 border-t">
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium">Expected Discharge:</span>
              <span>{format(new Date(patient.expected_discharge), 'MMM d, yyyy')}</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
