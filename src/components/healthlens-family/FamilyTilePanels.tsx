import { Phone, MessageSquare, Video, Shield, HeadphonesIcon, Calendar, Bell, Activity, Brain } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import type { FamilyTileId } from './FamilyTileNavigator';
import type { ConsentedSenior } from './FamilySeniorList';
import { SeniorNudgingPanel } from '@/components/healthlens-senior/SeniorNudgingPanel';
import { AlertsPanel } from '@/pages/senior-care/panels/AlertsPanel';
import { VitalsPanel } from '@/pages/senior-care/panels/VitalsPanel';
import { MetabolicPanel } from '@/pages/senior-care/panels/MetabolicPanel';

interface Props {
  tileId: FamilyTileId;
  senior: ConsentedSenior;
}

export function FamilyTilePanels({ tileId, senior }: Props) {
  const navigate = useNavigate();

  switch (tileId) {
    case 'health':
      return (
        <div className="space-y-4">
          <VitalsPanel />
          <MetabolicPanel />
          <p className="text-xs text-muted-foreground italic">
            ⚕️ AI Estimate — Wellness indicators only. Not a clinical diagnosis.
          </p>
        </div>
      );

    case 'alerts':
      return <AlertsPanel />;

    case 'communication':
      return (
        <div className="rounded-xl border bg-white p-5 space-y-4 shadow-sm">
          <h3 className="text-lg font-bold flex items-center gap-2"><MessageSquare className="h-5 w-5" /> Communication</h3>
          <p className="text-sm text-muted-foreground">Connect with {senior.fullName} or their care team via Microsoft Teams.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Button
              variant="outline"
              className="h-14 text-base justify-start gap-3 border-[#0B2347] text-[#0B2347] hover:bg-[#0B2347] hover:text-white"
              onClick={() => {
                const email = senior.email || '';
                window.open(`https://teams.microsoft.com/l/chat/0/0?users=${encodeURIComponent(email)}`, '_blank');
              }}
            >
              <MessageSquare className="h-5 w-5" />
              Chat with Senior
            </Button>
            <Button
              variant="outline"
              className="h-14 text-base justify-start gap-3 border-[#0B2347] text-[#0B2347] hover:bg-[#0B2347] hover:text-white"
              onClick={() => {
                const email = senior.email || '';
                window.open(`https://teams.microsoft.com/l/call/0/0?users=${encodeURIComponent(email)}`, '_blank');
              }}
            >
              <Video className="h-5 w-5" />
              Video Call Senior
            </Button>
            <Button
              variant="outline"
              className="h-14 text-base justify-start gap-3 border-[#0B2347] text-[#0B2347] hover:bg-[#0B2347] hover:text-white"
              onClick={() => window.open('https://teams.microsoft.com/l/chat/0/0', '_blank')}
            >
              <Phone className="h-5 w-5" />
              Contact Physician
            </Button>
          </div>
          <p className="text-xs text-muted-foreground italic">Opens Microsoft Teams on your device.</p>
        </div>
      );

    case 'appointments':
      return (
        <div className="rounded-xl border bg-white p-5 space-y-4 shadow-sm">
          <h3 className="text-lg font-bold flex items-center gap-2"><Calendar className="h-5 w-5" /> Appointments</h3>
          <p className="text-sm text-muted-foreground">Upcoming appointments for {senior.fullName}</p>
          <div className="rounded-lg border p-3 bg-background">
            <p className="font-semibold">Dr. Smith — Follow-up</p>
            <p className="text-sm text-muted-foreground">April 15, 2026 • 10:00 AM</p>
          </div>
          <Button variant="outline" className="border-[#0B2347] text-[#0B2347]" onClick={() => navigate('/appointments')}>
            View All Appointments
          </Button>
        </div>
      );

    case 'nudging':
      return (
        <div className="rounded-xl border bg-white p-5 space-y-4 shadow-sm">
          <h3 className="text-lg font-bold flex items-center gap-2"><Brain className="h-5 w-5" /> AI Nudging</h3>
          <p className="text-sm text-muted-foreground">Encourage {senior.fullName} with behavioral nudges and rewards.</p>
          <SeniorNudgingPanel />
        </div>
      );

    case 'others':
      return (
        <div className="rounded-xl border bg-white p-5 space-y-4 shadow-sm">
          <h3 className="text-lg font-bold">More Options</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { label: 'Emergency Contacts', icon: Phone, description: 'View emergency contacts', action: () => {} },
              { label: 'Consent Status', icon: Shield, description: 'View consent details', action: () => navigate('/consent') },
              { label: 'Support', icon: HeadphonesIcon, description: 'Get help', action: () => navigate('/itsm/support') },
            ].map(item => (
              <button
                key={item.label}
                onClick={item.action}
                className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 text-left hover:bg-[#0B2347] hover:text-white hover:border-[#0B2347] group transition-all"
              >
                <item.icon className="h-5 w-5 text-[#0B2347] group-hover:text-white" />
                <div>
                  <p className="font-semibold">{item.label}</p>
                  <p className="text-xs text-muted-foreground group-hover:text-white/80">{item.description}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      );

    default:
      return null;
  }
}
