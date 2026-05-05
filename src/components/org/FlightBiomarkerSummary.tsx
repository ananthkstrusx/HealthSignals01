import React, { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { getParameterRange, getParameterStatus, isParameterOutOfRange } from '@/utils/biomarkerRanges';
import { NavLink } from 'react-router-dom';
import { CircadianService } from '@/services/circadianRhythmService';

interface Props {
  flightNumber?: string;
  route?: string;
  crewName?: string;
  crewRole?: string;
  userId?: string; // optional target user override
}

interface Reading {
  id: string;
  scan_date: string;
  vitals: Record<string, any>;
  biomarkers: Record<string, any>;
  risk_scores?: Record<string, any>;
  confidence_score?: number;
}

interface FlaggedParam {
  name: string;
  value: number;
  unit: string;
  type: 'vital' | 'biomarker';
  status: 'low' | 'high';
}

const KEY_VITALS = ['heart_rate', 'systolic_bp', 'diastolic_bp', 'spO2', 'respiration_rate', 'temperature'] as const;
const KEY_BIOMARKERS = ['hemoglobin', 'hbA1c', 'total_cholesterol', 'blood_glucose', 'bilirubin'] as const;

type KeyVital = typeof KEY_VITALS[number];
type KeyBiomarker = typeof KEY_BIOMARKERS[number];

function titleCase(key: string) {
  return key
    .replace(/_/g, ' ')
    .replace(/\b([a-z])(\w*)/g, (_, a, rest) => a.toUpperCase() + rest)
    .replace('SpO2', 'SpO₂')
    .replace('Hb A1c', 'HbA1c');
}

const VITAL_SYNONYMS: Record<KeyVital, string[]> = {
  heart_rate: ['heartRate'],
  systolic_bp: ['systolicBP', 'blood_pressure_systolic'],
  diastolic_bp: ['diastolicBP', 'blood_pressure_diastolic'],
  spO2: ['oxygen_saturation', 'oxygenSaturation'],
  respiration_rate: ['respiratory_rate', 'respirationRate'],
  temperature: ['body_temperature']
};

const BIOMARKER_SYNONYMS: Record<KeyBiomarker, string[]> = {
  hemoglobin: [],
  hbA1c: ['hba1c'],
  total_cholesterol: ['totalCholesterol'],
  blood_glucose: ['bloodGlucose', 'glucose'],
  bilirubin: []
};

function getValueAndKey(
  obj: Record<string, any>,
  primaryKey: string,
  synonyms: string[]
): { value: any; keyUsed: string } {
  for (const k of [primaryKey, ...synonyms]) {
    if (obj[k] != null) return { value: obj[k], keyUsed: k };
  }
  return { value: undefined, keyUsed: primaryKey };
}

const FlightBiomarkerSummary: React.FC<Props> = ({ flightNumber, route, crewName, crewRole, userId }) => {
  const { user } = useAuth();
  const selectedUserId = userId || user?.id;
  const [loading, setLoading] = useState(true);
  const [reading, setReading] = useState<Reading | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [raiScore, setRaiScore] = useState<number | null>(null);
  const [raiDrift, setRaiDrift] = useState<number | null>(null);
  const [chronotype, setChronotype] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (!selectedUserId) return;
      setLoading(true);
      setError(null);
      try {
        const { data, error } = await supabase
          .from('ai_biomarker_readings')
          .select('id, scan_date, vitals, biomarkers, risk_scores, confidence_score')
          .eq('user_id', selectedUserId)
          .order('scan_date', { ascending: false })
          .limit(1)
          .maybeSingle();
        if (error) throw error;
        if (!cancelled) setReading(data as any);
      } catch (e: any) {
        if (!cancelled) setError(e.message || 'Failed to load latest scan');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [selectedUserId]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (!selectedUserId) return;
      try {
        const metrics = await CircadianService.getUserCircadianMetrics(selectedUserId);
        if (!cancelled) {
          setRaiScore(metrics.rai?.rai_score ?? null);
          setRaiDrift(metrics.rai?.rai_drift ?? null);
          setChronotype(metrics.rai?.chronotype_class ?? metrics.chronotype?.chronotype_class ?? null);
        }
      } catch (e) {
        // ignore
      }
    };
    run();
    return () => { cancelled = true; };
  }, [selectedUserId]);

  const flagged = useMemo<FlaggedParam[]>(() => {
    if (!reading) return [];
    const list: FlaggedParam[] = [];
    const vitals = reading.vitals || {};
    const biomarkers = reading.biomarkers || {};

    Object.entries(vitals).forEach(([k, v]) => {
      if (typeof v !== 'number') return;
      const range = getParameterRange(k, 'vital');
      if (!range) return;
      if (isParameterOutOfRange(v, k, 'vital')) {
        const status = getParameterStatus(v, k, 'vital');
        list.push({ name: k, value: v, unit: range.unit, type: 'vital', status: status === 'low' ? 'low' : 'high' });
      }
    });

    Object.entries(biomarkers).forEach(([k, v]) => {
      if (typeof v !== 'number') return;
      const range = getParameterRange(k, 'biomarker');
      if (!range) return;
      if (isParameterOutOfRange(v, k, 'biomarker')) {
        const status = getParameterStatus(v, k, 'biomarker');
        list.push({ name: k, value: v, unit: range.unit, type: 'biomarker', status: status === 'low' ? 'low' : 'high' });
      }
    });

    // Sort with vitals first, then biomarkers, and by severity (absolute distance from range)
    return list.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'vital' ? -1 : 1;
      return titleCase(a.name).localeCompare(titleCase(b.name));
    });
  }, [reading]);

  const renderKeyValue = (label: string, value: any, unit?: string, status?: 'normal' | 'low' | 'high' | 'unknown') => (
    <div className="flex items-center justify-between gap-1">
      <span className="text-xs sm:text-sm opacity-80 truncate">{label}</span>
      <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
        <span className="text-xs sm:text-sm font-medium">{value ?? '—'}{value != null && unit ? ` ${unit}` : ''}</span>
        {status && status !== 'normal' && (
          <Badge variant={status === 'high' ? 'destructive' : 'secondary'} className="text-[10px] sm:text-xs">{status}</Badge>
        )}
      </div>
    </div>
  );

const keyVitals = useMemo(() => {
  if (!reading) return [] as JSX.Element[];
  const vitals = reading.vitals || {};
  return (KEY_VITALS as readonly KeyVital[]).map((key) => {
    const { value, keyUsed } = getValueAndKey(vitals, key, VITAL_SYNONYMS[key]);
    const status = typeof value === 'number' ? getParameterStatus(value, keyUsed, 'vital') : 'unknown';
    const range = getParameterRange(keyUsed, 'vital') || getParameterRange(key, 'vital');
    const label = key === 'spO2' ? 'SpO₂' : titleCase(key);
    return (
      <div key={key} className="p-2 sm:p-3 rounded-md border">
        {renderKeyValue(label, value, range?.unit, status)}
      </div>
    );
  });
}, [reading]);

const keyBiomarkers = useMemo(() => {
  if (!reading) return [] as JSX.Element[];
  const biomarkers = reading.biomarkers || {};
  return (KEY_BIOMARKERS as readonly KeyBiomarker[]).map((key) => {
    const { value, keyUsed } = getValueAndKey(biomarkers, key, BIOMARKER_SYNONYMS[key]);
    const status = typeof value === 'number' ? getParameterStatus(value, keyUsed, 'biomarker') : 'unknown';
    const range = getParameterRange(keyUsed, 'biomarker') || getParameterRange(key, 'biomarker');
    return (
      <div key={key} className="p-2 sm:p-3 rounded-md border">
        {renderKeyValue(titleCase(key), value, range?.unit, status)}
      </div>
    );
  });
}, [reading]);

  return (
    <section className="mt-4 sm:mt-6">
      <Card>
        <CardHeader className="pb-3 sm:pb-6">
          <CardTitle className="text-base sm:text-lg">Latest Biomarker Scan Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 sm:space-y-4 px-3 sm:px-6">
          {/* Context */}
          <div className="flex flex-wrap gap-1.5 sm:gap-2 text-xs sm:text-sm overflow-x-auto pb-1">
            {flightNumber && <Badge variant="outline" className="text-[10px] sm:text-xs whitespace-nowrap">Flight {flightNumber}</Badge>}
            {route && <Badge variant="outline" className="text-[10px] sm:text-xs whitespace-nowrap">Route {route}</Badge>}
            {(crewName || crewRole) && (
              <Badge variant="outline" className="text-[10px] sm:text-xs whitespace-nowrap">{crewName || '—'}{crewRole ? ` (${crewRole})` : ''}</Badge>
            )}
            {reading?.scan_date && (
              <Badge variant="secondary" className="text-[10px] sm:text-xs whitespace-nowrap">Scanned {new Date(reading.scan_date).toLocaleString()}</Badge>
            )}
            {typeof reading?.confidence_score === 'number' && (
              <Badge variant="secondary" className="text-[10px] sm:text-xs whitespace-nowrap">Confidence {reading.confidence_score}%</Badge>
            )}
          </div>

          {/* Loading / Empty */}
          {loading && <p className="text-xs sm:text-sm">Loading latest scan...</p>}
          {!loading && !reading && (
            <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-2">
              <p className="text-xs sm:text-sm">No biomarker scan found.</p>
              <NavLink to="/ai/biomarkers">
                <Button size="sm" className="min-h-[44px] w-full xs:w-auto text-xs sm:text-sm">Start Biomarker Scan</Button>
              </NavLink>
            </div>
          )}
          {error && <p className="text-xs sm:text-sm text-destructive">{error}</p>}

          {/* Circadian indicators */}
          <div className="space-y-2">
            <h3 className="text-sm sm:text-base font-medium">Circadian Indicators</h3>
            <div className="grid gap-2 grid-cols-1 xs:grid-cols-3">
              <div className="p-2.5 sm:p-3 rounded-md border flex items-center justify-between">
                <span className="text-xs sm:text-sm opacity-80">RAI Score</span>
                <span className="text-xs sm:text-sm font-medium">{raiScore != null ? raiScore.toFixed(2) : '—'}</span>
              </div>
              <div className="p-2.5 sm:p-3 rounded-md border flex items-center justify-between">
                <span className="text-xs sm:text-sm opacity-80">RAI Drift</span>
                <span className="text-xs sm:text-sm font-medium">{raiDrift != null ? raiDrift.toFixed(2) : '—'}</span>
              </div>
              <div className="p-2.5 sm:p-3 rounded-md border flex items-center justify-between">
                <span className="text-xs sm:text-sm opacity-80">Chronotype</span>
                <div className="flex items-center gap-1 sm:gap-2">
                  <span className="text-xs sm:text-sm font-medium">{chronotype ? titleCase(chronotype) : '—'}</span>
                  {chronotype && <Badge variant="outline" className="text-[10px] sm:text-xs">{titleCase(chronotype)}</Badge>}
                </div>
              </div>
            </div>
          </div>

          {/* Outliers */}
          {reading && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm sm:text-base font-medium">Outliers</h3>
                <Badge variant={flagged.length > 0 ? 'destructive' : 'secondary'} className="text-[10px] sm:text-xs">
                  {flagged.length} detected
                </Badge>
              </div>
              {flagged.length === 0 ? (
                <p className="text-xs sm:text-sm">No outliers detected. All key parameters within normal ranges.</p>
              ) : (
                <div className="grid gap-2 grid-cols-1 sm:grid-cols-2">
                  {flagged.map((f) => (
                    <div key={`${f.type}-${f.name}`} className="flex items-center justify-between rounded-md border p-2 sm:p-2.5">
                      <div className="text-xs sm:text-sm">
                        <div className="font-medium">{titleCase(f.name)}</div>
                        <div className="opacity-80 text-[10px] sm:text-xs">{f.type === 'vital' ? 'Vital' : 'Biomarker'}</div>
                      </div>
                      <div className="flex items-center gap-1.5 sm:gap-2">
                        <span className="text-xs sm:text-sm font-medium">{f.value} {f.unit}</span>
                        <Badge variant={f.status === 'high' ? 'destructive' : 'secondary'} className="text-[10px] sm:text-xs">{f.status}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Key vitals */}
          {reading && (
            <div className="space-y-2">
              <h3 className="text-sm sm:text-base font-medium">Key Vitals</h3>
              <div className="grid gap-2 grid-cols-2 sm:grid-cols-3">
                {keyVitals}
              </div>
            </div>
          )}

          {/* Key biomarkers */}
          {reading && (
            <div className="space-y-2">
              <h3 className="text-sm sm:text-base font-medium">Key Biomarkers</h3>
              <div className="grid gap-2 grid-cols-2 sm:grid-cols-3">
                {keyBiomarkers}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
};

export default FlightBiomarkerSummary;
