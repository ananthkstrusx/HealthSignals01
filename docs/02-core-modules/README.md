# Core Modules Documentation

## Overview

Core modules provide the foundational functionality for the Forecura platform, including authentication, authorization, consent management, and notifications.

---

## Documentation Index

| Module | Description |
|--------|-------------|
| [Authentication & Authorization](./authentication-authorization.md) | User login, MFA, session management |
| [RBAC & Permissions](./rbac-permissions.md) | Role-based access control |
| [Consent Management](./consent-management.md) | PHI consent, data sharing agreements |
| [Regional Settings](./regional-settings.md) | Localization, timezone, units |
| [Notifications](./notifications.md) | Email, push, in-app notifications |

---

## Quick Reference

### Key Files

| Module | Primary Files |
|--------|---------------|
| Auth | `src/contexts/AuthContext.tsx`, `src/hooks/useAuth.ts` |
| RBAC | `src/hooks/useRBAC.ts`, `src/components/rbac/` |
| Consent | `src/components/consent/`, `src/hooks/usePageConsents.ts` |
| Notifications | `src/hooks/useNotifications.ts`, `src/components/notifications/` |

### Edge Functions

| Function | Purpose |
|----------|---------|
| `secure-auth` | Enhanced authentication |
| `request-password-reset` | Password recovery |
| `send-email` | Email notifications |
| `send-push-notification` | Push notifications |
