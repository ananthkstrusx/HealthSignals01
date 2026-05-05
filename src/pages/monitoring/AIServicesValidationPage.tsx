import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { Brain, Activity, Scan, Heart, Layers, Droplet, Download, RefreshCw, Sparkles, TrendingUp, AlertCircle, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { fetchAIServicesSummary, fetchServiceValidationMetrics, exportValidationPackage, calculateServiceHealth, AI_SERVICES, type AIServiceValidationSummary } from "@/services/aiServicesValidationService";
import BlandAltmanChart from "./components/BlandAltmanChart";
import { fetchValidations, type ValidationRecord } from "@/services/monitoringService";

const ICONS: Record<string, any> = {
  Droplet,
  Activity,
  Scan,
  Brain,
  Heart,
  Layers,
};

const AIServicesValidationPage = () => {
  const [allSummaries, setAllSummaries] = useState<AIServiceValidationSummary[]>([]);
  const [selectedService, setSelectedService] = useState("ai_biomarkers");
  const [serviceMetrics, setServiceMetrics] = useState<AIServiceValidationSummary[]>([]);
  const [serviceValidations, setServiceValidations] = useState<ValidationRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    loadAllSummaries();
  }, []);

  useEffect(() => {
    if (selectedService) {
      loadServiceMetrics();
      loadServiceValidations();
    }
  }, [selectedService]);

  const loadAllSummaries = async () => {
    try {
      const data = await fetchAIServicesSummary();
      setAllSummaries(data);
    } catch (error) {
      console.error("Error loading summaries:", error);
    }
  };

  const loadServiceMetrics = async () => {
    setIsLoading(true);
    try {
      const data = await fetchServiceValidationMetrics(selectedService);
      setServiceMetrics(data);
    } catch (error) {
      console.error("Error loading service metrics:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadServiceValidations = async () => {
    try {
      const { validations } = await fetchValidations({
        screening_type: selectedService,
        limit: 100,
      });
      setServiceValidations(validations);
    } catch (error) {
      console.error("Error loading validations:", error);
    }
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const endDate = new Date().toISOString();
      const startDate = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString(); // Last 90 days
      const blob = await exportValidationPackage(selectedService, startDate, endDate);
      
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${selectedService}_validation_package_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      toast.success("Validation package exported successfully");
    } catch (error) {
      console.error("Error exporting:", error);
      toast.error("Failed to export validation package");
    } finally {
      setIsExporting(false);
    }
  };

  // Calculate aggregate stats for a service
  const getServiceAggregateStats = (serviceName: string) => {
    const metrics = allSummaries.filter(s => s.ai_service === serviceName);
    if (metrics.length === 0) return null;

    const totalValidations = metrics.reduce((sum, m) => sum + m.total_validations, 0);
    const confirmedCount = metrics.reduce((sum, m) => sum + m.confirmed_count, 0);
    const avgWithinThreshold = metrics.reduce((sum, m) => sum + (m.within_threshold_percentage || 0), 0) / metrics.length;
    const avgCorrelation = metrics.filter(m => m.correlation_coefficient).reduce((sum, m) => sum + (m.correlation_coefficient || 0), 0) / metrics.filter(m => m.correlation_coefficient).length;

    return {
      totalValidations,
      confirmedCount,
      avgWithinThreshold,
      avgCorrelation: isNaN(avgCorrelation) ? null : avgCorrelation,
    };
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'excellent': return 'text-green-600';
      case 'acceptable': return 'text-blue-600';
      case 'needs_attention': return 'text-yellow-600';
      case 'critical': return 'text-red-600';
      default: return 'text-muted-foreground';
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      excellent: 'default',
      acceptable: 'secondary',
      needs_attention: 'outline',
      critical: 'destructive',
    };
    return <Badge variant={variants[status] || 'outline'}>{status.replace('_', ' ')}</Badge>;
  };

  const selectedServiceInfo = AI_SERVICES.find(s => s.id === selectedService);
  const IconComponent = selectedServiceInfo ? ICONS[selectedServiceInfo.icon] : Brain;

  return (
    <div className="space-y-6">
      {/* Service Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {AI_SERVICES.map((service) => {
          const stats = getServiceAggregateStats(service.id);
          const ServiceIcon = ICONS[service.icon];
          const isSelected = selectedService === service.id;

          return (
            <Card 
              key={service.id} 
              className={`cursor-pointer transition-all hover:shadow-md ${isSelected ? 'ring-2 ring-primary' : ''}`}
              onClick={() => setSelectedService(service.id)}
            >
              <CardContent className="pt-4">
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-lg ${isSelected ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                    <ServiceIcon className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{service.name}</p>
                    <p className="text-xs text-muted-foreground line-clamp-1">{service.description}</p>
                    {stats ? (
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-sm font-medium">{stats.totalValidations} validations</span>
                        {stats.avgWithinThreshold > 0 && (
                          <Badge variant="secondary" className="text-xs">
                            {stats.avgWithinThreshold.toFixed(0)}% accurate
                          </Badge>
                        )}
                      </div>
                    ) : (
                      <p className="mt-2 text-sm text-muted-foreground">No data yet</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Selected Service Details */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <IconComponent className="h-6 w-6 text-primary" />
              <div>
                <CardTitle>{selectedServiceInfo?.name || 'AI Service'}</CardTitle>
                <CardDescription>{selectedServiceInfo?.description}</CardDescription>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={loadServiceMetrics} disabled={isLoading}>
                <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Button variant="outline" size="sm" onClick={handleExport} disabled={isExporting}>
                <Download className={`h-4 w-4 mr-2 ${isExporting ? 'animate-pulse' : ''}`} />
                Export Package
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="parameters" className="space-y-4">
            <TabsList>
              <TabsTrigger value="parameters">Parameters</TabsTrigger>
              <TabsTrigger value="analysis">Bland-Altman</TabsTrigger>
              <TabsTrigger value="ml-feedback">ML Feedback</TabsTrigger>
            </TabsList>

            <TabsContent value="parameters" className="space-y-4">
              {serviceMetrics.length === 0 ? (
                <div className="text-center py-12">
                  <AlertCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No validation data available for this service</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Validation records will appear here once clinical data is validated
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Parameter</TableHead>
                        <TableHead className="text-right hidden sm:table-cell">Validations</TableHead>
                        <TableHead className="text-right hidden md:table-cell">Confirmed</TableHead>
                        <TableHead className="text-right">Threshold %</TableHead>
                        <TableHead className="text-right hidden lg:table-cell">Mean Bias</TableHead>
                        <TableHead className="text-right hidden lg:table-cell">Correlation</TableHead>
                        <TableHead>Health</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {serviceMetrics.map((metric) => {
                        const health = calculateServiceHealth(metric);
                        return (
                          <TableRow key={metric.id}>
                            <TableCell className="font-medium">{metric.parameter_name}</TableCell>
                            <TableCell className="text-right hidden sm:table-cell">{metric.total_validations}</TableCell>
                            <TableCell className="text-right hidden md:table-cell">
                              {metric.confirmed_count}
                              <span className="text-muted-foreground text-xs ml-1">
                                ({metric.total_validations > 0 
                                  ? ((metric.confirmed_count / metric.total_validations) * 100).toFixed(0) 
                                  : 0}%)
                              </span>
                            </TableCell>
                            <TableCell className="text-right">
                              {metric.within_threshold_percentage?.toFixed(1) || '-'}%
                            </TableCell>
                            <TableCell className="text-right hidden lg:table-cell">
                              {metric.mean_bias !== null 
                                ? `${metric.mean_bias > 0 ? '+' : ''}${metric.mean_bias.toFixed(3)}` 
                                : '-'}
                            </TableCell>
                            <TableCell className="text-right hidden lg:table-cell">
                              {metric.correlation_coefficient?.toFixed(3) || '-'}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                {getStatusBadge(health.status)}
                                <span className="text-xs text-muted-foreground hidden sm:inline">{health.score}</span>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </TabsContent>

            <TabsContent value="analysis" className="space-y-4">
              {serviceValidations.length < 2 ? (
                <div className="text-center py-12">
                  <TrendingUp className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">Need at least 2 validation records for analysis</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Bland-Altman Plot</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <BlandAltmanChart 
                        validations={serviceValidations} 
                        stats={null}
                      />
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Service Statistics</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {serviceMetrics.slice(0, 4).map((metric) => (
                        <div key={metric.id} className="space-y-2">
                          <div className="flex justify-between">
                            <span className="font-medium">{metric.parameter_name}</span>
                            <span className="text-muted-foreground">
                              {metric.within_threshold_percentage?.toFixed(1) || 0}%
                            </span>
                          </div>
                          <Progress value={metric.within_threshold_percentage || 0} />
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </div>
              )}
            </TabsContent>

            <TabsContent value="ml-feedback" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-primary" />
                    ML Training Feedback Loop
                  </CardTitle>
                  <CardDescription>
                    Confirmed validations are automatically used to improve AI model accuracy
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center gap-4 p-4 rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800">
                      <CheckCircle className="h-8 w-8 text-green-600" />
                      <div>
                        <p className="font-semibold">Continuous Learning Active</p>
                        <p className="text-sm text-muted-foreground">
                          All confirmed validations are being fed into the ML fine-tuning pipeline
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="p-4 rounded-lg bg-muted/50">
                        <p className="text-sm text-muted-foreground">Training Records Created</p>
                        <p className="text-2xl font-bold">
                          {serviceMetrics.reduce((sum, m) => sum + m.confirmed_count, 0)}
                        </p>
                      </div>
                      <div className="p-4 rounded-lg bg-muted/50">
                        <p className="text-sm text-muted-foreground">Parameters Tracked</p>
                        <p className="text-2xl font-bold">{serviceMetrics.length}</p>
                      </div>
                      <div className="p-4 rounded-lg bg-muted/50">
                        <p className="text-sm text-muted-foreground">Last Updated</p>
                        <p className="text-lg font-medium">
                          {serviceMetrics[0]?.last_validation_at 
                            ? new Date(serviceMetrics[0].last_validation_at).toLocaleDateString()
                            : 'Never'}
                        </p>
                      </div>
                    </div>

                    <div className="text-sm text-muted-foreground">
                      <p className="font-medium mb-2">How it works:</p>
                      <ol className="list-decimal list-inside space-y-1">
                        <li>Clinical device readings are compared with AI predictions</li>
                        <li>Clinicians confirm or adjust the validation</li>
                        <li>Confirmed data is added to the training dataset</li>
                        <li>ML models are periodically retrained with new data</li>
                        <li>Model accuracy improves over time</li>
                      </ol>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default AIServicesValidationPage;
