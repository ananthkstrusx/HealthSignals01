# Neuro Fall Risk Cues - Governance Documentation

## System Law

**id:** `neuro.fall_risk.system_law`

> Neuro fall risk cues indicate rising instability over time using governed camera observations. They do not detect falls, diagnose conditions, or trigger emergency actions without consent.

## What This System Is

✅ **Predictive fall risk screening** - Identifies patterns that may indicate elevated risk  
✅ **Camera-based observation** - Uses roof, wall, mobile, and tablet cameras  
✅ **Individual baselines** - Compares to user's own history, not population averages  
✅ **Confidence-based outputs** - Risk bands (LOW/MODERATE/HIGH) with confidence levels  
✅ **Consent-driven** - Requires consent for user-facing alerts  

## What This System Is NOT

❌ **NOT fall detection** - Does not detect or report falls  
❌ **NOT emergency response** - Does not trigger emergency actions  
❌ **NOT diagnostic** - Does not diagnose any medical condition  
❌ **NOT prognostic** - Does not predict time-to-fall or outcomes  

## Governance Rules

### 1. Camera Source Registration
- Only registered camera types are accepted
- Each event is tagged with its source
- Camera weighting is applied transparently

### 2. Baseline Requirements
- Individual baselines only (no population baselines)
- Append-only history (no modification or deletion)
- Minimum 5 observations before baseline is valid

### 3. Signal Extraction
- 7 defined neuro-motor deviation signals
- No single signal can trigger risk elevation
- All signals are weighted contributions

### 4. Temporal Accumulation
- Requires persistence over time
- Requires increasing frequency OR slowing recovery
- Single event NEVER triggers HIGH risk

### 5. Physiology Support
- Optional autonomic/respiratory signals
- NEVER primary driver of risk
- Maximum 15% confidence boost

### 6. Output Constraints
- Risk bands only: LOW, MODERATE, HIGH
- NO numeric probability percentages
- NO diagnosis language
- NO disease labels

### 7. Suppression Rules
Suppress output if:
- Camera motion is dominant (not patient motion)
- Intentional sitting is detected
- Staff assist is present
- Insufficient visibility

### 8. Messaging Rules
- No alarm language (no "emergency", "danger", "urgent")
- Consent required for user-facing messages
- Staff messages are clinical but non-diagnostic
- User messages are supportive and non-alarming

## QA Regression Tests

All releases MUST pass:

1. **single_stumble**: A single event CANNOT trigger HIGH risk
2. **persistent_gait_instability**: 10+ events with increasing trend MUST trigger MODERATE or HIGH
3. **camera_movement_only**: Camera shake MUST suppress output

## HIPAA/PDPA Compliance Notes

- All data is user-specific and consent-driven
- No PHI is transmitted in risk outputs
- Messages contain no identifiable health information
- Camera data is processed locally where possible

## Version History

- **v1.0.0** (2026-01-21): Initial implementation with full governance suite
