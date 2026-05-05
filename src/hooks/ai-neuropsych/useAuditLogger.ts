import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/auth/AuthProvider';

type ActionType = 'create' | 'update' | 'delete' | 'approve' | 'view' | 'export';

export const useAuditLogger = () => {
  const { user } = useAuth();

  const logAction = async (
    action: string,
    actionType: ActionType,
    assessmentId?: string,
    details?: any
  ) => {
    if (!user?.id) return;

    try {
      await supabase.from('neuropsych_audit_logs').insert({
        user_id: user.id,
        assessment_id: assessmentId,
        action,
        action_type: actionType,
        details: details || {},
        ip_address: null, // Client-side doesn't have access to IP
        user_agent: navigator.userAgent
      });
    } catch (error) {
      console.error('Error logging audit action:', error);
    }
  };

  const logView = (assessmentId: string) => 
    logAction('Assessment viewed', 'view', assessmentId);

  const logExport = (assessmentId: string, format: string) => 
    logAction('Assessment exported', 'export', assessmentId, { format });

  const logCreate = (assessmentId: string, type: string) => 
    logAction('Assessment created', 'create', assessmentId, { type });

  const logUpdate = (assessmentId: string, fields: string[]) => 
    logAction('Assessment updated', 'update', assessmentId, { fields });

  const logApprove = (assessmentId: string) => 
    logAction('Assessment approved', 'approve', assessmentId);

  return {
    logAction,
    logView,
    logExport,
    logCreate,
    logUpdate,
    logApprove
  };
};
