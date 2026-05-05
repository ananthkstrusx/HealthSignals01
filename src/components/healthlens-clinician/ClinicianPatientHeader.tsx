import { type ConsentedPatient } from './ClinicianPatientList';
import { type HealthLensClinicianData } from '@/hooks/useHealthLensClinicianData';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { User, ShieldCheck, Clock, Activity } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

interface Props {
  patient: ConsentedPatient;
  data: HealthLensClinicianData;
}

export function ClinicianPatientHeader({ patient, data }: Props) {
  const { hasRole } = useAuth();

  const roleBadge = hasRole('physician') ? 'Physician' : hasRole('nurse') ? 'Nurse' : hasRole('pa_admin') ? 'PA Admin' : 'Clinician';

  const age = patient.dateOfBirth
    ? Math.floor((Date.now() - new Date(patient.dateOfBirth).getTime()) / (365.25 * 24 * 60 * 60 * 1000))
    : null;

  return (
    <Card className="bg-[hsl(var(--united-navy))] text-white border-white/20">
      <CardContent className="p-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center shrink-0">
            <User className="h-6 w-6 text-[hsl(var(--united-gold))]" />
          </div>
          <div className="flex-1 min-w-0 space-y-2">
            <div>
              <h2 className="font-semibold text-base">{patient.fullName}{age ? ` | ${age}y` : ''}</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline" className="border-green-400/40 text-green-300 text-[10px]">
                <ShieldCheck className="h-3 w-3 mr-0.5" />Consent: {data.consentInfo.status}
              </Badge>
              <Badge variant="outline" className="border-[hsl(var(--united-gold))]/40 text-[hsl(var(--united-gold))] text-[10px]">
                <Activity className="h-3 w-3 mr-0.5" />Role: {roleBadge}
              </Badge>
              <Badge variant="outline" className="border-white/30 text-white/70 text-[10px]">
                <Clock className="h-3 w-3 mr-0.5" />Reliability: High
              </Badge>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
