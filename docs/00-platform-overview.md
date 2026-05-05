# Forecura Healthcare AI Platform

## Platform Overview

**Forecura** is an enterprise-grade, HIPAA and PDPA-compliant healthcare AI platform that combines advanced biosignal processing, multi-modal AI diagnostics, and comprehensive patient management into a unified digital health ecosystem.

---

## Executive Summary

| Attribute | Details |
|-----------|---------|
| **Platform Name** | Forecura Healthcare AI Platform |
| **Version** | 2.0 |
| **Technology Stack** | React 18, TypeScript, Vite, Tailwind CSS, Supabase |
| **Backend** | Supabase PostgreSQL + 130+ Deno Edge Functions |
| **Mobile** | Capacitor (iOS/Android native apps) |
| **Database Tables** | 609 tables with full RLS |
| **Compliance** | HIPAA, PDPA (Malaysia), GDPR-ready |
| **Multi-Tenancy** | Organization-based isolation with RBAC |

---

## Core Capabilities

### 1. VitalFusion AI Engine
Non-invasive biomarker estimation using remote photoplethysmography (rPPG) from facial video:
- **Vital Signs**: Heart rate, HRV, blood pressure, SpO2, respiratory rate
- **Biomarkers**: Blood glucose, HbA1c, lipid panel, electrolytes, hemoglobin
- **Advanced Processing**: ABSE (Adaptive Biomarker Stabilization), VFSE (Signal Enhancement)
- **Circadian Integration**: Time-of-day contextual adjustments

### 2. TwinSphere Digital Twin
Personal health digital twin with longitudinal tracking:
- Confidence Maturity Model (CMM) for prediction reliability
- Health trajectory forecasting
- Intervention simulation
- Multi-modal data fusion

### 3. Multi-Modal AI Diagnostics
- **ECG Analysis**: 12-lead interpretation, arrhythmia detection
- **Dermatology AI**: Skin lesion classification, SkinGPT integration
- **Neuropsychiatry**: Mood analysis, cognitive assessment, suicide risk screening
- **Cancer Intelligence**: Imaging analysis, risk stratification
- **Eye Analysis**: Retinal imaging, vision assessment
- **Genomics**: SNP analysis, polygenic risk scores

### 4. Clinical Workflow Modules
- Health Vault with comprehensive medical records
- Wound management with healing trajectory tracking
- Senior Care Hub with caregiver coordination
- Respiratory dynamics monitoring
- RPM/CCM service delivery

### 5. Provider Tools
- Real-time patient monitoring dashboards
- Teleconsultation with Microsoft Teams integration
- Report generation with AI-powered insights
- Appointment scheduling and management

---

## Technology Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                              │
├─────────────────────────────────────────────────────────────────┤
│  React 18 SPA    │   iOS Native    │   Android Native           │
│  (Vite + TS)     │   (Capacitor)   │   (Capacitor)              │
└────────┬─────────┴────────┬────────┴────────┬───────────────────┘
         │                  │                  │
         ▼                  ▼                  ▼
┌─────────────────────────────────────────────────────────────────┐
│                      SUPABASE LAYER                              │
├─────────────────────────────────────────────────────────────────┤
│  Auth Service   │  PostgREST API  │  Realtime  │  Storage       │
│  (GoTrue)       │  (REST/GraphQL) │  (WebSocket)│  (S3-compat)  │
└────────┬────────┴────────┬────────┴─────┬──────┴────────────────┘
         │                  │              │
         ▼                  ▼              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    EDGE FUNCTIONS (130+)                         │
├─────────────────────────────────────────────────────────────────┤
│  AI Processing   │  Integrations   │  Security  │  Notifications│
│  - VitalFusion   │  - Teams        │  - Auth    │  - Email      │
│  - ECG Analysis  │  - Wearables    │  - MFA     │  - Push       │
│  - Dermatology   │  - EMR/HL7      │  - Audit   │  - SMS        │
└────────┬─────────┴────────┬────────┴─────┬──────┴───────────────┘
         │                  │              │
         ▼                  ▼              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    POSTGRESQL DATABASE                           │
├─────────────────────────────────────────────────────────────────┤
│  609 Tables with Row-Level Security (RLS)                        │
│  - User & Organization Management                                │
│  - Clinical Data (PHI)                                           │
│  - AI Analysis Results                                           │
│  - Audit Logs & Compliance                                       │
└─────────────────────────────────────────────────────────────────┘
```

---

## Module Categories

### Core Modules (02-core-modules/)
- Authentication & Authorization
- Role-Based Access Control (RBAC)
- Consent Management
- Regional Settings
- Notifications

### AI Services (03-ai-services/)
- VitalFusion AI
- TwinSphere Digital Twin
- ECG Analysis
- Dermatology AI
- Neuropsychiatry AI
- Cognitive Assessment
- Symptoms Analysis
- Disease Progression
- Cancer Intelligence
- ASD 360
- Eye Analysis
- Genomics
- Cardio Bio Age
- Wellbeing Score
- Lifestyle Analysis

### Clinical Modules (04-clinical-modules/)
- Health Vault
- Wound Management
- Senior Care Hub
- Respiratory Dynamics
- Optical Anthropometry (ZROAP)
- RPM/CCM Services

### Provider Modules (05-provider-modules/)
- Provider Dashboard
- Patient Monitoring
- Medical Team
- Appointments
- Reports Generation
- Teleconsultation

### Integrations (06-integrations/)
- Wearables (Apple Health, Google Health, Oura)
- EMR/HL7 Integration
- Microsoft Teams
- Payment Processing
- Document Intelligence

### Admin Modules (07-admin-modules/)
- Tenant Deployment
- QA Twin Testing
- ITSM Support
- Security Monitoring
- Threshold Management

### Mobile Native (08-mobile-native/)
- iOS Integration
- Android Integration
- Biometric Authentication

---

## Compliance & Security

### Regulatory Compliance
- **HIPAA**: Full compliance with US healthcare privacy regulations
- **PDPA Malaysia**: Personal Data Protection Act compliance
- **GDPR-Ready**: Data protection framework aligned with EU requirements

### Security Features
- Multi-factor authentication (MFA)
- Biometric login (Face ID, Touch ID, Fingerprint)
- Device trust and fingerprinting
- Row-Level Security (RLS) on all tables
- End-to-end encryption for PHI
- Comprehensive audit logging
- Session management with secure token storage

### Data Protection
- AES-256 encryption at rest
- TLS 1.3 in transit
- PHI de-identification capabilities
- Data retention policies
- Right to erasure (GDPR Article 17)

---

## Getting Started

### Prerequisites
- Node.js 18+
- npm or bun
- Supabase project with configured database
- (Optional) Xcode for iOS development
- (Optional) Android Studio for Android development

### Installation
```bash
# Clone repository
git clone <repository-url>
cd forecura

# Install dependencies
npm install

# Start development server
npm run dev
```

### Mobile Development
```bash
# Sync Capacitor
npx cap sync

# Open iOS project
npx cap open ios

# Open Android project
npx cap open android
```

---

## Documentation Index

| Section | Description |
|---------|-------------|
| [Architecture](./01-architecture/) | System design, database schema, security model |
| [Core Modules](./02-core-modules/) | Auth, RBAC, consent, notifications |
| [AI Services](./03-ai-services/) | VitalFusion, TwinSphere, diagnostic AI |
| [Clinical Modules](./04-clinical-modules/) | Health vault, wound care, senior care |
| [Provider Modules](./05-provider-modules/) | Dashboards, monitoring, teleconsultation |
| [Integrations](./06-integrations/) | Wearables, EMR, Teams, payments |
| [Admin Modules](./07-admin-modules/) | Tenant management, QA, security |
| [Mobile Native](./08-mobile-native/) | iOS, Android, biometric auth |
| [Edge Functions](./09-edge-functions/) | Function catalog and API reference |
| [API Reference](./10-api-reference/) | Hooks, services, database queries |

---

## Support & Contact

- **Technical Documentation**: This documentation set
- **Security Issues**: See [Security Documentation](./docs/security/)
- **API Reference**: See [API Reference](./10-api-reference/)

---

*Last Updated: December 2024*
*Version: 2.0*
