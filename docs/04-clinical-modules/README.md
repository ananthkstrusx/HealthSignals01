# Clinical Modules Documentation

## Overview

Clinical modules provide healthcare delivery functionality for patient care, medical records management, wound tracking, and specialized care programs.

---

## Documentation Index

| Module | Description |
|--------|-------------|
| [Health Vault](./health-vault.md) | Comprehensive medical records |
| [Wound Management](./wound-management.md) | Wound tracking and healing |
| [Senior Care Hub](./senior-care-hub.md) | Elderly care coordination |
| [Respiratory Dynamics](./respiratory-dynamics.md) | Breathing analysis |
| [Optical Anthropometry](./optical-anthropometry.md) | Body measurements |
| [RPM/CCM Services](./rpm-ccm-services.md) | Remote patient monitoring |

---

## Clinical Data Model

```
┌─────────────────────────────────────────────────────────────────────┐
│                         PATIENT RECORD                               │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                  │
│  │  Demographics│  │   Vitals    │  │ Medications │                  │
│  │             │  │             │  │             │                  │
│  └─────────────┘  └─────────────┘  └─────────────┘                  │
│                                                                      │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                  │
│  │ Diagnostics │  │   Family    │  │  Lifestyle  │                  │
│  │             │  │   History   │  │             │                  │
│  └─────────────┘  └─────────────┘  └─────────────┘                  │
│                                                                      │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                  │
│  │  Wearables  │  │    AI       │  │   Social    │                  │
│  │    Data     │  │  Analyses   │  │   History   │                  │
│  └─────────────┘  └─────────────┘  └─────────────┘                  │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Key Tables

| Table | Purpose |
|-------|---------|
| `health_vault_entries` | General health records |
| `vital_readings` | Vital sign measurements |
| `medications` | Medication tracking |
| `wound_management_sessions` | Wound care records |
| `family_medical_history` | Family history |
