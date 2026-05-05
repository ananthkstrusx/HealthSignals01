import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import { ParticipantScan } from '@/types/multiScan';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import { useAuth } from '@/contexts/AuthContext';

// Helper to map AcuVital outputs to ai_biomarker_readings format for UI compatibility
const mapAcuVitalOutputsToReading = (outputs: any[], scanTimestamp?: string) => {
  if (!outputs || outputs.length === 0) return null;
  
  const vitals: Record<string, number | undefined> = {};
  const biomarkers: Record<string, number | undefined> = {};
  
  for (const output of outputs) {
    const value = output.is_suppressed ? undefined : output.value;
    const metricType = output.metric_type;
    
    // Map to expected UI field names
    switch (metricType) {
      case 'heart_rate':
        vitals.heart_rate = value;
        break;
      case 'systolic_bp':
        vitals.blood_pressure_systolic = value;
        break;
      case 'diastolic_bp':
        vitals.blood_pressure_diastolic = value;
        break;
      case 'respiratory_rate':
        vitals.respiration_rate = value;
        break;
      case 'spo2':
        vitals.oxygen_saturation = value;
        break;
      case 'temperature':
        vitals.temperature = value;
        break;
      case 'hrv':
        vitals.heart_rate_variability = value;
        break;
      case 'hemoglobin':
        biomarkers.hemoglobin = value;
        break;
      case 'glucose':
        biomarkers.blood_glucose = value;
        break;
      case 'hba1c':
        biomarkers.hba1c = value;
        break;
      case 'cholesterol':
        biomarkers.total_cholesterol = value;
        break;
    }
  }
  
  // Find average confidence
  const avgConfidence = outputs.reduce((sum, o) => sum + (o.confidence_score || 0), 0) / outputs.length;
  
  return {
    id: outputs[0]?.scan_id,
    vitals,
    biomarkers,
    risk_scores: {},
    confidence_score: avgConfidence,
    scan_date: scanTimestamp,
  };
};

export const useParticipantScans = (participantId?: string) => {
  const { user } = useAuth();
  const { hasRole } = useSecurePermissions(user?.id);
  const isSuperUser = hasRole('super_user');
  const isOrgAdmin = hasRole('org_admin');
  // Allow super users, org admins, or any authenticated user (patients can view their own scans)
  const canAccessScans = isSuperUser || isOrgAdmin || !!user;
  const [scans, setScans] = useState<ParticipantScan[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const fetchScans = useCallback(async () => {
    if (!participantId) return;
    
    if (!canAccessScans) {
      toast({
        title: 'Access Denied',
        description: 'Please log in to view scan results',
        variant: 'destructive'
      });
      return;
    }
    
    setIsLoading(true);
    try {
      // Fetch participant_scans entries for this participant
      const { data: participantScansData, error: scansError } = await supabase
        .from('participant_scans')
        .select('*')
        .eq('participant_id', participantId)
        .order('scan_date', { ascending: false });

      if (scansError) throw scansError;
      
      if (!participantScansData || participantScansData.length === 0) {
        console.log('📊 Multi-scan: No participant scans found');
        setScans([]);
        return;
      }
      
      console.log('📊 Multi-scan: Found', participantScansData.length, 'participant scans');
      
      // For each participant_scan, fetch the linked AcuVital outputs
      const scansWithOutputs = await Promise.all(
        participantScansData.map(async (scan) => {
          // Query acuvital_outputs using biomarker_reading_id as the scan_id
          const { data: outputs, error: outputsError } = await supabase
            .from('acuvital_outputs')
            .select('*')
            .eq('scan_id', scan.biomarker_reading_id);
          
          if (outputsError) {
            console.warn('⚠️ Failed to fetch AcuVital outputs for scan:', scan.id, outputsError);
          }
          
          // Get scan metadata from acuvital_scans table
          const { data: acuvitalScan } = await supabase
            .from('acuvital_scans')
            .select('scan_timestamp, signal_quality_score')
            .eq('id', scan.biomarker_reading_id)
            .maybeSingle();
          
          return {
            ...scan,
            acuvital_outputs: outputs || [],
            acuvital_scan: acuvitalScan,
            ai_biomarker_readings: mapAcuVitalOutputsToReading(
              outputs || [], 
              acuvitalScan?.scan_timestamp || scan.scan_date
            ),
          };
        })
      );
      
      setScans(scansWithOutputs as ParticipantScan[]);
    } catch (error) {
      console.error('Error fetching scans:', error);
      toast({
        title: 'Error Loading Scans',
        description: 'Failed to load scan history',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  }, [participantId, canAccessScans, toast]);

  const createScan = useCallback(async (
    acuvitalScanId: string,
    scanMetadata: {
      signal_quality_score?: number;
      lighting_score?: number;
      motion_stability_score?: number;
      device_id?: string;
    }
  ) => {
    if (!participantId) {
      console.warn('❌ Cannot create scan: No participant selected');
      return null;
    }
    
    if (!acuvitalScanId) {
      console.warn('❌ Cannot create scan: No acuvitalScanId provided');
      return null;
    }
    
    if (!canAccessScans) {
      toast({
        title: 'Access Denied',
        description: 'Please log in to save scan results',
        variant: 'destructive'
      });
      return null;
    }
    
    console.log('📝 Creating participant_scan entry:', { participantId, acuvitalScanId });
    
    setIsLoading(true);
    try {
      // Generate a human-readable scan ID
      const scanIdSuffix = Date.now().toString().slice(-6);
      
      const insertData = {
        participant_id: participantId,
        biomarker_reading_id: acuvitalScanId, // Now references acuvital_scans.id
        scan_duration_seconds: 60,
        scan_id: `AV-${scanIdSuffix}`, // Prefix with AV for AcuVital
        status: 'completed' as const,
        signal_quality_score: scanMetadata.signal_quality_score || 0.85,
        lighting_score: scanMetadata.lighting_score || 0.85,
        motion_stability_score: scanMetadata.motion_stability_score || 0.85,
        device_id: scanMetadata.device_id || 'web-app',
      };
      
      const { data, error } = await supabase
        .from('participant_scans')
        .insert([insertData])
        .select()
        .single();

      if (error) {
        console.error('❌ Error inserting participant_scan:', error);
        throw error;
      }

      console.log('✅ participant_scan created:', data);
      
      toast({
        title: 'Scan Completed',
        description: `Scan ID: ${data.scan_id}`,
      });

      // Update participant scan count
      await supabase
        .from('scan_participants')
        .update({ 
          scan_count: (await supabase
            .from('participant_scans')
            .select('id', { count: 'exact' })
            .eq('participant_id', participantId)).count || 0,
          last_scan_date: new Date().toISOString()
        })
        .eq('id', participantId);

      await fetchScans();
      return data;
    } catch (error) {
      console.error('Error creating scan:', error);
      toast({
        title: 'Scan Failed',
        description: 'Failed to save scan results',
        variant: 'destructive'
      });
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [participantId, canAccessScans, toast, fetchScans]);

  const getLatestScan = useCallback(async () => {
    if (!participantId) return null;
    
    try {
      const { data, error } = await supabase
        .from('participant_scans')
        .select('*')
        .eq('participant_id', participantId)
        .eq('status', 'completed')
        .order('scan_date', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      if (!data) return null;
      
      // Fetch AcuVital outputs for this scan
      const { data: outputs } = await supabase
        .from('acuvital_outputs')
        .select('*')
        .eq('scan_id', data.biomarker_reading_id);
      
      // Map AcuVital outputs to ai_biomarker_readings format for UI compatibility
      const enrichedData = {
        ...data,
        acuvital_outputs: outputs || [],
        ai_biomarker_readings: mapAcuVitalOutputsToReading(outputs || [], data.scan_date),
      };
      
      return enrichedData;
    } catch (error) {
      console.error('Error fetching latest scan:', error);
      return null;
    }
  }, [participantId]);

  return {
    scans,
    isLoading,
    fetchScans,
    createScan,
    getLatestScan
  };
};
