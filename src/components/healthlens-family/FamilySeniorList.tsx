import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { HeartPulse, ShieldCheck, Users } from 'lucide-react';

export interface ConsentedSenior {
  id: string;
  fullName: string;
  consentGrantedAt: string;
  email?: string;
}

interface Props {
  onSelectSenior: (senior: ConsentedSenior) => void;
}

export function FamilySeniorList({ onSelectSenior }: Props) {
  const { user } = useAuth();
  const [seniors, setSeniors] = useState<ConsentedSenior[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    
    async function fetchSeniors() {
      setLoading(true);
      const { data, error } = await supabase
        .from('patient_medical_team_consents')
        .select('patient_id, consent_granted, created_at')
        .eq('medical_team_member_id', user!.id)
        .eq('consent_granted', true);

      if (!error && data) {
        // Get profile info for each patient
        const seniorList: ConsentedSenior[] = [];
        for (const consent of data) {
        const { data: profile } = await supabase
            .from('profiles')
            .select('id, first_name, last_name, contact_email')
            .eq('id', consent.patient_id)
            .single();
          
          if (profile) {
            const fullName = [profile.first_name, profile.last_name].filter(Boolean).join(' ') || 'Unknown Senior';
            seniorList.push({
              id: profile.id,
              fullName,
              consentGrantedAt: consent.created_at || '',
              email: profile.contact_email || undefined,
            });
          }
        }
        setSeniors(seniorList);
      }
      setLoading(false);
    }
    fetchSeniors();
  }, [user?.id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (seniors.length === 0) {
    return (
      <div className="rounded-xl border bg-card p-8 text-center space-y-4">
        <Users className="h-12 w-12 mx-auto text-muted-foreground" />
        <h2 className="text-xl font-bold">No Seniors Linked</h2>
        <p className="text-muted-foreground text-lg">
          No seniors have granted you access yet. Ask your loved one or their care team to share access with you.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-muted-foreground">Select a senior to view their health information.</p>
      {seniors.map(senior => (
        <button
          key={senior.id}
          onClick={() => onSelectSenior(senior)}
          className="w-full flex items-center gap-4 rounded-xl border border-gray-200 bg-white p-5 text-left transition-all hover:bg-[#0B2347] hover:text-white hover:border-[#0B2347] group shadow-sm"
        >
          <HeartPulse className="h-8 w-8 text-[#0B2347] group-hover:text-white shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-lg font-bold truncate">{senior.fullName}</p>
            <div className="flex items-center gap-1 mt-1">
              <ShieldCheck className="h-4 w-4 text-green-600 group-hover:text-green-300" />
              <span className="text-sm text-muted-foreground group-hover:text-white/80">Consent Granted</span>
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}
