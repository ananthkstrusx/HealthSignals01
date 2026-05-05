/**
 * QA Twin Test Generator Service
 * Auto-generates test suites based on discovered components
 */

import { supabase } from '@/integrations/supabase/client';
import type { 
  DiscoveredComponent, AutoTestSuite, AutoTest, TestAssertion,
  ComponentType, SuiteType, TestType, Priority, ScheduleType
} from './qaTwinTypes';

interface GenerationResult {
  suitesCreated: number;
  testsCreated: number;
  errors: string[];
}

export class QATwinTestGeneratorService {

  /**
   * Generate test suites for all discovered components
   */
  async generateAllTestSuites(): Promise<GenerationResult> {
    const result: GenerationResult = {
      suitesCreated: 0,
      testsCreated: 0,
      errors: []
    };

    try {
      const { data: components, error } = await supabase
        .from('qa_twin_discovered_components')
        .select('*')
        .eq('is_active', true);

      if (error) throw error;

      for (const component of components || []) {
        try {
          const suiteResult = await this.generateTestSuiteForComponent({
            id: component.id,
            type: component.type as ComponentType,
            name: component.name,
            path: component.path,
            metadata: component.metadata as Record<string, unknown>,
            testableAspects: component.testable_aspects || [],
            requiresAuth: component.requires_auth,
            hasSensitiveData: component.has_sensitive_data,
            rlsEnabled: component.rls_enabled,
            dependencies: component.dependencies || [],
            discoveredAt: component.discovered_at,
            lastVerifiedAt: component.last_verified_at,
            isActive: component.is_active
          });
          result.suitesCreated += suiteResult.suitesCreated;
          result.testsCreated += suiteResult.testsCreated;
        } catch (err) {
          result.errors.push(`Failed to generate tests for ${component.name}: ${err}`);
        }
      }
    } catch (error) {
      result.errors.push(`Generation failed: ${error instanceof Error ? error.message : 'Unknown'}`);
    }

    return result;
  }

  /**
   * Generate test suite for a specific component
   */
  async generateTestSuiteForComponent(component: DiscoveredComponent): Promise<GenerationResult> {
    const result: GenerationResult = { suitesCreated: 0, testsCreated: 0, errors: [] };

    // Check if suite already exists
    const { data: existing } = await supabase
      .from('qa_twin_auto_test_suites')
      .select('id')
      .eq('component_id', component.id)
      .single();

    if (existing) {
      return result; // Suite already exists
    }

    // Determine suite type and priority based on component
    const { suiteType, priority, scheduleType } = this.determineSuiteConfig(component);
    
    // Generate tests based on component type
    const tests = this.generateTestsForComponent(component);

    // Create suite
    const { data: suite, error: suiteError } = await supabase
      .from('qa_twin_auto_test_suites')
      .insert({
        component_id: component.id,
        suite_name: `${component.name} - ${suiteType} Tests`,
        suite_type: suiteType,
        test_count: tests.length,
        schedule_type: scheduleType,
        priority,
        auto_generated: true
      })
      .select('id')
      .single();

    if (suiteError) {
      result.errors.push(`Failed to create suite: ${suiteError.message}`);
      return result;
    }

    result.suitesCreated = 1;

    // Create tests - cast to any to bypass strict type checking
    for (const test of tests) {
      const { error: testError } = await (supabase
        .from('qa_twin_auto_tests') as any)
        .insert({
          suite_id: suite.id,
          test_name: test.testName || 'Unnamed Test',
          test_type: test.testType || 'generic',
          assertions: test.assertions,
          expected_behavior: test.expectedBehavior,
          forbidden_behavior: test.forbiddenBehavior,
          timeout_ms: test.timeoutMs,
          execution_order: test.executionOrder
        });

      if (testError) {
        result.errors.push(`Failed to create test ${test.testName}: ${testError.message}`);
      } else {
        result.testsCreated++;
      }
    }

    // Create schedule
    await supabase
      .from('qa_twin_test_schedules')
      .insert({
        suite_id: suite.id,
        schedule_type: scheduleType,
        next_run_at: this.calculateNextRun(scheduleType)
      });

    return result;
  }

  /**
   * Determine suite configuration based on component type
   */
  private determineSuiteConfig(component: DiscoveredComponent): {
    suiteType: SuiteType;
    priority: Priority;
    scheduleType: ScheduleType;
  } {
    if (component.hasSensitiveData) {
      return { suiteType: 'security', priority: 'critical', scheduleType: 'continuous' };
    }

    switch (component.type) {
      case 'database_table':
        return { 
          suiteType: component.rlsEnabled ? 'security' : 'compliance', 
          priority: 'high', 
          scheduleType: 'hourly' 
        };
      case 'edge_function':
        return { suiteType: 'functional', priority: 'high', scheduleType: 'hourly' };
      case 'ai_module':
        return { suiteType: 'performance', priority: 'high', scheduleType: 'hourly' };
      default:
        return { suiteType: 'functional', priority: 'medium', scheduleType: 'daily' };
    }
  }

  /**
   * Generate tests based on component type and testable aspects
   */
  private generateTestsForComponent(component: DiscoveredComponent): Partial<AutoTest>[] {
    const tests: Partial<AutoTest>[] = [];

    switch (component.type) {
      case 'database_table':
        tests.push(...this.generateDatabaseTableTests(component));
        break;
      case 'edge_function':
        tests.push(...this.generateEdgeFunctionTests(component));
        break;
      case 'ai_module':
        tests.push(...this.generateAIModuleTests(component));
        break;
      default:
        tests.push(...this.generateGenericTests(component));
    }

    return tests;
  }

  /**
   * Generate tests for database tables
   */
  private generateDatabaseTableTests(component: DiscoveredComponent): Partial<AutoTest>[] {
    const tests: Partial<AutoTest>[] = [];

    // RLS Check
    tests.push({
      testName: `RLS Enabled - ${component.name}`,
      testType: 'rls_check',
      assertions: [
        { type: 'equals', field: 'rls_enabled', expected: true, message: 'RLS must be enabled' }
      ],
      expectedBehavior: 'Table should have Row Level Security enabled',
      forbiddenBehavior: ['Unauthenticated access allowed', 'Cross-user data access'],
      timeoutMs: 10000,
      executionOrder: 1
    });

    // Data integrity check
    tests.push({
      testName: `Data Integrity - ${component.name}`,
      testType: 'data_integrity',
      assertions: [
        { type: 'exists', field: 'id', expected: true, message: 'Primary key must exist' }
      ],
      expectedBehavior: 'Table should maintain data integrity constraints',
      forbiddenBehavior: ['Orphaned records', 'Null primary keys'],
      timeoutMs: 30000,
      executionOrder: 2
    });

    if (component.hasSensitiveData) {
      tests.push({
        testName: `PHI Protection - ${component.name}`,
        testType: 'compliance_check',
        assertions: [
          { type: 'equals', field: 'audit_logging', expected: true, message: 'Audit logging required for PHI' }
        ],
        expectedBehavior: 'PHI data should be protected and audited',
        forbiddenBehavior: ['Unencrypted PHI', 'Missing audit trail'],
        timeoutMs: 15000,
        executionOrder: 3
      });
    }

    return tests;
  }

  /**
   * Generate tests for edge functions
   */
  private generateEdgeFunctionTests(component: DiscoveredComponent): Partial<AutoTest>[] {
    const tests: Partial<AutoTest>[] = [];

    // Health check
    tests.push({
      testName: `Health Check - ${component.name}`,
      testType: 'api_health',
      assertions: [
        { type: 'equals', field: 'status', expected: 200, message: 'Should return 200 OK' }
      ],
      expectedBehavior: 'Function should respond with 200 status',
      forbiddenBehavior: ['500 errors', 'Timeout'],
      timeoutMs: 30000,
      executionOrder: 1
    });

    // CORS check
    tests.push({
      testName: `CORS Headers - ${component.name}`,
      testType: 'cors_check',
      assertions: [
        { type: 'exists', field: 'access-control-allow-origin', expected: true, message: 'CORS header required' }
      ],
      expectedBehavior: 'Function should return proper CORS headers',
      forbiddenBehavior: ['Missing CORS headers'],
      timeoutMs: 10000,
      executionOrder: 2
    });

    // Auth enforcement
    if (component.requiresAuth) {
      tests.push({
        testName: `Auth Enforcement - ${component.name}`,
        testType: 'auth_enforcement',
        assertions: [
          { type: 'equals', field: 'unauthenticated_status', expected: 401, message: 'Should reject unauthenticated' }
        ],
        expectedBehavior: 'Function should require authentication',
        forbiddenBehavior: ['Unauthenticated access allowed'],
        timeoutMs: 15000,
        executionOrder: 3
      });
    }

    // Error handling
    tests.push({
      testName: `Error Handling - ${component.name}`,
      testType: 'error_handling',
      assertions: [
        { type: 'truthy', field: 'has_error_response', expected: true, message: 'Should handle errors gracefully' }
      ],
      expectedBehavior: 'Function should handle errors without exposing internals',
      forbiddenBehavior: ['Stack traces exposed', 'Unhandled exceptions'],
      timeoutMs: 15000,
      executionOrder: 4
    });

    return tests;
  }

  /**
   * Generate tests for AI modules
   */
  private generateAIModuleTests(component: DiscoveredComponent): Partial<AutoTest>[] {
    const tests: Partial<AutoTest>[] = [];

    // Confidence threshold
    tests.push({
      testName: `Confidence Threshold - ${component.name}`,
      testType: 'confidence_threshold',
      assertions: [
        { type: 'greater_than', field: 'avg_confidence', expected: 0.85, message: 'Average confidence should be >= 85%' }
      ],
      expectedBehavior: 'AI model should maintain high confidence scores',
      forbiddenBehavior: ['Confidence below 70%', 'No confidence reported'],
      timeoutMs: 60000,
      executionOrder: 1
    });

    // Latency check
    tests.push({
      testName: `Latency Check - ${component.name}`,
      testType: 'latency_check',
      assertions: [
        { type: 'less_than', field: 'avg_latency_ms', expected: 5000, message: 'Latency should be under 5 seconds' }
      ],
      expectedBehavior: 'AI inference should complete within acceptable time',
      forbiddenBehavior: ['Latency over 10 seconds', 'Timeout'],
      timeoutMs: 60000,
      executionOrder: 2
    });

    // Data integrity
    tests.push({
      testName: `Output Validation - ${component.name}`,
      testType: 'data_integrity',
      assertions: [
        { type: 'exists', field: 'output_schema_valid', expected: true, message: 'Output should match expected schema' }
      ],
      expectedBehavior: 'AI output should conform to expected schema',
      forbiddenBehavior: ['Missing required fields', 'Invalid data types'],
      timeoutMs: 30000,
      executionOrder: 3
    });

    return tests;
  }

  /**
   * Generate generic tests
   */
  private generateGenericTests(component: DiscoveredComponent): Partial<AutoTest>[] {
    return [{
      testName: `Basic Validation - ${component.name}`,
      testType: 'data_integrity',
      assertions: [
        { type: 'exists', field: 'component_accessible', expected: true, message: 'Component should be accessible' }
      ],
      expectedBehavior: 'Component should be functional',
      forbiddenBehavior: ['Component unavailable'],
      timeoutMs: 30000,
      executionOrder: 1
    }];
  }

  /**
   * Calculate next run time based on schedule type
   */
  private calculateNextRun(scheduleType: ScheduleType): string {
    const now = new Date();
    
    switch (scheduleType) {
      case 'continuous':
        return new Date(now.getTime() + 5 * 60 * 1000).toISOString(); // 5 minutes
      case 'hourly':
        return new Date(now.getTime() + 60 * 60 * 1000).toISOString(); // 1 hour
      case 'daily':
        return new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString(); // 1 day
      case 'weekly':
        return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString(); // 1 week
      default:
        return new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();
    }
  }

  /**
   * Get all test suites with test counts
   */
  async getTestSuites(): Promise<AutoTestSuite[]> {
    const { data, error } = await supabase
      .from('qa_twin_auto_test_suites')
      .select('*')
      .eq('is_active', true)
      .order('priority', { ascending: true });

    if (error) throw error;

    return (data || []).map(row => ({
      id: row.id,
      componentId: row.component_id,
      suiteName: row.suite_name,
      suiteType: row.suite_type as SuiteType,
      testCount: row.test_count,
      scheduleType: row.schedule_type as ScheduleType,
      priority: row.priority as Priority,
      autoGenerated: row.auto_generated,
      lastRunAt: row.last_run_at,
      lastPassRate: row.last_pass_rate,
      isActive: row.is_active
    }));
  }
  /**
   * Generate performance envelope test suites from the Performance Contract.
   * One suite per engine (AcuVital, PhysioTrace, EBRA).
   */
  async generatePerformanceEnvelopeTests(): Promise<GenerationResult> {
    const result: GenerationResult = { suitesCreated: 0, testsCreated: 0, errors: [] };

    try {
      const { PERFORMANCE_CONTRACT } = await import('./performanceContract');
      
      const engines = ['AcuVital', 'PhysioTrace', 'EBRA'] as const;

      for (const engine of engines) {
        const entries = PERFORMANCE_CONTRACT.filter(e => e.engine === engine);
        if (entries.length === 0) continue;

        const scheduleType = engine === 'EBRA' ? 'continuous' : 'hourly';
        const priority = engine === 'EBRA' ? 'critical' : 'high';

        // Create suite
        const { data: suite, error: suiteError } = await supabase
          .from('qa_twin_auto_test_suites')
          .insert({
            suite_name: `${engine} Performance Envelope`,
            suite_type: 'performance',
            test_count: entries.length + 2, // envelope + engine-specific probes
            schedule_type: scheduleType,
            priority,
            auto_generated: true
          })
          .select('id')
          .single();

        if (suiteError || !suite) {
          result.errors.push(`Failed to create ${engine} suite: ${suiteError?.message}`);
          continue;
        }
        result.suitesCreated++;

        // Create performance envelope tests per parameter
        for (let i = 0; i < entries.length; i++) {
          const entry = entries[i];
          const { error: testError } = await (supabase.from('qa_twin_auto_tests') as any).insert({
            suite_id: suite.id,
            test_name: `Performance Envelope - ${entry.parameter}`,
            test_type: 'performance_envelope_check',
            assertions: [
              { type: 'equals', field: 'envelope_passed', expected: true, message: `${entry.parameter} must meet contract` }
            ],
            expected_behavior: `${entry.parameter} within contract range`,
            timeout_ms: 30000,
            execution_order: i + 1
          });
          if (!testError) result.testsCreated++;
          else result.errors.push(testError.message);
        }

        // Add engine-specific probe tests
        const probeType = engine === 'AcuVital' ? 'signal_gate_check'
          : engine === 'EBRA' ? 'convergence_check'
          : 'persistence_check';

        const { error: probeError } = await (supabase.from('qa_twin_auto_tests') as any).insert({
          suite_id: suite.id,
          test_name: `${engine} Probe - ${probeType}`,
          test_type: probeType,
          assertions: [],
          expected_behavior: `${engine} core invariants hold`,
          timeout_ms: 30000,
          execution_order: entries.length + 1
        });
        if (!probeError) result.testsCreated++;

        // Schedule
        await supabase.from('qa_twin_test_schedules').insert({
          suite_id: suite.id,
          schedule_type: scheduleType,
          next_run_at: this.calculateNextRun(scheduleType as ScheduleType)
        });
      }
    } catch (error) {
      result.errors.push(`Performance envelope generation failed: ${error instanceof Error ? error.message : 'Unknown'}`);
    }

    return result;
  }
}

export const qaTwinTestGeneratorService = new QATwinTestGeneratorService();
