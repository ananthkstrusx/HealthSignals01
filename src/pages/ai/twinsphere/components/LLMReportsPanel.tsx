import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { TwinSphereSectionPreamble } from "./TwinSphereSectionPreamble";
import { TwinSphereExportButton } from "./TwinSphereExportButton";
import { FileText, Sparkles, CheckCircle, Clock, Eye, User, Stethoscope, MessageSquareText } from "lucide-react";
import { format } from "date-fns";
import ReactMarkdown from "react-markdown";

interface LLMReportsPanelProps {
  patientId: string;
  isClinician?: boolean;
}

const reportTypes = [
  { value: 'daily_summary', label: 'Daily Summary', description: 'Today\'s health overview' },
  { value: 'weekly_trend', label: 'Weekly Trend', description: '7-day trend analysis' },
  { value: 'risk_alert', label: 'Risk Alert', description: 'Current risk assessment' },
  { value: 'intervention_recommendation', label: 'Intervention', description: 'Suggested interventions' },
];

const PREAMBLE = {
  title: "Understanding AI-Generated Reports",
  description: "AI-Generated Reports provide human-readable clinical summaries synthesized from your TwinSphere™ digital twin analysis. Reports combine data from Forecura Vytalynx screenings, lab results, wearable data, and clinical notes.",
  details: "Report types include: Daily Summaries — today's health overview; Weekly Trends — 7-day pattern analysis; Risk Alerts — current risk assessment with urgency; Intervention Recommendations — suggested actions based on your profile. Patient-friendly summaries simplify medical terminology. Confidence scores indicate how much data was available for analysis. Reports are AI-generated and should be reviewed by your healthcare provider."
};

export function LLMReportsPanel({ patientId, isClinician = false }: LLMReportsPanelProps) {
  const [selectedType, setSelectedType] = useState<string>('daily_summary');
  const [viewingReport, setViewingReport] = useState<any>(null);
  const [showPatientView, setShowPatientView] = useState(!isClinician);
  
  const contentRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: reports, isLoading } = useQuery({
    queryKey: ["twinsphere-reports", patientId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("twinsphere_llm_reports")
        .select("*")
        .eq("patient_id", patientId)
        .order("created_at", { ascending: false })
        .limit(10);
      
      if (error) throw error;
      return data;
    },
    enabled: !!patientId,
  });

  const generateMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("twinsphere-llm-reports", {
        body: {
          action: "generate_report",
          patient_id: patientId,
          report_type: selectedType,
        },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      toast({
        title: "Report Generated",
        description: "AI health report is ready.",
      });
      queryClient.invalidateQueries({ queryKey: ["twinsphere-reports", patientId] });
      setViewingReport(data.report);
    },
    onError: (error: any) => {
      toast({
        title: "Generation Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const getReportTypeBadge = (type: string) => {
    const colors: Record<string, string> = {
      daily_summary: 'bg-blue-500/10 text-blue-500',
      weekly_trend: 'bg-purple-500/10 text-purple-500',
      risk_alert: 'bg-red-500/10 text-red-500',
      intervention_recommendation: 'bg-green-500/10 text-green-500',
    };
    return colors[type] || 'bg-gray-500/10 text-gray-500';
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Preamble */}
      <TwinSphereSectionPreamble
        title={PREAMBLE.title}
        description={PREAMBLE.description}
        details={PREAMBLE.details}
        icon={<MessageSquareText className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
      />

      {/* Exportable Content */}
      <div ref={contentRef}>
        {/* Generate Report Card */}
        {isClinician && (
          <Card className="mb-4 sm:mb-6">
            <CardHeader className="px-3 sm:px-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                    <Sparkles className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                    Generate AI Report
                  </CardTitle>
                  <CardDescription className="text-xs sm:text-sm">
                    Create AI-powered health reports using TwinSphere™ analysis
                  </CardDescription>
                </div>
                <TwinSphereExportButton
                  sectionTitle="AI Reports"
                  contentRef={contentRef}
                  fileName="twinsphere-ai-reports"
                />
              </div>
            </CardHeader>
            <CardContent className="px-3 sm:px-6">
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                <Select value={selectedType} onValueChange={setSelectedType}>
                  <SelectTrigger className="flex-1 min-h-[44px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {reportTypes.map(type => (
                      <SelectItem key={type.value} value={type.value}>
                        <div>
                          <div className="font-medium text-sm">{type.label}</div>
                          <div className="text-xs text-muted-foreground">{type.description}</div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button 
                  onClick={() => generateMutation.mutate()}
                  disabled={generateMutation.isPending}
                  className="min-h-[44px]"
                >
                  <Sparkles className={`h-4 w-4 mr-2 ${generateMutation.isPending ? 'animate-pulse' : ''}`} />
                  {generateMutation.isPending ? "Generating..." : "Generate"}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* View Toggle (for clinicians viewing patient's perspective) */}
        {isClinician && (
          <div className="flex items-center gap-2 mb-4">
            <Button
              variant={!showPatientView ? "default" : "outline"}
              size="sm"
              onClick={() => setShowPatientView(false)}
              className="min-h-[40px]"
            >
              <Stethoscope className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Clinical View</span>
              <span className="sm:hidden">Clinical</span>
            </Button>
            <Button
              variant={showPatientView ? "default" : "outline"}
              size="sm"
              onClick={() => setShowPatientView(true)}
              className="min-h-[40px]"
            >
              <User className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Patient View</span>
              <span className="sm:hidden">Patient</span>
            </Button>
          </div>
        )}

        {/* Report Viewer */}
        {viewingReport && (
          <Card className="mb-4 sm:mb-6">
            <CardHeader className="px-3 sm:px-6">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                    <FileText className="h-4 w-4 sm:h-5 sm:w-5" />
                    {reportTypes.find(t => t.value === viewingReport.report_type)?.label || 'Report'}
                  </CardTitle>
                  <CardDescription className="text-xs sm:text-sm">
                    Generated {format(new Date(viewingReport.created_at), 'MMM d, yyyy HH:mm')}
                  </CardDescription>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setViewingReport(null)}>
                  Close
                </Button>
              </div>
            </CardHeader>
            <CardContent className="px-3 sm:px-6">
              <ScrollArea className="h-[300px] sm:h-[400px] pr-2 sm:pr-4">
                {showPatientView && viewingReport.patient_friendly_summary ? (
                  <div className="prose prose-sm dark:prose-invert max-w-none">
                    <ReactMarkdown>{viewingReport.patient_friendly_summary}</ReactMarkdown>
                  </div>
                ) : (
                  <div className="prose prose-sm dark:prose-invert max-w-none">
                    <ReactMarkdown>{viewingReport.report_content}</ReactMarkdown>
                  </div>
                )}
                
                {/* Recommendations */}
                {viewingReport.recommendations && (viewingReport.recommendations as string[]).length > 0 && (
                  <div className="mt-4 sm:mt-6 p-3 sm:p-4 rounded-lg bg-muted/50">
                    <h4 className="font-semibold mb-2 text-sm">Recommendations</h4>
                    <ul className="space-y-1">
                      {(viewingReport.recommendations as string[]).map((rec: string, idx: number) => (
                        <li key={idx} className="flex items-start gap-2 text-xs sm:text-sm">
                          <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
                          {rec}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        )}

        {/* Reports List */}
        <Card>
          <CardHeader className="px-3 sm:px-6">
            <CardTitle className="text-base sm:text-lg">Report History</CardTitle>
          </CardHeader>
          <CardContent className="px-3 sm:px-6">
            {isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : reports && reports.length > 0 ? (
              <div className="space-y-2 sm:space-y-3">
                {reports.map((report: any) => (
                  <div 
                    key={report.id} 
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-3 sm:p-4 rounded-lg border hover:bg-muted/50 transition-colors cursor-pointer gap-3"
                    onClick={() => setViewingReport(report)}
                  >
                    <div className="flex items-center gap-3">
                      <FileText className="h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground shrink-0" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-sm truncate">
                            {reportTypes.find(t => t.value === report.report_type)?.label || report.report_type}
                          </span>
                          <Badge className={`${getReportTypeBadge(report.report_type)} text-xs`} variant="secondary">
                            {report.report_type?.replace(/_/g, ' ')}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground mt-1">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {format(new Date(report.created_at), 'MMM d, yyyy HH:mm')}
                          </span>
                          {report.reviewed_at && (
                            <span className="flex items-center gap-1 text-green-500">
                              <CheckCircle className="h-3 w-3" />
                              Reviewed
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 justify-end">
                      {report.confidence_score && (
                        <Badge variant="outline" className="text-xs">
                          {(report.confidence_score * 100).toFixed(0)}%
                        </Badge>
                      )}
                      <Button variant="ghost" size="sm" className="min-h-[36px]">
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 sm:py-8 text-muted-foreground">
                <FileText className="h-10 w-10 sm:h-12 sm:w-12 mx-auto mb-4 opacity-50" />
                <p className="text-sm">No reports generated yet</p>
                {isClinician && (
                  <Button 
                    variant="outline" 
                    className="mt-4 min-h-[44px]"
                    onClick={() => generateMutation.mutate()}
                  >
                    Generate First Report
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
