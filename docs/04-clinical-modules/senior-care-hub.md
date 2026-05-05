# Senior Care Hub

## Overview

The Senior Care Hub is a comprehensive elderly care coordination platform that provides multi-persona views for seniors, family members, caregivers, nurses, and care teams. It includes AI-powered nudging, medication compliance tracking, fall risk assessment, and neurodegenerative risk monitoring.

---

## Personas

| Persona | View | Capabilities |
|---------|------|--------------|
| Senior | Simplified dashboard | Daily tasks, health summary, emergency button |
| Family | Family portal | Monitor loved one, receive alerts, care coordination |
| Caregiver | Caregiver dashboard | Task lists, medication reminders, activity logs |
| Nurse | Clinical view | Health metrics, care plans, documentation |
| Care Team | Team dashboard | Multi-patient view, care coordination |

---

## Features

### AI-Powered Nudging

```typescript
// src/services/seniorCare/nudgingService.ts
export interface Nudge {
  id: string;
  type: 'medication' | 'hydration' | 'activity' | 'social' | 'cognitive';
  message: string;
  priority: 'low' | 'medium' | 'high';
  scheduledTime: Date;
  delivered: boolean;
  acknowledged: boolean;
}

export const nudgingService = {
  /**
   * Generate personalized nudges based on senior's profile
   */
  async generateNudges(seniorId: string): Promise<Nudge[]> {
    const { data } = await supabase.functions.invoke('agentic-senior-nudge', {
      body: { seniorId }
    });
    
    return data.nudges;
  },
  
  /**
   * Deliver nudge via appropriate channel
   */
  async deliverNudge(nudge: Nudge, seniorId: string): Promise<void> {
    const preferences = await this.getDeliveryPreferences(seniorId);
    
    if (preferences.voiceEnabled) {
      await this.deliverVoiceNudge(nudge);
    }
    
    if (preferences.pushEnabled) {
      await this.deliverPushNudge(nudge);
    }
    
    // Log delivery
    await this.logNudgeDelivery(nudge.id);
  }
};
```

### Medication Compliance

```typescript
// src/components/senior-care/MedicationCompliance.tsx
const MedicationCompliance = ({ seniorId }: { seniorId: string }) => {
  const { medications, compliance, markTaken } = useMedicationTracker(seniorId);
  
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Today's Medications</h3>
        <ComplianceScore score={compliance.weeklyRate} />
      </div>
      
      {medications.map((med) => (
        <Card key={med.id}>
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex items-center gap-4">
              <MedicationIcon type={med.type} />
              <div>
                <p className="font-medium">{med.name}</p>
                <p className="text-sm text-muted-foreground">
                  {med.dosage} - {med.scheduledTime}
                </p>
              </div>
            </div>
            
            {med.taken ? (
              <Badge variant="success">Taken</Badge>
            ) : (
              <Button onClick={() => markTaken(med.id)}>
                Mark Taken
              </Button>
            )}
          </CardContent>
        </Card>
      ))}
      
      <MissedMedicationAlert medications={medications} />
    </div>
  );
};
```

### Fall Risk Assessment

```typescript
// src/components/senior-care/FallRiskAssessment.tsx
const FallRiskAssessment = ({ seniorId }: { seniorId: string }) => {
  const { riskScore, factors, recommendations } = useFallRisk(seniorId);
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Fall Risk Assessment</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-6 mb-6">
          <RiskGauge score={riskScore} />
          <div>
            <p className="text-2xl font-bold">
              {getRiskLevel(riskScore)}
            </p>
            <p className="text-muted-foreground">
              Based on {factors.length} risk factors
            </p>
          </div>
        </div>
        
        <Accordion type="single" collapsible>
          <AccordionItem value="factors">
            <AccordionTrigger>Risk Factors</AccordionTrigger>
            <AccordionContent>
              <ul className="space-y-2">
                {factors.map((factor, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-amber-500" />
                    {factor.description}
                  </li>
                ))}
              </ul>
            </AccordionContent>
          </AccordionItem>
          
          <AccordionItem value="recommendations">
            <AccordionTrigger>Recommendations</AccordionTrigger>
            <AccordionContent>
              <ul className="space-y-2">
                {recommendations.map((rec, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-primary" />
                    {rec}
                  </li>
                ))}
              </ul>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </CardContent>
    </Card>
  );
};
```

### Neurodegenerative Risk Index

```typescript
// src/components/senior-care/NeurodegenerativeRiskIndex.tsx
const NeurodegenerativeRiskIndex = ({ seniorId }: { seniorId: string }) => {
  const { cognitiveData } = useVitalFusionCognitiveData(seniorId);
  const { assessments } = useCognitiveAssessments(seniorId);
  
  const riskIndex = calculateNeurodegenerativeRisk({
    cognitiveMetrics: cognitiveData?.cognitive,
    assessmentHistory: assessments,
    age: getAge(seniorId),
    familyHistory: getFamilyHistory(seniorId)
  });
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Cognitive Health Index</CardTitle>
        <CardDescription>
          Tracks cognitive function trends over time
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Overall Index */}
          <div className="flex items-center gap-4">
            <CircularProgress value={riskIndex.overallScore} size="lg" />
            <div>
              <p className="text-lg font-medium">
                {riskIndex.interpretation}
              </p>
              <p className="text-sm text-muted-foreground">
                Last assessed: {formatDate(riskIndex.lastAssessment)}
              </p>
            </div>
          </div>
          
          {/* Domain Breakdown */}
          <div className="grid grid-cols-2 gap-4">
            <DomainScore label="Memory" score={riskIndex.memory} />
            <DomainScore label="Attention" score={riskIndex.attention} />
            <DomainScore label="Language" score={riskIndex.language} />
            <DomainScore label="Executive" score={riskIndex.executive} />
          </div>
          
          {/* Trend */}
          <CognitiveTrendChart data={riskIndex.trendData} />
        </div>
      </CardContent>
    </Card>
  );
};
```

---

## Multi-Persona Views

### Senior View (Simplified)

```typescript
// src/components/senior-care/SeniorView.tsx
const SeniorView = () => {
  const { user } = useAuth();
  
  return (
    <div className="p-6 space-y-6 text-lg">
      {/* Large, accessible header */}
      <h1 className="text-3xl font-bold">Good Morning, {user?.firstName}!</h1>
      
      {/* Emergency Button - Always visible */}
      <EmergencyButton className="fixed bottom-6 right-6 z-50" />
      
      {/* Simple daily summary */}
      <Card>
        <CardContent className="p-6">
          <h2 className="text-xl mb-4">Today's Tasks</h2>
          <SimplifiedTaskList userId={user?.id} />
        </CardContent>
      </Card>
      
      {/* Medication reminders - Large, clear */}
      <MedicationRemindersLarge userId={user?.id} />
      
      {/* Quick health summary */}
      <SimplifiedHealthSummary userId={user?.id} />
      
      {/* Family contacts */}
      <QuickContactButtons userId={user?.id} />
    </div>
  );
};
```

### Family Portal

```typescript
// src/components/senior-care/FamilyPortal.tsx
const FamilyPortal = () => {
  const { assignedSeniors } = useFamilyAssignments();
  const [selectedSenior, setSelectedSenior] = useState(assignedSeniors[0]);
  
  return (
    <div className="space-y-6">
      {/* Senior selector */}
      <SeniorSelector
        seniors={assignedSeniors}
        selected={selectedSenior}
        onSelect={setSelectedSenior}
      />
      
      {selectedSenior && (
        <>
          {/* Real-time status */}
          <SeniorStatusCard senior={selectedSenior} />
          
          {/* Recent activity */}
          <ActivityTimeline seniorId={selectedSenior.id} />
          
          {/* Health overview */}
          <HealthOverviewForFamily seniorId={selectedSenior.id} />
          
          {/* Medication compliance */}
          <MedicationComplianceOverview seniorId={selectedSenior.id} />
          
          {/* Alerts & notifications */}
          <AlertsPanel seniorId={selectedSenior.id} />
          
          {/* Communication */}
          <FamilyCommunication seniorId={selectedSenior.id} />
        </>
      )}
    </div>
  );
};
```

---

## Edge Functions

### agentic-senior-nudge

AI-powered nudge generation.

```typescript
// supabase/functions/agentic-senior-nudge/index.ts
serve(async (req) => {
  const { seniorId } = await req.json();
  
  // Get senior's profile and health data
  const profile = await getSeniorProfile(seniorId);
  const healthData = await getRecentHealthData(seniorId);
  const medications = await getMedications(seniorId);
  const activityLog = await getActivityLog(seniorId);
  
  // Analyze patterns and generate personalized nudges
  const nudges: Nudge[] = [];
  
  // Medication reminders
  const missedMeds = findMissedMedications(medications, activityLog);
  if (missedMeds.length > 0) {
    nudges.push(...generateMedicationNudges(missedMeds));
  }
  
  // Hydration reminders
  if (shouldRemindHydration(activityLog)) {
    nudges.push(generateHydrationNudge(profile));
  }
  
  // Activity prompts
  if (hasBeenSedentary(activityLog)) {
    nudges.push(generateActivityNudge(profile, healthData));
  }
  
  // Social engagement
  if (needsSocialEngagement(activityLog)) {
    nudges.push(generateSocialNudge(profile));
  }
  
  // Cognitive exercises
  if (isDueForCognitiveExercise(profile)) {
    nudges.push(generateCognitiveNudge(profile));
  }
  
  // Prioritize and schedule
  const prioritizedNudges = prioritizeNudges(nudges, profile);
  
  return new Response(JSON.stringify({ nudges: prioritizedNudges }));
});
```

---

## Database Schema

```sql
-- Senior profiles (extends base profiles)
CREATE TABLE public.senior_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE REFERENCES profiles(id),
  
  -- Care preferences
  preferred_wake_time TIME,
  preferred_bed_time TIME,
  communication_preferences JSONB,
  
  -- Health context
  mobility_level TEXT,
  cognitive_status TEXT,
  living_situation TEXT,
  
  -- Emergency contacts
  emergency_contacts JSONB,
  
  -- Care team
  primary_caregiver_id UUID REFERENCES profiles(id),
  
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Care assignments
CREATE TABLE public.care_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  senior_id UUID REFERENCES profiles(id),
  caregiver_id UUID REFERENCES profiles(id),
  role TEXT, -- 'family', 'caregiver', 'nurse'
  permissions JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Activity log
CREATE TABLE public.senior_activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  senior_id UUID REFERENCES profiles(id),
  activity_type TEXT,
  details JSONB,
  recorded_at TIMESTAMPTZ DEFAULT now()
);

-- Nudges
CREATE TABLE public.senior_nudges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  senior_id UUID REFERENCES profiles(id),
  nudge_type TEXT,
  message TEXT,
  priority TEXT,
  scheduled_time TIMESTAMPTZ,
  delivered BOOLEAN DEFAULT false,
  delivered_at TIMESTAMPTZ,
  acknowledged BOOLEAN DEFAULT false,
  acknowledged_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

---

## Routes

| Route | Component | Description |
|-------|-----------|-------------|
| `/senior-care-hub` | SeniorCareHub | Main hub (persona-based) |
| `/senior-care-hub/senior` | SeniorView | Senior simplified view |
| `/senior-care-hub/family` | FamilyPortal | Family monitoring |
| `/senior-care-hub/caregiver` | CaregiverDashboard | Caregiver tasks |

---

## Components

| Component | Path | Purpose |
|-----------|------|---------|
| `SeniorView` | `src/components/senior-care/SeniorView.tsx` | Simplified senior UI |
| `FamilyPortal` | `src/components/senior-care/FamilyPortal.tsx` | Family monitoring |
| `MedicationCompliance` | `src/components/senior-care/MedicationCompliance.tsx` | Med tracking |
| `FallRiskAssessment` | `src/components/senior-care/FallRiskAssessment.tsx` | Fall risk |
| `EmergencyButton` | `src/components/senior-care/EmergencyButton.tsx` | SOS button |

---

## Related Documentation

- [Cognitive Assessment](../03-ai-services/cognitive-assessment.md)
- [VitalFusion AI](../03-ai-services/vitalfusion-ai.md)
- [Notifications](../02-core-modules/notifications.md)
