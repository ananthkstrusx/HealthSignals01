import React from 'react';
import { supabase } from '@/integrations/supabase/client';
import { logSecureError } from './secureLogging';

export interface AuditLogEntry {
  action: string;
  resource_type: string;
  resource_id?: string;
  details?: Record<string, any>;
  user_id?: string;
  ip_address?: string;
  user_agent?: string;
}

/**
 * SECURITY FIX: Comprehensive audit logging for all sensitive operations
 */
export class AuditLogger {
  
  /**
   * Log sensitive data access for HIPAA compliance
   */
  static async logDataAccess(params: {
    patient_id: string;
    data_type: string;
    operation: 'read' | 'write' | 'delete';
    details?: Record<string, any>;
  }) {
    try {
      await supabase.rpc('log_security_event', {
        p_action: 'sensitive_data_access',
        p_resource_type: params.data_type,
        p_resource_id: params.patient_id,
        p_details: {
          operation: params.operation,
          timestamp: new Date().toISOString(),
          ...params.details
        }
      });
    } catch (error) {
      logSecureError('Failed to log data access', { operation: 'audit_log_data_access' });
    }
  }

  /**
   * Log permission changes for security monitoring
   */
  static async logPermissionChange(params: {
    target_user_id: string;
    old_roles?: string[];
    new_roles?: string[];
    changed_by?: string;
    reason?: string;
  }) {
    try {
      await supabase.rpc('log_security_event', {
        p_action: 'permission_change',
        p_resource_type: 'user_roles',
        p_resource_id: params.target_user_id,
        p_details: {
          old_roles: params.old_roles,
          new_roles: params.new_roles,
          changed_by: params.changed_by,
          reason: params.reason,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      logSecureError('Failed to log permission change', { operation: 'audit_log_permission_change' });
    }
  }

  /**
   * Log authentication events
   */
  static async logAuthEvent(params: {
    event_type: 'login' | 'logout' | 'failed_login' | 'password_reset';
    user_id?: string;
    email?: string;
    details?: Record<string, any>;
  }) {
    try {
      await supabase.rpc('log_security_event', {
        p_action: `auth_${params.event_type}`,
        p_resource_type: 'authentication',
        p_resource_id: params.user_id || params.email,
        p_details: {
          event_type: params.event_type,
          timestamp: new Date().toISOString(),
          ...params.details
        }
      });
    } catch (error) {
      logSecureError('Failed to log auth event', { operation: 'audit_log_auth_event' });
    }
  }

  /**
   * Log security violations and suspicious activity
   */
  static async logSecurityViolation(params: {
    violation_type: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    description: string;
    user_id?: string;
    details?: Record<string, any>;
  }) {
    try {
      await supabase.rpc('log_security_event', {
        p_action: 'security_violation',
        p_resource_type: 'security',
        p_resource_id: params.user_id,
        p_details: {
          violation_type: params.violation_type,
          severity: params.severity,
          description: params.description,
          timestamp: new Date().toISOString(),
          ...params.details
        }
      });

      // For critical violations, also log to console immediately
      if (params.severity === 'critical') {
        console.error('🚨 CRITICAL SECURITY VIOLATION:', params);
      }
    } catch (error) {
      logSecureError('Failed to log security violation', { operation: 'audit_log_security_violation' });
      // For critical errors, ensure we at least log to console
      if (params.severity === 'critical') {
        console.error('🚨 CRITICAL SECURITY VIOLATION (logging failed):', params);
      }
    }
  }

  /**
   * Log organization-level access for multi-tenant security
   */
  static async logOrganizationAccess(params: {
    organization_id: string;
    access_type: 'view' | 'edit' | 'admin';
    resource_accessed?: string;
    details?: Record<string, any>;
  }) {
    try {
      await supabase.rpc('log_security_event', {
        p_action: 'organization_access',
        p_resource_type: 'organization',
        p_resource_id: params.organization_id,
        p_details: {
          access_type: params.access_type,
          resource_accessed: params.resource_accessed,
          timestamp: new Date().toISOString(),
          ...params.details
        }
      });
    } catch (error) {
      logSecureError('Failed to log organization access', { operation: 'audit_log_organization_access' });
    }
  }

  /**
   * Log medical team access to patient data
   */
  static async logMedicalTeamAccess(params: {
    patient_id: string;
    medical_team_member_id: string;
    access_type: string;
    consent_id?: string;
    details?: Record<string, any>;
  }) {
    try {
      await supabase.rpc('log_security_event', {
        p_action: 'medical_team_access',
        p_resource_type: 'patient_data',
        p_resource_id: params.patient_id,
        p_details: {
          medical_team_member_id: params.medical_team_member_id,
          access_type: params.access_type,
          consent_id: params.consent_id,
          timestamp: new Date().toISOString(),
          ...params.details
        }
      });
    } catch (error) {
      logSecureError('Failed to log medical team access', { operation: 'audit_log_medical_team_access' });
    }
  }
}

/**
 * Higher-order component to automatically log component access
 */
export function withAuditLogging<T extends object>(
  WrappedComponent: React.ComponentType<T>,
  componentName: string,
  requiredRoles?: string[]
) {
  return function AuditedComponent(props: T) {
    React.useEffect(() => {
      AuditLogger.logDataAccess({
        patient_id: 'component_access',
        data_type: 'ui_component',
        operation: 'read',
        details: {
          component_name: componentName,
          required_roles: requiredRoles,
          timestamp: new Date().toISOString()
        }
      });
    }, []);

    return React.createElement(WrappedComponent, props);
  };
}