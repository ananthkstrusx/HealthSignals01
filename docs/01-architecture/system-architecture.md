# System Architecture

## Overview

The Forecura platform follows a modern JAMstack architecture with a React-based frontend, Supabase backend-as-a-service, and Deno-based edge functions for AI/ML processing.

---

## High-Level Architecture

```
┌────────────────────────────────────────────────────────────────────────┐
│                           CLIENT APPLICATIONS                           │
├────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│   ┌─────────────┐    ┌─────────────┐    ┌─────────────┐                │
│   │   Web SPA   │    │  iOS App    │    │ Android App │                │
│   │  (React)    │    │ (Capacitor) │    │ (Capacitor) │                │
│   └──────┬──────┘    └──────┬──────┘    └──────┬──────┘                │
│          │                  │                  │                        │
│          └──────────────────┼──────────────────┘                        │
│                             │                                           │
└─────────────────────────────┼───────────────────────────────────────────┘
                              │
                              ▼
┌────────────────────────────────────────────────────────────────────────┐
│                         SUPABASE PLATFORM                               │
├────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│   ┌─────────────┐    ┌─────────────┐    ┌─────────────┐                │
│   │   GoTrue    │    │  PostgREST  │    │  Realtime   │                │
│   │   (Auth)    │    │   (API)     │    │ (WebSocket) │                │
│   └──────┬──────┘    └──────┬──────┘    └──────┬──────┘                │
│          │                  │                  │                        │
│   ┌─────────────┐    ┌─────────────┐    ┌─────────────┐                │
│   │   Storage   │    │Edge Functions│   │   Vectors   │                │
│   │ (S3-compat) │    │   (Deno)    │    │  (pgvector) │                │
│   └──────┬──────┘    └──────┬──────┘    └──────┬──────┘                │
│          │                  │                  │                        │
│          └──────────────────┼──────────────────┘                        │
│                             │                                           │
│                             ▼                                           │
│   ┌─────────────────────────────────────────────────────────┐          │
│   │                    PostgreSQL 15                         │          │
│   │              (609 Tables with RLS)                       │          │
│   └─────────────────────────────────────────────────────────┘          │
│                                                                         │
└────────────────────────────────────────────────────────────────────────┘
```

---

## Frontend Architecture

### Technology Stack
- **React 18**: Component-based UI with hooks
- **TypeScript**: Type-safe development
- **Vite**: Fast HMR and optimized builds
- **Tailwind CSS**: Utility-first styling
- **shadcn/ui**: Accessible component library

### Key Libraries
| Library | Purpose |
|---------|---------|
| `react-router-dom` | Client-side routing |
| `@tanstack/react-query` | Server state management |
| `zustand` | Client state management |
| `framer-motion` | Animations |
| `recharts` | Data visualization |
| `react-hook-form` | Form handling |
| `zod` | Schema validation |

### Project Structure
```
src/
├── components/           # UI components by feature
│   ├── auth/            # Authentication components
│   ├── vitalfusion/     # VitalFusion AI components
│   ├── biomarkers/      # Biomarker display components
│   ├── ai-ecg/          # ECG analysis components
│   ├── ai-dermatology/  # Dermatology AI components
│   ├── twinsphere/      # Digital twin components
│   ├── senior-care/     # Senior care hub components
│   └── ...              # Other feature components
├── contexts/            # React contexts
├── hooks/               # Custom React hooks (150+)
├── pages/               # Route page components
├── services/            # API and business logic services
├── integrations/        # Third-party integrations
│   └── supabase/        # Supabase client and types
├── utils/               # Utility functions
├── types/               # TypeScript type definitions
└── assets/              # Static assets
```

---

## Backend Architecture

### Supabase Services

#### 1. Authentication (GoTrue)
- Email/password authentication
- Microsoft SSO integration
- Multi-factor authentication (MFA)
- Session management
- Password policies

#### 2. Database (PostgreSQL)
- 609 tables organized by module
- Row-Level Security (RLS) on all tables
- Database functions and triggers
- Real-time subscriptions

#### 3. Edge Functions (Deno)
- 130+ serverless functions
- AI/ML processing
- External API integrations
- Scheduled tasks

#### 4. Storage
- Medical images
- Document uploads
- ECG/scan data
- Secure file access with RLS

### Edge Function Categories

| Category | Functions | Purpose |
|----------|-----------|---------|
| AI Processing | `vitalfusion-*`, `ecg-*`, `dermatology-*` | ML model inference |
| Security | `secure-auth`, `security-*` | Authentication, monitoring |
| Notifications | `send-*-email`, `send-push-*` | Multi-channel messaging |
| Integrations | `teams-*`, `wearable-*`, `jira-*` | External services |
| Reports | `langgraph-*`, `generate-*` | Document generation |

---

## Data Flow Architecture

### VitalFusion Processing Pipeline

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Camera    │───▶│   rPPG     │───▶│    VFSE    │───▶│    ABSE    │
│   Input     │    │  Extraction │    │  (Signal   │    │ (Biomarker │
│             │    │             │    │ Enhancement)│    │Stabilization)│
└─────────────┘    └─────────────┘    └─────────────┘    └──────┬──────┘
                                                                 │
                                                                 ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  Database   │◀───│  Storage    │◀───│  Composite  │◀───│  Biomarker  │
│   Insert    │    │   Service   │    │   Indices   │    │  Estimation │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
```

### Authentication Flow

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Login     │───▶│   GoTrue    │───▶│    MFA      │───▶│   Session   │
│   Request   │    │   Verify    │    │   Check     │    │   Create    │
└─────────────┘    └─────────────┘    └─────────────┘    └──────┬──────┘
                                                                 │
                                                                 ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Client    │◀───│   RBAC      │◀───│   Profile   │◀───│   Device    │
│   Ready     │    │   Setup     │    │   Load      │    │   Trust     │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
```

---

## State Management

### Server State (TanStack Query)
- Automatic caching and revalidation
- Optimistic updates
- Infinite scroll pagination
- Real-time subscriptions integration

### Client State (Zustand)
- UI state (modals, sidebars)
- Form state
- Temporary scan data
- User preferences

### Persistent State
- Supabase for server data
- Capacitor Preferences for native storage
- LocalStorage for web preferences

---

## Real-Time Features

### WebSocket Subscriptions
- Live patient monitoring
- Alert notifications
- Collaborative features
- Status updates

### Implementation
```typescript
// Real-time subscription example
const subscription = supabase
  .channel('patient-vitals')
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'vital_readings',
    filter: `patient_id=eq.${patientId}`
  }, handleVitalUpdate)
  .subscribe();
```

---

## Caching Strategy

### Query Caching
- 5-minute stale time for most queries
- Infinite stale time for static data
- Automatic background refetch
- Cache invalidation on mutations

### Image Caching
- Service worker caching for web
- Native image caching for mobile
- CDN caching for static assets

---

## Error Handling

### Global Error Boundary
- React Error Boundary for UI crashes
- Toast notifications for API errors
- Secure logging (PHI-safe)
- Automatic retry for transient failures

### Error Categories
| Type | Handling |
|------|----------|
| Network | Retry with exponential backoff |
| Auth | Redirect to login |
| Validation | Form field errors |
| Server | Toast notification |
| Critical | Error boundary with recovery |

---

## Performance Optimizations

### Code Splitting
- Route-based lazy loading
- Component-level code splitting
- Dynamic imports for heavy libraries

### Bundle Optimization
- Tree shaking
- Minification
- Compression (gzip/brotli)
- Asset optimization

### Rendering Optimization
- React.memo for expensive components
- useMemo/useCallback for computations
- Virtual scrolling for large lists
- Image lazy loading

---

## Mobile Architecture (Capacitor)

### Native Capabilities
| Capability | Plugin |
|------------|--------|
| Camera | @capacitor/camera |
| Biometrics | @aparajita/capacitor-biometric-auth |
| Storage | @capacitor/preferences |
| Push | @capacitor/push-notifications |
| Network | @capacitor/network |
| Haptics | @capacitor/haptics |

### Platform Detection
```typescript
import { Capacitor } from '@capacitor/core';

const isNative = Capacitor.isNativePlatform();
const platform = Capacitor.getPlatform(); // 'ios' | 'android' | 'web'
```

---

## Monitoring & Observability

### Logging
- Structured JSON logging
- PHI-safe log sanitization
- Log levels (debug, info, warn, error)
- Edge function logging to Supabase

### Metrics
- Database query performance
- Edge function execution time
- Client-side performance metrics
- Error rates and types

### Alerts
- Security incident alerts
- Performance degradation
- Error spike detection
- Compliance violations

---

## Related Documentation

- [Database Schema](./database-schema.md)
- [Security Architecture](./security-architecture.md)
- [Deployment Architecture](./deployment-architecture.md)
