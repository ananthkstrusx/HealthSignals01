# AI Services Documentation

## Overview

The Forecura platform provides a comprehensive suite of AI-powered healthcare services for diagnostics, monitoring, and personalized health insights. All AI services are designed with clinical accuracy, explainability, and regulatory compliance in mind.

---

## Documentation Index

| Module | Description |
|--------|-------------|
| [VitalFusion AI](./vitalfusion-ai.md) | Non-invasive biomarker estimation from facial video |
| [TwinSphere Digital Twin](./twinsphere-digital-twin.md) | Personal health digital twin |
| [ECG Analysis](./ecg-analysis.md) | AI-powered ECG interpretation |
| [Dermatology AI](./dermatology-ai.md) | Skin condition analysis |
| [Neuropsychiatry AI](./neuropsychiatry-ai.md) | Mental health assessment |
| [Cognitive Assessment](./cognitive-assessment.md) | Cognitive function testing |
| [Symptoms Analysis](./symptoms-analysis.md) | AI symptom checker |
| [Disease Progression](./disease-progression.md) | Predictive disease modeling |
| [Cancer Intelligence](./cancer-intelligence.md) | Cancer risk assessment |
| [ASD 360](./asd-360.md) | Autism spectrum assessment |
| [Eye Analysis](./eye-analysis.md) | Retinal and vision analysis |
| [Genomics](./genomics.md) | Genetic risk analysis |
| [Cardio Bio Age](./cardio-bio-age.md) | Cardiac and biological age |
| [Wellbeing Score](./wellbeing-score.md) | Holistic wellbeing index |
| [Lifestyle Analysis](./lifestyle-analysis.md) | Lifestyle factor assessment |

---

## AI Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                         AI SERVICES LAYER                            │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                  │
│  │ VitalFusion │  │ TwinSphere  │  │  Agentic    │                  │
│  │   Engine    │  │   Engine    │  │Orchestrator │                  │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘                  │
│         │                │                │                          │
│         └────────────────┼────────────────┘                          │
│                          │                                           │
│  ┌───────────────────────▼───────────────────────┐                  │
│  │              EDGE FUNCTIONS (130+)             │                  │
│  │  - Signal Processing    - ML Inference         │                  │
│  │  - Feature Extraction   - Risk Scoring         │                  │
│  │  - Data Fusion          - Report Generation    │                  │
│  └───────────────────────────────────────────────┘                  │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────────┐
│                       DATA STORAGE LAYER                             │
├─────────────────────────────────────────────────────────────────────┤
│  vitalfusion_results │ ai_*_analyses │ agentic_*_workflows          │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Common AI Patterns

### Confidence Scoring
All AI outputs include confidence scores (0-1) indicating prediction reliability.

### Explainability
Feature importance and contributing factors are provided for clinical interpretability.

### Audit Trail
All AI analyses are logged with timestamps, model versions, and input data hashes.

### Consent Integration
AI features require explicit user consent before processing.

---

## Edge Function Categories

| Category | Functions | Purpose |
|----------|-----------|---------|
| VitalFusion | `vitalfusion-*`, `vfse-*`, `abse-*` | Biomarker processing |
| Diagnostics | `ecg-*`, `dermatology-*`, `symptoms-*` | Clinical analysis |
| Digital Twin | `twinsphere-*` | Health modeling |
| Agentic | `agentic-*` | Multi-agent orchestration |
| ML Training | `pytorch-*`, `generate-synthetic-*` | Model training |
