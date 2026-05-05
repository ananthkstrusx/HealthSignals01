# Architecture Documentation

## Overview

This section documents the technical architecture of the Forecura Healthcare AI Platform, including system design, database schema, security model, and deployment architecture.

---

## Documentation Index

| Document | Description |
|----------|-------------|
| [System Architecture](./system-architecture.md) | High-level system design and component interactions |
| [Database Schema](./database-schema.md) | PostgreSQL schema with 609 tables, relationships, and RLS |
| [Security Architecture](./security-architecture.md) | Authentication, authorization, encryption, and compliance |
| [Deployment Architecture](./deployment-architecture.md) | Infrastructure, CI/CD, and scaling strategies |

---

## Quick Reference

### Technology Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| Frontend | React 18 + TypeScript | Single-page application |
| Styling | Tailwind CSS + shadcn/ui | UI components and theming |
| Build | Vite | Fast development and bundling |
| State | Zustand + TanStack Query | Client-side state management |
| Backend | Supabase | Database, auth, storage, edge functions |
| Database | PostgreSQL 15 | Relational data storage with RLS |
| Edge Functions | Deno | Serverless AI/ML processing |
| Mobile | Capacitor | iOS and Android native apps |

### Key Design Principles

1. **Security First**: RLS on all tables, MFA enforcement, PHI encryption
2. **Multi-Tenancy**: Organization-based data isolation
3. **Compliance**: HIPAA, PDPA, GDPR-aligned architecture
4. **Scalability**: Serverless edge functions, database pooling
5. **Modularity**: Feature-based code organization

---

## Architecture Diagrams

See individual documents for detailed diagrams:
- System component diagram in [System Architecture](./system-architecture.md)
- Entity relationship diagrams in [Database Schema](./database-schema.md)
- Security flow diagrams in [Security Architecture](./security-architecture.md)
