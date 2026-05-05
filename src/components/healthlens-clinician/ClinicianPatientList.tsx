import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, User, ShieldCheck, Clock, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { getRiskLabel, getRiskBadgeColor } from '@/services/triageService';
import { acceptRequest, declineRequest, fetchPendingRequests, type RoutingRequest } from '@/services/physicianRoutingService';
import { useToast } from '@/hooks/use-toast';

export interface ConsentedPatient {
  id: string;
  fullName: string;
  dateOfBirth: string | null;
  consentGrantedAt: string | null;
  riskScore?: number;
}

interface Props {
  onSelectPatient: (patient: ConsentedPatient) => void;
}

type ViewMode = 'patients' | 'pending';

export function ClinicianPatientList({ onSelectPatient }: Props) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [patients, setPatients] = useState<ConsentedPatient[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('patients');
  const [pendingRequests, setPendingRequests] = useState<RoutingRequest[]>([]);
  const [pendingLoading, setPendingLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    (async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('patient_medical_team_consents')
          .select('patient_id, consent_granted_at, profiles!patient_medical_team_consents_patient_id_fkey(id, first_name, last_name, date_of_birth)')
          .eq('medical_team_member_id', user.id)
          .eq('consent_granted', true);

        if (error) {
          console.error('Error fetching consented patients:', error);
          setPatients([]);
        } else {
          const list: ConsentedPatient[] = (data || [])
            .filter((row: any) => row.profiles)
            .map((row: any) => ({
              id: row.profiles.id,
              fullName: [row.profiles.first_name, row.profiles.last_name].filter(Boolean).join(' ') || 'Unknown Patient',
              dateOfBirth: row.profiles.date_of_birth || null,
              consentGrantedAt: row.consent_granted_at,
              riskScore: Math.random() * 0.9, // Placeholder — will be replaced with actual triage score
            }));
          setPatients(list);
        }
      } catch {
        setPatients([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [user]);

  useEffect(() => {
    if (!user || viewMode !== 'pending') return;
    (async () => {
      setPendingLoading(true);
      const requests = await fetchPendingRequests(user.id);
      setPendingRequests(requests);
      setPendingLoading(false);
    })();
  }, [user, viewMode]);

  const filtered = patients.filter(p =>
    p.fullName.toLowerCase().includes(search.toLowerCase())
  );

  const calculateAge = (dob: string | null) => {
    if (!dob) return null;
    const diff = Date.now() - new Date(dob).getTime();
    return Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000));
  };

  // Group patients by risk level
  const highRisk = filtered.filter(p => (p.riskScore ?? 0) > 0.7);
  const needsReview = filtered.filter(p => (p.riskScore ?? 0) > 0.4 && (p.riskScore ?? 0) <= 0.7);
  const stable = filtered.filter(p => (p.riskScore ?? 0) <= 0.4);

  const handleAccept = async (requestId: string) => {
    const result = await acceptRequest(requestId);
    if (result.success) {
      toast({ title: 'Request accepted', description: 'Consent prompt sent to patient.' });
      setPendingRequests(prev => prev.filter(r => r.id !== requestId));
    } else {
      toast({ title: 'Error', description: result.error, variant: 'destructive' });
    }
  };

  const handleDecline = async (requestId: string) => {
    const result = await declineRequest(requestId, 'Physician unavailable');
    if (result.success) {
      toast({ title: 'Request declined', description: 'Auto-routing to next available physician.' });
      setPendingRequests(prev => prev.filter(r => r.id !== requestId));
    } else {
      toast({ title: 'Error', description: result.error, variant: 'destructive' });
    }
  };

  const renderPatientCard = (patient: ConsentedPatient) => {
    const age = calculateAge(patient.dateOfBirth);
    const riskLabel = getRiskLabel(patient.riskScore ?? 0);
    const riskColor = getRiskBadgeColor(patient.riskScore ?? 0);

    return (
      <button
        key={patient.id}
        onClick={() => onSelectPatient(patient)}
        className="flex items-center gap-4 p-4 rounded-xl border border-white/20 bg-white/10 backdrop-blur-md text-white hover:bg-white/20 transition-all min-h-[72px] text-left bg-[hsl(var(--united-navy))]"
      >
        <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center shrink-0">
          <User className="h-5 w-5 text-[hsl(var(--united-gold))]" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm truncate">{patient.fullName}</p>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            {age && <span className="text-xs text-white/60">{age}y</span>}
            <Badge variant="outline" className={`text-[10px] py-0 px-1.5 ${riskColor}`}>
              {riskLabel}
            </Badge>
            <Badge variant="outline" className="text-[10px] py-0 px-1.5 border-green-400/40 text-green-300">
              <ShieldCheck className="h-3 w-3 mr-0.5" />Consented
            </Badge>
            {patient.consentGrantedAt && (
              <span className="text-[10px] text-white/40 flex items-center gap-0.5">
                <Clock className="h-3 w-3" />
                {new Date(patient.consentGrantedAt).toLocaleDateString()}
              </span>
            )}
          </div>
        </div>
      </button>
    );
  };

  const renderRiskGroup = (title: string, items: ConsentedPatient[], icon: React.ReactNode, color: string) => {
    if (items.length === 0) return null;
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2 px-1">
          {icon}
          <span className={`text-sm font-semibold ${color}`}>{title}</span>
          <Badge variant="outline" className="text-[10px]">{items.length}</Badge>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {items.map(renderPatientCard)}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Your Patients</h2>
        <p className="text-sm text-muted-foreground">Patients who have granted you consent access</p>
      </div>

      {/* View mode toggle */}
      <div className="flex gap-2">
        <Button
          variant={viewMode === 'patients' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setViewMode('patients')}
          className="min-h-[36px]"
        >
          Patient Queue
        </Button>
        <Button
          variant={viewMode === 'pending' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setViewMode('pending')}
          className="min-h-[36px]"
        >
          Pending Requests
          {pendingRequests.length > 0 && (
            <Badge className="ml-1.5 bg-red-500 text-white text-[10px] py-0 px-1.5">{pendingRequests.length}</Badge>
          )}
        </Button>
      </div>

      {viewMode === 'patients' ? (
        <>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search patients..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            </div>
          ) : filtered.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <User className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                <p className="text-muted-foreground text-sm">
                  {patients.length === 0
                    ? 'No patients have granted you consent yet.'
                    : 'No patients match your search.'}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-6">
              {renderRiskGroup('High Risk', highRisk, <AlertTriangle className="h-4 w-4 text-red-500" />, 'text-red-500')}
              {renderRiskGroup('Needs Review', needsReview, <Clock className="h-4 w-4 text-yellow-500" />, 'text-yellow-500')}
              {renderRiskGroup('Stable', stable, <CheckCircle className="h-4 w-4 text-green-500" />, 'text-green-500')}
            </div>
          )}
        </>
      ) : (
        /* Pending Requests View */
        pendingLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          </div>
        ) : pendingRequests.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <CheckCircle className="h-10 w-10 mx-auto text-green-500 mb-3" />
              <p className="text-muted-foreground text-sm">No pending care team requests.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {pendingRequests.map((req) => (
              <Card key={req.id} className="border-l-4 border-l-yellow-500">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">Patient Request</p>
                      <p className="text-xs text-muted-foreground">
                        Priority: <span className="font-medium capitalize">{req.priority}</span>
                        {req.sla_deadline_at && (
                          <> · SLA: {new Date(req.sla_deadline_at).toLocaleTimeString()}</>
                        )}
                      </p>
                    </div>
                    <Badge variant="outline" className={getRiskBadgeColor(req.risk_score)}>
                      {getRiskLabel(req.risk_score)}
                    </Badge>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => handleAccept(req.id)}
                      className="min-h-[36px] bg-green-600 hover:bg-green-700"
                    >
                      <CheckCircle className="h-3.5 w-3.5 mr-1" /> Accept
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDecline(req.id)}
                      className="min-h-[36px] text-red-600 border-red-300 hover:bg-red-50"
                    >
                      <XCircle className="h-3.5 w-3.5 mr-1" /> Decline
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )
      )}
    </div>
  );
}
