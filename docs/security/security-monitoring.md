# Security Monitoring & Threat Detection

## Overview

The medical data platform implements comprehensive security monitoring and threat detection capabilities to provide real-time visibility into security events, detect potential threats, and enable rapid incident response. The monitoring system operates continuously to protect sensitive healthcare information.

## Monitoring Architecture

### Real-Time Security Monitoring Stack
```mermaid
graph TD
    A[Application Events] --> B[Event Collectors]
    C[Database Events] --> B
    D[System Events] --> B
    E[Network Events] --> B
    
    B --> F[Event Processor]
    F --> G[Threat Detection Engine]
    F --> H[Behavioral Analytics]
    F --> I[Compliance Monitor]
    
    G --> J[Alert Manager]
    H --> J
    I --> J
    
    J --> K[Incident Response]
    J --> L[Security Dashboard]
    J --> M[Audit Log]
```

### Monitoring Components

#### Event Collection System
```sql
-- Comprehensive security events table
CREATE TABLE security_monitoring_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  source_function TEXT,
  user_id UUID,
  session_id TEXT,
  ip_address INET,
  user_agent TEXT,
  event_data JSONB DEFAULT '{}',
  risk_score INTEGER DEFAULT 0 CHECK (risk_score >= 0 AND risk_score <= 100),
  requires_investigation BOOLEAN DEFAULT false,
  resolved BOOLEAN DEFAULT false,
  resolved_at TIMESTAMP WITH TIME ZONE,
  resolved_by UUID,
  resolution_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Event logging function with enhanced metadata
CREATE OR REPLACE FUNCTION log_security_event_enhanced(
  p_event_type TEXT,
  p_severity TEXT,
  p_source_function TEXT DEFAULT NULL,
  p_event_data JSONB DEFAULT '{}',
  p_ip_address TEXT DEFAULT NULL
) RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  event_id UUID;
  current_session TEXT;
  risk_score INTEGER := 0;
BEGIN
  -- Get current session information
  current_session := current_setting('request.jwt.claims', true)::jsonb ->> 'session_id';
  
  -- Calculate risk score based on event type and user behavior
  risk_score := calculate_event_risk_score(p_event_type, p_severity, auth.uid());
  
  -- Insert security event
  INSERT INTO security_monitoring_events (
    event_type, severity, source_function, user_id, session_id,
    ip_address, event_data, risk_score, requires_investigation
  ) VALUES (
    p_event_type, p_severity, p_source_function, auth.uid(), current_session,
    p_ip_address::INET, p_event_data, risk_score, (risk_score >= 70)
  ) RETURNING id INTO event_id;
  
  -- Auto-alert for critical events
  IF p_severity = 'critical' OR risk_score >= 80 THEN
    PERFORM trigger_immediate_alert(event_id);
  END IF;
  
  RETURN event_id;
END;
$$;
```

## Threat Detection Engine

### Behavioral Analytics System

#### User Behavior Monitoring
```sql
-- User behavior baseline table
CREATE TABLE user_behavior_baselines (
  user_id UUID PRIMARY KEY,
  typical_login_times JSONB DEFAULT '{}', -- hourly patterns
  typical_locations JSONB DEFAULT '{}',   -- geographic patterns
  typical_devices JSONB DEFAULT '{}',     -- device fingerprints
  typical_data_access JSONB DEFAULT '{}', -- data access patterns
  risk_profile TEXT DEFAULT 'low',        -- low, medium, high
  last_updated TIMESTAMP WITH TIME ZONE DEFAULT now(),
  baseline_version INTEGER DEFAULT 1
);

-- Behavioral anomaly detection function
CREATE OR REPLACE FUNCTION detect_behavioral_anomalies(
  p_user_id UUID,
  p_current_activity JSONB
) RETURNS TABLE (
  anomaly_type TEXT,
  severity TEXT,
  confidence_score NUMERIC,
  details JSONB
)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  baseline RECORD;
  anomaly_detected BOOLEAN;
BEGIN
  -- Get user baseline
  SELECT * INTO baseline 
  FROM user_behavior_baselines 
  WHERE user_id = p_user_id;
  
  -- Check for time-based anomalies
  IF is_unusual_login_time(baseline.typical_login_times, p_current_activity) THEN
    RETURN QUERY SELECT 
      'unusual_login_time'::TEXT,
      'medium'::TEXT,
      calculate_time_anomaly_confidence(baseline.typical_login_times, p_current_activity),
      jsonb_build_object(
        'current_time', p_current_activity->>'login_time',
        'typical_pattern', baseline.typical_login_times
      );
  END IF;
  
  -- Check for location-based anomalies
  IF is_unusual_location(baseline.typical_locations, p_current_activity) THEN
    RETURN QUERY SELECT 
      'unusual_location'::TEXT,
      'high'::TEXT,
      calculate_location_anomaly_confidence(baseline.typical_locations, p_current_activity),
      jsonb_build_object(
        'current_location', p_current_activity->>'ip_location',
        'typical_locations', baseline.typical_locations
      );
  END IF;
  
  -- Check for data access anomalies
  IF is_unusual_data_access(baseline.typical_data_access, p_current_activity) THEN
    RETURN QUERY SELECT 
      'unusual_data_access'::TEXT,
      'high'::TEXT,
      calculate_access_anomaly_confidence(baseline.typical_data_access, p_current_activity),
      jsonb_build_object(
        'current_access', p_current_activity->>'data_access',
        'typical_access', baseline.typical_data_access
      );
  END IF;
END;
$$;
```

#### Threat Intelligence Integration
```sql
-- Threat intelligence indicators table
CREATE TABLE threat_intelligence_indicators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  indicator_type TEXT NOT NULL, -- ip, domain, hash, pattern
  indicator_value TEXT NOT NULL,
  threat_type TEXT NOT NULL,    -- malware, phishing, botnet, etc.
  confidence_level INTEGER CHECK (confidence_level >= 0 AND confidence_level <= 100),
  severity TEXT NOT NULL,
  source TEXT NOT NULL,        -- threat intelligence feed source
  first_seen TIMESTAMP WITH TIME ZONE DEFAULT now(),
  last_seen TIMESTAMP WITH TIME ZONE DEFAULT now(),
  active BOOLEAN DEFAULT true,
  metadata JSONB DEFAULT '{}'
);

-- Threat intelligence matching function
CREATE OR REPLACE FUNCTION check_threat_intelligence(
  p_indicator_type TEXT,
  p_indicator_value TEXT
) RETURNS TABLE (
  threat_detected BOOLEAN,
  threat_type TEXT,
  severity TEXT,
  confidence_level INTEGER,
  source TEXT
)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
BEGIN
  RETURN QUERY
  SELECT 
    true as threat_detected,
    ti.threat_type,
    ti.severity,
    ti.confidence_level,
    ti.source
  FROM threat_intelligence_indicators ti
  WHERE ti.indicator_type = p_indicator_type
  AND ti.indicator_value = p_indicator_value
  AND ti.active = true
  AND ti.confidence_level >= 70; -- Only high-confidence indicators
END;
$$;
```

### Real-Time Threat Detection Rules

#### Suspicious Activity Detection
```sql
-- Suspicious activity detection trigger
CREATE OR REPLACE FUNCTION detect_suspicious_activity()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  recent_failures INTEGER;
  unusual_access_pattern BOOLEAN := false;
  threat_indicators RECORD;
BEGIN
  -- Check for rapid authentication failures
  IF NEW.action LIKE '%_failed' THEN
    SELECT COUNT(*) INTO recent_failures
    FROM security_monitoring_events
    WHERE user_id = NEW.user_id
    AND event_type LIKE '%_failed'
    AND created_at > now() - interval '5 minutes';
    
    IF recent_failures >= 5 THEN
      PERFORM log_security_event_enhanced(
        'suspicious_rapid_failures',
        'high',
        'security_monitoring_trigger',
        jsonb_build_object(
          'failure_count', recent_failures,
          'time_window', '5 minutes'
        ),
        NEW.ip_address::TEXT
      );
    END IF;
  END IF;
  
  -- Check for data access pattern anomalies
  IF NEW.action = 'data_access' THEN
    SELECT * INTO threat_indicators
    FROM detect_behavioral_anomalies(
      NEW.user_id,
      NEW.event_data
    ) WHERE severity IN ('high', 'critical')
    LIMIT 1;
    
    IF threat_indicators.anomaly_type IS NOT NULL THEN
      PERFORM log_security_event_enhanced(
        'behavioral_anomaly_detected',
        threat_indicators.severity,
        'behavioral_analytics',
        jsonb_build_object(
          'anomaly_type', threat_indicators.anomaly_type,
          'confidence_score', threat_indicators.confidence_score,
          'details', threat_indicators.details
        )
      );
    END IF;
  END IF;
  
  -- Check against threat intelligence
  IF NEW.ip_address IS NOT NULL THEN
    SELECT * INTO threat_indicators
    FROM check_threat_intelligence('ip', NEW.ip_address::TEXT)
    WHERE threat_detected = true
    LIMIT 1;
    
    IF threat_indicators.threat_detected THEN
      PERFORM log_security_event_enhanced(
        'threat_intelligence_match',
        threat_indicators.severity,
        'threat_intelligence_engine',
        jsonb_build_object(
          'threat_type', threat_indicators.threat_type,
          'confidence_level', threat_indicators.confidence_level,
          'source', threat_indicators.source,
          'indicator_value', NEW.ip_address
        )
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Apply trigger to security events
CREATE TRIGGER security_threat_detection_trigger
  AFTER INSERT ON security_monitoring_events
  FOR EACH ROW EXECUTE FUNCTION detect_suspicious_activity();
```

## Alert Management System

### Alert Classification and Routing
```sql
-- Security alerts table
CREATE TABLE security_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_type TEXT NOT NULL,
  severity TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  affected_user_id UUID,
  related_event_ids UUID[],
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'investigating', 'resolved', 'false_positive')),
  assigned_to UUID,
  escalated BOOLEAN DEFAULT false,
  escalated_at TIMESTAMP WITH TIME ZONE,
  response_required_by TIMESTAMP WITH TIME ZONE,
  auto_resolved BOOLEAN DEFAULT false,
  resolution_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Alert generation function
CREATE OR REPLACE FUNCTION generate_security_alert(
  p_event_id UUID,
  p_alert_type TEXT,
  p_severity TEXT,
  p_title TEXT,
  p_description TEXT DEFAULT NULL
) RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  alert_id UUID;
  event_data RECORD;
  response_sla INTERVAL;
BEGIN
  -- Get event details
  SELECT * INTO event_data
  FROM security_monitoring_events
  WHERE id = p_event_id;
  
  -- Determine response SLA based on severity
  response_sla := CASE p_severity
    WHEN 'critical' THEN interval '15 minutes'
    WHEN 'high' THEN interval '1 hour'
    WHEN 'medium' THEN interval '4 hours'
    ELSE interval '24 hours'
  END;
  
  -- Create alert
  INSERT INTO security_alerts (
    alert_type, severity, title, description,
    affected_user_id, related_event_ids,
    response_required_by
  ) VALUES (
    p_alert_type, p_severity, p_title, p_description,
    event_data.user_id, ARRAY[p_event_id],
    now() + response_sla
  ) RETURNING id INTO alert_id;
  
  -- Auto-assign based on severity
  IF p_severity IN ('critical', 'high') THEN
    PERFORM assign_alert_to_security_team(alert_id, p_severity);
  END IF;
  
  -- Send notifications
  PERFORM send_alert_notifications(alert_id, p_severity);
  
  RETURN alert_id;
END;
$$;
```

### Automated Response System
```sql
-- Automated response actions table
CREATE TABLE automated_response_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trigger_condition JSONB NOT NULL,  -- conditions that trigger this response
  action_type TEXT NOT NULL,         -- block_user, terminate_session, etc.
  action_parameters JSONB DEFAULT '{}',
  enabled BOOLEAN DEFAULT true,
  priority INTEGER DEFAULT 1,       -- execution order for multiple actions
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Automated response execution
CREATE OR REPLACE FUNCTION execute_automated_response(
  p_event_id UUID
) RETURNS TABLE (
  action_taken TEXT,
  action_result TEXT,
  execution_time_ms INTEGER
)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  event_data RECORD;
  response_action RECORD;
  start_time TIMESTAMP;
  end_time TIMESTAMP;
  execution_duration INTEGER;
BEGIN
  -- Get event details
  SELECT * INTO event_data
  FROM security_monitoring_events
  WHERE id = p_event_id;
  
  -- Find applicable automated responses
  FOR response_action IN
    SELECT * FROM automated_response_actions
    WHERE enabled = true
    AND evaluate_trigger_condition(trigger_condition, event_data)
    ORDER BY priority
  LOOP
    start_time := clock_timestamp();
    
    -- Execute response action
    CASE response_action.action_type
      WHEN 'block_user' THEN
        PERFORM block_user_account(
          event_data.user_id,
          (response_action.action_parameters->>'duration')::INTERVAL
        );
        RETURN QUERY SELECT 'block_user'::TEXT, 'success'::TEXT, 0;
        
      WHEN 'terminate_session' THEN
        PERFORM terminate_user_session(event_data.session_id);
        RETURN QUERY SELECT 'terminate_session'::TEXT, 'success'::TEXT, 0;
        
      WHEN 'require_mfa' THEN
        PERFORM require_additional_mfa(event_data.user_id);
        RETURN QUERY SELECT 'require_mfa'::TEXT, 'success'::TEXT, 0;
        
      WHEN 'escalate_alert' THEN
        PERFORM escalate_to_security_team(p_event_id);
        RETURN QUERY SELECT 'escalate_alert'::TEXT, 'success'::TEXT, 0;
        
      ELSE
        RETURN QUERY SELECT response_action.action_type, 'unknown_action'::TEXT, 0;
    END CASE;
    
    end_time := clock_timestamp();
    execution_duration := EXTRACT(epoch FROM (end_time - start_time)) * 1000;
    
    -- Log response action
    PERFORM log_security_event_enhanced(
      'automated_response_executed',
      'medium',
      'automated_response_system',
      jsonb_build_object(
        'original_event_id', p_event_id,
        'action_type', response_action.action_type,
        'action_parameters', response_action.action_parameters,
        'execution_duration_ms', execution_duration
      )
    );
  END LOOP;
END;
$$;
```

## Security Metrics and Dashboards

### Key Performance Indicators (KPIs)
```sql
-- Security metrics view
CREATE VIEW security_metrics_dashboard AS
WITH recent_events AS (
  SELECT *
  FROM security_monitoring_events
  WHERE created_at >= now() - interval '24 hours'
),
threat_stats AS (
  SELECT 
    COUNT(*) as total_events,
    COUNT(*) FILTER (WHERE severity = 'critical') as critical_events,
    COUNT(*) FILTER (WHERE severity = 'high') as high_events,
    COUNT(*) FILTER (WHERE severity = 'medium') as medium_events,
    COUNT(*) FILTER (WHERE severity = 'low') as low_events,
    AVG(risk_score) as avg_risk_score,
    COUNT(DISTINCT user_id) as affected_users,
    COUNT(*) FILTER (WHERE resolved = true) as resolved_events,
    COUNT(*) FILTER (WHERE requires_investigation = true) as pending_investigation
  FROM recent_events
),
alert_stats AS (
  SELECT 
    COUNT(*) as total_alerts,
    COUNT(*) FILTER (WHERE status = 'open') as open_alerts,
    COUNT(*) FILTER (WHERE status = 'investigating') as investigating_alerts,
    COUNT(*) FILTER (WHERE escalated = true) as escalated_alerts,
    AVG(EXTRACT(epoch FROM (COALESCE(updated_at, now()) - created_at))) as avg_response_time_seconds
  FROM security_alerts
  WHERE created_at >= now() - interval '24 hours'
)
SELECT 
  ts.*,
  als.*,
  -- Security posture score (0-100)
  GREATEST(0, 100 - (
    COALESCE(ts.critical_events * 20, 0) +
    COALESCE(ts.high_events * 10, 0) +
    COALESCE(ts.medium_events * 5, 0) +
    COALESCE(als.open_alerts * 3, 0)
  )) as security_posture_score
FROM threat_stats ts
CROSS JOIN alert_stats als;
```

### Real-Time Monitoring Dashboard
```typescript
interface SecurityDashboard {
  // Current threat level
  overall_threat_level: 'low' | 'medium' | 'high' | 'critical';
  security_posture_score: number; // 0-100
  
  // Real-time metrics
  active_threats: number;
  blocked_attacks: number;
  failed_authentications: number;
  suspicious_activities: number;
  
  // Performance metrics
  mean_detection_time: number; // milliseconds
  mean_response_time: number;  // milliseconds
  false_positive_rate: number; // percentage
  
  // Compliance metrics
  audit_coverage: number;      // percentage
  policy_violations: number;
  data_breach_attempts: number;
  
  // Trend data
  threat_trends: ThreatTrend[];
  user_activity_patterns: ActivityPattern[];
  geographic_threat_map: GeographicThreat[];
}
```

## Incident Response Integration

### Automatic Incident Creation
```sql
-- Security incidents table
CREATE TABLE security_incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_type TEXT NOT NULL,
  severity TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'new' CHECK (status IN ('new', 'investigating', 'contained', 'resolved', 'closed')),
  assigned_team TEXT,
  affected_systems TEXT[],
  affected_users UUID[],
  related_alert_ids UUID[],
  related_event_ids UUID[],
  containment_actions JSONB DEFAULT '{}',
  impact_assessment JSONB DEFAULT '{}',
  lessons_learned TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  resolved_at TIMESTAMP WITH TIME ZONE,
  closed_at TIMESTAMP WITH TIME ZONE
);

-- Incident auto-creation function
CREATE OR REPLACE FUNCTION auto_create_security_incident(
  p_alert_id UUID
) RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  alert_data RECORD;
  incident_id UUID;
  incident_threshold INTEGER := 3; -- Number of related alerts to trigger incident
  related_alerts UUID[];
BEGIN
  -- Get alert details
  SELECT * INTO alert_data
  FROM security_alerts
  WHERE id = p_alert_id;
  
  -- Check if this should trigger an incident
  IF alert_data.severity IN ('critical', 'high') THEN
    -- Find related alerts for the same user/type
    SELECT array_agg(id) INTO related_alerts
    FROM security_alerts
    WHERE affected_user_id = alert_data.affected_user_id
    AND alert_type = alert_data.alert_type
    AND created_at >= now() - interval '1 hour'
    AND status NOT IN ('resolved', 'false_positive');
    
    -- Create incident if threshold is met
    IF array_length(related_alerts, 1) >= incident_threshold OR alert_data.severity = 'critical' THEN
      INSERT INTO security_incidents (
        incident_type, severity, title, description,
        affected_users, related_alert_ids,
        assigned_team
      ) VALUES (
        alert_data.alert_type,
        alert_data.severity,
        format('Security Incident: %s', alert_data.title),
        format('Automated incident created due to %s alert escalation', alert_data.alert_type),
        ARRAY[alert_data.affected_user_id],
        related_alerts,
        CASE 
          WHEN alert_data.severity = 'critical' THEN 'tier1_response'
          ELSE 'tier2_response'
        END
      ) RETURNING id INTO incident_id;
      
      -- Update related alerts to reference the incident
      UPDATE security_alerts
      SET escalated = true, escalated_at = now()
      WHERE id = ANY(related_alerts);
      
      -- Trigger incident response workflow
      PERFORM trigger_incident_response_workflow(incident_id);
      
      RETURN incident_id;
    END IF;
  END IF;
  
  RETURN NULL;
END;
$$;
```

## Performance and Optimization

### Monitoring System Performance
```sql
-- Monitoring performance metrics
CREATE TABLE monitoring_performance_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_type TEXT NOT NULL,
  metric_value NUMERIC NOT NULL,
  measurement_unit TEXT NOT NULL,
  measurement_timestamp TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Performance monitoring function
CREATE OR REPLACE FUNCTION record_monitoring_performance()
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
DECLARE
  event_processing_rate NUMERIC;
  alert_response_time NUMERIC;
  detection_accuracy NUMERIC;
BEGIN
  -- Calculate event processing rate
  SELECT COUNT(*) / 60.0 INTO event_processing_rate
  FROM security_monitoring_events
  WHERE created_at >= now() - interval '1 minute';
  
  -- Calculate average alert response time
  SELECT AVG(EXTRACT(epoch FROM (updated_at - created_at))) INTO alert_response_time
  FROM security_alerts
  WHERE created_at >= now() - interval '1 hour'
  AND status != 'open';
  
  -- Calculate detection accuracy (true positives / total alerts)
  SELECT 
    COUNT(*) FILTER (WHERE status NOT IN ('false_positive')) * 100.0 / 
    NULLIF(COUNT(*), 0) INTO detection_accuracy
  FROM security_alerts
  WHERE created_at >= now() - interval '24 hours';
  
  -- Record metrics
  INSERT INTO monitoring_performance_metrics (metric_type, metric_value, measurement_unit) VALUES
    ('event_processing_rate', event_processing_rate, 'events_per_minute'),
    ('alert_response_time', alert_response_time, 'seconds'),
    ('detection_accuracy', detection_accuracy, 'percentage');
END;
$$;

-- Schedule performance monitoring
SELECT cron.schedule('monitor-performance', '*/5 * * * *', 'SELECT record_monitoring_performance()');
```

## Integration with External Systems

### SIEM Integration
```sql
-- SIEM export function
CREATE OR REPLACE FUNCTION export_events_to_siem(
  p_since TIMESTAMP WITH TIME ZONE DEFAULT now() - interval '1 hour'
) RETURNS TABLE (
  event_json JSONB
)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public AS $$
BEGIN
  RETURN QUERY
  SELECT jsonb_build_object(
    'timestamp', to_iso8601(sme.created_at),
    'event_type', sme.event_type,
    'severity', sme.severity,
    'source', 'medical_data_platform',
    'user_id', sme.user_id,
    'session_id', sme.session_id,
    'ip_address', sme.ip_address,
    'risk_score', sme.risk_score,
    'event_data', sme.event_data,
    'investigation_required', sme.requires_investigation
  ) as event_json
  FROM security_monitoring_events sme
  WHERE sme.created_at >= p_since
  ORDER BY sme.created_at DESC;
END;
$$;
```

---

*This security monitoring documentation is reviewed monthly and updated to reflect the latest threat landscape and monitoring capabilities.*