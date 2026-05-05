
export interface TeamComplianceSummary {
  organization_id: string;
  organization_name: string;
  total_users: number;
  users_with_recent_scans: number;
  percent_compliant: number;
}

export interface ComplianceMetric {
  id: string;
  organization_id: string;
  metric_name: string;
  current_value: number;
  target_value: number;
  period_start: string;
  period_end: string;
  created_at: string;
  updated_at: string;
}
