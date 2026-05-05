import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ReportTypeSelector } from '@/components/reports/ReportTypeSelector';
import { TemplateSelector } from '@/components/reports/TemplateSelector';
import { PatientSelector } from '@/components/reports/PatientSelector';
import { AgenticWorkflowVisualization } from '@/components/reports/AgenticWorkflowVisualization';
import { ReportViewer } from '@/components/reports/ReportViewer';
import { ReportHistory } from '@/components/reports/ReportHistory';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useReportGeneration } from '@/hooks/useReportGeneration';
import { useReportTemplates } from '@/hooks/useReportTemplates';
import { reportGenerationService } from '@/services/reportGenerationService';
import { Loader2, FileText, X, FilePlus, Eye, History, LucideIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface TileConfig {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  badge?: string;
}

export const ReportsGenerate = () => {
  const [selectedReportType, setSelectedReportType] = useState<string>('');
  const [selectedTemplate, setSelectedTemplate] = useState<string>('');
  const [selectedPatient, setSelectedPatient] = useState<string>('');
  const [permissions, setPermissions] = useState<any>(null);
  const [activeTile, setActiveTile] = useState<string | null>(null);

  const { generateReport, isGenerating, progress, report, reset } = useReportGeneration();
  const { templates, loading: templatesLoading } = useReportTemplates(selectedReportType as any);
  const { toast } = useToast();

  useEffect(() => {
    const loadPermissions = async () => {
      const perms = await reportGenerationService.getUserPermissions();
      setPermissions(perms);
    };
    loadPermissions();
  }, []);

  const handleGenerate = async () => {
    if (!selectedReportType || !selectedTemplate || !selectedPatient) {
      toast({
        title: "Missing Information",
        description: "Please select report type, template, and patient.",
        variant: "destructive",
      });
      return;
    }

    try {
      await generateReport({
        reportType: selectedReportType,
        patientId: selectedPatient,
        templateId: selectedTemplate,
      });
      setActiveTile('result');
    } catch (error) {
      console.error('Generation error:', error);
    }
  };

  const canGenerate = permissions?.can_generate_reports && 
                      selectedReportType && 
                      selectedTemplate && 
                      selectedPatient;

  const tiles: TileConfig[] = [
    {
      id: 'generate',
      title: 'Generate Report',
      description: 'Create AI-powered clinical reports',
      icon: FilePlus,
      badge: 'AI',
    },
    {
      id: 'result',
      title: 'View Result',
      description: 'Review generated report content',
      icon: Eye,
      badge: report ? 'Ready' : undefined,
    },
    {
      id: 'history',
      title: 'History',
      description: 'Browse previous reports',
      icon: History,
    },
  ];

  if (!permissions) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-united-gold" />
      </div>
    );
  }

  if (!permissions.can_generate_reports) {
    return (
      <div className="container mx-auto p-6">
        <Card className="border-united-blue-light">
          <CardHeader>
            <CardTitle className="text-united-navy">Access Denied</CardTitle>
            <CardDescription>
              You don't have permission to generate reports. Please contact your administrator.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const renderTileContent = () => {
    switch (activeTile) {
      case 'generate':
        return (
          <div className="space-y-4 sm:space-y-6">
            <Card className="border-united-blue-light bg-gradient-to-br from-background to-united-blue-muted/10">
              <CardHeader className="p-4 sm:p-6 bg-united-blue-muted/10 border-b border-united-blue-light/30">
                <CardTitle className="text-base sm:text-lg text-united-navy">Report Configuration</CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  Select report type, template, and patient to generate an AI-powered report
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 sm:p-6 pt-4 space-y-4 sm:space-y-6">
                <ReportTypeSelector
                  selectedType={selectedReportType}
                  onSelectType={setSelectedReportType}
                  allowedTypes={permissions?.allowed_report_types || []}
                />

                {selectedReportType && (
                  <TemplateSelector
                    reportType={selectedReportType as any}
                    selectedTemplate={selectedTemplate}
                    onSelectTemplate={setSelectedTemplate}
                    templates={templates}
                    loading={templatesLoading}
                  />
                )}

                {selectedReportType && selectedTemplate && (
                  <PatientSelector
                    selectedPatient={selectedPatient}
                    onSelectPatient={setSelectedPatient}
                  />
                )}

                <div className="flex flex-col sm:flex-row justify-end gap-2 sm:gap-4">
                  <Button
                    variant="outline"
                    onClick={reset}
                    disabled={isGenerating}
                    className="w-full sm:w-auto border-united-blue-light text-united-navy hover:bg-united-blue-muted/20"
                  >
                    Reset
                  </Button>
                  <Button
                    onClick={handleGenerate}
                    disabled={!canGenerate || isGenerating}
                    className="w-full sm:w-auto min-h-[44px] bg-united-gold hover:bg-united-gold/90 text-white"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      'Generate Report'
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {isGenerating && progress && (
              <AgenticWorkflowVisualization
                progress={progress}
                isGenerating={isGenerating}
              />
            )}
          </div>
        );
      case 'result':
        return report ? (
          <ReportViewer
            report={report}
            canAuthorizeVisibility={permissions?.can_authorize_visibility}
          />
        ) : (
          <Card className="border-united-blue-light bg-gradient-to-br from-background to-united-blue-muted/10">
            <CardContent className="p-8 text-center">
              <Eye className="h-12 w-12 mx-auto mb-4 text-united-blue-light" />
              <p className="text-muted-foreground">No report generated yet. Generate a report first to view results.</p>
              <Button 
                className="mt-4 bg-united-gold hover:bg-united-gold/90 text-white"
                onClick={() => setActiveTile('generate')}
              >
                Generate Report
              </Button>
            </CardContent>
          </Card>
        );
      case 'history':
        return <ReportHistory />;
      default:
        return null;
    }
  };

  return (
    <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold flex items-center gap-2 text-united-navy">
            <FileText className="h-6 w-6 sm:h-8 sm:w-8 flex-shrink-0 text-united-gold" />
            <span className="hidden sm:inline">Agentic Report Generation</span>
            <span className="sm:hidden">Report Generation</span>
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1 sm:mt-2">
            Generate AI-powered clinical reports with LangGraph agent orchestration
          </p>
        </div>
      </div>

      {!activeTile ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {tiles.map((tile) => {
            const Icon = tile.icon;
            const isDisabled = tile.id === 'result' && !report;
            
            return (
              <Card
                key={tile.id}
                className={`cursor-pointer transition-all duration-200 border-united-blue-light bg-gradient-to-br from-background to-united-blue-muted/10 hover:border-united-gold hover:shadow-lg ${
                  isDisabled ? 'opacity-50 cursor-not-allowed' : ''
                }`}
                onClick={() => !isDisabled && setActiveTile(tile.id)}
              >
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="h-12 w-12 rounded-lg bg-united-gold/10 flex items-center justify-center">
                      <Icon className="h-6 w-6 text-united-gold" />
                    </div>
                    {tile.badge && (
                      <Badge className="bg-united-gold/10 text-united-gold border-united-gold/30">
                        {tile.badge}
                      </Badge>
                    )}
                  </div>
                  <h3 className="font-semibold text-lg text-united-navy mb-1">{tile.title}</h3>
                  <p className="text-sm text-muted-foreground">{tile.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          <Button
            variant="outline"
            onClick={() => setActiveTile(null)}
            className="border-united-blue-light text-united-navy hover:bg-united-blue-muted/20"
          >
            <X className="h-4 w-4 mr-2" />
            Close
          </Button>
          {renderTileContent()}
        </div>
      )}
    </div>
  );
};

export default ReportsGenerate;
