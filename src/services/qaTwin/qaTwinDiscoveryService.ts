/**
 * QA Twin Discovery Service
 * Auto-discovers platform components for testing
 */

import { supabase } from '@/integrations/supabase/client';
import type { DiscoveredComponent, DiscoveryResult, ComponentType } from './qaTwinTypes';

// Known edge functions from the platform
const KNOWN_EDGE_FUNCTIONS = [
  'vitalfusion-processor', 'ecg-analysis', 'dermatology-analyzer', 
  'cancer-intelligence', 'twinsphere-engine', 'elderly-care-agent',
  'generate-health-report', 'nlp-processor', 'symptom-checker',
  'medication-tracker', 'appointment-scheduler', 'health-alerts',
  'audit-logger', 'consent-manager', 'data-export'
];

// Known AI modules
const KNOWN_AI_MODULES = [
  { name: 'VitalFusion AI', path: 'src/services/vitalfusion', requiresAuth: true, hasSensitiveData: true },
  { name: 'ECG Analysis', path: 'src/services/ecg', requiresAuth: true, hasSensitiveData: true },
  { name: 'Dermatology AI', path: 'src/services/dermatology', requiresAuth: true, hasSensitiveData: true },
  { name: 'Cancer Intelligence', path: 'src/services/cancer', requiresAuth: true, hasSensitiveData: true },
  { name: 'TwinSphere Digital Twin', path: 'src/services/twinsphere', requiresAuth: true, hasSensitiveData: true },
  { name: 'Neuropsychiatry AI', path: 'src/services/neuropsychiatry', requiresAuth: true, hasSensitiveData: true },
  { name: 'Senior Care Agent', path: 'src/services/seniorcare', requiresAuth: true, hasSensitiveData: true },
  { name: 'HR Governance Layer', path: 'src/services/vitalfusion/hrCorrection/hrGovernance', requiresAuth: false, hasSensitiveData: false },
];

// HR Governance testable aspects
const HR_GOVERNANCE_TESTABLE_ASPECTS = [
  'rr_harmonic_rejection',
  'baseline_band_lock',
  'temporal_coherence',
  'multi_roi_agreement',
  'pre_formula_guard',
  'hr_governance_check'
];

// PHI-sensitive table patterns
const PHI_TABLE_PATTERNS = [
  'profiles', 'health', 'medical', 'patient', 'biomarker', 'vital', 'ecg', 
  'diagnosis', 'prescription', 'lab_result', 'imaging', 'consultation'
];

export class QATwinDiscoveryService {
  
  /**
   * Run full platform discovery
   */
  async discoverAll(): Promise<DiscoveryResult> {
    const result: DiscoveryResult = {
      components: [],
      newCount: 0,
      updatedCount: 0,
      removedCount: 0,
      errors: []
    };

    try {
      // Discover in parallel
      const [tables, edgeFunctions, aiModules] = await Promise.all([
        this.discoverDatabaseTables(),
        this.discoverEdgeFunctions(),
        this.discoverAIModules()
      ]);

      result.components = [...tables, ...edgeFunctions, ...aiModules];

      // Save to database
      const saveResult = await this.saveDiscoveredComponents(result.components);
      result.newCount = saveResult.newCount;
      result.updatedCount = saveResult.updatedCount;

    } catch (error) {
      result.errors.push(`Discovery failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    return result;
  }

  /**
   * Discover database tables and their RLS status
   */
  async discoverDatabaseTables(): Promise<DiscoveredComponent[]> {
    const components: DiscoveredComponent[] = [];

    try {
      // Query for existing discovered database tables
      const { data: existingTables, error } = await supabase
        .from('qa_twin_discovered_components')
        .select('*')
        .eq('type', 'database_table');

      if (error) throw error;

      // Use existing discovered tables or known tables
      if (existingTables && existingTables.length > 0) {
        for (const table of existingTables) {
          const hasSensitiveData = PHI_TABLE_PATTERNS.some(pattern => 
            table.name.toLowerCase().includes(pattern)
          );

          components.push({
            id: table.id,
            type: 'database_table',
            name: table.name,
            path: table.path || `public.${table.name}`,
            metadata: (table.metadata as Record<string, unknown>) || {},
            testableAspects: table.testable_aspects || ['rls_check', 'data_integrity'],
            requiresAuth: table.requires_auth ?? true,
            hasSensitiveData,
            rlsEnabled: table.rls_enabled,
            dependencies: table.dependencies || [],
            discoveredAt: table.discovered_at || new Date().toISOString(),
            lastVerifiedAt: table.last_verified_at || new Date().toISOString(),
            isActive: table.is_active ?? true
          });
        }
      }
    } catch (error) {
      console.error('Failed to discover database tables:', error);
    }

    return components;
  }

  /**
   * Discover edge functions
   */
  async discoverEdgeFunctions(): Promise<DiscoveredComponent[]> {
    return KNOWN_EDGE_FUNCTIONS.map(name => ({
      id: crypto.randomUUID(),
      type: 'edge_function' as ComponentType,
      name,
      path: `supabase/functions/${name}`,
      metadata: {},
      testableAspects: ['api_health', 'cors_check', 'auth_enforcement', 'error_handling', 'response_schema'],
      requiresAuth: true,
      hasSensitiveData: true,
      rlsEnabled: null,
      dependencies: [],
      discoveredAt: new Date().toISOString(),
      lastVerifiedAt: null,
      isActive: true
    }));
  }

  /**
   * Discover AI modules
   */
  async discoverAIModules(): Promise<DiscoveredComponent[]> {
    return KNOWN_AI_MODULES.map(module => {
      // HR Governance Layer has special testable aspects
      const isHRGovernance = module.name === 'HR Governance Layer';
      const testableAspects = isHRGovernance 
        ? HR_GOVERNANCE_TESTABLE_ASPECTS 
        : ['confidence_threshold', 'latency_check', 'data_integrity'];
      
      return {
        id: crypto.randomUUID(),
        type: 'ai_module' as ComponentType,
        name: module.name,
        path: module.path,
        metadata: isHRGovernance ? { 
          governance_type: 'hr_estimation',
          critical_checks: ['rr_harmonic_rejection', 'baseline_band_lock']
        } : {},
        testableAspects,
        requiresAuth: module.requiresAuth,
        hasSensitiveData: module.hasSensitiveData,
        rlsEnabled: null,
        dependencies: isHRGovernance ? ['VitalFusion AI'] : [],
        discoveredAt: new Date().toISOString(),
        lastVerifiedAt: null,
        isActive: true
      };
    });
  }

  /**
   * Save discovered components to database
   */
  private async saveDiscoveredComponents(components: DiscoveredComponent[]): Promise<{ newCount: number; updatedCount: number }> {
    let newCount = 0;
    let updatedCount = 0;

    for (const component of components) {
      // Check if component already exists
      const { data: existing } = await supabase
        .from('qa_twin_discovered_components')
        .select('id')
        .eq('name', component.name)
        .eq('type', component.type)
        .single();

      if (existing) {
        // Update existing
        await supabase
          .from('qa_twin_discovered_components')
          .update({
            path: component.path,
            metadata: component.metadata as Record<string, unknown> as any,
            testable_aspects: component.testableAspects,
            requires_auth: component.requiresAuth,
            has_sensitive_data: component.hasSensitiveData,
            rls_enabled: component.rlsEnabled,
            last_verified_at: new Date().toISOString()
          })
          .eq('id', existing.id);
        updatedCount++;
      } else {
        // Insert new - cast to any to bypass strict type checking for table that may not be in generated types
        await (supabase
          .from('qa_twin_discovered_components') as any)
          .insert({
            name: component.name,
            path: component.path,
            metadata: component.metadata,
            testable_aspects: component.testableAspects,
            requires_auth: component.requiresAuth,
            has_sensitive_data: component.hasSensitiveData,
            rls_enabled: component.rlsEnabled,
            dependencies: component.dependencies
          });
        newCount++;
      }
    }

    return { newCount, updatedCount };
  }

  /**
   * Get all discovered components
   */
  async getDiscoveredComponents(): Promise<DiscoveredComponent[]> {
    const { data, error } = await supabase
      .from('qa_twin_discovered_components')
      .select('*')
      .eq('is_active', true)
      .order('type', { ascending: true });

    if (error) throw error;

    return (data || []).map(row => ({
      id: row.id,
      type: row.type as ComponentType,
      name: row.name,
      path: row.path,
      metadata: row.metadata as Record<string, unknown>,
      testableAspects: row.testable_aspects || [],
      requiresAuth: row.requires_auth,
      hasSensitiveData: row.has_sensitive_data,
      rlsEnabled: row.rls_enabled,
      dependencies: row.dependencies || [],
      discoveredAt: row.discovered_at,
      lastVerifiedAt: row.last_verified_at,
      isActive: row.is_active
    }));
  }

  /**
   * Get component summary by type
   */
  async getComponentSummary(): Promise<Record<ComponentType, number>> {
    const { data, error } = await supabase
      .from('qa_twin_discovered_components')
      .select('type')
      .eq('is_active', true);

    if (error) throw error;

    const summary: Record<ComponentType, number> = {
      edge_function: 0,
      database_table: 0,
      ai_module: 0,
      react_page: 0,
      api_endpoint: 0
    };

    (data || []).forEach(row => {
      const type = row.type as ComponentType;
      summary[type] = (summary[type] || 0) + 1;
    });

    return summary;
  }
}

export const qaTwinDiscoveryService = new QATwinDiscoveryService();
