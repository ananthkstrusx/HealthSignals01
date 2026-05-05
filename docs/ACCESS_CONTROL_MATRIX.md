# Access Control Matrix

This document defines the comprehensive access control matrix for the Forecura Health Platform, detailing which user roles can access specific pages, features, and functionalities.

## Role Definitions

### Administrative Roles
- **super_user**: Full system access, highest privilege level (Level 7)
- **org_admin**: Organization administrator (Level 6)

### Medical Staff Roles
- **physician**: Medical doctor with full clinical access (Level 4)
- **pa_admin**: Physician assistant with administrative duties (Level 5)
- **nurse**: Clinical care provider (Level 3)
- **medical_provider**: General medical provider access (Level 3)

### Patient & Family Roles
- **patient**: Patient with basic access to their own data (Level 1)
- **senior**: Senior patient with enhanced monitoring features (Level 1)
- **family_member**: Family member with monitoring access (Level 2)
- **trial_user**: Trial period user with limited access (Level 1)

### Research Roles
- **ml_researcher**: Machine learning research access (Level 5)

---

## Access Control Matrix

### Public Routes (No Authentication Required)
| Route | Description | Access Level |
|-------|-------------|--------------|
| `/` | Landing/Login page | Public |
| `/login` | Login page | Public |
| `/forgot-password` | Password reset request | Public |
| `/reset-password` | Password reset form | Public |
| `/auth/microsoft/callback` | Microsoft OAuth callback | Public |
| `/unlock-account` | Account unlock page | Public |
| `/unauthorized` | Unauthorized access page | Public |
| `*` (404) | Not found page | Public |

---

### General Protected Routes (All Authenticated Users)
| Route | Description | Roles with Access |
|-------|-------------|-------------------|
| `/dashboard` | Main dashboard | All authenticated users |
| `/account-security` | Account security settings | All authenticated users |
| `/health-data` | Personal health data | All authenticated users |
| `/appointments` | Appointment management | All authenticated users |
| `/documents` | Document management | All authenticated users |
| `/medical-team` | Medical team view | All authenticated users |
| `/consent` | Consent management | All authenticated users |
| `/thresholds` | Threshold management | All authenticated users |
| `/admin` | Admin settings | All authenticated users (Note: May need restriction) |
| `/security-admin` | Security admin page | All authenticated users (Note: May need restriction) |
| `/security-monitoring` | Security monitoring | All authenticated users (Note: May need restriction) |
| `/provider-dashboard` | Provider/Employer dashboard | All authenticated users (Note: May need restriction) |

---

### Medical Provider & Admin Only Routes
| Route | Description | Roles with Access |
|-------|-------------|-------------------|
| `/senior-care-hub` | Senior care management hub | physician, nurse, pa_admin, medical_provider, org_admin, super_user |
| `/ai/biomarkers` | AI biomarkers analysis | physician, nurse, pa_admin, medical_provider, org_admin, super_user |
| `/ai/vitalfusion` | VitalFusion AI assessment | physician, nurse, pa_admin, medical_provider, org_admin, super_user |
| `/ai/vitalfusion/history` | VitalFusion AI history | physician, nurse, pa_admin, medical_provider, org_admin, super_user |
| `/aibvm` | AI Biomarkers validation | physician, nurse, pa_admin, medical_provider, org_admin, super_user |

---

### AI Services Routes (General Access)
| Route | Description | Roles with Access |
|-------|-------------|-------------------|
| `/ai/optical-anthropometry` | Optical anthropometry AI | All authenticated users |
| `/ai/disease-progression` | Disease progression AI | All authenticated users |
| `/ai/wellbeing-score` | AI wellbeing score | All authenticated users |
| `/ai/document-intelligence` | Document intelligence AI | All authenticated users |
| `/ai/imaging` | AI imaging analysis | All authenticated users |
| `/ai/cognitive` | Cognitive assessment AI | All authenticated users |
| `/ai/dermatology` | Dermatology AI | All authenticated users |
| `/ai/symptoms` | Symptom checker AI | All authenticated users |
| `/ai/lifestyle` | Lifestyle analysis AI | All authenticated users |
| `/ai/nudging-rewards` | Behavioral nudging system | All authenticated users |
| `/ai/neuro-psychiatry` | Neuro-psychiatry AI | All authenticated users |
| `/ai/eye-analysis` | Eye analysis AI | All authenticated users |
| `/ai/cancer-intelligence` | Cancer intelligence AI | All authenticated users |
| `/ai/asd-360` | ASD 360 assessment | All authenticated users |
| `/ai/genomics` | Genomics analysis AI | All authenticated users |
| `/ai/cardio-bio-age` | Cardiovascular bio-age AI | All authenticated users |
| `/ai/avatar` | AI avatar | All authenticated users |
| `/ai/forecura-avatar` | Forecura avatar experience | All authenticated users |

---

### AI Services Routes (Super User Only)
| Route | Description | Roles with Access |
|-------|-------------|-------------------|
| `/ai/ecg` | AI ECG analysis | super_user only |

---

### Health Vault Routes (Super User Only)
| Route | Description | Roles with Access |
|-------|-------------|-------------------|
| `/health-vault` | Health data dashboard | super_user only |
| `/health-vault/clinical` | Clinical data | super_user only |
| `/health-vault/diagnostic` | Diagnostic data | super_user only |
| `/health-vault/family-history` | Family history data | super_user only |
| `/health-vault/medication` | Medication & treatment data | super_user only |
| `/health-vault/social-history` | Social history data | super_user only |
| `/health-vault/device-data` | Device data | super_user only |
| `/health-vault/wearables-data` | Wearables data | super_user only |
| `/health-vault/ai-cardiovascular` | AI cardiovascular intelligence | super_user only |

---

### Organization Management Routes (Super User Only)
| Route | Description | Roles with Access |
|-------|-------------|-------------------|
| `/org/members` | Organization members | super_user only |
| `/org/settings` | Organization settings | super_user only |
| `/org/notifications` | Notifications manager | super_user only |
| `/org/audit-logs` | Audit logs | super_user only |
| `/org/multi-tenant` | Multi-tenant management | super_user only |
| `/org/crew-health` | AI crew health | super_user only |

---

### Settings Routes (Super User Only)
| Route | Description | Roles with Access |
|-------|-------------|-------------------|
| `/settings/profile` | Profile settings | super_user only |
| `/settings/regional` | Regional settings | super_user only |

---

### Interoperability Routes (Super User Only)
| Route | Description | Roles with Access |
|-------|-------------|-------------------|
| `/interop/integrations` | EMR integrations | super_user only |
| `/interop/sync` | EMR sync | super_user only |
| `/interop/wearables` | Wearables integration | super_user only |

---

### Service Routes (General Access)
| Route | Description | Roles with Access |
|-------|-------------|-------------------|
| `/teleconsultation` | Video teleconsultation | All authenticated users |
| `/services/telemedicine` | Telemedicine services | All authenticated users |
| `/services/forecura-teams` | Forecura Teams integration | All authenticated users |
| `/services/rpm-ccm` | RPM/CCM services | All authenticated users |
| `/senior-care-calls` | Senior care calls | All authenticated users |
| `/medical-services/reports` | Medical reports generation | All authenticated users |

---

### Access Management Routes (Super User Only)
| Route | Description | Roles with Access |
|-------|-------------|-------------------|
| `/rbac` | RBAC management | super_user only |
| `/permissions-dashboard` | Permissions dashboard | super_user only |

---

### Payment & Subscription Routes (Super User Only)
| Route | Description | Roles with Access |
|-------|-------------|-------------------|
| `/subscriptions` | Subscription management | super_user only |
| `/payment` | Payment integration | super_user only |
| `/payment-settings` | Payment settings | super_user only |

---

### ITSM Routes (Super User Only)
| Route | Description | Roles with Access |
|-------|-------------|-------------------|
| `/itsm/support` | ITSM support | super_user only |

---

## Feature-Level Access Control

### Database Operations
- **Read own data**: All authenticated users
- **Read all data**: super_user, org_admin (via RLS policies)
- **Modify own data**: All authenticated users (via RLS policies)
- **Modify all data**: super_user only (via RLS policies)

### Consent Management
- **View own consents**: All authenticated users
- **Grant/revoke consent**: Patients and family members
- **View team consents**: Medical providers (with consent)
- **Override consents**: super_user only (audit logged)

### Role Assignment
- **View roles**: super_user, org_admin
- **Assign roles (up to their level)**: Users can assign roles at or below their privilege level
- **Approve role changes**: super_user (for org_admin and above)

### Threshold Management
- **View thresholds**: All authenticated users
- **Create/modify thresholds**: Medical providers and admins
- **Delete thresholds**: Medical providers and admins

### Medical Team Access
- **View assigned patients**: Medical providers (with consent)
- **Request patient access**: Medical providers
- **Approve access requests**: Patients or super_user

---

## Security Notes

### Authentication Requirements
- All routes except public routes require valid authentication
- Session tokens are validated server-side via Supabase Auth
- Invalid sessions redirect to `/login`

### Authorization Implementation
- **SuperUserRoute**: Wrapper component for super_user only access
- **MedicalProviderRoute**: Wrapper component for medical provider + admin access
- **SecureRoute**: Flexible wrapper with `requiredRole` prop for custom role requirements
- **useSecurePermissions**: Hook for server-validated role checks

### Row Level Security (RLS)
- All database tables have RLS policies enabled
- Policies enforce user_id checks for data isolation
- Medical provider access requires explicit consent records
- Admin roles have elevated privileges via RLS policies

### Audit Logging
- All privileged actions are logged
- Role changes require approval and are audited
- Access to patient data is logged (compliance requirement)

---

## Recommended Security Improvements

### High Priority
1. **Restrict admin routes**: Routes like `/admin`, `/security-admin`, `/security-monitoring`, and `/provider-dashboard` should be restricted to super_user or org_admin only
2. **Add consent checks**: Medical provider access to patient data should validate consent at both application and database levels
3. **Implement session timeout**: Add automatic session timeout for inactive users
4. **Add MFA requirement**: Require multi-factor authentication for super_user and org_admin roles

### Medium Priority
1. **Role-based UI elements**: Hide UI elements for features users cannot access
2. **API rate limiting**: Implement rate limiting on sensitive endpoints
3. **Access request workflow**: Implement formal workflow for medical providers to request patient access
4. **Real-time access monitoring**: Dashboard showing active sessions and their access patterns

### Low Priority
1. **Granular permissions**: Break down page access into feature-level permissions
2. **Temporary access grants**: Allow time-limited access grants for specific scenarios
3. **Access analytics**: Track and analyze access patterns for security insights
4. **Role inheritance**: Implement role inheritance for simplified permission management

---

## Maintenance Guidelines

### When Adding New Routes
1. Determine appropriate access level based on data sensitivity
2. Apply appropriate route wrapper (SuperUserRoute, MedicalProviderRoute, or SecureRoute)
3. Update this matrix document
4. Update RLS policies if new database tables are involved
5. Test with multiple role types
6. Document any special access requirements

### When Modifying Roles
1. Update role hierarchy in `/src/utils/roleHierarchy.ts`
2. Update role metadata in `/src/types/roles.ts`
3. Update database enum `public.user_role` via migration
4. Update this matrix document
5. Test existing access controls
6. Notify affected users of role changes

### Quarterly Security Review
1. Review this matrix for accuracy
2. Audit actual access patterns vs documented access
3. Review RLS policies for gaps
4. Test role-based access with automated tests
5. Update security recommendations based on findings

---

**Document Version**: 1.0  
**Last Updated**: 2024  
**Maintained By**: Forecura Development Team  
**Review Frequency**: Quarterly or after major feature releases
