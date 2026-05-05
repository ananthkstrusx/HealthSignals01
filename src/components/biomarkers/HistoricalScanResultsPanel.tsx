
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Eye, EyeOff, Heart, Activity, Droplets } from "lucide-react";

interface HistoricalScanResultsPanelProps {
  userId: string;
}

const HistoricalScanResultsPanel: React.FC<HistoricalScanResultsPanelProps> = ({ userId }) => {
  const [scanResults, setScanResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedResults, setExpandedResults] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchScanResults();
  }, [userId]);

  const fetchScanResults = async () => {
    try {
      console.log('Fetching scan results for user:', userId);
      
      // Fetch from acuvital_scans (migrated from ai_biomarker_readings)
      const { data: scans, error: scansError } = await supabase
        .from('acuvital_scans')
        .select('id, scan_timestamp, signal_quality_score, context_profile')
        .eq('user_id', userId)
        .order('scan_timestamp', { ascending: false })
        .limit(10);

      if (scansError) {
        console.error('Error fetching scan results:', scansError);
        return;
      }

      if (!scans?.length) {
        setScanResults([]);
        return;
      }

      // Fetch outputs for these scans
      const scanIds = scans.map(s => s.id);
      const { data: outputs, error: outputsError } = await supabase
        .from('acuvital_outputs')
        .select('scan_id, metric_type, value, confidence_score, domain')
        .in('scan_id', scanIds)
        .eq('is_suppressed', false);

      if (outputsError) {
        console.error('Error fetching outputs:', outputsError);
        return;
      }

      // Group outputs by scan_id
      const outputsByScan = (outputs || []).reduce((acc, o) => {
        if (!acc[o.scan_id]) acc[o.scan_id] = [];
        acc[o.scan_id].push(o);
        return acc;
      }, {} as Record<string, typeof outputs>);

      // Transform to legacy format for compatibility
      const transformedResults = scans.map(scan => {
        const scanOutputs = outputsByScan[scan.id] || [];
        const getMetric = (type: string) => {
          const output = scanOutputs.find(o => o.metric_type === type);
          return output?.value ?? null;
        };

        return {
          id: scan.id,
          user_id: userId,
          scan_date: scan.scan_timestamp,
          vitals: {
            heart_rate: getMetric('heart_rate'),
            respiration_rate: getMetric('respiratory_rate'),
            oxygen_saturation: getMetric('spo2'),
            systolic_bp: getMetric('systolic_bp'),
            diastolic_bp: getMetric('diastolic_bp'),
            hrv: getMetric('hrv'),
            temperature: getMetric('temperature'),
          },
          biomarkers: {
            hemoglobin: getMetric('hemoglobin'),
            hba1c: getMetric('hba1c'),
            blood_glucose: getMetric('glucose'),
            total_cholesterol: getMetric('cholesterol'),
            bilirubin: getMetric('bilirubin'),
          },
          confidence_score: scan.signal_quality_score ? scan.signal_quality_score * 100 : 85,
        };
      });

      console.log('Fetched scan results:', transformedResults);
      setScanResults(transformedResults);
    } catch (error) {
      console.error('Error in fetchScanResults:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleExpanded = (id: string) => {
    const newExpanded = new Set(expandedResults);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedResults(newExpanded);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getBiomarkerValue = (data: any, path: string, defaultValue: any = 'N/A') => {
    if (!data) return defaultValue;
    
    const keys = path.split('.');
    let current = data;
    
    for (const key of keys) {
      if (current && typeof current === 'object' && key in current) {
        current = current[key];
      } else {
        return defaultValue;
      }
    }
    
    return current !== undefined && current !== null ? current : defaultValue;
  };

  const formatBiomarkerValue = (value: any, unit: string = '') => {
    if (value === 'N/A' || value === undefined || value === null) return 'N/A';
    if (typeof value === 'number') {
      return `${value.toFixed(1)}${unit}`;
    }
    return `${value}${unit}`;
  };

  const getBiomarkerStatus = (value: any, normalRange: { min: number, max: number }) => {
    if (value === 'N/A' || typeof value !== 'number') return 'unknown';
    if (value < normalRange.min) return 'low';
    if (value > normalRange.max) return 'high';
    return 'normal';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'normal': return 'text-green-600';
      case 'low': return 'text-blue-600';
      case 'high': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const biomarkerRanges = {
    heartRate: { min: 60, max: 100 },
    oxygenSaturation: { min: 95, max: 100 },
    respiratoryRate: { min: 12, max: 20 },
    systolic: { min: 90, max: 120 },
    diastolic: { min: 60, max: 80 },
    hrv: { min: 30, max: 60 },
    hemoglobin: { min: 12, max: 16 },
    hbA1c: { min: 4, max: 5.7 },
    totalCholesterol: { min: 100, max: 200 },
    bilirubin: { min: 0.3, max: 1.2 }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Historical Biomarker Results</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin" />
          <span className="ml-2">Loading scan history...</span>
        </CardContent>
      </Card>
    );
  }

  if (scanResults.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Historical Biomarker Results</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-500 text-center py-8">
            No scan results found. Complete a biomarker scan to see results here.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-blue-600" />
          Historical Biomarker Results ({scanResults.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {scanResults.map((result) => {
            const isExpanded = expandedResults.has(result.id);
            const rawVitals = result.vitals || {};
            const vitals = {
              heartRate: rawVitals.heartRate ?? rawVitals.heart_rate,
              oxygenSaturation: rawVitals.oxygenSaturation ?? rawVitals.oxygen_saturation ?? rawVitals.spO2,
              respiratoryRate: rawVitals.respiratoryRate ?? rawVitals.respiration_rate,
              bloodPressure: {
                systolic: rawVitals.bloodPressure?.systolic ?? rawVitals.systolic_bp,
                diastolic: rawVitals.bloodPressure?.diastolic ?? rawVitals.diastolic_bp,
              },
              hrv: rawVitals.hrv ?? rawVitals.sdnn ?? rawVitals.rmssd
            };
            const rawBiomarkers = result.biomarkers || {};
            const biomarkers = {
              hemoglobin: rawBiomarkers.hemoglobin,
              hbA1c: rawBiomarkers.hbA1c ?? rawBiomarkers.hba1c,
              totalCholesterol: rawBiomarkers.totalCholesterol ?? rawBiomarkers.total_cholesterol,
              bilirubin: rawBiomarkers.bilirubin,
              hrv: vitals.hrv
            };
            
            return (
              <div key={result.id} className="border rounded-lg p-4 bg-gray-50">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <div className="font-medium text-lg">{formatDate(result.scan_date)}</div>
                    <div className="text-sm text-gray-600 flex items-center gap-4">
                      <span>Confidence: {result.confidence_score || 'N/A'}%</span>
                      <span>Duration: {result.scan_duration || 60}s</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={result.confidence_score >= 90 ? "default" : "secondary"}>
                      {result.confidence_score >= 90 ? "High Quality" : "Moderate Quality"}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleExpanded(result.id)}
                    >
                      {isExpanded ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>

                {/* Key Biomarkers Summary */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-3">
                  {/* Vital Signs */}
                  <div className="bg-white rounded p-2 border">
                    <div className="flex items-center gap-1 mb-1">
                      <Heart className="h-3 w-3 text-red-500" />
                      <span className="text-xs font-medium">Heart Rate</span>
                    </div>
                    <div className={`font-mono text-sm ${getStatusColor(getBiomarkerStatus(getBiomarkerValue(vitals, 'heartRate'), biomarkerRanges.heartRate))}`}>
                      {formatBiomarkerValue(getBiomarkerValue(vitals, 'heartRate'), ' bpm')}
                    </div>
                  </div>

                  <div className="bg-white rounded p-2 border">
                    <div className="flex items-center gap-1 mb-1">
                      <Droplets className="h-3 w-3 text-blue-500" />
                      <span className="text-xs font-medium">SpO₂</span>
                    </div>
                    <div className={`font-mono text-sm ${getStatusColor(getBiomarkerStatus(getBiomarkerValue(vitals, 'oxygenSaturation'), biomarkerRanges.oxygenSaturation))}`}>
                      {formatBiomarkerValue(getBiomarkerValue(vitals, 'oxygenSaturation'), '%')}
                    </div>
                  </div>

                  <div className="bg-white rounded p-2 border">
                    <div className="text-xs font-medium mb-1">BP</div>
                    <div className="font-mono text-sm">
                      <span className={getStatusColor(getBiomarkerStatus(getBiomarkerValue(vitals, 'bloodPressure.systolic'), biomarkerRanges.systolic))}>
                        {getBiomarkerValue(vitals, 'bloodPressure.systolic', '--')}
                      </span>
                      <span className="text-gray-400">/</span>
                      <span className={getStatusColor(getBiomarkerStatus(getBiomarkerValue(vitals, 'bloodPressure.diastolic'), biomarkerRanges.diastolic))}>
                        {getBiomarkerValue(vitals, 'bloodPressure.diastolic', '--')}
                      </span>
                    </div>
                  </div>

                  <div className="bg-white rounded p-2 border">
                    <div className="text-xs font-medium mb-1">Respiration</div>
                    <div className={`font-mono text-sm ${getStatusColor(getBiomarkerStatus(getBiomarkerValue(vitals, 'respiratoryRate'), biomarkerRanges.respiratoryRate))}`}>
                      {formatBiomarkerValue(getBiomarkerValue(vitals, 'respiratoryRate'), ' rpm')}
                    </div>
                  </div>

                  <div className="bg-white rounded p-2 border">
                    <div className="text-xs font-medium mb-1">HRV</div>
                    <div className={`font-mono text-sm ${getStatusColor(getBiomarkerStatus(getBiomarkerValue(biomarkers, 'hrv'), biomarkerRanges.hrv))}`}>
                      {formatBiomarkerValue(getBiomarkerValue(biomarkers, 'hrv'), ' ms')}
                    </div>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="mt-4 space-y-4 border-t pt-4">
                    {/* Blood Biomarkers */}
                    <div>
                      <h4 className="font-medium text-sm mb-3 text-gray-700">Blood Biomarkers</h4>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="bg-white rounded p-2 border">
                          <div className="text-xs font-medium mb-1">Hemoglobin</div>
                          <div className={`font-mono text-sm ${getStatusColor(getBiomarkerStatus(getBiomarkerValue(biomarkers, 'hemoglobin'), biomarkerRanges.hemoglobin))}`}>
                            {formatBiomarkerValue(getBiomarkerValue(biomarkers, 'hemoglobin'), ' g/dL')}
                          </div>
                        </div>

                        <div className="bg-white rounded p-2 border">
                          <div className="text-xs font-medium mb-1">HbA1c</div>
                          <div className={`font-mono text-sm ${getStatusColor(getBiomarkerStatus(getBiomarkerValue(biomarkers, 'hbA1c'), biomarkerRanges.hbA1c))}`}>
                            {formatBiomarkerValue(getBiomarkerValue(biomarkers, 'hbA1c'), '%')}
                          </div>
                        </div>

                        <div className="bg-white rounded p-2 border">
                          <div className="text-xs font-medium mb-1">Cholesterol</div>
                          <div className={`font-mono text-sm ${getStatusColor(getBiomarkerStatus(getBiomarkerValue(biomarkers, 'totalCholesterol'), biomarkerRanges.totalCholesterol))}`}>
                            {formatBiomarkerValue(getBiomarkerValue(biomarkers, 'totalCholesterol'), ' mg/dL')}
                          </div>
                        </div>

                        <div className="bg-white rounded p-2 border">
                          <div className="text-xs font-medium mb-1">Bilirubin</div>
                          <div className={`font-mono text-sm ${getStatusColor(getBiomarkerStatus(getBiomarkerValue(biomarkers, 'bilirubin'), biomarkerRanges.bilirubin))}`}>
                            {formatBiomarkerValue(getBiomarkerValue(biomarkers, 'bilirubin'), ' mg/dL')}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* OD Signal Data */}
                    {result.od_values && (
                      <div>
                        <h4 className="font-medium text-sm mb-2 text-gray-700">OD Signal Quality</h4>
                        <div className="bg-white rounded p-3 border">
                          <div className="grid grid-cols-4 gap-3 text-xs">
                            <div className="text-center">
                              <div className="text-red-600 font-mono font-bold">
                                {result.od_values.R?.length || 0}
                              </div>
                              <div className="text-red-700">Red Channel</div>
                            </div>
                            <div className="text-center">
                              <div className="text-green-600 font-mono font-bold">
                                {result.od_values.G?.length || 0}
                              </div>
                              <div className="text-green-700">Green Channel</div>
                            </div>
                            <div className="text-center">
                              <div className="text-blue-600 font-mono font-bold">
                                {result.od_values.B?.length || 0}
                              </div>
                              <div className="text-blue-700">Blue Channel</div>
                            </div>
                            <div className="text-center">
                              <div className="text-yellow-600 font-mono font-bold">
                                {result.od_values.Y?.length || 0}
                              </div>
                              <div className="text-yellow-700">Yellow Channel</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Notes */}
                    {result.notes && (
                      <div>
                        <h4 className="font-medium text-sm mb-2 text-gray-700">Notes</h4>
                        <div className="text-sm bg-white p-2 rounded border">{result.notes}</div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};

export default HistoricalScanResultsPanel;
