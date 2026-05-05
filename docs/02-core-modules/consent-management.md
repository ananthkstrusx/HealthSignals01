# Consent Management

## Overview

The Forecura platform implements comprehensive consent management for healthcare data privacy compliance (HIPAA, PDPA). Users must provide explicit consent for PHI storage, AI analysis, and data sharing before accessing certain features.

---

## Consent Types

| Consent Type | Description | Required For |
|--------------|-------------|--------------|
| `phi_storage` | Store Protected Health Information | All health data features |
| `ai_analysis` | AI processing of health data | VitalFusion, AI diagnostics |
| `data_sharing` | Share data with medical team | Provider access |
| `biometric_data` | Facial/biometric data collection | VitalFusion scans |
| `research` | Use data for research (de-identified) | Optional |
| `marketing` | Marketing communications | Optional |

---

## Consent Flow

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Access    │───▶│   Check     │───▶│  Consent    │
│   Feature   │    │   Consent   │    │  Required?  │
└─────────────┘    └─────────────┘    └──────┬──────┘
                                              │
                          ┌───────────────────┼───────────────────┐
                          │ No                │ Yes               │
                          ▼                   ▼                   │
                   ┌─────────────┐    ┌─────────────┐            │
                   │   Allow     │    │   Show      │            │
                   │   Access    │    │   Consent   │            │
                   └─────────────┘    │   Dialog    │            │
                                      └──────┬──────┘            │
                                             │                    │
                          ┌──────────────────┼──────────────────┐│
                          │ Granted          │ Denied           ││
                          ▼                  ▼                  ││
                   ┌─────────────┐    ┌─────────────┐          ││
                   │   Record    │    │   Block     │          ││
                   │   Consent   │    │   Access    │          ││
                   └─────────────┘    └─────────────┘          ││
                          │                                     ││
                          └─────────────────────────────────────┘│
                                                                 │
```

---

## Implementation

### usePageConsents Hook

```typescript
// src/hooks/usePageConsents.ts
interface ConsentRequirement {
  type: string;
  title: string;
  description: string;
  required: boolean;
}

interface UsePageConsentsResult {
  consents: Record<string, boolean>;
  loading: boolean;
  allRequired: boolean;
  checkConsent: (type: string) => boolean;
  requestConsent: (type: string) => Promise<boolean>;
  revokeConsent: (type: string) => Promise<void>;
}

export const usePageConsents = (
  requiredConsents: ConsentRequirement[]
): UsePageConsentsResult => {
  const { user } = useAuth();
  const [consents, setConsents] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    if (!user) return;
    
    const loadConsents = async () => {
      const { data } = await supabase
        .from('consent_records')
        .select('consent_type, consent_given')
        .eq('user_id', user.id)
        .is('revoked_at', null);
      
      const consentMap = data?.reduce((acc, record) => {
        acc[record.consent_type] = record.consent_given;
        return acc;
      }, {} as Record<string, boolean>) || {};
      
      setConsents(consentMap);
      setLoading(false);
    };
    
    loadConsents();
  }, [user]);
  
  const checkConsent = (type: string): boolean => {
    return consents[type] === true;
  };
  
  const allRequired = requiredConsents
    .filter(c => c.required)
    .every(c => checkConsent(c.type));
  
  return { consents, loading, allRequired, checkConsent, requestConsent, revokeConsent };
};
```

### ConsentDialog Component

```typescript
// src/components/consent/ConsentDialog.tsx
interface ConsentDialogProps {
  isOpen: boolean;
  onClose: () => void;
  consentType: string;
  title: string;
  description: string;
  onConsent: (granted: boolean) => void;
}

export const ConsentDialog: React.FC<ConsentDialogProps> = ({
  isOpen,
  onClose,
  consentType,
  title,
  description,
  onConsent
}) => {
  const [agreed, setAgreed] = useState(false);
  
  const handleSubmit = async () => {
    await recordConsent(consentType, agreed);
    onConsent(agreed);
    onClose();
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <ConsentContent type={consentType} />
          
          <div className="flex items-center space-x-2">
            <Checkbox
              id="consent"
              checked={agreed}
              onCheckedChange={setAgreed}
            />
            <Label htmlFor="consent">
              I understand and agree to the above terms
            </Label>
          </div>
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Decline
          </Button>
          <Button onClick={handleSubmit} disabled={!agreed}>
            I Consent
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
```

---

## Consent Recording

### Record Consent Function

```typescript
// src/services/consentService.ts
export const recordConsent = async (
  consentType: string,
  granted: boolean,
  metadata?: Record<string, any>
): Promise<void> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');
  
  // Get client info for audit trail
  const ipAddress = await getClientIP();
  const userAgent = navigator.userAgent;
  
  await supabase.from('consent_records').insert({
    user_id: user.id,
    consent_type: consentType,
    consent_given: granted,
    consent_date: new Date().toISOString(),
    ip_address: ipAddress,
    user_agent: userAgent,
    metadata
  });
  
  // Log to audit trail
  await supabase.from('audit_logs').insert({
    user_id: user.id,
    action: `consent_${granted ? 'granted' : 'denied'}`,
    resource_type: 'consent',
    new_values: { consent_type: consentType, granted }
  });
};
```

### Revoke Consent Function

```typescript
export const revokeConsent = async (consentType: string): Promise<void> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');
  
  await supabase
    .from('consent_records')
    .update({ revoked_at: new Date().toISOString() })
    .eq('user_id', user.id)
    .eq('consent_type', consentType)
    .is('revoked_at', null);
  
  // Log revocation
  await supabase.from('audit_logs').insert({
    user_id: user.id,
    action: 'consent_revoked',
    resource_type: 'consent',
    new_values: { consent_type: consentType }
  });
};
```

---

## Database Schema

```sql
-- Consent records table
CREATE TABLE public.consent_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  consent_type TEXT NOT NULL,
  consent_given BOOLEAN NOT NULL,
  consent_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  ip_address TEXT,
  user_agent TEXT,
  metadata JSONB,
  expires_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  revoked_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  
  CONSTRAINT valid_consent_type CHECK (consent_type IN (
    'phi_storage', 'ai_analysis', 'data_sharing',
    'biometric_data', 'research', 'marketing'
  ))
);

-- RLS policies
ALTER TABLE consent_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users_view_own_consents" ON consent_records
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "users_manage_own_consents" ON consent_records
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Index for fast lookups
CREATE INDEX idx_consent_user_type ON consent_records(user_id, consent_type);
```

---

## Page-Level Consent Requirements

### VitalFusion Consents

```typescript
// src/pages/VitalFusion.tsx
const VITALFUSION_CONSENTS: ConsentRequirement[] = [
  {
    type: 'phi_storage',
    title: 'Health Data Storage',
    description: 'Allow storage of your health measurements',
    required: true
  },
  {
    type: 'ai_analysis',
    title: 'AI Analysis',
    description: 'Allow AI processing of your facial video for vital signs',
    required: true
  },
  {
    type: 'biometric_data',
    title: 'Biometric Data',
    description: 'Allow collection of facial data for health analysis',
    required: true
  }
];

const VitalFusionPage = () => {
  const { allRequired, loading } = usePageConsents(VITALFUSION_CONSENTS);
  
  if (loading) return <LoadingSpinner />;
  
  if (!allRequired) {
    return <ConsentGate consents={VITALFUSION_CONSENTS} />;
  }
  
  return <VitalFusionScanner />;
};
```

### ConsentGate Component

```typescript
// src/components/consent/ConsentGate.tsx
interface ConsentGateProps {
  consents: ConsentRequirement[];
  onAllGranted?: () => void;
}

export const ConsentGate: React.FC<ConsentGateProps> = ({
  consents,
  onAllGranted
}) => {
  const { checkConsent, requestConsent } = usePageConsents(consents);
  const [currentIndex, setCurrentIndex] = useState(0);
  
  const pendingConsents = consents.filter(c => !checkConsent(c.type));
  
  if (pendingConsents.length === 0) {
    onAllGranted?.();
    return null;
  }
  
  return (
    <Card className="max-w-lg mx-auto mt-8">
      <CardHeader>
        <CardTitle>Consent Required</CardTitle>
        <CardDescription>
          Please review and accept the following to continue
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ConsentForm
          consent={pendingConsents[currentIndex]}
          onSubmit={async (granted) => {
            await requestConsent(pendingConsents[currentIndex].type);
            if (currentIndex < pendingConsents.length - 1) {
              setCurrentIndex(currentIndex + 1);
            }
          }}
        />
      </CardContent>
    </Card>
  );
};
```

---

## Consent Content Templates

### PHI Storage Consent

```typescript
const PHI_STORAGE_CONTENT = `
## Health Data Storage Consent

By consenting, you allow Forecura to:

1. **Store your health measurements** including vital signs, biomarkers, and health assessments
2. **Maintain a health record** for your personal use and medical consultations
3. **Secure your data** using industry-standard encryption (AES-256)

### Your Rights
- Access your data at any time
- Export your data in standard formats
- Request deletion of your data
- Revoke this consent at any time

### Data Retention
Your data will be stored until you request deletion or close your account.

### Compliance
This data handling complies with HIPAA and PDPA regulations.
`;
```

### AI Analysis Consent

```typescript
const AI_ANALYSIS_CONTENT = `
## AI Analysis Consent

By consenting, you allow Forecura to:

1. **Process your health data using AI** to provide health insights
2. **Generate biomarker estimations** from facial video analysis
3. **Provide personalized health recommendations** based on AI analysis

### Important Notes
- AI-generated results are for informational purposes only
- Results should not replace professional medical advice
- All AI processing occurs in secure, HIPAA-compliant environments

### Your Control
- You can disable AI features at any time
- Individual AI analyses can be deleted
- This consent can be revoked, stopping future AI processing
`;
```

---

## Consent Management UI

### User Consent Settings Page

```typescript
// src/pages/settings/ConsentSettings.tsx
const ConsentSettings = () => {
  const { consents, revokeConsent } = usePageConsents([]);
  
  return (
    <div className="space-y-6">
      <h2>Privacy & Consent Settings</h2>
      
      {Object.entries(CONSENT_TYPES).map(([type, info]) => (
        <Card key={type}>
          <CardHeader>
            <CardTitle>{info.title}</CardTitle>
            <CardDescription>{info.description}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <Badge variant={consents[type] ? 'success' : 'secondary'}>
                {consents[type] ? 'Granted' : 'Not Granted'}
              </Badge>
              {consents[type] && (
                <Button
                  variant="outline"
                  onClick={() => revokeConsent(type)}
                >
                  Revoke Consent
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
```

---

## Compliance Considerations

### HIPAA Requirements

- **Explicit consent** before PHI collection
- **Clear disclosure** of data usage
- **Right to revoke** at any time
- **Audit trail** of all consent actions

### PDPA Malaysia Requirements

- **Notice and choice** principle
- **Purpose limitation** disclosure
- **Data subject rights** explanation
- **Consent withdrawal** mechanism

---

## Components

| Component | Path | Purpose |
|-----------|------|---------|
| `ConsentDialog` | `src/components/consent/ConsentDialog.tsx` | Consent request modal |
| `ConsentGate` | `src/components/consent/ConsentGate.tsx` | Page-level consent barrier |
| `ConsentForm` | `src/components/consent/ConsentForm.tsx` | Consent form with checkbox |
| `ConsentBadge` | `src/components/consent/ConsentBadge.tsx` | Consent status indicator |

---

## Related Documentation

- [RBAC & Permissions](./rbac-permissions.md)
- [Security Architecture](../01-architecture/security-architecture.md)
- [Platform Overview](../00-platform-overview.md)
