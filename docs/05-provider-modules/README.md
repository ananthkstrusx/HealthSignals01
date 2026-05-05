# Provider Modules Documentation

## Overview

Provider modules enable healthcare professionals to manage patients, monitor health data, conduct teleconsultations, and generate clinical reports.

---

## Documentation Index

| Module | Description |
|--------|-------------|
| [Provider Dashboard](./provider-dashboard.md) | Main provider interface |
| [Patient Monitoring](./patient-monitoring.md) | Real-time patient monitoring |
| [Medical Team](./medical-team.md) | Care team management |
| [Appointments](./appointments.md) | Scheduling system |
| [Reports Generation](./reports-generation.md) | Clinical reports |
| [Teleconsultation](./teleconsultation.md) | Video consultations |

---

## Provider Roles

| Role | Access Level | Key Features |
|------|--------------|--------------|
| Physician | Full clinical | Diagnose, prescribe, authorize reports |
| Nurse | Clinical read/write | Monitor, document, care coordination |
| PA Admin | Practice management | User management, settings, billing |

---

## Quick Reference

### Key Routes

| Route | Purpose |
|-------|---------|
| `/provider-employer-dashboard` | Main dashboard |
| `/monitoring/*` | Patient monitoring |
| `/medical-team` | Team management |
| `/appointments` | Scheduling |
| `/reports` | Report generation |
| `/video-teleconsultation` | Video calls |

### Edge Functions

| Function | Purpose |
|----------|---------|
| `langgraph-report-generator` | AI-powered reports |
| `teams-create-meeting` | Teams integration |
| `send-appointment-reminder` | Reminders |
