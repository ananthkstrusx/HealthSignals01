/**
 * Risk Tile Grid Dashboard Component
 * Displays patient risk tiles with stability index, alerts, and real-time updates
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { 
  Activity, 
  AlertTriangle, 
  ArrowDown, 
  ArrowUp, 
  Clock, 
  Filter, 
  Heart, 
  Minus, 
  RefreshCw, 
  Search,
  Wifi,
  WifiOff,
  ChevronRight
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useRiskTileRealtime } from '@/hooks/useMonitoringRealtime';
import { cn } from '@/lib/utils';
import { format, formatDistanceToNow } from 'date-fns';

interface PatientTile {
  patientId: string;
  patientName: string;
  avatar?: string;
  stabilityScore: number;
  riskLevel: 'low' | 'moderate' | 'high' | 'critical';
  trendDirection: 'improving' | 'stable' | 'declining' | 'unknown';
  validationStatus: 'good' | 'warning' | 'error';
  deviceReliability: number;
  lastMeasurement: string;
  activeAlerts: number;
  ward?: string;
  bed?: string;
}

interface RiskTileGridProps {
  onPatientSelect?: (patientId: string) => void;
  filterWard?: string;
}

const getRiskColor = (level: string) => {
  switch (level) {
    case 'critical': return 'bg-destructive text-destructive-foreground';
    case 'high': return 'bg-orange-500 text-white';
    case 'moderate': return 'bg-yellow-500 text-black';
    case 'low': return 'bg-green-500 text-white';
    default: return 'bg-muted text-muted-foreground';
  }
};

const getStabilityGradient = (score: number) => {
  if (score >= 80) return 'from-green-500 to-green-600';
  if (score >= 60) return 'from-yellow-500 to-yellow-600';
  if (score >= 40) return 'from-orange-500 to-orange-600';
  return 'from-red-500 to-red-600';
};

const getTrendIcon = (direction: string) => {
  switch (direction) {
    case 'improving': return <ArrowUp className="h-4 w-4 text-green-500" />;
    case 'declining': return <ArrowDown className="h-4 w-4 text-destructive" />;
    case 'stable': return <Minus className="h-4 w-4 text-muted-foreground" />;
    default: return null;
  }
};

const PatientRiskTile: React.FC<{ 
  patient: PatientTile; 
  onClick: () => void;
  isRealtime?: boolean;
}> = ({ patient, onClick, isRealtime }) => {
  const initials = patient.patientName
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <Card 
      className={cn(
        "cursor-pointer transition-all duration-200 hover:shadow-lg hover:scale-[1.02]",
        patient.riskLevel === 'critical' && "ring-2 ring-destructive animate-pulse",
        patient.riskLevel === 'high' && "ring-2 ring-orange-500"
      )}
      onClick={onClick}
    >
      <CardContent className="p-4">
        {/* Header with avatar and name */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10">
              <AvatarImage src={patient.avatar} />
              <AvatarFallback className="text-xs">{initials}</AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium text-sm line-clamp-1">{patient.patientName}</p>
              {patient.ward && patient.bed && (
                <p className="text-xs text-muted-foreground">
                  {patient.ward} - Bed {patient.bed}
                </p>
              )}
            </div>
          </div>
          {isRealtime && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger>
                  <Wifi className="h-3 w-3 text-green-500" />
                </TooltipTrigger>
                <TooltipContent>Live updates</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>

        {/* Stability Index */}
        <div className="mb-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-muted-foreground">Stability Index</span>
            <div className="flex items-center gap-1">
              {getTrendIcon(patient.trendDirection)}
              <span className="text-lg font-bold">{Math.round(patient.stabilityScore)}</span>
            </div>
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div 
              className={cn(
                "h-full rounded-full bg-gradient-to-r transition-all duration-500",
                getStabilityGradient(patient.stabilityScore)
              )}
              style={{ width: `${patient.stabilityScore}%` }}
            />
          </div>
        </div>

        {/* Risk Level Badge */}
        <div className="flex items-center justify-between mb-3">
          <Badge className={cn("text-xs", getRiskColor(patient.riskLevel))}>
            {patient.riskLevel.toUpperCase()}
          </Badge>
          {patient.activeAlerts > 0 && (
            <Badge variant="destructive" className="text-xs">
              <AlertTriangle className="h-3 w-3 mr-1" />
              {patient.activeAlerts}
            </Badge>
          )}
        </div>

        {/* Status indicators */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="flex items-center gap-1">
                  <div className={cn(
                    "h-2 w-2 rounded-full",
                    patient.validationStatus === 'good' && "bg-green-500",
                    patient.validationStatus === 'warning' && "bg-yellow-500",
                    patient.validationStatus === 'error' && "bg-destructive"
                  )} />
                  <span className="text-muted-foreground">Validation</span>
                </div>
              </TooltipTrigger>
              <TooltipContent>AI vs Device concordance: {patient.validationStatus}</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="flex items-center gap-1">
                  <Heart className="h-3 w-3 text-muted-foreground" />
                  <span className="text-muted-foreground">{Math.round(patient.deviceReliability)}%</span>
                </div>
              </TooltipTrigger>
              <TooltipContent>Device reliability score</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        {/* Last measurement */}
        <div className="mt-3 pt-3 border-t flex items-center justify-between text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            <span>{formatDistanceToNow(new Date(patient.lastMeasurement), { addSuffix: true })}</span>
          </div>
          <ChevronRight className="h-4 w-4" />
        </div>
      </CardContent>
    </Card>
  );
};

export const RiskTileGrid: React.FC<RiskTileGridProps> = ({ onPatientSelect, filterWard }) => {
  const [patients, setPatients] = useState<PatientTile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'risk' | 'name' | 'lastUpdate'>('risk');
  const { patientStability, activeAlerts } = useRiskTileRealtime();

  // Fetch patients with stability data
  useEffect(() => {
    const fetchPatients = async () => {
      setIsLoading(true);
      try {
        // Get active admissions - cast from() to avoid deep type inference
        const admissionsResult = await (supabase.from('monitoring_patient_admissions') as any)
          .select('id, patient_id, ward, bed_number')
          .eq('status', 'admitted')
          .limit(50);
        
        const admissions: { id: string; patient_id: string; ward: string | null; bed_number: string | null }[] = admissionsResult.data || [];
        
        if (admissionsResult.error) throw admissionsResult.error;

        // Get latest stability for each patient
        const patientTiles: PatientTile[] = [];

        for (const admission of admissions) {
          // Get profile
          const { data: profile } = await supabase
            .from('profiles')
            .select('id, first_name, last_name, avatar_url')
            .eq('id', admission.patient_id)
            .single();

          if (!profile) continue;

          // Get latest stability index
          const { data: stability } = await supabase
            .from('monitoring_stability_index')
            .select('*')
            .eq('patient_id', admission.patient_id)
            .order('calculated_at', { ascending: false })
            .limit(1)
            .single();

          // Get active alerts count - cast from() to avoid deep type inference
          const alertsResult = await (supabase.from('monitoring_alerts') as any)
            .select('id', { count: 'exact', head: true })
            .eq('patient_id', admission.patient_id)
            .eq('status', 'active');
          
          const alertCount: number = alertsResult.count || 0;

          patientTiles.push({
            patientId: admission.patient_id,
            patientName: `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || 'Unknown',
            avatar: profile.avatar_url || undefined,
            stabilityScore: stability?.stability_score ? Number(stability.stability_score) : 75,
            riskLevel: (stability?.risk_level as any) || 'moderate',
            trendDirection: (stability?.trend_direction as any) || 'stable',
            validationStatus: stability?.validation_concordance_score 
              ? Number(stability.validation_concordance_score) > 80 ? 'good' 
                : Number(stability.validation_concordance_score) > 50 ? 'warning' : 'error'
              : 'warning',
            deviceReliability: stability?.device_reliability_score 
              ? Number(stability.device_reliability_score) : 85,
            lastMeasurement: new Date().toISOString(),
            activeAlerts: alertCount || 0,
            ward: admission.ward || undefined,
            bed: admission.bed_number || undefined
          });
        }

        setPatients(patientTiles);
      } catch (error) {
        console.error('Error fetching patients:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchPatients();
  }, []);

  // Update with realtime data
  useEffect(() => {
    if (patientStability.size > 0) {
      setPatients(prev => prev.map(p => {
        const updated = patientStability.get(p.patientId);
        if (updated) {
          return {
            ...p,
            stabilityScore: Number(updated.stability_score),
            riskLevel: updated.risk_level as any,
            trendDirection: updated.trend_direction as any
          };
        }
        return p;
      }));
    }
  }, [patientStability]);

  // Filter and sort patients
  const filteredPatients = useMemo(() => {
    let result = [...patients];

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(p => 
        p.patientName.toLowerCase().includes(query) ||
        p.ward?.toLowerCase().includes(query) ||
        p.bed?.toLowerCase().includes(query)
      );
    }

    // Risk filter
    if (riskFilter !== 'all') {
      result = result.filter(p => p.riskLevel === riskFilter);
    }

    // Ward filter
    if (filterWard) {
      result = result.filter(p => p.ward === filterWard);
    }

    // Sort
    switch (sortBy) {
      case 'risk':
        const riskOrder = { critical: 0, high: 1, moderate: 2, low: 3 };
        result.sort((a, b) => riskOrder[a.riskLevel] - riskOrder[b.riskLevel]);
        break;
      case 'name':
        result.sort((a, b) => a.patientName.localeCompare(b.patientName));
        break;
      case 'lastUpdate':
        result.sort((a, b) => new Date(b.lastMeasurement).getTime() - new Date(a.lastMeasurement).getTime());
        break;
    }

    return result;
  }, [patients, searchQuery, riskFilter, filterWard, sortBy]);

  // Summary stats
  const stats = useMemo(() => ({
    total: patients.length,
    critical: patients.filter(p => p.riskLevel === 'critical').length,
    high: patients.filter(p => p.riskLevel === 'high').length,
    moderate: patients.filter(p => p.riskLevel === 'moderate').length,
    low: patients.filter(p => p.riskLevel === 'low').length,
    withAlerts: patients.filter(p => p.activeAlerts > 0).length
  }), [patients]);

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <Card className="p-3">
          <div className="text-2xl font-bold">{stats.total}</div>
          <div className="text-xs text-muted-foreground">Total Patients</div>
        </Card>
        <Card className="p-3 bg-destructive/10">
          <div className="text-2xl font-bold text-destructive">{stats.critical}</div>
          <div className="text-xs text-muted-foreground">Critical</div>
        </Card>
        <Card className="p-3 bg-orange-500/10">
          <div className="text-2xl font-bold text-orange-500">{stats.high}</div>
          <div className="text-xs text-muted-foreground">High Risk</div>
        </Card>
        <Card className="p-3 bg-yellow-500/10">
          <div className="text-2xl font-bold text-yellow-600">{stats.moderate}</div>
          <div className="text-xs text-muted-foreground">Moderate</div>
        </Card>
        <Card className="p-3 bg-green-500/10">
          <div className="text-2xl font-bold text-green-500">{stats.low}</div>
          <div className="text-xs text-muted-foreground">Low Risk</div>
        </Card>
        <Card className="p-3 bg-destructive/10">
          <div className="text-2xl font-bold text-destructive">{stats.withAlerts}</div>
          <div className="text-xs text-muted-foreground">With Alerts</div>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search patients..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={riskFilter} onValueChange={setRiskFilter}>
          <SelectTrigger className="w-full sm:w-40">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue placeholder="Risk Level" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Levels</SelectItem>
            <SelectItem value="critical">Critical</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="moderate">Moderate</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sortBy} onValueChange={(v) => setSortBy(v as any)}>
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="risk">By Risk Level</SelectItem>
            <SelectItem value="name">By Name</SelectItem>
            <SelectItem value="lastUpdate">Last Update</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline" size="icon" onClick={() => window.location.reload()}>
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>

      {/* Patient Tiles Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <Card key={i} className="h-48 animate-pulse bg-muted" />
          ))}
        </div>
      ) : filteredPatients.length === 0 ? (
        <Card className="p-8 text-center">
          <Activity className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">No patients found</p>
          <p className="text-sm text-muted-foreground mt-1">
            {searchQuery || riskFilter !== 'all' 
              ? 'Try adjusting your filters' 
              : 'Admit patients to see them here'}
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredPatients.map((patient) => (
            <PatientRiskTile
              key={patient.patientId}
              patient={patient}
              onClick={() => onPatientSelect?.(patient.patientId)}
              isRealtime={patientStability.has(patient.patientId)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default RiskTileGrid;
