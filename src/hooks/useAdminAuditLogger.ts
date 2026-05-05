import { useAuth } from "@/contexts/auth/AuthProvider";
import { supabase } from "@/integrations/supabase/client";
import { useCallback } from "react";

export interface AdminAuditEvent {
  action: string;
  resource_type: string;
  resource_id?: string;
  details?: Record<string, any>;
  severity?: 'low' | 'medium' | 'high' | 'critical';
}

export function useAdminAuditLogger() {
  const { user } = useAuth();

  const logAdminAction = useCallback(async (event: AdminAuditEvent) => {
    if (!user?.id) return;

    try {
      await supabase.from('security_audit_log').insert({
        user_id: user.id,
        action: event.action,
        resource_type: event.resource_type,
        resource_id: event.resource_id,
        details: {
          ...event.details,
          severity: event.severity || 'medium',
          timestamp: new Date().toISOString(),
          user_agent: navigator.userAgent,
          ip_address: 'client_side', // Will be enriched server-side
          admin_action: true
        }
      });

      // Also log to security monitor for real-time alerts
      if (event.severity === 'high' || event.severity === 'critical') {
        await supabase.functions.invoke('security-monitor', {
          body: {
            event_type: 'admin_action',
            severity: event.severity,
            action: event.action,
            resource_type: event.resource_type,
            user_id: user.id,
            details: event.details
          }
        });
      }
    } catch (error) {
      console.error('Failed to log admin action:', error);
      // Don't throw error to avoid disrupting admin operations
    }
  }, [user?.id]);

  // Pre-configured logging functions for common admin actions
  const logUserManagement = useCallback((action: string, targetUserId: string, details?: Record<string, any>) => {
    return logAdminAction({
      action: `user_management_${action}`,
      resource_type: 'user',
      resource_id: targetUserId,
      details,
      severity: 'high'
    });
  }, [logAdminAction]);

  const logPermissionChange = useCallback((action: string, targetUserId: string, permissions: string[], details?: Record<string, any>) => {
    return logAdminAction({
      action: `permission_${action}`,
      resource_type: 'user_permissions',
      resource_id: targetUserId,
      details: {
        ...details,
        permissions_affected: permissions
      },
      severity: 'critical'
    });
  }, [logAdminAction]);

  const logDataAccess = useCallback((action: string, resourceType: string, resourceId: string, details?: Record<string, any>) => {
    return logAdminAction({
      action: `data_access_${action}`,
      resource_type: resourceType,
      resource_id: resourceId,
      details,
      severity: 'medium'
    });
  }, [logAdminAction]);

  const logSystemConfiguration = useCallback((action: string, configType: string, details?: Record<string, any>) => {
    return logAdminAction({
      action: `system_config_${action}`,
      resource_type: 'system_configuration',
      resource_id: configType,
      details,
      severity: 'high'
    });
  }, [logAdminAction]);

  const logSecurityEvent = useCallback((action: string, details?: Record<string, any>) => {
    return logAdminAction({
      action: `security_${action}`,
      resource_type: 'security_event',
      details,
      severity: 'critical'
    });
  }, [logAdminAction]);

  return {
    logAdminAction,
    logUserManagement,
    logPermissionChange,
    logDataAccess,
    logSystemConfiguration,
    logSecurityEvent
  };
}