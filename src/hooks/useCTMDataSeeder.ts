/**
 * useCTMDataSeeder Hook
 * Seeds sample demo data for TwinSphere CTM testing
 * 
 * Creates:
 * - Sample trial protocol
 * - Observation windows
 * - Data quality metrics
 * - Version-locked analyses
 * - Cohort summaries
 */

import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface SeedResult {
  protocolId: string;
  windowIds: string[];
  qualityMetricIds: string[];
  analysisIds: string[];
  cohortSummaryIds: string[];
}

export const useCTMDataSeeder = () => {
  const { user } = useAuth();
  const [isSeeding, setIsSeeding] = useState(false);
  const [seedResult, setSeedResult] = useState<SeedResult | null>(null);

  const seedDemoData = async (): Promise<SeedResult | null> => {
    if (!user) {
      toast.error('Authentication required');
      return null;
    }

    setIsSeeding(true);

    try {
      // 1. Create sample protocol
      const protocolData = {
        protocol_id: 'FCR-CTM-2025-001',
        protocol_name: 'Forecura TwinSphere Clinical Validation Study',
        study_phase: 'Phase II',
        trial_start_date: '2025-01-15',
        trial_end_date: '2025-12-31',
        sponsor_name: 'Forecura Health Technologies',
        principal_investigator: 'Dr. A. Subramanian',
        irb_approval_number: 'IRB-2025-FCR-001',
        description: 'Multi-center validation study for TwinSphere longitudinal biomarker monitoring platform. This protocol establishes controlled observation windows for clinical evaluation of VitalFusion AI outputs without adaptive behavior.',
        is_active: true,
        is_locked: false,
        created_by: user.id,
      };

      const { data: protocol, error: protocolError } = await supabase
        .from('ctm_trial_protocols')
        .insert(protocolData)
        .select()
        .single();

      if (protocolError) throw protocolError;

      // 2. Create observation windows
      const windowsData = [
        {
          protocol_id: protocol.id,
          window_name: 'Baseline Observation Period',
          window_start_date: '2025-01-15',
          window_end_date: '2025-02-14',
          is_locked: false,
        },
        {
          protocol_id: protocol.id,
          window_name: 'Intervention Observation Period',
          window_start_date: '2025-02-15',
          window_end_date: '2025-05-15',
          is_locked: false,
        },
        {
          protocol_id: protocol.id,
          window_name: 'Follow-up Observation Period',
          window_start_date: '2025-05-16',
          window_end_date: '2025-08-14',
          is_locked: false,
        },
      ];

      const { data: windows, error: windowsError } = await supabase
        .from('ctm_observation_windows')
        .insert(windowsData)
        .select();

      if (windowsError) throw windowsError;

      // 3. Create data quality metrics for each window
      const qualityMetricsData = windows.map((window, index) => ({
        protocol_id: protocol.id,
        observation_window_id: window.id,
        completeness_percentage: 85 + (index * 4), // 85%, 89%, 93%
        coverage_by_modality: {
          vitals: 92 + (index * 2),
          biomarkers: 88 + (index * 3),
          imaging: 75 + (index * 5),
          lab_results: 90 + (index * 2),
        },
        missing_data_count: 15 - (index * 4), // 15, 11, 7
        adherence_rate: 87 + (index * 3), // 87%, 90%, 93%
        data_points_collected: 1250 + (index * 350),
        expected_data_points: 1500,
        quality_flags: index === 0 ? ['baseline_calibration_pending'] : [],
        measurement_date: new Date(Date.now() - (index * 7 * 24 * 60 * 60 * 1000)).toISOString(),
      }));

      const { data: qualityMetrics, error: qualityError } = await supabase
        .from('ctm_data_quality_metrics')
        .insert(qualityMetricsData)
        .select();

      if (qualityError) throw qualityError;

      // 4. Create version-locked analyses
      const analysesData = [
        {
          protocol_id: protocol.id,
          model_version: 'VF-2.1.4-STABLE',
          model_name: 'VitalFusion Core Biomarker Engine',
          analysis_output: {
            biomarker_trends: {
              hemoglobin: { baseline: 13.5, current: 13.8, delta: 0.3 },
              glucose: { baseline: 105, current: 98, delta: -7 },
              cholesterol: { baseline: 195, current: 188, delta: -7 },
            },
            confidence_intervals: {
              hemoglobin: [13.2, 14.1],
              glucose: [92, 104],
              cholesterol: [180, 196],
            },
          },
          output_timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          is_locked: true,
          locked_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
          locked_by: user.id,
          verification_hash: 'sha256:a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6',
          no_adaptive_behavior_confirmed: true,
        },
        {
          protocol_id: protocol.id,
          model_version: 'VF-2.1.4-STABLE',
          model_name: 'VitalFusion Cardiac Risk Module',
          analysis_output: {
            cardiac_age_delta: -2.3,
            risk_stratification: 'low',
            hrv_metrics: {
              sdnn: 145,
              rmssd: 42,
              pnn50: 18.5,
            },
          },
          output_timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
          is_locked: true,
          locked_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
          locked_by: user.id,
          verification_hash: 'sha256:q1w2e3r4t5y6u7i8o9p0a1s2d3f4g5h6',
          no_adaptive_behavior_confirmed: true,
        },
        {
          protocol_id: protocol.id,
          model_version: 'VF-2.1.4-STABLE',
          model_name: 'VitalFusion Metabolic Panel',
          analysis_output: {
            metabolic_age_delta: 1.2,
            insulin_sensitivity_index: 0.78,
            lipid_panel_summary: 'within_normal_limits',
          },
          output_timestamp: new Date().toISOString(),
          is_locked: false,
          no_adaptive_behavior_confirmed: true,
        },
      ];

      const { data: analyses, error: analysesError } = await supabase
        .from('ctm_version_locked_analyses')
        .insert(analysesData)
        .select();

      if (analysesError) throw analysesError;

      // 5. Create cohort summary
      const cohortData = {
        protocol_id: protocol.id,
        total_participants: 150,
        active_participants: 142,
        completed_participants: 0,
        withdrawn_participants: 8,
        age_range: { min: 25, max: 72, mean: 48.3, median: 47 },
        gender_distribution: {
          male: 68,
          female: 78,
          other: 4,
        },
        enrollment_by_site: {
          'Site A - KL General': 52,
          'Site B - Penang Medical': 48,
          'Site C - Johor University': 50,
        },
        aggregate_metrics: {
          mean_adherence: 90.2,
          mean_completeness: 89.0,
          dropout_rate: 5.3,
        },
        summary_date: new Date().toISOString().split('T')[0],
      };

      const { data: cohortSummary, error: cohortError } = await supabase
        .from('ctm_cohort_summaries')
        .insert(cohortData)
        .select();

      if (cohortError) throw cohortError;

      // 6. Log the seeding action
      await supabase.from('ctm_audit_logs').insert({
        performed_by: user.id,
        performed_by_email: user.email,
        action_type: 'seed_demo_data',
        entity_type: 'system',
        entity_id: protocol.id,
        action_details: {
          protocol_id: protocol.id,
          windows_created: windows.length,
          quality_metrics_created: qualityMetrics.length,
          analyses_created: analyses.length,
          cohort_summaries_created: cohortSummary.length,
        },
      });

      const result: SeedResult = {
        protocolId: protocol.id,
        windowIds: windows.map(w => w.id),
        qualityMetricIds: qualityMetrics.map(q => q.id),
        analysisIds: analyses.map(a => a.id),
        cohortSummaryIds: cohortSummary.map(c => c.id),
      };

      setSeedResult(result);
      toast.success('Demo data seeded successfully', {
        description: `Created protocol, ${windows.length} windows, ${analyses.length} analyses`,
      });

      return result;
    } catch (error: any) {
      console.error('Error seeding CTM demo data:', error);
      toast.error('Failed to seed demo data', {
        description: error.message || 'An unexpected error occurred',
      });
      return null;
    } finally {
      setIsSeeding(false);
    }
  };

  const clearDemoData = async (): Promise<boolean> => {
    if (!user) {
      toast.error('Authentication required');
      return false;
    }

    setIsSeeding(true);

    try {
      // Delete in reverse order of dependencies
      await supabase.from('ctm_cohort_summaries').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('ctm_version_locked_analyses').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('ctm_data_quality_metrics').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('ctm_observation_windows').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('ctm_trial_protocols').delete().neq('id', '00000000-0000-0000-0000-000000000000');

      // Log the clear action
      await supabase.from('ctm_audit_logs').insert({
        performed_by: user.id,
        performed_by_email: user.email,
        action_type: 'clear_demo_data',
        entity_type: 'system',
        action_details: { cleared_at: new Date().toISOString() },
      });

      setSeedResult(null);
      toast.success('Demo data cleared successfully');
      return true;
    } catch (error: any) {
      console.error('Error clearing CTM demo data:', error);
      toast.error('Failed to clear demo data', {
        description: error.message || 'An unexpected error occurred',
      });
      return false;
    } finally {
      setIsSeeding(false);
    }
  };

  return {
    seedDemoData,
    clearDemoData,
    isSeeding,
    seedResult,
  };
};
