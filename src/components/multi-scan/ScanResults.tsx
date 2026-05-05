import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Activity, AlertCircle, FileText, Calendar, Clock, Download, Heart, Droplet, Activity as ActivityIcon } from 'lucide-react';
import { useParticipantManagement } from '@/hooks/multi-scan/useParticipantManagement';
import { useParticipantScans } from '@/hooks/multi-scan/useParticipantScans';
import { formatDistanceToNow } from 'date-fns';
import { useRAIHistory } from '@/hooks/useRAIHistory';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { exportScanResultsToPDF } from '@/utils/multiScanPdfExport';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

interface ScanResultsProps {
  userId: string;
}

export const ScanResults: React.FC<ScanResultsProps> = ({ userId }) => {
  const { participants, fetchParticipants, isLoading: loadingParticipants } = useParticipantManagement(userId);
  const [selectedParticipantId, setSelectedParticipantId] = useState<string>('');
  const { scans, fetchScans, isLoading: loadingScans } = useParticipantScans(selectedParticipantId);
  const { historyData, isLoading: isLoadingRAI } = useRAIHistory(selectedParticipantId);

  useEffect(() => {
    fetchParticipants();
  }, [fetchParticipants]);

  useEffect(() => {
    if (selectedParticipantId) {
      fetchScans();
    }
  }, [selectedParticipantId, fetchScans]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'default';
      case 'in_progress':
        return 'secondary';
      case 'failed':
        return 'destructive';
      case 'invalid':
        return 'outline';
      default:
        return 'default';
    }
  };

  if (loadingParticipants) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <Activity className="h-5 w-5 animate-spin mr-2" />
            <span>Loading participants...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (participants.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Scan Results
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              No participants registered yet. Please onboard participants first from the Onboarding tab.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  const selectedParticipant = participants.find(p => p.id === selectedParticipantId);

  const handleExportPDF = async () => {
    if (!selectedParticipant) return;
    await exportScanResultsToPDF(selectedParticipant.full_name, scans as any);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Scan Results
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            View biomarker scan results for participants
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 sm:items-end">
            <div className="flex-1 space-y-2">
              <Label htmlFor="participant-select" className="text-sm">Select Participant</Label>
              <Select value={selectedParticipantId} onValueChange={setSelectedParticipantId}>
                <SelectTrigger id="participant-select" className="text-sm">
                  <SelectValue placeholder="Choose a participant to view results" />
                </SelectTrigger>
                <SelectContent>
                  {participants.map((participant) => (
                    <SelectItem key={participant.id} value={participant.id} className="text-sm">
                      {participant.full_name} - {participant.scan_count} scans
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {selectedParticipantId && scans.length > 0 && (
              <Button onClick={handleExportPDF} variant="outline" className="gap-2 w-full sm:w-auto text-sm">
                <Download className="h-4 w-4" />
                <span>Export PDF</span>
              </Button>
            )}
          </div>

          {selectedParticipantId && (
            <>
              {loadingScans ? (
                <div className="flex items-center justify-center py-8">
                  <Activity className="h-5 w-5 animate-spin mr-2" />
                  <span>Loading scan results...</span>
                </div>
              ) : scans.length === 0 ? (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    No scans found for this participant. Use the SpectraSense Scan tab to perform scans.
                  </AlertDescription>
                </Alert>
              ) : (
                <Accordion type="single" collapsible className="space-y-4">
                  {scans.map((scan: any) => {
                    const scanDate = new Date(scan.scan_date);
                    const raiData = historyData.find(rai => {
                      const raiDate = new Date(rai.date);
                      return Math.abs(raiDate.getTime() - scanDate.getTime()) < 60000;
                    });

                    const reading = scan.ai_biomarker_readings;

                    return (
                      <AccordionItem key={scan.id} value={scan.id} className="border rounded-lg">
                        <AccordionTrigger className="px-3 sm:px-4 hover:no-underline">
                          <div className="flex flex-col gap-2 w-full pr-2 sm:pr-4 text-left">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-sm sm:text-base font-semibold break-all">Scan ID: {scan.scan_id}</h3>
                              <Badge variant={getStatusColor(scan.status)} className="text-xs">
                                {scan.status}
                              </Badge>
                              {raiData && (
                                <Badge variant="outline" className="flex items-center gap-1 text-xs">
                                  <Clock className="h-3 w-3" />
                                  RAI: {raiData.raiScore.toFixed(0)}%
                                </Badge>
                              )}
                            </div>
                            <div className="text-xs sm:text-sm text-muted-foreground flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {formatDistanceToNow(new Date(scan.scan_date), { addSuffix: true })}
                            </div>
                          </div>
                        </AccordionTrigger>
                        <AccordionContent className="px-3 sm:px-4 pb-4">
                          <div className="space-y-4 pt-2">
                            {/* Scan Metadata */}
                            <div className="grid grid-cols-2 gap-2 text-xs sm:text-sm">
                              <div>
                                <span className="text-muted-foreground">Duration:</span> {scan.scan_duration_seconds}s
                              </div>
                              {scan.signal_quality_score && (
                                <div>
                                  <span className="text-muted-foreground">Signal Quality:</span> {(scan.signal_quality_score * 100).toFixed(0)}%
                                </div>
                              )}
                              {scan.lighting_score && (
                                <div>
                                  <span className="text-muted-foreground">Lighting:</span> {(scan.lighting_score * 100).toFixed(0)}%
                                </div>
                              )}
                              {scan.motion_stability_score && (
                                <div>
                                  <span className="text-muted-foreground">Stability:</span> {(scan.motion_stability_score * 100).toFixed(0)}%
                                </div>
                              )}
                            </div>

                            {reading ? (
                              <>
                                {/* Vitals */}
                                {reading.vitals && (
                                  <Card>
                                    <CardHeader className="pb-3">
                                      <CardTitle className="text-sm flex items-center gap-2">
                                        <Heart className="h-4 w-4" />
                                        Vital Signs
                                      </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                                        {reading.vitals.heart_rate && (
                                          <div>
                                            <div className="text-muted-foreground text-xs">Heart Rate</div>
                                            <div className="font-semibold">{reading.vitals.heart_rate} bpm</div>
                                          </div>
                                        )}
                                        {((reading.vitals.blood_pressure_systolic || reading.vitals.systolic_bp) && 
                                          (reading.vitals.blood_pressure_diastolic || reading.vitals.diastolic_bp)) && (
                                          <div>
                                            <div className="text-muted-foreground text-xs">Blood Pressure</div>
                                            <div className="font-semibold">
                                              {reading.vitals.blood_pressure_systolic || reading.vitals.systolic_bp}/
                                              {reading.vitals.blood_pressure_diastolic || reading.vitals.diastolic_bp} mmHg
                                            </div>
                                          </div>
                                        )}
                                        {reading.vitals.oxygen_saturation && (
                                          <div>
                                            <div className="text-muted-foreground text-xs">SpO2</div>
                                            <div className="font-semibold">{reading.vitals.oxygen_saturation}%</div>
                                          </div>
                                        )}
                                        {reading.vitals.respiration_rate && (
                                          <div>
                                            <div className="text-muted-foreground text-xs">Respiration Rate</div>
                                            <div className="font-semibold">{reading.vitals.respiration_rate} bpm</div>
                                          </div>
                                        )}
                                        {reading.vitals.temperature && (
                                          <div>
                                            <div className="text-muted-foreground text-xs">Temperature</div>
                                            <div className="font-semibold">{reading.vitals.temperature}°C</div>
                                          </div>
                                        )}
                                        {reading.vitals.heart_rate_variability && (
                                          <div>
                                            <div className="text-muted-foreground text-xs">HRV</div>
                                            <div className="font-semibold">{reading.vitals.heart_rate_variability} ms</div>
                                          </div>
                                        )}
                                        {raiData && (
                                          <div>
                                            <div className="text-muted-foreground text-xs">Circadian RAI</div>
                                            <div className="font-semibold">{raiData.raiScore.toFixed(0)}%</div>
                                          </div>
                                        )}
                                      </div>
                                    </CardContent>
                                  </Card>
                                )}

                                {/* Biomarkers */}
                                {reading.biomarkers && (
                                  <Card>
                                    <CardHeader className="pb-3">
                                      <CardTitle className="text-sm flex items-center gap-2">
                                        <Droplet className="h-4 w-4" />
                                        Biomarkers
                                      </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                                        {reading.biomarkers.hemoglobin && (
                                          <div>
                                            <div className="text-muted-foreground text-xs">Hemoglobin</div>
                                            <div className="font-semibold">{reading.biomarkers.hemoglobin} g/dL</div>
                                          </div>
                                        )}
                                        {reading.biomarkers.hba1c && (
                                          <div>
                                            <div className="text-muted-foreground text-xs">HbA1c</div>
                                            <div className="font-semibold">{reading.biomarkers.hba1c}%</div>
                                          </div>
                                        )}
                                        {reading.biomarkers.blood_glucose && (
                                          <div>
                                            <div className="text-muted-foreground text-xs">Blood Glucose</div>
                                            <div className="font-semibold">{reading.biomarkers.blood_glucose} mg/dL</div>
                                          </div>
                                        )}
                                        {reading.biomarkers.total_cholesterol && (
                                          <div>
                                            <div className="text-muted-foreground text-xs">Total Cholesterol</div>
                                            <div className="font-semibold">{reading.biomarkers.total_cholesterol} mg/dL</div>
                                          </div>
                                        )}
                                        {reading.biomarkers.hydration && (
                                          <div>
                                            <div className="text-muted-foreground text-xs">Hydration</div>
                                            <div className="font-semibold">{reading.biomarkers.hydration}%</div>
                                          </div>
                                        )}
                                      </div>
                                    </CardContent>
                                  </Card>
                                )}

                                {/* Research Biomarkers - Hidden until authorized */}
                                {/* Bilirubin removed until authorized by assubramanian@forecura.ai */}

                                {/* Risk Scores */}
                                {reading.risk_scores && (
                                  <Card>
                                    <CardHeader className="pb-3">
                                      <CardTitle className="text-sm flex items-center gap-2">
                                        <ActivityIcon className="h-4 w-4" />
                                        Risk Assessment
                                      </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                                        {reading.risk_scores.cardiac_risk !== undefined && (
                                          <div>
                                            <div className="text-muted-foreground text-xs">Cardiac Risk</div>
                                            <div className="font-semibold">{reading.risk_scores.cardiac_risk}%</div>
                                          </div>
                                        )}
                                        {reading.risk_scores.cardiovascular_risk !== undefined && (
                                          <div>
                                            <div className="text-muted-foreground text-xs">Cardiovascular Risk</div>
                                            <div className="font-semibold">{reading.risk_scores.cardiovascular_risk}%</div>
                                          </div>
                                        )}
                                        {reading.risk_scores.diabetes_risk !== undefined && (
                                          <div>
                                            <div className="text-muted-foreground text-xs">Diabetes Risk</div>
                                            <div className="font-semibold">{reading.risk_scores.diabetes_risk}%</div>
                                          </div>
                                        )}
                                        {reading.risk_scores.metabolic_risk !== undefined && (
                                          <div>
                                            <div className="text-muted-foreground text-xs">Metabolic Risk</div>
                                            <div className="font-semibold">{reading.risk_scores.metabolic_risk}%</div>
                                          </div>
                                        )}
                                        {reading.risk_scores.overall_health_risk !== undefined && (
                                          <div>
                                            <div className="text-muted-foreground text-xs">Overall Health Risk</div>
                                            <div className="font-semibold">{reading.risk_scores.overall_health_risk}%</div>
                                          </div>
                                        )}
                                      </div>
                                    </CardContent>
                                  </Card>
                                )}

                                {/* Confidence Score */}
                                {reading.confidence_score && (
                                  <div className="text-sm text-muted-foreground">
                                    Confidence Score: {(reading.confidence_score * 100).toFixed(0)}%
                                  </div>
                                )}
                              </>
                            ) : (
                              <Alert>
                                <AlertCircle className="h-4 w-4" />
                                <AlertDescription>
                                  No biomarker data available for this scan
                                </AlertDescription>
                              </Alert>
                            )}
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    );
                  })}
                </Accordion>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
