# Circadian Adjustment Node

## Overview

The Circadian Adjustment Node adjusts AI biomarker scores based on the user's geographical location and circadian rhythm factors. This ensures biomarker readings account for natural variations due to daylight hours, seasonal changes, and time of day.

## Architecture

```
User Profile (city, state, country, timezone)
    ↓
Geocoding Service (city → lat/lng)
    ↓
Circadian Adjustment Node
    ├─ Solar Time Calculation (sunrise, sunset)
    ├─ Daylight Hours (D_actual)
    ├─ Circadian Adjustment Factor (CAF)
    ├─ Seasonality Factor
    ├─ Urban Lighting Factor
    └─ Time of Day Analysis
    ↓
Adjusted Biomarker Scores
```

## Key Components

### 1. Geocoding Service (`geocoding.ts`)
- Converts city/state/country to latitude/longitude coordinates
- Includes database of major cities worldwide
- Validates coordinate ranges
- Calculates distances between locations

### 2. Circadian Adjustment Service (`circadianAdjustment.ts`)
- Calculates sunrise/sunset times using SunCalc library
- Computes Circadian Adjustment Factor (CAF)
- Applies sensitivity-weighted adjustments to biomarkers
- Accounts for time of day variations

### 3. Main Integration Module (`index.ts`)
- Fetches user location from profile
- Orchestrates the adjustment pipeline
- Provides audit trail logging

### 4. React Hook (`useCircadianAdjustment.ts`)
- Easy integration in React components
- Handles loading states and errors
- Provides user feedback via toasts

## Circadian Adjustment Formula

### Base CAF Calculation
```
CAF = min(D_actual / D_optimal, 1)
```
Where:
- `D_actual` = actual daylight hours (sunset - sunrise)
- `D_optimal` = 12 hours (optimal for human circadian rhythm)

### Enhanced CAF with Modifiers
```
CAF_final = CAF × seasonality_factor × urban_lighting_factor
```

### Biomarker Adjustment
```
Adjusted_Score = Original_Score × (1 - sensitivity + sensitivity × CAF_final)
```

Where `sensitivity` is biomarker-specific:
- Sleep Score: 0.8 (highly sensitive)
- Stress/Recovery: 0.7
- HRV: 0.6
- Cognitive Health: 0.5
- Cortisol: 0.9
- Melatonin: 0.95 (most sensitive)
- Body Temperature: 0.4

## Supported Biomarkers

### Primary Circadian-Sensitive Biomarkers
1. **Sleep Score** - Sleep quality and duration metrics
2. **Stress & Recovery Score** - Physiological stress indicators
3. **HRV (Heart Rate Variability)** - Cardiac autonomic function
4. **Cognitive Health Index** - Mental performance metrics

### Additional Biomarkers
5. **Cortisol** - Stress hormone (peaks morning, lowest night)
6. **Melatonin** - Sleep hormone (peaks night, lowest morning)
7. **Body Temperature** - Core temperature rhythm

## Usage

### 1. Ensure User Has Complete Location Data

Users must complete these fields in Profile Settings → Contact Tab:
- City (required, mandatory)
- State (required, mandatory)
- Country (required, mandatory)
- Timezone (required, mandatory)

### 2. Using the Hook in Components

```typescript
import { useCircadianAdjustment } from '@/hooks/useCircadianAdjustment';

function BiomarkerComponent() {
  const { adjustBiomarkers, isAdjusting, hasLocationData } = useCircadianAdjustment();

  const handleAdjustment = async () => {
    const biomarkers = {
      sleepScore: 75,
      stressRecoveryScore: 68,
      hrv: 55,
      cognitiveHealthIndex: 82,
    };

    const result = await adjustBiomarkers(biomarkers);
    
    if (result) {
      console.log('Adjusted biomarkers:', result.adjustedBiomarkers);
      console.log('Circadian metadata:', result.metadata);
    }
  };

  return (
    <button onClick={handleAdjustment} disabled={isAdjusting}>
      Apply Circadian Adjustment
    </button>
  );
}
```

### 3. Direct Service Usage

```typescript
import { adjustBiomarkersForCircadianRhythm } from '@/services/vitalfusion/circadian';

const result = await adjustBiomarkersForCircadianRhythm(
  userId,
  {
    sleepScore: 75,
    stressRecoveryScore: 68,
    hrv: 55,
  },
  new Date() // optional timestamp
);
```

## Output Structure

```typescript
{
  adjustedBiomarkers: {
    sleepScore: 71.2,
    stressRecoveryScore: 65.8,
    hrv: 53.1,
    cognitiveHealthIndex: 80.5
  },
  metadata: {
    circadianAdjustmentFactor: 0.89,
    daylightHours: 10.7,
    sunrise: Date,
    sunset: Date,
    solarNoon: Date,
    timeOfDay: 'afternoon',
    seasonalityFactor: 0.92,
    urbanLightingFactor: 0.95
  }
}
```

## Constraints & Privacy

### Data Privacy
- No raw video or images are stored
- Only aggregated location (city-level) is used
- All calculations are performed client-side
- Coordinates are derived, not stored

### Value Constraints
- All scores maintained within valid ranges (0-100)
- Latitude: -90° to 90°
- Longitude: -180° to 180°
- CAF: 0 to 1

### Error Handling
- Graceful degradation if location data incomplete
- Returns null if adjustment cannot be performed
- User-friendly toast notifications
- Detailed console logging for debugging

## Seasonality & Urban Factors

### Seasonality Factor (0.8 - 1.0)
- Accounts for seasonal variations in circadian rhythm
- Peaks during summer solstice
- Adjusts based on hemisphere (North/South)
- Maximum 20% impact on CAF

### Urban Lighting Factor (0.85 - 1.0)
- Accounts for artificial light pollution
- Urban areas: 0.85-0.95 (more disruption)
- Rural areas: 0.95-1.0 (minimal disruption)
- Currently simplified; can be enhanced with urban density data

## Future Enhancements

1. **Enhanced Geocoding**
   - Integration with external geocoding API
   - More comprehensive city database
   - Support for manual coordinate entry

2. **Urban Classification**
   - Integration with population density databases
   - User-specified urban/rural setting
   - Light pollution maps

3. **Personalization**
   - Individual chronotype detection (morning/evening person)
   - Historical pattern learning
   - Shift work adjustments

4. **Additional Factors**
   - Altitude adjustments
   - Weather patterns
   - Sleep debt accumulation

## Testing

To test circadian adjustments:

1. Complete your profile location data
2. Use the AI Biomarkers service to generate readings
3. Apply circadian adjustment
4. Compare adjusted vs. raw scores
5. Verify metadata shows correct solar times and CAF

## Troubleshooting

**Issue**: "Location Data Required" error
**Solution**: Complete City, State, Country, and Timezone in Profile Settings

**Issue**: Adjustment returns null
**Solution**: Check console for specific error; verify location data is valid

**Issue**: Unexpected adjustment values
**Solution**: Review metadata to understand CAF components; check time of day

## References

- SunCalc library: https://github.com/mourner/suncalc
- Circadian rhythm research: National Sleep Foundation
- Human chronobiology standards: International Society for Chronobiology
