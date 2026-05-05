import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface AlertTrigger {
  patientId: string;
  admissionId?: string;
  triggerType: 'vital_threshold' | 'stability_drop' | 'device_failure' | 'validation_mismatch' | 'custom';
  parameter?: string;
  currentValue?: number;
  thresholdValue?: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  metadata?: Record<string, any>;
}

interface EscalationConfig {
  level1TimeoutMinutes: number;
  level2TimeoutMinutes: number;
  level3TimeoutMinutes: number;
  notificationMethods: ('in_app' | 'sms' | 'email' | 'push')[];
}

const DEFAULT_ESCALATION_CONFIG: EscalationConfig = {
  level1TimeoutMinutes: 5,
  level2TimeoutMinutes: 15,
  level3TimeoutMinutes: 30,
  notificationMethods: ['in_app', 'push']
};

// Vital sign thresholds for alert triggering
const VITAL_THRESHOLDS = {
  heartRate: { criticalLow: 40, low: 50, high: 120, criticalHigh: 150 },
  spo2: { criticalLow: 85, low: 92 },
  systolicBP: { criticalLow: 80, low: 90, high: 160, criticalHigh: 180 },
  diastolicBP: { criticalLow: 50, low: 60, high: 100, criticalHigh: 110 },
  respiratoryRate: { criticalLow: 8, low: 10, high: 24, criticalHigh: 30 },
  temperature: { low: 35.5, high: 38.3, criticalHigh: 39.5 },
  glucose: { criticalLow: 50, low: 70, high: 180, criticalHigh: 300 }
};

// Check vital sign against thresholds
function checkVitalThreshold(parameter: string, value: number): AlertTrigger | null {
  const thresholds = VITAL_THRESHOLDS[parameter as keyof typeof VITAL_THRESHOLDS];
  if (!thresholds || !value) return null;

  if (thresholds.criticalLow && value < thresholds.criticalLow) {
    return {
      patientId: '',
      triggerType: 'vital_threshold',
      parameter,
      currentValue: value,
      thresholdValue: thresholds.criticalLow,
      severity: 'critical',
      message: `Critical: ${parameter} is ${value}, below critical threshold of ${thresholds.criticalLow}`
    };
  }
  if (thresholds.criticalHigh && value > thresholds.criticalHigh) {
    return {
      patientId: '',
      triggerType: 'vital_threshold',
      parameter,
      currentValue: value,
      thresholdValue: thresholds.criticalHigh,
      severity: 'critical',
      message: `Critical: ${parameter} is ${value}, above critical threshold of ${thresholds.criticalHigh}`
    };
  }
  if (thresholds.low && value < thresholds.low) {
    return {
      patientId: '',
      triggerType: 'vital_threshold',
      parameter,
      currentValue: value,
      thresholdValue: thresholds.low,
      severity: 'high',
      message: `Warning: ${parameter} is ${value}, below normal threshold of ${thresholds.low}`
    };
  }
  if (thresholds.high && value > thresholds.high) {
    return {
      patientId: '',
      triggerType: 'vital_threshold',
      parameter,
      currentValue: value,
      thresholdValue: thresholds.high,
      severity: 'high',
      message: `Warning: ${parameter} is ${value}, above normal threshold of ${thresholds.high}`
    };
  }

  return null;
}

// Check stability index for alert
function checkStabilityIndex(score: number, previousScore?: number): AlertTrigger | null {
  if (score < 40) {
    return {
      patientId: '',
      triggerType: 'stability_drop',
      currentValue: score,
      severity: 'critical',
      message: `Critical: Stability index dropped to ${score}/100, immediate attention required`
    };
  }
  if (score < 60) {
    return {
      patientId: '',
      triggerType: 'stability_drop',
      currentValue: score,
      severity: 'high',
      message: `Warning: Stability index at ${score}/100, patient requires monitoring`
    };
  }
  if (previousScore && previousScore - score > 20) {
    return {
      patientId: '',
      triggerType: 'stability_drop',
      currentValue: score,
      severity: 'high',
      message: `Rapid decline: Stability index dropped by ${previousScore - score} points in recent period`
    };
  }
  return null;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const url = new URL(req.url);
    const action = url.searchParams.get('action') || 'check';

    if (req.method === 'POST') {
      const body = await req.json();

      switch (action) {
        case 'trigger': {
          // Manually trigger an alert
          const { patientId, admissionId, alertType, severity, message, metadata } = body;

          const { data: alert, error: alertError } = await supabase
            .from('monitoring_alerts')
            .insert({
              patient_id: patientId,
              admission_id: admissionId,
              alert_type: alertType || 'custom',
              severity: severity || 'medium',
              message,
              metadata,
              status: 'active'
            })
            .select()
            .single();

          if (alertError) throw alertError;

          // Create initial escalation
          await supabase
            .from('monitoring_alert_escalations')
            .insert({
              alert_id: alert.id,
              escalation_level: 1,
              notification_method: 'in_app',
              response_deadline: new Date(Date.now() + DEFAULT_ESCALATION_CONFIG.level1TimeoutMinutes * 60 * 1000).toISOString()
            });

          return new Response(JSON.stringify({ success: true, alert }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          });
        }

        case 'check_vitals': {
          // Check vital signs and trigger alerts if needed
          const { patientId, admissionId, vitals } = body;
          const triggeredAlerts: any[] = [];

          // Check each vital parameter
          const checks = [
            { param: 'heartRate', value: vitals.heartRate },
            { param: 'spo2', value: vitals.spo2 },
            { param: 'systolicBP', value: vitals.systolic || vitals.bloodPressure?.systolic },
            { param: 'diastolicBP', value: vitals.diastolic || vitals.bloodPressure?.diastolic },
            { param: 'respiratoryRate', value: vitals.respiratoryRate },
            { param: 'temperature', value: vitals.temperature },
            { param: 'glucose', value: vitals.glucose }
          ];

          for (const { param, value } of checks) {
            if (value) {
              const trigger = checkVitalThreshold(param, value);
              if (trigger) {
                trigger.patientId = patientId;
                
                const { data: alert } = await supabase
                  .from('monitoring_alerts')
                  .insert({
                    patient_id: patientId,
                    admission_id: admissionId,
                    alert_type: 'vital_threshold',
                    severity: trigger.severity,
                    message: trigger.message,
                    metadata: {
                      parameter: param,
                      currentValue: value,
                      thresholdValue: trigger.thresholdValue
                    },
                    status: 'active'
                  })
                  .select()
                  .single();

                if (alert) {
                  await supabase
                    .from('monitoring_alert_escalations')
                    .insert({
                      alert_id: alert.id,
                      escalation_level: 1,
                      notification_method: trigger.severity === 'critical' ? 'push' : 'in_app',
                      response_deadline: new Date(Date.now() + (trigger.severity === 'critical' ? 2 : 5) * 60 * 1000).toISOString()
                    });

                  triggeredAlerts.push(alert);
                }
              }
            }
          }

          return new Response(JSON.stringify({ 
            success: true, 
            alertsTriggered: triggeredAlerts.length,
            alerts: triggeredAlerts 
          }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          });
        }

        case 'check_stability': {
          // Check stability index and trigger alert if needed
          const { patientId, admissionId, stabilityScore, previousScore } = body;

          const trigger = checkStabilityIndex(stabilityScore, previousScore);
          if (trigger) {
            const { data: alert } = await supabase
              .from('monitoring_alerts')
              .insert({
                patient_id: patientId,
                admission_id: admissionId,
                alert_type: 'stability_decline',
                severity: trigger.severity,
                message: trigger.message,
                metadata: {
                  currentScore: stabilityScore,
                  previousScore,
                  drop: previousScore ? previousScore - stabilityScore : null
                },
                status: 'active'
              })
              .select()
              .single();

            if (alert) {
              await supabase
                .from('monitoring_alert_escalations')
                .insert({
                  alert_id: alert.id,
                  escalation_level: 1,
                  notification_method: trigger.severity === 'critical' ? 'push' : 'in_app',
                  response_deadline: new Date(Date.now() + (trigger.severity === 'critical' ? 2 : 5) * 60 * 1000).toISOString()
                });

              return new Response(JSON.stringify({ success: true, alert }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
              });
            }
          }

          return new Response(JSON.stringify({ success: true, alertTriggered: false }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          });
        }

        case 'acknowledge': {
          // Acknowledge an alert
          const { alertId, userId, notes } = body;

          const { data: alert, error } = await supabase
            .from('monitoring_alerts')
            .update({
              status: 'acknowledged',
              acknowledged_by: userId,
              acknowledged_at: new Date().toISOString(),
              notes
            })
            .eq('id', alertId)
            .select()
            .single();

          if (error) throw error;

          // Update escalation
          await supabase
            .from('monitoring_alert_escalations')
            .update({
              responded_at: new Date().toISOString(),
              response_action: 'acknowledged'
            })
            .eq('alert_id', alertId)
            .is('responded_at', null);

          return new Response(JSON.stringify({ success: true, alert }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          });
        }

        case 'resolve': {
          // Resolve an alert
          const { alertId, userId, resolution } = body;

          const { data: alert, error } = await supabase
            .from('monitoring_alerts')
            .update({
              status: 'resolved',
              resolved_by: userId,
              resolved_at: new Date().toISOString(),
              resolution
            })
            .eq('id', alertId)
            .select()
            .single();

          if (error) throw error;

          return new Response(JSON.stringify({ success: true, alert }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          });
        }

        case 'escalate': {
          // Process escalations for overdue alerts
          const { data: overdueEscalations } = await supabase
            .from('monitoring_alert_escalations')
            .select(`
              *,
              alert:monitoring_alerts(*)
            `)
            .is('responded_at', null)
            .lt('response_deadline', new Date().toISOString());

          const escalated: any[] = [];

          for (const esc of overdueEscalations || []) {
            if (esc.alert?.status === 'active' && esc.escalation_level < 3) {
              // Create next level escalation
              const nextLevel = esc.escalation_level + 1;
              const timeoutMinutes = nextLevel === 2 
                ? DEFAULT_ESCALATION_CONFIG.level2TimeoutMinutes 
                : DEFAULT_ESCALATION_CONFIG.level3TimeoutMinutes;

              const { data: newEscalation } = await supabase
                .from('monitoring_alert_escalations')
                .insert({
                  alert_id: esc.alert_id,
                  escalation_level: nextLevel,
                  escalation_reason: `Auto-escalated from level ${esc.escalation_level} due to no response`,
                  notification_method: nextLevel >= 2 ? 'sms' : 'push',
                  response_deadline: new Date(Date.now() + timeoutMinutes * 60 * 1000).toISOString()
                })
                .select()
                .single();

              if (newEscalation) {
                escalated.push({
                  alertId: esc.alert_id,
                  previousLevel: esc.escalation_level,
                  newLevel: nextLevel
                });
              }
            }
          }

          return new Response(JSON.stringify({ 
            success: true, 
            escalatedCount: escalated.length,
            escalations: escalated 
          }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          });
        }

        default:
          return new Response(JSON.stringify({ error: 'Unknown action' }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          });
      }
    }

    // GET requests - fetch alerts
    const patientId = url.searchParams.get('patientId');
    const status = url.searchParams.get('status');

    let query = supabase
      .from('monitoring_alerts')
      .select(`
        *,
        escalations:monitoring_alert_escalations(*)
      `)
      .order('created_at', { ascending: false });

    if (patientId) {
      query = query.eq('patient_id', patientId);
    }
    if (status) {
      query = query.eq('status', status);
    }

    const { data: alerts, error } = await query.limit(100);

    if (error) throw error;

    return new Response(JSON.stringify({ success: true, alerts }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Alert Engine error:', error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
