# Regional Settings

## Overview

The Forecura platform supports regional customization including localization, timezone handling, measurement units, and cultural adaptations for healthcare delivery across different regions.

---

## Supported Regions

| Region | Timezone | Units | Language | Compliance |
|--------|----------|-------|----------|------------|
| Malaysia | Asia/Kuala_Lumpur | Metric | English, Malay | PDPA |
| Singapore | Asia/Singapore | Metric | English | PDPA |
| United States | Multiple | Imperial/Metric | English | HIPAA |
| Australia | Multiple | Metric | English | Privacy Act |

---

## Regional Configuration

### Region Settings Interface

```typescript
// src/types/regional.ts
interface RegionalSettings {
  region: string;
  timezone: string;
  locale: string;
  dateFormat: string;
  timeFormat: '12h' | '24h';
  
  // Units
  weightUnit: 'kg' | 'lb';
  heightUnit: 'cm' | 'ft';
  temperatureUnit: 'C' | 'F';
  bloodGlucoseUnit: 'mmol/L' | 'mg/dL';
  
  // Clinical
  bloodPressureFormat: 'mmHg';
  cholesterolUnit: 'mmol/L' | 'mg/dL';
  
  // Localization
  currency: string;
  numberFormat: string;
  firstDayOfWeek: 0 | 1; // 0 = Sunday, 1 = Monday
}
```

### Default Regional Settings

```typescript
// src/config/regional.ts
export const REGIONAL_DEFAULTS: Record<string, RegionalSettings> = {
  'MY': {
    region: 'MY',
    timezone: 'Asia/Kuala_Lumpur',
    locale: 'en-MY',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: '12h',
    weightUnit: 'kg',
    heightUnit: 'cm',
    temperatureUnit: 'C',
    bloodGlucoseUnit: 'mmol/L',
    cholesterolUnit: 'mmol/L',
    bloodPressureFormat: 'mmHg',
    currency: 'MYR',
    numberFormat: '#,###.##',
    firstDayOfWeek: 1
  },
  'US': {
    region: 'US',
    timezone: 'America/New_York',
    locale: 'en-US',
    dateFormat: 'MM/DD/YYYY',
    timeFormat: '12h',
    weightUnit: 'lb',
    heightUnit: 'ft',
    temperatureUnit: 'F',
    bloodGlucoseUnit: 'mg/dL',
    cholesterolUnit: 'mg/dL',
    bloodPressureFormat: 'mmHg',
    currency: 'USD',
    numberFormat: '#,###.##',
    firstDayOfWeek: 0
  }
};
```

---

## useRegionalSettings Hook

```typescript
// src/hooks/useRegionalSettings.ts
export const useRegionalSettings = () => {
  const { profile } = useAuth();
  const [settings, setSettings] = useState<RegionalSettings>(REGIONAL_DEFAULTS['MY']);
  
  useEffect(() => {
    if (profile?.regional_settings) {
      setSettings({ ...REGIONAL_DEFAULTS['MY'], ...profile.regional_settings });
    } else if (profile?.region) {
      setSettings(REGIONAL_DEFAULTS[profile.region] || REGIONAL_DEFAULTS['MY']);
    }
  }, [profile]);
  
  const updateSettings = async (newSettings: Partial<RegionalSettings>) => {
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    
    await supabase
      .from('profiles')
      .update({ regional_settings: updated })
      .eq('id', profile?.id);
  };
  
  return { settings, updateSettings };
};
```

---

## Unit Conversions

### Biomarker Unit Converters

```typescript
// src/utils/unitConversions.ts

// Blood Glucose
export const convertBloodGlucose = (
  value: number,
  from: 'mmol/L' | 'mg/dL',
  to: 'mmol/L' | 'mg/dL'
): number => {
  if (from === to) return value;
  if (from === 'mmol/L' && to === 'mg/dL') {
    return value * 18.0182;
  }
  return value / 18.0182;
};

// Cholesterol
export const convertCholesterol = (
  value: number,
  from: 'mmol/L' | 'mg/dL',
  to: 'mmol/L' | 'mg/dL'
): number => {
  if (from === to) return value;
  if (from === 'mmol/L' && to === 'mg/dL') {
    return value * 38.67;
  }
  return value / 38.67;
};

// Weight
export const convertWeight = (
  value: number,
  from: 'kg' | 'lb',
  to: 'kg' | 'lb'
): number => {
  if (from === to) return value;
  if (from === 'kg' && to === 'lb') {
    return value * 2.20462;
  }
  return value / 2.20462;
};

// Height
export const convertHeight = (
  value: number,
  from: 'cm' | 'ft',
  to: 'cm' | 'ft'
): number => {
  if (from === to) return value;
  if (from === 'cm' && to === 'ft') {
    return value / 30.48;
  }
  return value * 30.48;
};

// Temperature
export const convertTemperature = (
  value: number,
  from: 'C' | 'F',
  to: 'C' | 'F'
): number => {
  if (from === to) return value;
  if (from === 'C' && to === 'F') {
    return (value * 9/5) + 32;
  }
  return (value - 32) * 5/9;
};
```

### useBiomarkerDisplay Hook

```typescript
// src/hooks/useBiomarkerDisplay.ts
export const useBiomarkerDisplay = () => {
  const { settings } = useRegionalSettings();
  
  const formatBloodGlucose = (value: number, sourceUnit: 'mmol/L' | 'mg/dL' = 'mmol/L') => {
    const converted = convertBloodGlucose(value, sourceUnit, settings.bloodGlucoseUnit);
    return `${converted.toFixed(1)} ${settings.bloodGlucoseUnit}`;
  };
  
  const formatCholesterol = (value: number, sourceUnit: 'mmol/L' | 'mg/dL' = 'mmol/L') => {
    const converted = convertCholesterol(value, sourceUnit, settings.cholesterolUnit);
    return `${converted.toFixed(1)} ${settings.cholesterolUnit}`;
  };
  
  const formatWeight = (value: number, sourceUnit: 'kg' | 'lb' = 'kg') => {
    const converted = convertWeight(value, sourceUnit, settings.weightUnit);
    return `${converted.toFixed(1)} ${settings.weightUnit}`;
  };
  
  return {
    formatBloodGlucose,
    formatCholesterol,
    formatWeight,
    settings
  };
};
```

---

## Date/Time Formatting

### useDateTimeFormat Hook

```typescript
// src/hooks/useDateTimeFormat.ts
import { format, parseISO } from 'date-fns';
import { enUS, enGB } from 'date-fns/locale';

const LOCALE_MAP = {
  'en-US': enUS,
  'en-MY': enGB,
  'en-SG': enGB,
  'en-AU': enGB
};

export const useDateTimeFormat = () => {
  const { settings } = useRegionalSettings();
  
  const formatDate = (date: Date | string): string => {
    const d = typeof date === 'string' ? parseISO(date) : date;
    const locale = LOCALE_MAP[settings.locale] || enUS;
    
    // Convert format string
    const formatStr = settings.dateFormat
      .replace('DD', 'dd')
      .replace('MM', 'MM')
      .replace('YYYY', 'yyyy');
    
    return format(d, formatStr, { locale });
  };
  
  const formatTime = (date: Date | string): string => {
    const d = typeof date === 'string' ? parseISO(date) : date;
    const formatStr = settings.timeFormat === '12h' ? 'h:mm a' : 'HH:mm';
    return format(d, formatStr);
  };
  
  const formatDateTime = (date: Date | string): string => {
    return `${formatDate(date)} ${formatTime(date)}`;
  };
  
  const formatRelative = (date: Date | string): string => {
    const d = typeof date === 'string' ? parseISO(date) : date;
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`;
    return formatDate(d);
  };
  
  return { formatDate, formatTime, formatDateTime, formatRelative };
};
```

---

## Cultural Adaptations

### Healthcare Cultural Context

```typescript
// src/config/culturalContext.ts
export const CULTURAL_CONTEXT: Record<string, CulturalSettings> = {
  'MY': {
    // Language preferences
    primaryLanguage: 'en',
    supportedLanguages: ['en', 'ms', 'zh', 'ta'],
    
    // Cultural health considerations
    dietaryConsiderations: ['halal', 'vegetarian'],
    faithConsiderations: ['islam', 'buddhism', 'hinduism', 'christianity'],
    
    // Communication style
    formalAddress: true,
    familyInvolvement: 'high',
    
    // Health beliefs
    traditionalMedicineIntegration: true,
    
    // Display preferences
    showReligiousFasting: true,
    ramadanAdjustments: true
  }
};
```

### Circadian Rhythm Adjustments

```typescript
// src/services/vitalfusion/circadianContext.ts
export const getCircadianContext = (timezone: string) => {
  const now = new Date();
  const localTime = new Date(now.toLocaleString('en-US', { timeZone: timezone }));
  const hour = localTime.getHours();
  
  return {
    period: getTimePeriod(hour),
    isPostprandial: isLikelyPostMeal(hour),
    isFasting: isLikelyFasting(hour),
    cortsolExpected: getCortsolPattern(hour),
    adjustmentFactors: getTimeBasedAdjustments(hour)
  };
};

const getTimePeriod = (hour: number): TimePeriod => {
  if (hour >= 5 && hour < 9) return 'early_morning';
  if (hour >= 9 && hour < 12) return 'late_morning';
  if (hour >= 12 && hour < 14) return 'midday';
  if (hour >= 14 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
};
```

---

## Regional Settings UI

### Settings Page Component

```typescript
// src/pages/settings/RegionalSettings.tsx
const RegionalSettingsPage = () => {
  const { settings, updateSettings } = useRegionalSettings();
  
  return (
    <div className="space-y-6">
      <h2>Regional Settings</h2>
      
      {/* Region Selection */}
      <Card>
        <CardHeader>
          <CardTitle>Region & Timezone</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Select
            value={settings.region}
            onValueChange={(v) => updateSettings({ 
              region: v,
              ...REGIONAL_DEFAULTS[v]
            })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select region" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="MY">Malaysia</SelectItem>
              <SelectItem value="SG">Singapore</SelectItem>
              <SelectItem value="US">United States</SelectItem>
            </SelectContent>
          </Select>
          
          <Select
            value={settings.timezone}
            onValueChange={(v) => updateSettings({ timezone: v })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select timezone" />
            </SelectTrigger>
            <SelectContent>
              {TIMEZONES.map(tz => (
                <SelectItem key={tz.value} value={tz.value}>
                  {tz.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>
      
      {/* Unit Preferences */}
      <Card>
        <CardHeader>
          <CardTitle>Measurement Units</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <UnitSelector
              label="Blood Glucose"
              value={settings.bloodGlucoseUnit}
              options={['mmol/L', 'mg/dL']}
              onChange={(v) => updateSettings({ bloodGlucoseUnit: v })}
            />
            <UnitSelector
              label="Weight"
              value={settings.weightUnit}
              options={['kg', 'lb']}
              onChange={(v) => updateSettings({ weightUnit: v })}
            />
            <UnitSelector
              label="Temperature"
              value={settings.temperatureUnit}
              options={['C', 'F']}
              onChange={(v) => updateSettings({ temperatureUnit: v })}
            />
          </div>
        </CardContent>
      </Card>
      
      {/* Date/Time Format */}
      <Card>
        <CardHeader>
          <CardTitle>Date & Time Format</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <RadioGroup
            value={settings.timeFormat}
            onValueChange={(v) => updateSettings({ timeFormat: v as '12h' | '24h' })}
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="12h" id="12h" />
              <Label htmlFor="12h">12-hour (2:30 PM)</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="24h" id="24h" />
              <Label htmlFor="24h">24-hour (14:30)</Label>
            </div>
          </RadioGroup>
        </CardContent>
      </Card>
    </div>
  );
};
```

---

## Database Schema

```sql
-- Regional settings stored in profiles
ALTER TABLE profiles ADD COLUMN regional_settings JSONB DEFAULT '{}';

-- Organization-level regional defaults
ALTER TABLE organizations ADD COLUMN default_region TEXT DEFAULT 'MY';
ALTER TABLE organizations ADD COLUMN default_timezone TEXT DEFAULT 'Asia/Kuala_Lumpur';
```

---

## Components

| Component | Path | Purpose |
|-----------|------|---------|
| `RegionalSettingsPage` | `src/pages/settings/RegionalSettings.tsx` | Settings UI |
| `UnitSelector` | `src/components/regional/UnitSelector.tsx` | Unit preference selector |
| `TimezoneSelector` | `src/components/regional/TimezoneSelector.tsx` | Timezone picker |
| `LocalizedDate` | `src/components/regional/LocalizedDate.tsx` | Formatted date display |

---

## Related Documentation

- [VitalFusion AI](../03-ai-services/vitalfusion-ai.md) - Circadian adjustments
- [Platform Overview](../00-platform-overview.md)
