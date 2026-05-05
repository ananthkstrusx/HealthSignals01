import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Helmet } from 'react-helmet';
import { NavLink } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useOrganizations } from '@/hooks/useOrganizations';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import { ExportPDFButton } from '@/components/biomarkers/modules/ExportPDFButton';
import FlightBiomarkerSummary from '@/components/org/FlightBiomarkerSummary';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { OrganizationMobileLayout, OrgMobileInfoCard } from '@/components/organization/OrganizationMobileLayout';
import { Plane, Activity, FileText, Users, Heart } from 'lucide-react';

const AICrewHealth: React.FC = () => {
  const { user } = useAuth();
  const { organizations, getUserOrganization } = useOrganizations();
  const { hasRole } = useSecurePermissions(user?.id);
  const { toast } = useToast();

  const [isAviationOrg, setIsAviationOrg] = useState(false);
  const [loading, setLoading] = useState(true);
  const isSuperUser = hasRole('super_user');

  const [flightNumber, setFlightNumber] = useState('');
  const [route, setRoute] = useState('');
  const [timeToDestination, setTimeToDestination] = useState('');
  const [crewName, setCrewName] = useState('');
  const [crewRole, setCrewRole] = useState('');
  const [crewUserId, setCrewUserId] = useState(''); // Optional: select specific crew member by user ID
  const [conditions, setConditions] = useState('');

  // History data
  const [historyReadings, setHistoryReadings] = useState<any[]>([]);
  const [aviationEncounters, setAviationEncounters] = useState<any[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);


  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const run = async () => {
      try {
        if (!user?.id) return;
        const orgId = await getUserOrganization(user.id);
        const org = organizations.find((o: any) => o.id === orgId) as any;
        const industry = org?.industry;
        setIsAviationOrg(typeof industry === 'string' && industry.toLowerCase() === 'aviation');
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [user?.id, organizations]);

  // Fetch history readings and aviation encounters
  useEffect(() => {
    const fetchHistory = async () => {
      if (!user?.id || !isAviationOrg) return;
      setIsLoadingHistory(true);
      setHistoryError(null);
      try {
        const [readingsRes, encountersRes] = await Promise.all([
          supabase
            .from('ai_biomarker_readings')
            .select('id, scan_date, vitals, biomarkers, confidence_score, notes')
            .eq('user_id', user.id)
            .order('scan_date', { ascending: false })
            .limit(30),
          supabase
            .from('encounters')
            .select('id, encounter_date, provider_name, location, reason, summary, source')
            .eq('user_id', user.id)
            .eq('source', 'aviation')
            .order('encounter_date', { ascending: false })
            .limit(50)
        ]);

        if (readingsRes.error) throw readingsRes.error;
        if (encountersRes.error) throw encountersRes.error;

        setHistoryReadings(readingsRes.data || []);
        setAviationEncounters(encountersRes.data || []);
      } catch (e: any) {
        setHistoryError(e.message || 'Failed to load history');
      } finally {
        setIsLoadingHistory(false);
      }
    };
    fetchHistory();
  }, [user?.id, isAviationOrg]);

  const formatDate = (iso: string) => {
    try { return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }); } catch { return iso; }
  };
  const formatTime = (iso: string) => {
    try { return new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }); } catch { return ''; }
  };

  const groupedByDate = useMemo(() => {
    const map = new Map<string, { readings: any[]; encounters: any[] }>();
    for (const r of historyReadings) {
      const key = (r.scan_date || '').slice(0, 10);
      if (!map.has(key)) map.set(key, { readings: [], encounters: [] });
      map.get(key)!.readings.push(r);
    }
    for (const e of aviationEncounters) {
      const key = (e.encounter_date || '').slice(0, 10);
      if (!map.has(key)) map.set(key, { readings: [], encounters: [] });
      map.get(key)!.encounters.push(e);
    }
    // Sort entries by date desc
    return Array.from(map.entries()).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [historyReadings, aviationEncounters]);

  const extractFlightNumber = (provider?: string) => {
    if (!provider) return undefined;
    const m = provider.match(/Flight\s+(.*)$/i);
    return m?.[1]?.trim();
  };
  const parseSummary = (s?: string): { ttd?: string; cond?: string } => {
    if (!s) return {};
    const ttd = s.match(/Time to destination:\s*([^|]+)/i)?.[1]?.trim();
    const cond = s.match(/Conditions:\s*(.+)$/i)?.[1]?.trim();
    return { ttd, cond };
  };

  const latestEncounter = aviationEncounters?.[0];
  const report = useMemo(() => {
    const parsed = parseSummary(latestEncounter?.summary);
    const providerFlight = extractFlightNumber(latestEncounter?.provider_name);
    return {
      flight: flightNumber || providerFlight,
      route: route || latestEncounter?.location,
      ttd: timeToDestination || parsed.ttd,
      crewDisplay:
        crewName || crewRole
          ? `${crewName || '—'} (${crewRole || '—'})`
          : (latestEncounter?.reason || '—'),
      conditions: conditions || parsed.cond,
    };
  }, [flightNumber, route, timeToDestination, crewName, crewRole, conditions, latestEncounter]);

  const handleSaveFlightContext = async () => {
    if (!user?.id) return;
    try {
      const payload = {
        user_id: user.id,
        provider_name: `Flight ${flightNumber}`,
        encounter_type: 'Aviation Health',
        encounter_date: new Date().toISOString(),
        location: route || null,
        reason: crewName ? `${crewName} (${crewRole || 'Crew'})` : null,
        summary: `Time to destination: ${timeToDestination || 'NA'} | Conditions: ${conditions || 'NA'}`,
        source: 'aviation'
      };
      const { error } = await supabase.from('encounters').insert(payload);
      if (error) throw error;
      toast({ title: 'Saved', description: 'Flight health context saved to Encounters.' });
      setFlightNumber('');
      setRoute('');
      setTimeToDestination('');
      setCrewName('');
      setCrewRole('');
      setConditions('');
      // Refresh encounters list
      const { data: refreshed, error: refreshErr } = await supabase
        .from('encounters')
        .select('id, encounter_date, provider_name, location, reason, summary, source')
        .eq('user_id', user.id)
        .eq('source', 'aviation')
        .order('encounter_date', { ascending: false })
        .limit(50);
      if (!refreshErr) setAviationEncounters(refreshed || []);
    } catch (e: any) {
      toast({ title: 'Error', description: e.message || 'Could not save flight context', variant: 'destructive' });
    }
  };

  if (loading) return null;
  if (!isAviationOrg && !isSuperUser) {
    return (
      <OrganizationMobileLayout
        title="AI Crew Health"
        description="This feature is available only for Aviation organizations"
        icon={Plane}
        badges={[
          { label: "Aviation Only", variant: 'destructive' },
          { label: "Access Restricted", variant: 'outline' }
        ]}
      >
        <OrgMobileInfoCard
          title="Feature Not Available"
          description="AI Crew Health monitoring is specifically designed for aviation organizations and their crew members."
          icon={Plane}
          variant="warning"
        />
      </OrganizationMobileLayout>
    );
  }

  return (
    <OrganizationMobileLayout
      title="AI Crew Health"
      description="Comprehensive health monitoring and reporting for aviation crew members with real-time biomarker tracking"
      icon={Plane}
      badges={[
        { label: "Aviation Certified", variant: 'default', icon: Plane },
        { label: "Real-time Monitoring", variant: 'secondary', icon: Activity },
        { label: "Biomarker Analysis", variant: 'outline', icon: Heart }
      ]}
    >
      <Helmet>
        <title>AI Crew Health – Aviation</title>
        <meta name="description" content="Monitor and report crew health for Aviation organizations." />
        <link rel="canonical" href="/org/crew-health" />
      </Helmet>

      <div className="grid gap-3 sm:gap-4 grid-cols-1 md:grid-cols-2">
        <OrgMobileInfoCard
          title="Quick Actions"
          description="Essential health monitoring tools for crew members"
          icon={Activity}
        >
          <div className="space-y-2 sm:space-y-3">
            <NavLink to="/ai/biomarkers" className="block">
              <Button className="w-full min-h-[44px] text-sm sm:text-base">Start Biomarker Scan</Button>
            </NavLink>
            <NavLink to="/health-vault/wearables-data" className="block">
              <Button variant="secondary" className="w-full min-h-[44px] text-sm sm:text-base">Open Wearables & Device Data</Button>
            </NavLink>
            <NavLink to="/health-vault/clinical" className="block">
              <Button variant="outline" className="w-full min-h-[44px] text-sm sm:text-base">Open Clinical Data (Encounters)</Button>
            </NavLink>
            <NavLink to="/medical-team" className="block">
              <Button variant="ghost" className="w-full min-h-[44px] text-sm sm:text-base">Notify Medical Team</Button>
            </NavLink>
          </div>
        </OrgMobileInfoCard>

        <OrgMobileInfoCard
          title="Flight Context"
          description="Record manual flight details and crew information"
          icon={Plane}
        >
          <div className="space-y-2 sm:space-y-3">
            <div className="grid gap-1.5 sm:gap-2">
              <Label htmlFor="flight-number" className="text-sm">Flight number</Label>
              <Input 
                id="flight-number"
                value={flightNumber} 
                onChange={(e) => setFlightNumber(e.target.value)} 
                placeholder="e.g., FQ123"
                className="min-h-[44px]"
              />
            </div>
            <div className="grid gap-1.5 sm:gap-2">
              <Label htmlFor="route" className="text-sm">Route</Label>
              <Input 
                id="route"
                value={route} 
                onChange={(e) => setRoute(e.target.value)} 
                placeholder="e.g., SFO → LHR"
                className="min-h-[44px]"
              />
            </div>
            <div className="grid gap-1.5 sm:gap-2">
              <Label htmlFor="ttd" className="text-sm">Time to destination</Label>
              <Input 
                id="ttd"
                value={timeToDestination} 
                onChange={(e) => setTimeToDestination(e.target.value)} 
                placeholder="e.g., 6h 20m"
                className="min-h-[44px]"
              />
            </div>
            <div className="grid grid-cols-1 xs:grid-cols-2 gap-2 sm:gap-3">
              <div className="grid gap-1.5 sm:gap-2">
                <Label htmlFor="crew-name" className="text-sm">Crew name</Label>
                <Input 
                  id="crew-name"
                  value={crewName} 
                  onChange={(e) => setCrewName(e.target.value)} 
                  placeholder="Jane Doe"
                  className="min-h-[44px]"
                />
              </div>
              <div className="grid gap-1.5 sm:gap-2">
                <Label htmlFor="crew-role" className="text-sm">Role</Label>
                <Input 
                  id="crew-role"
                  value={crewRole} 
                  onChange={(e) => setCrewRole(e.target.value)} 
                  placeholder="Captain"
                  className="min-h-[44px]"
                />
              </div>
            </div>
            <div className="grid gap-1.5 sm:gap-2">
              <Label htmlFor="conditions" className="text-sm">Conditions</Label>
              <Input 
                id="conditions"
                value={conditions} 
                onChange={(e) => setConditions(e.target.value)} 
                placeholder="e.g., Mild fatigue"
                className="min-h-[44px]"
              />
            </div>
            <Button onClick={handleSaveFlightContext} className="w-full min-h-[44px] text-sm sm:text-base">
              Save to Encounters
            </Button>
          </div>
        </OrgMobileInfoCard>
      </div>

      <FlightBiomarkerSummary 
        flightNumber={flightNumber} 
        route={route} 
        crewName={crewName} 
        crewRole={crewRole} 
      />

      <Card>
        <CardHeader className="pb-3 sm:pb-6">
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <FileText className="h-4 w-4 sm:h-5 sm:w-5" />
            History by Date
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 sm:px-6">
          {historyError && (
            <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-2.5 sm:p-3 mb-3 sm:mb-4">
              <p className="text-xs sm:text-sm text-destructive">{historyError}</p>
            </div>
          )}
          {isLoadingHistory ? (
            <div className="flex items-center justify-center py-6 sm:py-8">
              <div className="animate-spin rounded-full h-5 w-5 sm:h-6 sm:w-6 border-b-2 border-primary"></div>
              <span className="ml-2 text-xs sm:text-sm">Loading history...</span>
            </div>
          ) : groupedByDate.length === 0 ? (
            <div className="text-center py-6 sm:py-8 text-muted-foreground">
              <Activity className="h-6 w-6 sm:h-8 sm:w-8 mx-auto mb-2 opacity-50" />
              <p className="text-xs sm:text-sm">No history available yet.</p>
              <p className="text-[10px] sm:text-xs">Start biomarker scans to build your history</p>
            </div>
          ) : (
            <Accordion type="single" collapsible className="w-full">
              {groupedByDate.map(([dateKey, group]) => (
                <AccordionItem value={dateKey} key={dateKey}>
                  <AccordionTrigger className="py-3 sm:py-4">
                    <div className="flex items-center justify-between w-full pr-2 sm:pr-4">
                      <span className="font-medium text-sm sm:text-base">{formatDate(dateKey)}</span>
                      <span className="text-xs sm:text-sm text-muted-foreground">
                        {(group.readings?.length || 0) + (group.encounters?.length || 0)} events
                      </span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    {group.readings?.length > 0 && (
                      <div className="space-y-2 sm:space-y-3 mb-3 sm:mb-4">
                        <h3 className="text-xs sm:text-sm font-medium flex items-center gap-1.5 sm:gap-2">
                          <Heart className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                          Biomarker Scans
                        </h3>
                        <div className="space-y-2">
                          {group.readings.map((r: any) => (
                            <div key={r.id} className="rounded-md border p-2.5 sm:p-3 bg-muted/30">
                              <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-1 sm:gap-2 mb-2">
                                <div className="text-xs sm:text-sm font-medium">Scan at {formatTime(r.scan_date)}</div>
                                {typeof r.confidence_score === 'number' && (
                                  <span className="text-[10px] sm:text-xs bg-primary/10 text-primary px-1.5 sm:px-2 py-0.5 sm:py-1 rounded self-start xs:self-auto">
                                    {r.confidence_score}% confidence
                                  </span>
                                )}
                              </div>
                              <div className="grid grid-cols-1 xs:grid-cols-3 gap-1.5 sm:gap-2 text-xs sm:text-sm">
                                <div className="flex items-center gap-1">
                                  <Heart className="h-3 w-3 text-red-500 dark:text-red-400 flex-shrink-0" />
                                  <span>HR: {r.vitals?.heart_rate ?? '—'}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <Activity className="h-3 w-3 text-blue-500 dark:text-blue-400 flex-shrink-0" />
                                  <span>BP: {r.vitals?.systolic_bp ?? '—'}/{r.vitals?.diastolic_bp ?? '—'}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <Activity className="h-3 w-3 text-green-500 dark:text-green-400 flex-shrink-0" />
                                  <span>SpO₂: {r.vitals?.spO2 ?? r.vitals?.oxygen_saturation ?? '—'}</span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {group.encounters?.length > 0 && (
                      <div className="space-y-2 sm:space-y-3">
                        <h3 className="text-xs sm:text-sm font-medium flex items-center gap-1.5 sm:gap-2">
                          <Plane className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                          Flight Details
                        </h3>
                        <div className="space-y-2">
                          {group.encounters.map((e: any) => (
                            <div key={e.id} className="rounded-md border p-2.5 sm:p-3 bg-blue-50/50 dark:bg-blue-950/20">
                              <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-1 mb-2">
                                <div className="text-xs sm:text-sm font-medium">{e.provider_name || 'Flight'}</div>
                                <div className="text-[10px] sm:text-xs text-muted-foreground">{formatTime(e.encounter_date)}</div>
                              </div>
                              <div className="space-y-0.5 sm:space-y-1 text-xs sm:text-sm">
                                <div><span className="font-medium">Route:</span> {e.location || '—'}</div>
                                <div><span className="font-medium">Crew:</span> {e.reason || '—'}</div>
                                <div className="break-words"><span className="font-medium">Notes:</span> {e.summary || '—'}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3 sm:pb-6">
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <FileText className="h-4 w-4 sm:h-5 sm:w-5" />
            Flight Health Report
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 sm:px-6">
          <div ref={reportRef} className="space-y-2 sm:space-y-3 p-3 sm:p-4 bg-muted/30 rounded-lg">
            <h2 className="text-base sm:text-lg font-medium">Flight Summary</h2>
            <div className="grid grid-cols-1 xs:grid-cols-2 gap-1.5 sm:gap-2 text-xs sm:text-sm">
              <div><span className="font-medium">Flight:</span> {report.flight || '—'}</div>
              <div><span className="font-medium">Route:</span> {report.route || '—'}</div>
              <div><span className="font-medium">Time to destination:</span> {report.ttd || '—'}</div>
              <div><span className="font-medium">Crew:</span> {report.crewDisplay}</div>
            </div>
            <div className="text-xs sm:text-sm"><span className="font-medium">Conditions:</span> {report.conditions || '—'}</div>
            <p className="text-[10px] sm:text-xs text-muted-foreground mt-2 sm:mt-3">
              Use the Biomarker Scan and Clinical Data links above to collect data. This report includes your current flight context.
            </p>
          </div>
          <div className="mt-3 sm:mt-4">
            <ExportPDFButton exportRef={reportRef} />
          </div>
        </CardContent>
      </Card>
    </OrganizationMobileLayout>
  );
};

export default AICrewHealth;
