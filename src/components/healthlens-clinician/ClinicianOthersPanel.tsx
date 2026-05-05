import { useNavigate } from 'react-router-dom';
import { type ConsentedPatient } from './ClinicianPatientList';
import { Card, CardContent } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown, User, FileText, TestTube, Pill, Stethoscope, Calendar, Video, Shield, HelpCircle, MessageSquare, Phone, AlertCircle } from 'lucide-react';
import { useState } from 'react';

interface Props {
  patient: ConsentedPatient;
}

interface GroupItem {
  label: string;
  icon: typeof User;
  route?: string;
  onClick?: () => void;
}

interface GroupDef {
  title: string;
  items: GroupItem[];
}

export function ClinicianOthersPanel({ patient }: Props) {
  const navigate = useNavigate();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({ 'Clinical Actions': true });

  const toggle = (title: string) => setOpenGroups(prev => ({ ...prev, [title]: !prev[title] }));

  const groups: GroupDef[] = [
    {
      title: 'Patient Management',
      items: [
        { label: 'View Patient Profile', icon: User, route: '/settings/profile' },
        { label: 'View Calibration Data', icon: Stethoscope, route: '/vital-signals/acuvital-one' },
        { label: 'View/Manage Consent', icon: Shield, route: '/consent' },
      ],
    },
    {
      title: 'Clinical Actions',
      items: [
        { label: 'Add Clinical Data / Notes', icon: FileText, route: '/health-vault/clinical' },
        { label: 'View Diagnostic Data', icon: TestTube, route: '/health-vault/diagnostic' },
        { label: 'Medications & Prescriptions', icon: Pill, route: '/health-vault/medication' },
        { label: 'Health Prescreening', icon: Stethoscope, route: '/health-data' },
      ],
    },
    {
      title: 'Medical Team',
      items: [
        { label: 'Schedule Appointment', icon: Calendar, route: '/appointments' },
        { label: 'Video Teleconsultation', icon: Video, route: '/services/telemedicine' },
      ],
    },
    {
      title: 'Support',
      items: [
        { label: 'Help Center', icon: HelpCircle, route: '/itsm-support' },
        { label: 'Contact Support', icon: MessageSquare, route: '/itsm-support' },
        { label: 'Report Issue', icon: AlertCircle, route: '/itsm-support' },
        { label: 'Chat / Call Support', icon: Phone, route: '/itsm-support' },
      ],
    },
  ];

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Managing: <span className="font-medium text-foreground">{patient.fullName}</span></p>

      {groups.map((group) => (
        <Collapsible key={group.title} open={openGroups[group.title] ?? false} onOpenChange={() => toggle(group.title)}>
          <CollapsibleTrigger className="flex items-center justify-between w-full p-3 rounded-lg bg-card border border-border hover:bg-muted/50 transition-all min-h-[44px]">
            <span className="text-sm font-semibold">{group.title}</span>
            <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${openGroups[group.title] ? 'rotate-180' : ''}`} />
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-2 space-y-1.5">
            {group.items.map((item) => (
              <Card
                key={item.label}
                className="cursor-pointer hover:border-[hsl(var(--united-navy))]/30 hover:shadow-sm transition-all"
                onClick={() => item.route ? navigate(item.route) : item.onClick?.()}
              >
                <CardContent className="flex items-center gap-3 p-3 min-h-[44px]">
                  <item.icon className="h-4 w-4 text-[hsl(var(--united-gold))] shrink-0" />
                  <span className="text-sm">{item.label}</span>
                </CardContent>
              </Card>
            ))}
          </CollapsibleContent>
        </Collapsible>
      ))}
    </div>
  );
}
