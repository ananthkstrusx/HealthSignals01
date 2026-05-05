import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Database, Calendar, TrendingUp, TrendingDown, Activity, Heart } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { convertSupabaseDataToBiomarkerReading } from '@/hooks/biomarkers/utils';
import type { BiomarkerReading } from '@/hooks/biomarkers/types';
import { ForecuraHRVService as HRVService } from '@/services/hrv/forecuraHRVService';
import { useMLConfidenceBoost } from '@/hooks/useMLConfidenceBoost';
import { secureLog } from '@/utils/secureLogger';

interface PastDataPanelProps {
  readings?: BiomarkerReading[];
}

const PastDataPanel: React.FC<PastDataPanelProps> = ({ readings: propReadings }) => {
  const { user } = useAuth();
  const [readings, setReadings] = useState<BiomarkerReading[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hrvByDate, setHrvByDate] = useState<Record<string, any>>({});
  const [bioByDate, setBioByDate] = useState<Record<string, any>>({});
  const { boost: mlBoost } = useMLConfidenceBoost(user?.id);

  // Listen for data updates to refresh the panel
  useEffect(() => {
    const handleDataUpdate = () => {
      secureLog.log('🔄 Biomarker data updated - refreshing Past Data panel');
      if (user?.id && !propReadings) {
        fetchReadings();
      }
    };

    const fetchReadings = async () => {
      try {
        secureLog.log('📊 Fetching biomarker readings for user');
        const { data, error } = await supabase
          .from('ai_biomarker_readings')
          .select('*')
          .eq('user_id', user.id)
          .order('scan_date', { ascending: false })
          .limit(10);

        if (error) {
          secureLog.error('Error fetching readings:', error);
          return;
        }

        secureLog.log(`📊 Fetched readings: ${data?.length || 0} records`);
        if (data) {
          const convertedReadings = data.map(convertSupabaseDataToBiomarkerReading);
          setReadings(convertedReadings);
        }
      } catch (error) {
        secureLog.error('Error in fetchReadings:', error);
      } finally {
        setIsLoading(false);
      }
    };

    if (propReadings) {
      setReadings(propReadings);
      setIsLoading(false);
      return;
    }

    if (!user?.id) {
      setIsLoading(false);
      return;
    }

    // Initial fetch
    fetchReadings();

    // Listen for data updates
    window.addEventListener('biomarker-data-updated', handleDataUpdate);
    
    return () => {
      window.removeEventListener('biomarker-data-updated', handleDataUpdate);
    };
  }, [user?.id, propReadings]);

  // Fetch HRV and Bio-resilience summaries for day-level display
  useEffect(() => {
    if (!user?.id) return;

    const getDateKey = (iso: string) => new Date(iso).toDateString();

    (async () => {
      try {
        const [hrvAnalyses] = await Promise.all([
          HRVService.getHRVAnalyses(user.id, 50)
        ]);

        const hrvMap: Record<string, any> = {};
        (hrvAnalyses || []).forEach((r: any) => {
          const key = getDateKey(r.scan_date);
          if (!hrvMap[key]) hrvMap[key] = r; // keep latest per day
        });
        setHrvByDate(hrvMap);

        const { data: bioData, error: bioErr } = await supabase
          .from('bio_resilience_readings')
          .select('*')
          .eq('user_id', user.id)
          .order('scan_date', { ascending: false })
          .limit(50);
        if (bioErr) secureLog.error('Bio-resilience fetch error:', bioErr);
        const bioMap: Record<string, any> = {};
        (bioData || []).forEach((r: any) => {
          const key = getDateKey(r.scan_date);
          if (!bioMap[key]) bioMap[key] = r;
        });
        setBioByDate(bioMap);
      } catch (e) {
        secureLog.error('Failed to fetch HRV/Bio-resilience summaries', e);
      }
    })();
  }, [user?.id]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  const getRiskColor = (score: number) => {
    if (score >= 80) return 'text-red-600 bg-red-50';
    if (score >= 60) return 'text-yellow-600 bg-yellow-50';
    return 'text-green-600 bg-green-50';
  };

  const getRiskIcon = (score: number) => {
    if (score >= 60) return <TrendingUp className="h-4 w-4" />;
    return <TrendingDown className="h-4 w-4" />;
  };

  // Compute enhanced confidence with ML boost
  const getEnhancedConfidence = (baseConfidence: number) => {
    return Math.min(100, Math.round(baseConfidence + mlBoost));
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Past Data Analysis
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (readings.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Past Data Analysis
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Database className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Data Available</h3>
            <p className="text-gray-600">
              Complete your first biomarker scan to see historical data here.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Group readings by date for the accordion
  const groupedReadings = readings.reduce((acc, reading) => {
    const dateKey = new Date(reading.scan_date).toDateString();
    if (!acc[dateKey]) {
      acc[dateKey] = [];
    }
    acc[dateKey].push(reading);
    return acc;
  }, {} as Record<string, BiomarkerReading[]>);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Past Data Analysis
            </div>
            <Badge variant="outline" className="bg-blue-100 text-blue-800">
              {readings.length} Scans
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Accordion type="single" collapsible className="w-full">
            {Object.entries(groupedReadings).map(([dateKey, dayReadings], index) => {
              const dateHrv = hrvByDate[dateKey];
              const dateBio = bioByDate[dateKey];
              
              return (
                <AccordionItem key={dateKey} value={`date-${index}`}>
                  <AccordionTrigger className="hover:no-underline">
                    <div className="flex items-center justify-between w-full pr-4">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        <span className="font-medium">{dateKey}</span>
                      </div>
                      <Badge variant="secondary">{dayReadings.length} scan{dayReadings.length > 1 ? 's' : ''}</Badge>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-4">
                      {dayReadings.map((reading) => (
                        <Card key={reading.id} className="border-l-4 border-l-blue-500">
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between mb-4">
                              <h4 className="font-semibold text-lg">Scan Results</h4>
                              <span className="text-sm text-gray-500">{formatDate(reading.scan_date)}</span>
                            </div>
                            
                            {/* Main metrics grid */}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                              {/* Vitals Section */}
                              <div className="space-y-2">
                                <h5 className="font-medium text-gray-700 border-b pb-1">Vital Signs</h5>
                                <div className="space-y-1 text-sm">
                                  <div className="flex justify-between">
                                    <span>Heart Rate:</span>
                                    <span className="font-medium">{reading.vitals?.heart_rate || reading.biomarkers?.heart_rate || 0} bpm</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span>Blood Pressure:</span>
                                    <span className="font-medium">
                                      {reading.vitals?.systolic_bp || reading.biomarkers?.systolic_bp || 0}/
                                      {reading.vitals?.diastolic_bp || reading.biomarkers?.diastolic_bp || 0} mmHg
                                    </span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span>SpO2:</span>
                                    <span className="font-medium">{reading.vitals?.oxygen_saturation || reading.biomarkers?.spO2 || 0}%</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span>Respiration:</span>
                                    <span className="font-medium">{reading.vitals?.respiration_rate || reading.biomarkers?.respiration_rate || 0} /min</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span>Temperature:</span>
                                    <span className="font-medium">
                                      {(() => {
                                        const temp = reading.vitals?.temperature || reading.biomarkers?.temperature;
                                        // If temperature is 0 or not set, show N/A instead of displaying 0°F
                                        return temp && temp > 0 ? `${temp}°F` : 'N/A';
                                      })()}
                                    </span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span>HRV:</span>
                                    <span className="font-medium">{reading.vitals?.hrv || reading.biomarkers?.hrv || 0} ms</span>
                                  </div>
                                </div>
                              </div>

                              {/* Biomarkers Section */}
                              <div className="space-y-2">
                                <h5 className="font-medium text-gray-700 border-b pb-1">Biomarkers</h5>
                                <div className="space-y-1 text-sm">
                                  <div className="flex justify-between">
                                    <span>Hemoglobin:</span>
                                    <span className="font-medium">{reading.biomarkers?.hemoglobin || 0} g/dL</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span>HbA1c:</span>
                                    <span className="font-medium">{reading.biomarkers?.hbA1c || 0}%</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span>Total Cholesterol:</span>
                                    <span className="font-medium">{reading.biomarkers?.total_cholesterol || 0} mg/dL</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span>Blood Glucose:</span>
                                    <span className="font-medium">{reading.biomarkers?.blood_glucose || 0} mg/dL</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span>Bilirubin:</span>
                                    <span className="font-medium">{reading.biomarkers?.bilirubin || 0} mg/dL</span>
                                  </div>
                                  {(() => {
                                    const hydrationVal = (reading.biomarkers?.hydration ?? (reading.vitals as any)?.hydration_percentage) as number | undefined;
                                    return hydrationVal && hydrationVal > 0 ? (
                                      <div className="flex justify-between">
                                        <span>Hydration:</span>
                                        <span className="font-medium">{hydrationVal}%</span>
                                      </div>
                                    ) : null;
                                  })()}
                                  <div className="flex justify-between">
                                    <span>Stress Level (0-10):</span>
                                    <span className="font-medium">
                                      {(() => {
                                        const rawStress = reading.biomarkers?.stress_level ?? (reading.risk_scores as any)?.stress_level;
                                        if (rawStress == null) return 'N/A';
                                        // If stress level is > 10, assume it's on 0-100 scale and convert to 0-10
                                        const normalizedStress = rawStress > 10 ? (rawStress / 10).toFixed(1) : rawStress.toFixed(1);
                                        return `${normalizedStress}/10`;
                                      })()}
                                    </span>
                                  </div>
                                  {(() => {
                                    const fatigueVal = (reading.biomarkers?.fatigue ?? (reading as any).research_biomarkers?.fatigue) as number | undefined;
                                    return fatigueVal && fatigueVal > 0 ? (
                                      <div className="flex justify-between">
                                        <span>Fatigue:</span>
                                        <span className="font-medium">{fatigueVal}/10</span>
                                      </div>
                                    ) : null;
                                  })()}

                                </div>
                              </div>

                              {/* Risk Assessment Section */}
                              <div className="space-y-2">
                                <h5 className="font-medium text-gray-700 border-b pb-1">Risk Assessment</h5>
                                <div className="space-y-2">
                                  {(() => {
                                    // Check multiple possible field names for cardiovascular risk
                                    const riskScores = reading.risk_scores as any;
                                    const v = reading.risk_scores?.cardiovascular ?? 
                                             riskScores?.cardiovascular_risk ??
                                             (reading as any).riskScores?.cardiovascular;
                                    const has = v !== undefined && v !== null;
                                    return (
                                      <div className="flex items-center justify-between">
                                        <span className="text-sm">Cardiovascular Risk:</span>
                                        <div className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${has ? getRiskColor(v as number) : 'text-gray-600 bg-gray-100'}`}>
                                          {has ? getRiskIcon(v as number) : null}
                                          {has ? `${v}%` : 'N/A'}
                                        </div>
                                      </div>
                                    );
                                  })()}

                                  <div className="flex items-center justify-between">
                                    <span className="text-sm">Diabetes Risk:</span>
                                    <div className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${getRiskColor(reading.risk_scores?.diabetes || 0)}`}>
                                      {getRiskIcon(reading.risk_scores?.diabetes || 0)}
                                      {reading.risk_scores?.diabetes || 0}%
                                    </div>
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <span className="text-sm">Overall Health Risk:</span>
                                    <div className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${getRiskColor(reading.risk_scores?.overall || 0)}`}>
                                      {getRiskIcon(reading.risk_scores?.overall || 0)}
                                      {reading.risk_scores?.overall || 0}%
                                    </div>
                                  </div>
                                </div>
                                
                                <div className="mt-3 pt-2 border-t">
                                  <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium">Confidence Score:</span>
                                    <Badge variant="outline" className="bg-green-50 text-green-700">
                                      {getEnhancedConfidence(reading.confidence_score || 85)}%
                                    </Badge>
                                  </div>
                                  {mlBoost > 0 && (
                                    <div className="flex items-center justify-between mt-1">
                                      <span className="text-xs text-muted-foreground">ML Progression Boost:</span>
                                      <span className="text-xs text-green-600">+{mlBoost.toFixed(1)}</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* HRV Metrics Section (if available for this date) */}
                            {dateHrv && (
                              <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                                <h6 className="flex items-center gap-2 font-medium text-blue-700 mb-2">
                                  <Heart className="h-4 w-4" />
                                  HRV Analysis
                                </h6>
                                <div className="grid grid-cols-3 gap-4 text-sm">
                                  <div className="text-center">
                                    <div className="font-medium">{dateHrv.sdnn || 0} ms</div>
                                    <div className="text-muted-foreground text-xs">SDNN</div>
                                  </div>
                                  <div className="text-center">
                                    <div className="font-medium">{dateHrv.rmssd || 0} ms</div>
                                    <div className="text-muted-foreground text-xs">RMSSD</div>
                                  </div>
                                  <div className="text-center">
                                    <div className="font-medium">{dateHrv.lf_hf_ratio || 0}</div>
                                    <div className="text-muted-foreground text-xs">LF/HF</div>
                                  </div>
                                </div>
                              </div>
                            )}

                            {/* Bio-Resilience Section (if available for this date) */}
                            {dateBio && (
                              <div className="mb-4 p-3 bg-green-50 rounded-lg">
                                <h6 className="flex items-center gap-2 font-medium text-green-700 mb-2">
                                  <Activity className="h-4 w-4" />
                                  Bio-Resilience Metrics
                                </h6>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                                  <div className="text-center">
                                    <div className="font-medium">{dateBio.bioresilience_score || 0}</div>
                                    <div className="text-muted-foreground text-xs">Resilience Score</div>
                                  </div>
                                  <div className="text-center">
                                    <div className="font-medium">{dateBio.hydration_index_percent || 0}%</div>
                                    <div className="text-muted-foreground text-xs">Hydration Index</div>
                                  </div>
                                  <div className="text-center">
                                    <div className="font-medium">{dateBio.fatigue_index_score || 0}</div>
                                    <div className="text-muted-foreground text-xs">Fatigue Index</div>
                                  </div>
                                  <div className="text-center">
                                    <div className="font-medium">{dateBio.stress_load_index || 0}</div>
                                    <div className="text-muted-foreground text-xs">Stress Load</div>
                                  </div>
                                </div>
                              </div>
                            )}

                            {reading.notes && (
                              <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                                <h6 className="font-medium text-gray-700 mb-1">Notes:</h6>
                                <p className="text-sm text-gray-600">{reading.notes}</p>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        </CardContent>
      </Card>
    </div>
  );
};

export default PastDataPanel;