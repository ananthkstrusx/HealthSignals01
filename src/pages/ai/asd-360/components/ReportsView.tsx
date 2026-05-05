import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FileText, Download, Eye, Users, Stethoscope, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface ReportsViewProps {
  sessionId: string | null;
  disabled?: boolean;
}

const ReportsView: React.FC<ReportsViewProps> = ({
  sessionId,
  disabled = false
}) => {
  const [reports, setReports] = useState<any[]>([]);
  const [selectedReport, setSelectedReport] = useState<any>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [reportType, setReportType] = useState<'clinician' | 'caregiver' | 'triage'>('clinician');

  useEffect(() => {
    if (sessionId) {
      fetchReports();
    }
  }, [sessionId]);

  const fetchReports = async () => {
    if (!sessionId) return;

    try {
      const { data, error } = await supabase
        .from('asd_reports')
        .select('*')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setReports(data || []);
    } catch (error) {
      console.error('Error fetching reports:', error);
    }
  };

  const generateReport = async () => {
    if (!sessionId) {
      toast.error('No active session');
      return;
    }

    setIsGenerating(true);

    try {
      // Get fusion results first
      const { data: fusionData, error: fusionError } = await supabase
        .from('asd_fusion_results')
        .select('*')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (fusionError) {
        toast.error('No AI analysis results found. Please run AI analysis first.');
        return;
      }

      // Generate report using LLM
      const { data: reportData, error: reportError } = await supabase.functions.invoke('asd-360-llm-reports', {
        body: {
          sessionId,
          reportType,
          fusionResults: fusionData
        }
      });

      if (reportError) {
        throw reportError;
      }

      toast.success(`${reportType.charAt(0).toUpperCase() + reportType.slice(1)} report generated successfully`);
      await fetchReports();
    } catch (error) {
      console.error('Error generating report:', error);
      toast.error('Failed to generate report');
    } finally {
      setIsGenerating(false);
    }
  };

  const viewReport = (report: any) => {
    setSelectedReport(report);
  };

  const downloadReport = (report: any) => {
    const blob = new Blob([report.llm_generated_summary], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `asd-360-${report.report_type}-report-${new Date(report.created_at).toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Report downloaded');
  };

  const getReportIcon = (type: string) => {
    switch (type) {
      case 'clinician': return <Stethoscope className="h-4 w-4" />;
      case 'caregiver': return <Users className="h-4 w-4" />;
      case 'triage': return <TrendingUp className="h-4 w-4" />;
      default: return <FileText className="h-4 w-4" />;
    }
  };

  const getReportColor = (type: string) => {
    switch (type) {
      case 'clinician': return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'caregiver': return 'bg-green-50 text-green-700 border-green-200';
      case 'triage': return 'bg-orange-50 text-orange-700 border-orange-200';
      default: return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  if (disabled) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Clinical Reports
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Please complete multimodal data capture first.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Clinical Reports & Documentation
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 items-end mb-4">
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">Report Type</label>
              <Select value={reportType} onValueChange={(value: any) => setReportType(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="clinician">
                    <div className="flex items-center gap-2">
                      <Stethoscope className="h-4 w-4" />
                      Clinician Report
                    </div>
                  </SelectItem>
                  <SelectItem value="caregiver">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      Caregiver Report
                    </div>
                  </SelectItem>
                  <SelectItem value="triage">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-4 w-4" />
                      Triage Report
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={generateReport} disabled={isGenerating}>
              {isGenerating ? 'Generating...' : 'Generate Report'}
            </Button>
          </div>

          <div className="text-sm text-muted-foreground space-y-1 mb-4">
            <p><strong>Clinician Report:</strong> Technical SOAP format with detailed analysis and clinical recommendations</p>
            <p><strong>Caregiver Report:</strong> Parent-friendly summary with supportive language and next steps</p>
            <p><strong>Triage Report:</strong> Urgency-focused assessment for healthcare team prioritization</p>
          </div>
        </CardContent>
      </Card>

      {reports.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Generated Reports</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {reports.map((report) => (
                <div key={report.id} className={`p-4 rounded-lg border ${getReportColor(report.report_type)}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {getReportIcon(report.report_type)}
                      <div>
                        <h4 className="font-medium">
                          {report.report_type.charAt(0).toUpperCase() + report.report_type.slice(1)} Report
                        </h4>
                        <p className="text-sm opacity-80">
                          Generated: {new Date(report.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => viewReport(report)}>
                        <Eye className="h-4 w-4 mr-1" />
                        View
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => downloadReport(report)}>
                        <Download className="h-4 w-4 mr-1" />
                        Download
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {selectedReport && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Report Viewer</span>
              <Badge variant="outline">
                {selectedReport.report_type.charAt(0).toUpperCase() + selectedReport.report_type.slice(1)}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-h-96 overflow-y-auto bg-muted p-4 rounded-lg">
              <pre className="whitespace-pre-wrap text-sm font-mono">
                {selectedReport.llm_generated_summary}
              </pre>
            </div>
            
            {selectedReport.recommendations && (
              <div className="mt-4">
                <h4 className="font-medium mb-2">Key Recommendations</h4>
                <ul className="text-sm space-y-1">
                  {selectedReport.recommendations.map((rec: string, index: number) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="text-primary">•</span>
                      {rec}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ReportsView;