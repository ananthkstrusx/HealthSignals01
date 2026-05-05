
export interface DashboardMetrics {
  id?: string;
  organization_id: string;
  metric_date: string;
  active_users: number;
  avg_wellbeing_score: number;
  high_risk_percentage: number;
  medium_risk_percentage: number;
  low_risk_percentage: number;
  engagement_rate: number;
  top_nudges_triggered: number;
}

export interface WellbeingTrend {
  id?: string;
  organization_id: string;
  month_year: string;
  score: number;
}

export interface BehavioralCompliance {
  id?: string;
  organization_id: string;
  category: string;
  compliance_percentage: number;
  metric_date: string;
}

export interface DashboardAlert {
  id?: string;
  organization_id: string;
  alert_type: string;
  message: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  is_active: boolean;
}
