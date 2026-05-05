import { supabase } from "@/integrations/supabase/client";

export type ReportType = 'clinical_summary' | 'regulatory_filing' | 'patient_narrative' | 'advisor_brief' | 'biomarker_narrative';

export interface ReportTemplate {
  id: string;
  template_name: string;
  report_type: ReportType;
  template_config: any;
  is_default: boolean;
  created_by?: string;
  organization_id?: string;
  created_at: string;
  updated_at: string;
}

export interface AgenticReport {
  id: string;
  report_type: ReportType;
  patient_id: string;
  generated_by?: string;
  organization_id?: string;
  report_content: any;
  report_metadata: any;
  visible_to_patient: boolean;
  authorized_by?: string;
  authorization_timestamp?: string;
  created_at: string;
  updated_at: string;
}

export interface GenerateReportParams {
  reportType: string;
  patientId: string;
  templateId: string;
}

export const reportGenerationService = {
  async generateReport(params: GenerateReportParams) {
    const { data, error } = await supabase.functions.invoke('langgraph-report-generator', {
      body: params
    });

    if (error) throw error;
    return data;
  },

  async getReportTemplates(reportType?: ReportType) {
    let query = supabase
      .from('report_templates')
      .select('*')
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false });

    if (reportType) {
      query = query.eq('report_type', reportType);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data as ReportTemplate[];
  },

  async saveCustomTemplate(template: Omit<ReportTemplate, 'id' | 'created_at' | 'updated_at' | 'created_by' | 'is_default'>) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('report_templates')
      .insert({
        template_name: template.template_name,
        report_type: template.report_type,
        template_config: template.template_config,
        organization_id: template.organization_id,
        is_default: false
      })
      .select()
      .single();

    if (error) throw error;
    return data as ReportTemplate;
  },

  async updateTemplate(id: string, updates: Partial<ReportTemplate>) {
    const { data, error } = await supabase
      .from('report_templates')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data as ReportTemplate;
  },

  async deleteTemplate(id: string) {
    const { error } = await supabase
      .from('report_templates')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },

  async authorizeReportVisibility(reportId: string, patientId: string, authorize: boolean) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { error } = await supabase.rpc('authorize_report_visibility', {
      p_report_id: reportId,
      p_patient_id: patientId,
      p_authorized_by: user.id,
      p_authorize: authorize
    });

    if (error) throw error;
  },

  async getReportHistory(filters?: {
    patientId?: string;
    reportType?: ReportType;
    startDate?: string;
    endDate?: string;
  }) {
    let query = supabase
      .from('agentic_reports')
      .select('*')
      .order('created_at', { ascending: false });

    if (filters?.patientId) {
      query = query.eq('patient_id', filters.patientId);
    }
    if (filters?.reportType) {
      query = query.eq('report_type', filters.reportType);
    }
    if (filters?.startDate) {
      query = query.gte('created_at', filters.startDate);
    }
    if (filters?.endDate) {
      query = query.lte('created_at', filters.endDate);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data as AgenticReport[];
  },

  async getReport(id: string) {
    const { data, error } = await supabase
      .from('agentic_reports')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;
    return data as AgenticReport;
  },

  async getWorkflow(reportId: string) {
    const { data, error } = await supabase
      .from('report_generation_workflows')
      .select('*')
      .eq('report_id', reportId)
      .single();

    if (error) throw error;
    return data;
  },

  async getUserPermissions() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase.rpc('get_user_report_permissions', {
      p_user_id: user.id
    });

    if (error) throw error;
    return data?.[0] || null;
  },

  async exportReportToPDF(reportId: string) {
    // This would integrate with a PDF generation library
    // For now, return the report content
    const report = await this.getReport(reportId);
    return report.report_content;
  }
};
