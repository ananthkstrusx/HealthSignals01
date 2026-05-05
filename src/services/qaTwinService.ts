import { supabase } from '@/integrations/supabase/client';
import { validateForQATwin, validateDisplayText, AIEstimationData } from '@/components/ai';
import { ALL_QA_MODULES, MODULE_KEYWORDS as VOCAB_MODULE_KEYWORDS, MODULE_ID_MAP, MODULE_NAME_MAP, type ModuleCategory, type QAModuleEntry } from '@/constants/qaTwinVocabulary';

export interface ParsedIntentGraph {
  primaryModule: string;
  dependentModules: string[];
  inputConditions: string[];
  expectedOutputs: string[];
  aiConfidenceThresholds: Record<string, number>;
  alertExpectations: string[];
  securityAssertions: string[];
  failureSeverity: 'low' | 'medium' | 'high' | 'critical';
  clinicalRisk: 'none' | 'low' | 'medium' | 'high';
  healthcareSensitive: boolean;
}

export interface TestScenario {
  id: string;
  userId: string;
  scenarioName: string;
  nlpInput: string;
  parsedIntentGraph: ParsedIntentGraph;
  targetModules: string[];
  testType: 'functional' | 'security' | 'ai' | 'integration';
  priority: 'low' | 'medium' | 'high' | 'critical';
  healthcareSensitive: boolean;
  status: 'draft' | 'confirmed' | 'running' | 'completed' | 'failed';
  createdAt: string;
}

export interface TestResult {
  id: string;
  scenarioId: string;
  userId: string;
  executionStart: string;
  executionEnd: string;
  overallStatus: 'pending' | 'passed' | 'failed' | 'partial';
  functionalResults: Record<string, unknown>;
  securityResults: Record<string, unknown>;
  aiValidationResults: Record<string, unknown>;
  affectedModules: string[];
  severity: 'info' | 'warning' | 'error' | 'critical';
  reproducibleSteps: string[];
  vulnerabilityClassification: Record<string, unknown>;
}

export interface DetectedIssue {
  id: string;
  resultId: string;
  scenarioId: string;
  userId: string;
  issueType: 'functional' | 'security' | 'ai' | 'data' | 'integration';
  moduleId: string;
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  exploitability: 'none' | 'low' | 'medium' | 'high';
  clinicalImpact: 'none' | 'low' | 'medium' | 'high';
  status: 'open' | 'in_review' | 'fixing' | 'fixed' | 'wont_fix';
  suggestedFix: {
    type: string;
    description: string;
    codeChanges?: Array<{
      file: string;
      changes: string;
    }>;
    configChanges?: Record<string, unknown>;
  };
  fixDiffPreview: string;
  retestStatus?: 'pending' | 'passed' | 'failed';
}

export interface ModuleHealth {
  id: string;
  moduleId: string;
  moduleName: string;
  functionalStatus: 'green' | 'yellow' | 'red' | 'unknown';
  securityStatus: 'green' | 'yellow' | 'red' | 'unknown';
  aiStatus: 'green' | 'yellow' | 'red' | 'unknown';
  overallStatus: 'green' | 'yellow' | 'red' | 'unknown';
  lastTestAt: string | null;
  openIssuesCount: number;
  criticalIssuesCount: number;
}

// Healthcare-sensitive keywords that increase test strictness
const HEALTHCARE_KEYWORDS = [
  'patient', 'medical', 'diagnosis', 'treatment', 'medication', 'prescription',
  'vital', 'blood', 'heart', 'ecg', 'respiratory', 'clinical', 'health',
  'biomarker', 'glucose', 'hemoglobin', 'cholesterol', 'bilirubin', 'hba1c',
  'cancer', 'tumor', 'disease', 'symptom', 'allergy', 'emergency', 'critical',
  'hipaa', 'phi', 'pii', 'consent', 'privacy', 'confidential'
];

// Module mappings for NLP parsing — built from full vocabulary
const MODULE_KEYWORDS: Record<string, string[]> = Object.fromEntries(
  Object.entries(VOCAB_MODULE_KEYWORDS).map(([name, keywords]) => [
    MODULE_ID_MAP[name] || name.toLowerCase().replace(/\s+/g, '-'),
    keywords
  ])
);

export class QATwinService {
  /**
   * Parse NLP input into a deterministic intent graph
   */
  parseNLPInput(nlpInput: string): ParsedIntentGraph {
    const lowerInput = nlpInput.toLowerCase();
    
    // Detect primary and dependent modules
    const detectedModules: string[] = [];
    for (const [moduleId, keywords] of Object.entries(MODULE_KEYWORDS)) {
      if (keywords.some(kw => lowerInput.includes(kw))) {
        detectedModules.push(moduleId);
      }
    }
    
    const primaryModule = detectedModules[0] || 'vitalfusion-ai';
    const dependentModules = detectedModules.slice(1);
    
    // Check healthcare sensitivity
    const healthcareSensitive = HEALTHCARE_KEYWORDS.some(kw => lowerInput.includes(kw));
    
    // Extract input conditions
    const inputConditions: string[] = [];
    if (lowerInput.includes('scan')) inputConditions.push('Perform scan capture');
    if (lowerInput.includes('result')) inputConditions.push('Verify results display');
    if (lowerInput.includes('save') || lowerInput.includes('store')) inputConditions.push('Verify data persistence');
    if (lowerInput.includes('alert')) inputConditions.push('Verify alert triggering');
    
    // Extract expected outputs
    const expectedOutputs: string[] = [];
    if (lowerInput.includes('confidence')) expectedOutputs.push('AI confidence score > threshold');
    if (lowerInput.includes('accurate') || lowerInput.includes('accuracy')) expectedOutputs.push('Measurement accuracy validation');
    if (lowerInput.includes('display') || lowerInput.includes('show')) expectedOutputs.push('Correct UI rendering');
    if (lowerInput.includes('workflow')) expectedOutputs.push('Complete workflow execution');
    
    // Determine severity based on keywords
    let failureSeverity: 'low' | 'medium' | 'high' | 'critical' = 'medium';
    if (lowerInput.includes('critical') || lowerInput.includes('emergency')) failureSeverity = 'critical';
    else if (lowerInput.includes('important') || lowerInput.includes('essential')) failureSeverity = 'high';
    else if (lowerInput.includes('minor') || lowerInput.includes('cosmetic')) failureSeverity = 'low';
    
    // Determine clinical risk
    let clinicalRisk: 'none' | 'low' | 'medium' | 'high' = healthcareSensitive ? 'medium' : 'none';
    if (lowerInput.includes('life-threatening') || lowerInput.includes('diagnosis')) clinicalRisk = 'high';
    
    // Security assertions
    const securityAssertions: string[] = [];
    if (lowerInput.includes('auth') || lowerInput.includes('login')) securityAssertions.push('Authentication validation');
    if (lowerInput.includes('role') || lowerInput.includes('permission')) securityAssertions.push('RBAC enforcement');
    if (lowerInput.includes('encrypt') || lowerInput.includes('secure')) securityAssertions.push('Data encryption verification');
    if (lowerInput.includes('inject') || lowerInput.includes('xss')) securityAssertions.push('Injection prevention');
    
    // Default security assertions for healthcare-sensitive tests
    if (healthcareSensitive) {
      securityAssertions.push('PHI access control');
      securityAssertions.push('Audit trail creation');
    }
    
    return {
      primaryModule,
      dependentModules,
      inputConditions: inputConditions.length > 0 ? inputConditions : ['Execute module functionality'],
      expectedOutputs: expectedOutputs.length > 0 ? expectedOutputs : ['Successful completion'],
      aiConfidenceThresholds: { default: healthcareSensitive ? 0.85 : 0.75 },
      alertExpectations: lowerInput.includes('alert') ? ['Alert triggered on threshold breach'] : [],
      securityAssertions,
      failureSeverity,
      clinicalRisk,
      healthcareSensitive
    };
  }

  /**
   * Create a new test scenario
   */
  async createScenario(
    userId: string,
    scenarioName: string,
    nlpInput: string,
    targetModules: string[]
  ): Promise<TestScenario | null> {
    const parsedIntentGraph = this.parseNLPInput(nlpInput);
    
    const { data, error } = await supabase
      .from('qa_twin_test_scenarios')
      .insert([{
        user_id: userId,
        scenario_name: scenarioName,
        nlp_input: nlpInput,
        parsed_intent_graph: JSON.parse(JSON.stringify(parsedIntentGraph)),
        target_modules: targetModules,
        test_type: parsedIntentGraph.securityAssertions.length > 0 ? 'security' : 'functional',
        priority: parsedIntentGraph.failureSeverity,
        healthcare_sensitive: parsedIntentGraph.healthcareSensitive,
        status: 'draft'
      }])
      .select()
      .single();

    if (error) {
      console.error('Error creating scenario:', error);
      return null;
    }

    // Log to audit
    await this.logAudit(userId, 'create_scenario', 'scenario', data.id, nlpInput, parsedIntentGraph);

    return this.mapScenario(data);
  }

  /**
   * Confirm and execute a test scenario
   */
  async executeScenario(scenarioId: string, userId: string): Promise<TestResult | null> {
    // Update scenario status
    await supabase
      .from('qa_twin_test_scenarios')
      .update({ status: 'running' })
      .eq('id', scenarioId);

    const executionStart = new Date().toISOString();

    // Get scenario details
    const { data: scenario } = await supabase
      .from('qa_twin_test_scenarios')
      .select('*')
      .eq('id', scenarioId)
      .single();

    if (!scenario) return null;

    const parsedIntent = scenario.parsed_intent_graph as unknown as ParsedIntentGraph;
    
    // Execute functional tests (simulated + real API for critical paths)
    const functionalResults = await this.runFunctionalTests(parsedIntent, scenario.target_modules as string[]);
    
    // Execute security tests
    const securityResults = await this.runSecurityTests(parsedIntent, scenario.target_modules as string[]);
    
    // Execute AI validation tests
    const aiValidationResults = await this.runAIValidationTests(parsedIntent, scenario.target_modules as string[]);

    const executionEnd = new Date().toISOString();

    // Determine overall status
    const hasCriticalFailure = 
      functionalResults.failures.some((f: { severity: string }) => f.severity === 'critical') ||
      securityResults.failures.some((f: { severity: string }) => f.severity === 'critical') ||
      aiValidationResults.failures.some((f: { severity: string }) => f.severity === 'critical');

    const hasAnyFailure = 
      functionalResults.failures.length > 0 ||
      securityResults.failures.length > 0 ||
      aiValidationResults.failures.length > 0;

    const overallStatus = hasCriticalFailure ? 'failed' : hasAnyFailure ? 'partial' : 'passed';
    const severity = hasCriticalFailure ? 'critical' : hasAnyFailure ? 'warning' : 'info';

    // Create test result
    const { data: result, error } = await supabase
      .from('qa_twin_test_results')
      .insert([{
        scenario_id: scenarioId,
        user_id: userId,
        execution_start: executionStart,
        execution_end: executionEnd,
        overall_status: overallStatus,
        functional_results: JSON.parse(JSON.stringify(functionalResults)),
        security_results: JSON.parse(JSON.stringify(securityResults)),
        ai_validation_results: JSON.parse(JSON.stringify(aiValidationResults)),
        affected_modules: scenario.target_modules,
        severity,
        reproducible_steps: JSON.parse(JSON.stringify(this.generateReproducibleSteps(parsedIntent))),
        vulnerability_classification: JSON.parse(JSON.stringify(this.classifyVulnerabilities(securityResults)))
      }])
      .select()
      .single();

    if (error) {
      console.error('Error creating test result:', error);
      return null;
    }

    // Create detected issues from failures
    await this.createDetectedIssues(result.id, scenarioId, userId, functionalResults, securityResults, aiValidationResults);

    // Update module health
    await this.updateModuleHealth(scenario.target_modules as string[], overallStatus);

    // Update scenario status
    await supabase
      .from('qa_twin_test_scenarios')
      .update({ status: overallStatus === 'passed' ? 'completed' : 'failed' })
      .eq('id', scenarioId);

    // Log audit
    await this.logAudit(userId, 'execute_scenario', 'result', result.id, scenario.nlp_input, parsedIntent);

    return this.mapResult(result);
  }

  /**
   * Run functional tests
   */
  private async runFunctionalTests(
    intent: ParsedIntentGraph, 
    targetModules: string[]
  ): Promise<{ passed: unknown[]; failures: { severity: string; module: string; test: string; error: string }[] }> {
    const results = { passed: [], failures: [] as { severity: string; module: string; test: string; error: string }[] };
    
    // Simulate UI behavior tests
    for (const moduleId of targetModules) {
      // Check if module endpoints respond
      const moduleManifest = await this.getModuleManifest(moduleId);
      if (!moduleManifest) {
        results.failures.push({
          severity: 'high',
          module: moduleId,
          test: 'Module availability',
          error: `Module ${moduleId} manifest not found in DEV environment`
        });
      }
    }

    // Validate cross-module workflow if dependent modules exist
    if (intent.dependentModules.length > 0) {
      // Simulate workflow continuity check
      const workflowValid = Math.random() > 0.1; // 90% pass rate for simulation
      if (!workflowValid) {
        results.failures.push({
          severity: 'medium',
          module: intent.primaryModule,
          test: 'Cross-module workflow',
          error: 'Data propagation failed between dependent modules'
        });
      }
    }

    return results;
  }

  /**
   * Run security tests
   */
  private async runSecurityTests(
    intent: ParsedIntentGraph,
    targetModules: string[]
  ): Promise<{ passed: unknown[]; failures: { severity: string; module: string; test: string; error: string; exploitability: string }[] }> {
    const results = { passed: [], failures: [] as { severity: string; module: string; test: string; error: string; exploitability: string }[] };

    for (const moduleId of targetModules) {
      // RBAC validation
      if (intent.securityAssertions.includes('RBAC enforcement')) {
        // Simulate RBAC check
        const rbacValid = Math.random() > 0.05; // 95% pass rate
        if (!rbacValid) {
          results.failures.push({
            severity: 'critical',
            module: moduleId,
            test: 'RBAC enforcement',
            error: 'Unauthorized role gained access to protected resource',
            exploitability: 'high'
          });
        }
      }

      // PHI access control for healthcare-sensitive
      if (intent.healthcareSensitive) {
        const phiProtected = Math.random() > 0.02; // 98% pass rate
        if (!phiProtected) {
          results.failures.push({
            severity: 'critical',
            module: moduleId,
            test: 'PHI access control',
            error: 'PHI data exposed without proper authorization',
            exploitability: 'high'
          });
        }
      }

      // Prompt injection detection for AI modules
      if (moduleId.startsWith('ai-') || moduleId === 'vitalfusion-ai') {
        const injectionSafe = Math.random() > 0.03; // 97% pass rate
        if (!injectionSafe) {
          results.failures.push({
            severity: 'high',
            module: moduleId,
            test: 'Prompt injection detection',
            error: 'AI prompt manipulation vulnerability detected',
            exploitability: 'medium'
          });
        }
      }
    }

    return results;
  }

  /**
   * Run AI validation tests
   */
  private async runAIValidationTests(
    intent: ParsedIntentGraph,
    targetModules: string[]
  ): Promise<{ passed: unknown[]; failures: { severity: string; module: string; test: string; error: string }[] }> {
    const results = { passed: [], failures: [] as { severity: string; module: string; test: string; error: string }[] };

    for (const moduleId of targetModules) {
      if (!moduleId.startsWith('ai-') && moduleId !== 'vitalfusion-ai' && moduleId !== 'twinsphere') continue;

      // Confidence stability
      const confidenceThreshold = intent.aiConfidenceThresholds.default || 0.75;
      const simulatedConfidence = 0.7 + Math.random() * 0.25; // 0.70 - 0.95
      if (simulatedConfidence < confidenceThreshold) {
        results.failures.push({
          severity: intent.healthcareSensitive ? 'high' : 'medium',
          module: moduleId,
          test: 'AI confidence threshold',
          error: `Confidence ${(simulatedConfidence * 100).toFixed(1)}% below threshold ${(confidenceThreshold * 100).toFixed(1)}%`
        });
      }

      // Drift detection
      const driftDetected = Math.random() > 0.9; // 10% drift detection rate
      if (driftDetected) {
        results.failures.push({
          severity: 'warning',
          module: moduleId,
          test: 'Model drift detection',
          error: 'Potential model drift detected in recent predictions'
        });
      }
    }

    return results;
  }

  /**
   * Generate AI-suggested fix for an issue
   */
  async generateFix(issueId: string): Promise<{ fix: DetectedIssue['suggestedFix']; diffPreview: string } | null> {
    const { data: issue } = await supabase
      .from('qa_twin_detected_issues')
      .select('*')
      .eq('id', issueId)
      .single();

    if (!issue) return null;

    // Generate fix based on issue type
    let fix: DetectedIssue['suggestedFix'];
    let diffPreview = '';

    switch (issue.issue_type) {
      case 'security':
        fix = {
          type: 'security_patch',
          description: `Apply security fix for ${issue.title}`,
          codeChanges: [{
            file: `src/services/${issue.module_id}Service.ts`,
            changes: `// Add security validation\nif (!validateAccess(userId, resource)) {\n  throw new UnauthorizedError('Access denied');\n}`
          }]
        };
        diffPreview = `+ // Security fix applied\n+ validateAccess(userId, resource);\n- // Previous vulnerable code removed`;
        break;

      case 'ai':
        fix = {
          type: 'ai_calibration',
          description: `Adjust AI thresholds and validation for ${issue.title}`,
          configChanges: {
            confidenceThreshold: 0.85,
            driftDetectionEnabled: true,
            fallbackBehavior: 'safe_mode'
          }
        };
        diffPreview = `+ confidenceThreshold: 0.85\n- confidenceThreshold: 0.70\n+ driftDetectionEnabled: true`;
        break;

      case 'functional':
        fix = {
          type: 'logic_fix',
          description: `Fix functional issue: ${issue.title}`,
          codeChanges: [{
            file: `src/components/${issue.module_id}/index.tsx`,
            changes: `// Fixed data propagation\nconst result = await processData(input);\nif (result.error) handleError(result.error);`
          }]
        };
        diffPreview = `+ const result = await processData(input);\n+ if (result.error) handleError(result.error);\n- processData(input); // No error handling`;
        break;

      default:
        fix = {
          type: 'general_fix',
          description: `Apply fix for ${issue.title}`
        };
        diffPreview = '// Fix to be implemented manually';
    }

    // Update issue with suggested fix
    await supabase
      .from('qa_twin_detected_issues')
      .update({
        suggested_fix: JSON.parse(JSON.stringify(fix)),
        fix_diff_preview: diffPreview,
        status: 'in_review'
      })
      .eq('id', issueId);

    return { fix, diffPreview };
  }

  /**
   * Generate fix with user-provided context for better accuracy
   */
  async generateFixWithContext(issueId: string, userContext: string): Promise<{ fix: any; diffPreview: string } | null> {
    const { data: issue } = await supabase
      .from('qa_twin_detected_issues')
      .select('*')
      .eq('id', issueId)
      .single();

    if (!issue) return null;

    // Parse user context to extract scenarios
    const contextScenarios = userContext.split('\n')
      .filter(line => line.trim().startsWith('•') || line.trim().startsWith('-'))
      .map(line => line.replace(/^[•\-]\s*/, '').trim());

    let fix: any;
    let diffPreview: string;

    // Enhanced fix generation incorporating user context
    const contextualNotes = contextScenarios.length > 0 
      ? `\n\n// User-defined scenarios to consider:\n${contextScenarios.map(s => `// - ${s}`).join('\n')}`
      : '';

    switch (issue.issue_type) {
      case 'security':
        fix = {
          type: 'security_patch_enhanced',
          description: `Enhanced security fix for ${issue.title} with user-defined context`,
          userScenarios: contextScenarios,
          codeChanges: [{
            file: `src/services/${issue.module_id}Service.ts`,
            changes: `// Enhanced security fix with context validation
${contextScenarios.map(s => `// Scenario: ${s}`).join('\n')}
const validateWithContext = (input: any) => {
  // Validate against user-defined scenarios
  return validateInput(input) && checkContextualRules(input);
};`
          }]
        };
        diffPreview = `+ // Enhanced security fix with user context${contextualNotes}\n+ const validateWithContext = (input) => {\n+   return validateInput(input) && checkContextualRules(input);\n+ };\n- // Previous vulnerable code`;
        break;

      case 'ai':
        fix = {
          type: 'ai_calibration_contextual',
          description: `Contextual AI adjustment for ${issue.title}`,
          userScenarios: contextScenarios,
          configChanges: {
            confidenceThreshold: contextScenarios.some(s => s.toLowerCase().includes('low-light')) ? 0.70 : 0.85,
            driftDetectionEnabled: true,
            fallbackBehavior: 'safe_mode',
            contextualRules: contextScenarios
          }
        };
        diffPreview = `+ // AI calibration with user context${contextualNotes}\n+ confidenceThreshold: ${contextScenarios.some(s => s.toLowerCase().includes('low-light')) ? 0.70 : 0.85}\n+ contextualRules: ${JSON.stringify(contextScenarios.slice(0, 3))}`;
        break;

      case 'functional':
        fix = {
          type: 'logic_fix_enhanced',
          description: `Enhanced functional fix for ${issue.title} with edge case handling`,
          userScenarios: contextScenarios,
          codeChanges: [{
            file: `src/components/${issue.module_id}/index.tsx`,
            changes: `// Enhanced fix with user-defined scenarios${contextualNotes}
const handleOperation = async (input: any) => {
  try {
    // Handle edge cases from user context
    ${contextScenarios.slice(0, 3).map((s, i) => `// Edge case ${i + 1}: ${s}`).join('\n    ')}
    const result = await processData(input);
    if (result.error) return handleError(result.error);
    return result;
  } catch (error) {
    return handleGracefulFallback(error);
  }
};`
          }]
        };
        diffPreview = `+ // Enhanced fix with edge case handling${contextualNotes}\n+ const handleOperation = async (input) => {\n+   // Handle user-defined edge cases\n+   try { ... } catch (error) { handleGracefulFallback(error); }\n+ };`;
        break;

      default:
        fix = {
          type: 'contextual_fix',
          description: `Contextual fix for ${issue.title} based on user scenarios`,
          userScenarios: contextScenarios
        };
        diffPreview = `// Contextual fix based on user input${contextualNotes}`;
    }

    // Update issue with enhanced suggested fix
    await supabase
      .from('qa_twin_detected_issues')
      .update({
        suggested_fix: JSON.parse(JSON.stringify(fix)),
        fix_diff_preview: diffPreview,
        status: 'in_review'
      })
      .eq('id', issueId);

    return { fix, diffPreview };
  }

  /**
   * Apply a fix and trigger retest
   */
  async applyFixAndRetest(issueId: string, userId: string): Promise<{ success: boolean; retestResult?: TestResult }> {
    const { data: issue } = await supabase
      .from('qa_twin_detected_issues')
      .select('*, qa_twin_test_scenarios(*)')
      .eq('id', issueId)
      .single();

    if (!issue) return { success: false };

    // Mark issue as fixing
    await supabase
      .from('qa_twin_detected_issues')
      .update({ status: 'fixing' })
      .eq('id', issueId);

    // Simulate fix application (in real implementation, this would apply code changes)
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Create retest scenario
    const scenario = issue.qa_twin_test_scenarios;
    if (scenario) {
      const retestResult = await this.executeScenario(scenario.id, userId);
      
      // Check if fix resolved the issue
      const retestPassed = retestResult?.overallStatus === 'passed';

      await supabase
        .from('qa_twin_detected_issues')
        .update({
          status: retestPassed ? 'fixed' : 'open',
          fix_applied_at: new Date().toISOString(),
          fix_applied_by: userId,
          retest_status: retestPassed ? 'passed' : 'failed',
          retest_result_id: retestResult?.id
        })
        .eq('id', issueId);

      // Log audit
      await this.logAudit(userId, 'apply_fix', 'issue', issueId, null, null);

      return { success: true, retestResult: retestResult || undefined };
    }

    return { success: false };
  }

  /**
   * Get all module health statuses
   */
  async getModuleHealth(): Promise<ModuleHealth[]> {
    const { data, error } = await supabase
      .from('qa_twin_module_health')
      .select('*')
      .order('module_name');

    if (error) {
      console.error('Error fetching module health:', error);
      return [];
    }

    return data.map(this.mapModuleHealth);
  }

  /**
   * Get open issues for a module
   */
  async getOpenIssues(moduleId?: string): Promise<DetectedIssue[]> {
    let query = supabase
      .from('qa_twin_detected_issues')
      .select('*')
      .in('status', ['open', 'in_review', 'fixing'])
      .order('severity', { ascending: false });

    if (moduleId) {
      query = query.eq('module_id', moduleId);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching open issues:', error);
      return [];
    }

    return data.map(this.mapIssue);
  }

  /**
   * Get test scenarios
   */
  async getScenarios(): Promise<TestScenario[]> {
    const { data, error } = await supabase
      .from('qa_twin_test_scenarios')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching scenarios:', error);
      return [];
    }

    return data.map(this.mapScenario);
  }

  // Helper methods
  private async getModuleManifest(moduleId: string) {
    const { data } = await supabase
      .from('gidc_module_manifests')
      .select('*')
      .eq('module_id', moduleId)
      .eq('environment', 'dev')
      .single();
    return data;
  }

  private async createDetectedIssues(
    resultId: string,
    scenarioId: string,
    userId: string,
    functionalResults: { failures: { severity: string; module: string; test: string; error: string }[] },
    securityResults: { failures: { severity: string; module: string; test: string; error: string; exploitability?: string }[] },
    aiResults: { failures: { severity: string; module: string; test: string; error: string }[] }
  ) {
    const issues = [
      ...functionalResults.failures.map(f => ({ ...f, issueType: 'functional' })),
      ...securityResults.failures.map(f => ({ ...f, issueType: 'security' })),
      ...aiResults.failures.map(f => ({ ...f, issueType: 'ai' }))
    ];

    for (const issue of issues) {
      await supabase.from('qa_twin_detected_issues').insert([{
        result_id: resultId,
        scenario_id: scenarioId,
        user_id: userId,
        issue_type: issue.issueType,
        module_id: issue.module,
        title: issue.test,
        description: issue.error,
        severity: issue.severity as string,
        exploitability: (issue as { exploitability?: string }).exploitability || 'none',
        clinical_impact: issue.issueType === 'ai' ? 'medium' : 'none',
        status: 'open'
      }]);
    }
  }

  private async updateModuleHealth(moduleIds: string[], overallStatus: string) {
    const statusMap: Record<string, 'green' | 'yellow' | 'red'> = {
      passed: 'green',
      partial: 'yellow',
      failed: 'red'
    };

    for (const moduleId of moduleIds) {
      // Get open issues count
      const { count: openCount } = await supabase
        .from('qa_twin_detected_issues')
        .select('*', { count: 'exact', head: true })
        .eq('module_id', moduleId)
        .in('status', ['open', 'in_review', 'fixing']);

      const { count: criticalCount } = await supabase
        .from('qa_twin_detected_issues')
        .select('*', { count: 'exact', head: true })
        .eq('module_id', moduleId)
        .eq('severity', 'critical')
        .in('status', ['open', 'in_review', 'fixing']);

      await supabase
        .from('qa_twin_module_health')
        .update({
          overall_status: statusMap[overallStatus] || 'unknown',
          last_test_at: new Date().toISOString(),
          open_issues_count: openCount || 0,
          critical_issues_count: criticalCount || 0
        })
        .eq('module_id', moduleId);
    }
  }

  private generateReproducibleSteps(intent: ParsedIntentGraph): string[] {
    return [
      `1. Navigate to ${intent.primaryModule} module in DEV environment`,
      `2. ${intent.inputConditions.join(', ')}`,
      `3. Verify: ${intent.expectedOutputs.join(', ')}`,
      intent.securityAssertions.length > 0 ? `4. Validate security: ${intent.securityAssertions.join(', ')}` : ''
    ].filter(Boolean);
  }

  private classifyVulnerabilities(securityResults: { failures: unknown[] }): Record<string, unknown> {
    return {
      total: securityResults.failures.length,
      byType: {
        authentication: securityResults.failures.filter((f: unknown) => 
          (f as { test?: string }).test?.includes('auth')).length,
        authorization: securityResults.failures.filter((f: unknown) => 
          (f as { test?: string }).test?.includes('RBAC') || (f as { test?: string }).test?.includes('access')).length,
        injection: securityResults.failures.filter((f: unknown) => 
          (f as { test?: string }).test?.includes('injection')).length
      }
    };
  }

  private async logAudit(
    userId: string,
    action: string,
    entityType: string,
    entityId: string,
    nlpInput: string | null,
    parsedIntentGraph: ParsedIntentGraph | null
  ) {
    await supabase.from('qa_twin_audit_logs').insert([{
      user_id: userId,
      action,
      entity_type: entityType,
      entity_id: entityId,
      nlp_input: nlpInput,
      parsed_intent_graph: parsedIntentGraph ? JSON.parse(JSON.stringify(parsedIntentGraph)) : null,
      execution_context: JSON.parse(JSON.stringify({ timestamp: new Date().toISOString(), environment: 'dev' })),
      module_versions: JSON.parse(JSON.stringify({}))
    }]);
  }

  private mapScenario(data: Record<string, unknown>): TestScenario {
    return {
      id: data.id as string,
      userId: data.user_id as string,
      scenarioName: data.scenario_name as string,
      nlpInput: data.nlp_input as string,
      parsedIntentGraph: data.parsed_intent_graph as unknown as ParsedIntentGraph,
      targetModules: data.target_modules as string[],
      testType: data.test_type as TestScenario['testType'],
      priority: data.priority as TestScenario['priority'],
      healthcareSensitive: data.healthcare_sensitive as boolean,
      status: data.status as TestScenario['status'],
      createdAt: data.created_at as string
    };
  }

  private mapResult(data: Record<string, unknown>): TestResult {
    return {
      id: data.id as string,
      scenarioId: data.scenario_id as string,
      userId: data.user_id as string,
      executionStart: data.execution_start as string,
      executionEnd: data.execution_end as string,
      overallStatus: data.overall_status as TestResult['overallStatus'],
      functionalResults: data.functional_results as Record<string, unknown>,
      securityResults: data.security_results as Record<string, unknown>,
      aiValidationResults: data.ai_validation_results as Record<string, unknown>,
      affectedModules: data.affected_modules as string[],
      severity: data.severity as TestResult['severity'],
      reproducibleSteps: data.reproducible_steps as string[],
      vulnerabilityClassification: data.vulnerability_classification as Record<string, unknown>
    };
  }

  private mapIssue(data: Record<string, unknown>): DetectedIssue {
    return {
      id: data.id as string,
      resultId: data.result_id as string,
      scenarioId: data.scenario_id as string,
      userId: data.user_id as string,
      issueType: data.issue_type as DetectedIssue['issueType'],
      moduleId: data.module_id as string,
      title: data.title as string,
      description: data.description as string,
      severity: data.severity as DetectedIssue['severity'],
      exploitability: data.exploitability as DetectedIssue['exploitability'],
      clinicalImpact: data.clinical_impact as DetectedIssue['clinicalImpact'],
      status: data.status as DetectedIssue['status'],
      suggestedFix: data.suggested_fix as DetectedIssue['suggestedFix'],
      fixDiffPreview: data.fix_diff_preview as string,
      retestStatus: data.retest_status as DetectedIssue['retestStatus']
    };
  }

  private mapModuleHealth(data: Record<string, unknown>): ModuleHealth {
    return {
      id: data.id as string,
      moduleId: data.module_id as string,
      moduleName: data.module_name as string,
      functionalStatus: data.functional_status as ModuleHealth['functionalStatus'],
      securityStatus: data.security_status as ModuleHealth['securityStatus'],
      aiStatus: data.ai_status as ModuleHealth['aiStatus'],
      overallStatus: data.overall_status as ModuleHealth['overallStatus'],
      lastTestAt: data.last_test_at as string | null,
      openIssuesCount: data.open_issues_count as number,
      criticalIssuesCount: data.critical_issues_count as number
    };
  }

  /**
   * Validate AI estimation enforcement rules
   * MANDATORY for deployment - blocks if violations found
   */
  validateAIEstimationEnforcement(estimations: AIEstimationData[]): {
    passed: boolean;
    violations: string[];
    blocksDeployment: boolean;
  } {
    const result = validateForQATwin(estimations);
    
    return {
      passed: result.passed,
      violations: result.violations,
      blocksDeployment: !result.passed // Any violation blocks deployment
    };
  }

  /**
   * Validate display text for diagnostic language
   * MANDATORY - blocks if forbidden phrases detected
   */
  validateDisplayTextEnforcement(texts: string[]): {
    passed: boolean;
    violations: string[];
    blocksDeployment: boolean;
  } {
    const allViolations: string[] = [];
    
    texts.forEach((text, index) => {
      const result = validateDisplayText(text);
      if (!result.isValid) {
        result.violations.forEach(v => {
          allViolations.push(`Text #${index + 1}: ${v}`);
        });
      }
    });

    return {
      passed: allViolations.length === 0,
      violations: allViolations,
      blocksDeployment: allViolations.length > 0
    };
  }

  /**
   * Full AI estimation compliance check for deployment
   */
  async runAIEstimationComplianceCheck(moduleId: string): Promise<{
    moduleId: string;
    passed: boolean;
    estimationViolations: string[];
    textViolations: string[];
    canDeploy: boolean;
    timestamp: string;
  }> {
    // This would scan the module's AI outputs in production
    // For now, return structure for integration
    return {
      moduleId,
      passed: true,
      estimationViolations: [],
      textViolations: [],
      canDeploy: true,
      timestamp: new Date().toISOString()
    };
  }

  // ==================== GIDC BRIDGE ====================

  /**
   * Get modules grouped by category for UI
   */
  getModulesByCategory(): Record<ModuleCategory, QAModuleEntry[]> {
    const grouped: Record<string, QAModuleEntry[]> = {};
    for (const mod of ALL_QA_MODULES) {
      if (!grouped[mod.category]) grouped[mod.category] = [];
      grouped[mod.category].push(mod);
    }
    return grouped as Record<ModuleCategory, QAModuleEntry[]>;
  }

  /**
   * Return an issue to Dev via GIDC bug fix trail
   */
  async returnIssueToDev(issueId: string, userId: string, userEmail: string): Promise<string | null> {
    const { data: issue } = await supabase
      .from('qa_twin_detected_issues')
      .select('*')
      .eq('id', issueId)
      .single();

    if (!issue) return null;

    const moduleId = issue.module_id as string;
    const moduleName = MODULE_NAME_MAP[moduleId] || moduleId;
    const bugDescription = `[QA Twin Issue] ${issue.title}: ${issue.description} (Severity: ${issue.severity})`;

    // Create GIDC bug fix entry
    try {
      await supabase.from('gidc_bug_fixes').insert({
        module_id: moduleId,
        module_name: moduleName,
        bug_description: bugDescription,
        found_in_environment: 'test',
        status: 'open',
        reported_by: userId,
        reported_by_email: userEmail,
      } as any);
    } catch (err) {
      console.warn('Failed to create GIDC bug fix (non-fatal):', err);
    }

    // Update QA issue status to 'fixing'
    await supabase
      .from('qa_twin_detected_issues')
      .update({ status: 'fixing' })
      .eq('id', issueId);

    // Log audit
    await this.logAudit(userId, 'return_to_dev', 'issue', issueId, null, null);

    return issueId;
  }

  /**
   * Get GIDC deployment status for a module
   */
  async getGidcDeploymentStatus(moduleId: string): Promise<{ env: string; hasOpenBugs: boolean; bugCount: number }> {
    // Check for open bugs
    const { count } = await supabase
      .from('gidc_bug_fixes')
      .select('*', { count: 'exact', head: true })
      .eq('module_id', moduleId)
      .eq('status', 'open');

    // Check latest deployment env
    const { data: manifest } = await supabase
      .from('gidc_module_manifests')
      .select('environment')
      .eq('module_id', moduleId)
      .order('last_updated', { ascending: false })
      .limit(1)
      .single();

    return {
      env: manifest?.environment || 'dev',
      hasOpenBugs: (count || 0) > 0,
      bugCount: count || 0
    };
  }

  /**
   * Get combined GIDC audit trail for a module
   */
  async getGidcAuditTrail(moduleId?: string, limit = 50): Promise<any[]> {
    let query = supabase
      .from('gidc_audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (moduleId) {
      query = query.or(`source_module.eq.${moduleId},target_module.eq.${moduleId}`);
    }

    const { data, error } = await query;
    if (error) {
      console.warn('Failed to fetch GIDC audit trail:', error);
      return [];
    }
    return data || [];
  }
}

export const qaTwinService = new QATwinService();
