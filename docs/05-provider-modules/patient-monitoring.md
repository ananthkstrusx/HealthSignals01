# Patient Monitoring

## Overview

The Patient Monitoring module provides real-time and historical monitoring of patient health metrics. It supports bedside monitoring, alert management, and integration with VitalFusion and connected devices.

---

## Features

### Real-Time Monitoring
- Live vital signs display
- Multi-patient dashboard
- Customizable alert thresholds
- Trend visualization

### Bedside View
- Large, clear displays for clinical use
- Touch-optimized controls
- Quick documentation
- Emergency protocols

### Alert Management
- Priority-based alerting
- Escalation workflows
- Acknowledgment tracking
- Alert history

---

## Implementation

### Multi-Patient Dashboard

```typescript
// src/components/monitoring/MultiPatientDashboard.tsx
const MultiPatientDashboard = () => {
  const { patients } = useAssignedPatients();
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const [alertFilter, setAlertFilter] = useState<'all' | 'active'>('active');
  
  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <LayoutToggle value={layout} onChange={setLayout} />
          <AlertFilterToggle value={alertFilter} onChange={setAlertFilter} />
        </div>
        <RefreshIndicator />
      </div>
      
      {/* Patient Grid/List */}
      <div className={cn(
        layout === 'grid' 
          ? 'grid grid-cols-3 gap-4' 
          : 'space-y-4'
      )}>
        {patients.map((patient) => (
          <PatientMonitorCard
            key={patient.id}
            patient={patient}
            layout={layout}
            showAlerts={alertFilter === 'active'}
          />
        ))}
      </div>
      
      {/* Active Alerts Panel */}
      <ActiveAlertsPanel patients={patients} />
    </div>
  );
};
```

### Patient Monitor Card

```typescript
// src/components/monitoring/PatientMonitorCard.tsx
const PatientMonitorCard = ({ patient, layout }: PatientMonitorCardProps) => {
  const { vitals, isLive, lastUpdate } = usePatientVitals(patient.id);
  const { alerts } = usePatientAlerts(patient.id);
  
  return (
    <Card className={cn(
      "relative",
      alerts.some(a => a.severity === 'critical') && "border-destructive"
    )}>
      {/* Live indicator */}
      {isLive && (
        <div className="absolute top-2 right-2">
          <LiveIndicator />
        </div>
      )}
      
      <CardHeader className="pb-2">
        <div className="flex items-center gap-3">
          <Avatar>
            <AvatarImage src={patient.avatarUrl} />
            <AvatarFallback>{getInitials(patient.name)}</AvatarFallback>
          </Avatar>
          <div>
            <CardTitle className="text-base">{patient.name}</CardTitle>
            <CardDescription>
              Room {patient.room} • Bed {patient.bed}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        {/* Vital Signs Grid */}
        <div className="grid grid-cols-2 gap-2">
          <VitalDisplay
            label="HR"
            value={vitals?.heartRate}
            unit="bpm"
            status={getVitalStatus('heartRate', vitals?.heartRate)}
          />
          <VitalDisplay
            label="BP"
            value={`${vitals?.systolic}/${vitals?.diastolic}`}
            unit="mmHg"
            status={getVitalStatus('bloodPressure', vitals)}
          />
          <VitalDisplay
            label="SpO2"
            value={vitals?.spo2}
            unit="%"
            status={getVitalStatus('spo2', vitals?.spo2)}
          />
          <VitalDisplay
            label="RR"
            value={vitals?.respiratoryRate}
            unit="/min"
            status={getVitalStatus('respiratoryRate', vitals?.respiratoryRate)}
          />
        </div>
        
        {/* Active Alerts */}
        {alerts.length > 0 && (
          <div className="mt-3 pt-3 border-t">
            {alerts.slice(0, 2).map((alert) => (
              <AlertBadge key={alert.id} alert={alert} />
            ))}
          </div>
        )}
        
        {/* Last Update */}
        <p className="text-xs text-muted-foreground mt-2">
          Updated {formatRelativeTime(lastUpdate)}
        </p>
      </CardContent>
      
      {/* Quick Actions */}
      <CardFooter className="pt-0">
        <div className="flex gap-2 w-full">
          <Button variant="outline" size="sm" className="flex-1" asChild>
            <Link to={`/monitoring/patient/${patient.id}`}>
              View Details
            </Link>
          </Button>
          <Button variant="outline" size="sm">
            <Phone className="h-4 w-4" />
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
};
```

### Bedside Live View

```typescript
// src/components/monitoring/BedsideLiveView.tsx
const BedsideLiveView = ({ patientId }: { patientId: string }) => {
  const { patient } = usePatient(patientId);
  const { vitals, trends } = usePatientVitals(patientId);
  const { alerts, acknowledgeAlert } = usePatientAlerts(patientId);
  
  return (
    <div className="h-screen bg-black text-white p-6">
      {/* Patient Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">{patient?.name}</h1>
          <p className="text-gray-400">
            MRN: {patient?.mrn} • Room {patient?.room}
          </p>
        </div>
        <Clock className="text-4xl" />
      </div>
      
      {/* Large Vital Signs Display */}
      <div className="grid grid-cols-4 gap-6 mb-6">
        <LargeVitalDisplay
          label="Heart Rate"
          value={vitals?.heartRate}
          unit="BPM"
          trend={trends?.heartRate}
          color="red"
        />
        <LargeVitalDisplay
          label="Blood Pressure"
          value={`${vitals?.systolic}/${vitals?.diastolic}`}
          unit="mmHg"
          trend={trends?.bloodPressure}
          color="blue"
        />
        <LargeVitalDisplay
          label="SpO2"
          value={vitals?.spo2}
          unit="%"
          trend={trends?.spo2}
          color="cyan"
        />
        <LargeVitalDisplay
          label="Resp Rate"
          value={vitals?.respiratoryRate}
          unit="/min"
          trend={trends?.respiratoryRate}
          color="yellow"
        />
      </div>
      
      {/* Waveforms */}
      <div className="grid grid-cols-2 gap-6 mb-6">
        <WaveformDisplay
          label="ECG"
          data={vitals?.ecgWaveform}
          color="green"
        />
        <WaveformDisplay
          label="SpO2 Pleth"
          data={vitals?.plethWaveform}
          color="cyan"
        />
      </div>
      
      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="fixed bottom-6 left-6 right-6">
          {alerts.map((alert) => (
            <AlertBanner
              key={alert.id}
              alert={alert}
              onAcknowledge={() => acknowledgeAlert(alert.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
};
```

### Alert Management

```typescript
// src/hooks/usePatientAlerts.ts
export const usePatientAlerts = (patientId: string) => {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  
  useEffect(() => {
    // Load existing alerts
    const loadAlerts = async () => {
      const { data } = await supabase
        .from('patient_alerts')
        .select('*')
        .eq('patient_id', patientId)
        .eq('resolved', false)
        .order('created_at', { ascending: false });
      
      setAlerts(data || []);
    };
    
    loadAlerts();
    
    // Subscribe to new alerts
    const subscription = supabase
      .channel(`alerts:${patientId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'patient_alerts',
        filter: `patient_id=eq.${patientId}`
      }, (payload) => {
        if (payload.eventType === 'INSERT') {
          setAlerts(prev => [payload.new as Alert, ...prev]);
          
          // Play alert sound
          playAlertSound(payload.new.severity);
        } else if (payload.eventType === 'UPDATE') {
          setAlerts(prev => prev.map(a => 
            a.id === payload.new.id ? payload.new as Alert : a
          ));
        }
      })
      .subscribe();
    
    return () => {
      subscription.unsubscribe();
    };
  }, [patientId]);
  
  const acknowledgeAlert = async (alertId: string) => {
    await supabase
      .from('patient_alerts')
      .update({
        acknowledged: true,
        acknowledged_at: new Date().toISOString(),
        acknowledged_by: (await supabase.auth.getUser()).data.user?.id
      })
      .eq('id', alertId);
  };
  
  const resolveAlert = async (alertId: string, resolution: string) => {
    await supabase
      .from('patient_alerts')
      .update({
        resolved: true,
        resolved_at: new Date().toISOString(),
        resolution_notes: resolution
      })
      .eq('id', alertId);
  };
  
  return { alerts, acknowledgeAlert, resolveAlert };
};
```

---

## Alert Thresholds

### Threshold Configuration

```typescript
// src/components/monitoring/ThresholdConfiguration.tsx
const ThresholdConfiguration = ({ patientId }: { patientId: string }) => {
  const { thresholds, updateThreshold } = useThresholds(patientId);
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Alert Thresholds</CardTitle>
        <CardDescription>
          Customize alert parameters for this patient
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <ThresholdSlider
          label="Heart Rate"
          lowValue={thresholds.heartRate.low}
          highValue={thresholds.heartRate.high}
          min={30}
          max={200}
          unit="bpm"
          onChange={(low, high) => updateThreshold('heartRate', { low, high })}
        />
        
        <ThresholdSlider
          label="Systolic BP"
          lowValue={thresholds.systolicBP.low}
          highValue={thresholds.systolicBP.high}
          min={60}
          max={220}
          unit="mmHg"
          onChange={(low, high) => updateThreshold('systolicBP', { low, high })}
        />
        
        <ThresholdSlider
          label="SpO2"
          lowValue={thresholds.spo2.low}
          highValue={100}
          min={70}
          max={100}
          unit="%"
          onChange={(low) => updateThreshold('spo2', { low, high: 100 })}
        />
        
        <ThresholdSlider
          label="Respiratory Rate"
          lowValue={thresholds.respiratoryRate.low}
          highValue={thresholds.respiratoryRate.high}
          min={5}
          max={40}
          unit="/min"
          onChange={(low, high) => updateThreshold('respiratoryRate', { low, high })}
        />
      </CardContent>
    </Card>
  );
};
```

---

## Database Schema

```sql
-- Patient alerts
CREATE TABLE public.patient_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES profiles(id),
  
  -- Alert details
  alert_type TEXT, -- 'vital_high', 'vital_low', 'trend', 'missing_data'
  vital_type TEXT,
  severity TEXT, -- 'info', 'warning', 'critical'
  message TEXT,
  current_value NUMERIC,
  threshold_value NUMERIC,
  
  -- Status
  acknowledged BOOLEAN DEFAULT false,
  acknowledged_at TIMESTAMPTZ,
  acknowledged_by UUID REFERENCES profiles(id),
  resolved BOOLEAN DEFAULT false,
  resolved_at TIMESTAMPTZ,
  resolution_notes TEXT,
  
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Alert thresholds
CREATE TABLE public.patient_thresholds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID UNIQUE REFERENCES profiles(id),
  
  heart_rate_low INTEGER DEFAULT 50,
  heart_rate_high INTEGER DEFAULT 120,
  systolic_bp_low INTEGER DEFAULT 90,
  systolic_bp_high INTEGER DEFAULT 160,
  diastolic_bp_low INTEGER DEFAULT 60,
  diastolic_bp_high INTEGER DEFAULT 100,
  spo2_low INTEGER DEFAULT 92,
  respiratory_rate_low INTEGER DEFAULT 8,
  respiratory_rate_high INTEGER DEFAULT 25,
  
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Vital readings
CREATE TABLE public.vital_readings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES profiles(id),
  
  heart_rate INTEGER,
  systolic_bp INTEGER,
  diastolic_bp INTEGER,
  spo2 INTEGER,
  respiratory_rate INTEGER,
  temperature NUMERIC,
  
  source TEXT, -- 'vitalfusion', 'device', 'manual'
  device_id TEXT,
  
  recorded_at TIMESTAMPTZ DEFAULT now()
);

-- RLS
CREATE POLICY "providers_view_assigned_patients" ON vital_readings
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM medical_team_members
      WHERE patient_id = vital_readings.patient_id
      AND provider_id = auth.uid()
    )
  );
```

---

## Routes

| Route | Component | Description |
|-------|-----------|-------------|
| `/monitoring` | MonitoringDashboard | Multi-patient view |
| `/monitoring/patient/:id` | PatientDetail | Single patient detail |
| `/monitoring/bedside/:id` | BedsideLiveView | Bedside display |
| `/monitoring/alerts` | AlertsManagement | Alert management |

---

## Components

| Component | Path | Purpose |
|-----------|------|---------|
| `MultiPatientDashboard` | `src/components/monitoring/MultiPatientDashboard.tsx` | Overview |
| `PatientMonitorCard` | `src/components/monitoring/PatientMonitorCard.tsx` | Patient card |
| `BedsideLiveView` | `src/components/monitoring/BedsideLiveView.tsx` | Bedside display |
| `WaveformDisplay` | `src/components/monitoring/WaveformDisplay.tsx` | ECG/Pleth waves |
| `AlertBanner` | `src/components/monitoring/AlertBanner.tsx` | Alert display |

---

## Related Documentation

- [VitalFusion AI](../03-ai-services/vitalfusion-ai.md)
- [Notifications](../02-core-modules/notifications.md)
- [Provider Dashboard](./provider-dashboard.md)
