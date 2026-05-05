
import { supabase } from '@/integrations/supabase/client';

export interface AnomalyNotification {
  type: 'symptoms' | 'dermatology' | 'ecg' | 'imaging' | 'cognitive' | 'cognitive_pytorch';
  analysisId: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  findings: string;
  confidence?: number;
  recommendations?: string[];
  pytorchEnhanced?: boolean;
  mlModelVersion?: string;
}

export interface MedicalNotification {
  id: string;
  patient_id: string;
  medical_team_member_id: string;
  notification_type: string;
  severity: string;
  message: string;
  metadata?: any;
  is_read: boolean;
  created_at: string;
  updated_at: string;
}

export async function notifyMedicalTeamOfAnomaly(
  userId: string, 
  anomaly: AnomalyNotification
): Promise<void> {
  try {
    console.log('Notifying medical team of anomaly:', anomaly);
    
    // Here you would typically send notifications to assigned medical team members
    // For now, we'll log the notification
    
    // In a real implementation, you might:
    // 1. Query medical team assignments for this user
    // 2. Send emails/push notifications to relevant team members
    // 3. Create entries in a notifications table
    // 4. Integrate with external communication systems
    
    // Log the notification for audit purposes - using correct field names
    const { error } = await supabase
      .from('medical_team_notifications')
      .insert({
        patient_id: userId,
        notification_type: anomaly.type,
        source_id: anomaly.analysisId,
        source_type: anomaly.type,
        severity: anomaly.severity,
        title: `${anomaly.type} Analysis Alert`,
        message: anomaly.findings,
        medical_team_member_id: userId, // Temporary placeholder
        metadata: {
          confidence: anomaly.confidence,
          recommendations: anomaly.recommendations,
          pytorch_enhanced: anomaly.pytorchEnhanced || false,
          ml_model_version: anomaly.mlModelVersion
        },
        is_read: false,
        created_at: new Date().toISOString()
      });
    
    if (error) {
      console.error('Error logging medical team notification:', error);
    } else {
      console.log('Medical team notification logged successfully');
    }
  } catch (error) {
    console.error('Error in notifyMedicalTeamOfAnomaly:', error);
  }
}

export async function getMedicalTeamNotifications(
  medicalTeamMemberId: string
): Promise<MedicalNotification[]> {
  try {
    const { data, error } = await supabase
      .from('medical_team_notifications')
      .select('*')
      .eq('medical_team_member_id', medicalTeamMemberId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error fetching medical team notifications:', error);
    return [];
  }
}

export async function markNotificationAsRead(
  notificationId: string
): Promise<void> {
  try {
    const { error } = await supabase
      .from('medical_team_notifications')
      .update({ is_read: true })
      .eq('id', notificationId);

    if (error) throw error;
  } catch (error) {
    console.error('Error marking notification as read:', error);
  }
}
