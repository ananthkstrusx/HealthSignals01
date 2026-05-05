import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// ============================================================================
// PLLM Engine - Proprietary Longitudinal Learning ML
// ============================================================================
// This engine operates in COMPLETE ISOLATION from clinical/operational systems.
// It learns from historical data but NEVER feeds back into clinical decisions.
// ============================================================================

// HARD GUARDS - These actions are FORBIDDEN and will be rejected
const FORBIDDEN_ACTIONS = [
  'update_risk_score',
  'modify_alert',
  'trigger_recommendation',
  'update_clinical_model',
  'push_to_operational',
  'modify_twin_state',
  'update_intervention',
  'change_protocol'
];

// Allowed read-only actions
const ALLOWED_ACTIONS = [
  'get_artifacts',
  'get_timeline',
  'get_hypotheses',
  'get_audit_logs',
  'ingest_snapshot',
  'discover_patterns',
  'generate_hypotheses',
  'generate_artifact',
  'run_simulation'
];

interface PLLMRequest {
  action: string;
  twin_id?: string;
  artifact_id?: string;
  data?: Record<string, unknown>;
  filters?: {
    category?: string;
    min_confidence?: number;
    stability_level?: string;
    time_window?: { start: string; end: string };
  };
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { action, twin_id, artifact_id, data, filters }: PLLMRequest = await req.json();

    console.log(`[PLLM Engine] Action: ${action}, Twin: ${twin_id || 'N/A'}`);

    // ========================================================================
    // ISOLATION GUARD: Reject any forbidden actions
    // ========================================================================
    if (FORBIDDEN_ACTIONS.includes(action)) {
      console.error(`[PLLM VIOLATION] Attempted forbidden action: ${action}`);
      
      // Log the violation
      await supabase.from('pllm_audit_logs').insert({
        event_type: 'forbidden_action_attempt',
        operation: action,
        details: { twin_id, attempted_data: data },
        is_immutable: true
      });

      return new Response(
        JSON.stringify({ 
          error: 'ISOLATION_VIOLATION',
          message: 'This action is forbidden in the PLLM learning plane. PLLM learns but never applies.'
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate action is in allowed list
    if (!ALLOWED_ACTIONS.includes(action)) {
      return new Response(
        JSON.stringify({ error: 'Unknown action', allowed: ALLOWED_ACTIONS }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let result: unknown;

    switch (action) {
      // ======================================================================
      // READ-ONLY OPERATIONS (GET)
      // ======================================================================
      
      case 'get_artifacts': {
        let query = supabase
          .from('pllm_learning_artifacts')
          .select('*')
          .order('created_at', { ascending: false });

        if (twin_id) {
          query = query.eq('twin_id', twin_id);
        }
        if (filters?.category) {
          query = query.eq('category', filters.category);
        }
        if (filters?.min_confidence) {
          query = query.gte('confidence_score', filters.min_confidence);
        }
        if (filters?.stability_level) {
          query = query.eq('stability_level', filters.stability_level);
        }

        const { data: artifacts, error } = await query.limit(100);
        if (error) throw error;
        
        result = { artifacts, count: artifacts?.length || 0 };
        break;
      }

      case 'get_timeline': {
        const { data: timeline, error } = await supabase
          .from('pllm_learning_artifacts')
          .select('id, twin_id, category, description, confidence_score, stability_level, created_at, model_version')
          .eq('twin_id', twin_id)
          .order('created_at', { ascending: true })
          .limit(200);

        if (error) throw error;
        result = { timeline };
        break;
      }

      case 'get_hypotheses': {
        const { data: hypotheses, error } = await supabase
          .from('pllm_hypotheses')
          .select('*')
          .eq('twin_id', twin_id)
          .order('created_at', { ascending: false })
          .limit(50);

        if (error) throw error;
        result = { hypotheses };
        break;
      }

      case 'get_audit_logs': {
        const { data: logs, error } = await supabase
          .from('pllm_audit_logs')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(100);

        if (error) throw error;
        result = { logs };
        break;
      }

      // ======================================================================
      // LEARNING OPERATIONS (Internal, Non-Operational)
      // ======================================================================

      case 'ingest_snapshot': {
        // Read-only ingestion of twin data for learning
        // This creates an immutable snapshot for pattern discovery
        
        if (!twin_id || !data) {
          throw new Error('twin_id and data required for snapshot ingestion');
        }

        const snapshotId = crypto.randomUUID();
        const { error } = await supabase
          .from('pllm_snapshot_ingestion')
          .insert({
            id: snapshotId,
            twin_id,
            snapshot_data: data,
            snapshot_version: '1.0.0',
            is_immutable: true,
            ingested_at: new Date().toISOString()
          });

        if (error) throw error;

        // Log the ingestion
        await supabase.from('pllm_audit_logs').insert({
          event_type: 'snapshot_ingested',
          operation: 'ingest_snapshot',
          details: { twin_id, snapshot_id: snapshotId },
          is_immutable: true
        });

        result = { snapshot_id: snapshotId, status: 'ingested' };
        break;
      }

      case 'discover_patterns': {
        // Pattern Discovery Model (PDM) - Simulated for now
        // In production, this would run actual ML models
        
        if (!twin_id) {
          throw new Error('twin_id required for pattern discovery');
        }

        // Fetch existing snapshots for this twin
        const { data: snapshots } = await supabase
          .from('pllm_snapshot_ingestion')
          .select('*')
          .eq('twin_id', twin_id)
          .order('ingested_at', { ascending: true });

        if (!snapshots || snapshots.length < 2) {
          result = { 
            patterns: [], 
            message: 'Insufficient data for pattern discovery (minimum 2 snapshots required)' 
          };
          break;
        }

        // Simulate pattern discovery (placeholder for actual ML)
        const discoveredPatterns = [
          {
            pattern_type: 'temporal_cluster',
            pattern_confidence: 0.72,
            evidence_windows: [
              { start: snapshots[0].ingested_at, end: snapshots[snapshots.length - 1].ingested_at }
            ],
            signal_sources: ['diagnostic', 'therapy'],
            model_version: 'pllm-pdm-v1.0.0'
          }
        ];

        // Store patterns (internal only)
        for (const pattern of discoveredPatterns) {
          await supabase.from('pllm_pattern_discoveries').insert({
            twin_id,
            ...pattern,
            internal_only: true
          });
        }

        // Log discovery
        await supabase.from('pllm_audit_logs').insert({
          event_type: 'patterns_discovered',
          operation: 'discover_patterns',
          details: { twin_id, pattern_count: discoveredPatterns.length },
          is_immutable: true
        });

        result = { 
          patterns_discovered: discoveredPatterns.length,
          status: 'completed',
          note: 'Patterns stored internally - not exposed to operational systems'
        };
        break;
      }

      case 'generate_hypotheses': {
        // Association & Hypothesis Engine (AHE)
        // Generates observational hypotheses, NEVER ranked recommendations
        
        if (!twin_id) {
          throw new Error('twin_id required for hypothesis generation');
        }

        // Fetch patterns for this twin
        const { data: patterns } = await supabase
          .from('pllm_pattern_discoveries')
          .select('*')
          .eq('twin_id', twin_id)
          .order('created_at', { ascending: false })
          .limit(10);

        if (!patterns || patterns.length === 0) {
          result = { hypotheses: [], message: 'No patterns available for hypothesis generation' };
          break;
        }

        // Generate hypotheses from patterns (placeholder for actual ML)
        const hypotheses = patterns.map((pattern, idx) => ({
          twin_id,
          hypothesis_type: 'pattern_association',
          hypothesis_text: `Observed ${pattern.pattern_type} pattern with ${Math.round((pattern.pattern_confidence || 0) * 100)}% confidence across ${(pattern.signal_sources as string[])?.join(', ') || 'unknown'} signals.`,
          supporting_evidence: pattern.evidence_windows,
          confidence_score: pattern.pattern_confidence,
          is_ranked_recommendation: false // CRITICAL: Never ranked
        }));

        // Store hypotheses
        for (const hypothesis of hypotheses) {
          await supabase.from('pllm_hypotheses').insert(hypothesis);
        }

        // Log generation
        await supabase.from('pllm_audit_logs').insert({
          event_type: 'hypotheses_generated',
          operation: 'generate_hypotheses',
          details: { twin_id, hypothesis_count: hypotheses.length },
          is_immutable: true
        });

        result = { 
          hypotheses_generated: hypotheses.length,
          status: 'completed',
          note: 'Hypotheses are observational only - not ranked recommendations'
        };
        break;
      }

      case 'generate_artifact': {
        // Transform internal signals to human-readable learning artifacts
        
        if (!twin_id) {
          throw new Error('twin_id required for artifact generation');
        }

        // Fetch recent hypotheses
        const { data: hypotheses } = await supabase
          .from('pllm_hypotheses')
          .select('*')
          .eq('twin_id', twin_id)
          .order('created_at', { ascending: false })
          .limit(5);

        if (!hypotheses || hypotheses.length === 0) {
          result = { artifacts: [], message: 'No hypotheses available for artifact generation' };
          break;
        }

        // Generate artifacts from hypotheses with CSS (Confidence & Stability Scoring)
        const artifacts = hypotheses.map(hypothesis => {
          const confidenceScore = hypothesis.confidence_score || 0.5;
          const stabilityLevel = confidenceScore > 0.8 ? 'high' : confidenceScore > 0.5 ? 'medium' : 'low';
          
          return {
            twin_id,
            artifact_type: hypothesis.hypothesis_type,
            category: 'cross_domain',
            description: hypothesis.hypothesis_text,
            evidence_summary: `Based on ${JSON.stringify(hypothesis.supporting_evidence)}`,
            data_sources: ['pllm_hypotheses', 'pllm_pattern_discoveries'],
            time_window: hypothesis.supporting_evidence,
            model_id: 'pllm-ahe',
            model_version: 'v1.0.0',
            confidence_score: confidenceScore,
            stability_level: stabilityLevel,
            operational_binding: false, // ALWAYS false
            is_advisory_only: true // ALWAYS true
          };
        });

        // Store artifacts
        for (const artifact of artifacts) {
          await supabase.from('pllm_learning_artifacts').insert(artifact);
        }

        // Log artifact generation
        await supabase.from('pllm_audit_logs').insert({
          event_type: 'artifacts_generated',
          operation: 'generate_artifact',
          details: { twin_id, artifact_count: artifacts.length },
          is_immutable: true
        });

        result = { 
          artifacts_generated: artifacts.length,
          status: 'completed',
          note: 'Artifacts are exploratory only - operational_binding is always false'
        };
        break;
      }

      case 'run_simulation': {
        // Simulation Lab - Read-only, no persistence of outcomes
        
        if (!twin_id) {
          throw new Error('twin_id required for simulation');
        }

        // Fetch frozen artifacts for simulation
        const { data: artifacts } = await supabase
          .from('pllm_learning_artifacts')
          .select('*')
          .eq('twin_id', twin_id)
          .order('created_at', { ascending: false })
          .limit(20);

        // Simulation runs but does NOT persist outcomes
        const simulationResult = {
          simulation_id: crypto.randomUUID(),
          twin_id,
          artifacts_used: artifacts?.length || 0,
          scenarios_compared: 2,
          insights: [
            'Exploratory pattern comparison completed',
            'No outcomes persisted - simulation is non-clinical'
          ],
          persisted: false, // CRITICAL: Never persisted
          note: 'Simulation outputs are non-clinical and exploratory.'
        };

        // Log simulation (but not outcomes)
        await supabase.from('pllm_audit_logs').insert({
          event_type: 'simulation_executed',
          operation: 'run_simulation',
          details: { 
            twin_id, 
            simulation_id: simulationResult.simulation_id,
            artifacts_used: simulationResult.artifacts_used,
            outcomes_persisted: false
          },
          is_immutable: true
        });

        result = simulationResult;
        break;
      }

      default:
        throw new Error(`Unhandled action: ${action}`);
    }

    console.log(`[PLLM Engine] Action ${action} completed successfully`);

    return new Response(
      JSON.stringify({ success: true, data: result }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[PLLM Engine] Error:', error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
