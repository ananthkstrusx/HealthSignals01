/**
 * QA Twin™ Deterministic Validation System Types
 * 
 * NLP IS NOT FREE-FORM. NLP IS USED ONLY TO POPULATE A FIXED, EXECUTABLE TEST INTENT SCHEMA.
 * No NLP input may trigger execution unless it resolves into a complete Test Intent Card.
 */

// Severity levels for tests
export type TestSeverity = 'Low' | 'Medium' | 'High' | 'Critical';

// Test Intent Card Status
export type TestIntentStatus = 
  | 'incomplete' 
  | 'pending_confirmation' 
  | 'confirmed' 
  | 'executing' 
  | 'completed' 
  | 'failed'
  | 'blocked';

// Module target with environment
export interface ModuleTarget {
  moduleId: string;
  moduleName: string;
  environment: 'DEV' | 'Staging' | 'Production';
}

// Validation result for a single field
export interface FieldValidation {
  field: string;
  isPopulated: boolean;
  value?: string | string[] | number | ModuleTarget;
  error?: string;
}

// NLP Parse result with unknown terms detection
export interface NLPParseResult {
  success: boolean;
  partialCard: Partial<TestIntentCard>;
  unknownTerms: UnknownTerm[];
  suggestedMatches: Record<string, string[]>;
  missingFields: string[];
  validationErrors: string[];
}

// Unknown term detected during NLP parsing
export interface UnknownTerm {
  term: string;
  category: 'module' | 'parameter' | 'action' | 'severity' | 'environment' | 'unknown';
  context: string;
  suggestions: string[];
}

// Clarification question for incomplete input
export interface ClarificationQuestion {
  field: string;
  question: string;
  options?: string[];
  required: boolean;
  inputType: 'select' | 'text' | 'number' | 'multiselect';
}

/**
 * TEST INTENT CARD (MANDATORY OUTPUT)
 * 
 * Every NLP input must be converted into exactly one Test Intent Card with these fields:
 * - WHAT: Target module, feature, or logic being tested
 * - WHEN: Trigger condition(s)
 * - WHERE: Module name(s) and environment
 * - EXPECTED: Required correct behavior
 * - FORBIDDEN: Behavior that must NOT occur
 * - CONFIDENCE: Minimum acceptable signal / AI confidence
 * - SEVERITY: Failure impact (Low / Medium / High / Critical)
 * 
 * Execution is BLOCKED unless ALL fields are populated.
 */
export interface TestIntentCard {
  id: string;
  
  // WHAT: Target module, feature, or logic being tested
  what: string;
  
  // WHEN: Trigger condition(s)
  when: string[];
  
  // WHERE: Module name(s) and environment
  where: ModuleTarget;
  
  // EXPECTED: Required correct behavior
  expected: string;
  
  // FORBIDDEN: Behavior that must NOT occur
  forbidden: string[];
  
  // CONFIDENCE: Minimum acceptable signal / AI confidence (0.0 - 1.0)
  confidence: number;
  
  // SEVERITY: Failure impact
  severity: TestSeverity;
  
  // Metadata
  templateId?: string;
  templateName?: string;
  createdAt: string;
  createdBy?: string;
  
  // Validation state
  isComplete: boolean;
  missingFields: string[];
  status: TestIntentStatus;
}

// Executable Test Graph - generated from confirmed Test Intent Card
export interface ExecutableTestGraph {
  id: string;
  intentCardId: string;
  
  // Graph nodes representing test steps
  nodes: TestGraphNode[];
  
  // Edges connecting nodes
  edges: TestGraphEdge[];
  
  // Assertions to validate
  assertions: TestAssertion[];
  
  // Digital Twin binding
  digitalTwinState?: Record<string, unknown>;
  
  // Execution metadata
  generatedAt: string;
  estimatedDurationMs: number;
  runtimeBindings: Record<string, unknown>;
}

export interface TestGraphNode {
  id: string;
  type: 'setup' | 'action' | 'assertion' | 'teardown';
  operation: string;
  parameters: Record<string, unknown>;
  dependsOn: string[];
}

export interface TestGraphEdge {
  from: string;
  to: string;
  condition?: string;
}

export interface TestAssertion {
  id: string;
  type: 'equals' | 'contains' | 'greater_than' | 'less_than' | 'not_contains' | 'exists' | 'not_exists';
  target: string;
  expectedValue: unknown;
  severity: TestSeverity;
  description: string;
}

// Test Execution Result
export interface TestExecutionResult {
  id: string;
  testGraphId: string;
  intentCardId: string;
  
  status: 'passed' | 'failed' | 'partial' | 'blocked';
  
  // Individual assertion results
  assertionResults: AssertionResult[];
  
  // Timing
  startedAt: string;
  completedAt: string;
  durationMs: number;
  
  // Failure details
  failureReason?: string;
  blockingIssue?: string;
}

export interface AssertionResult {
  assertionId: string;
  passed: boolean;
  actualValue: unknown;
  expectedValue: unknown;
  error?: string;
}

// Audit log entry for governance
export interface QATwinAuditEntry {
  id: string;
  timestamp: string;
  userId: string;
  action: 'create_intent' | 'confirm_intent' | 'execute_test' | 'complete_test' | 'fail_test' | 'block_test';
  intentCardId?: string;
  testGraphId?: string;
  resultId?: string;
  details: Record<string, unknown>;
  outcome?: 'success' | 'failure' | 'blocked';
}

// Default test template
export interface TestTemplate {
  id: string;
  name: string;
  description: string;
  category: 'security' | 'ai_validation' | 'functional' | 'integration' | 'compliance';
  
  // Pre-populated Test Intent Card fields
  what: string;
  when: string[];
  whereModuleId: string;
  whereEnvironment: 'DEV' | 'Staging' | 'Production';
  expected: string;
  forbidden: string[];
  defaultConfidence: number;
  defaultSeverity: TestSeverity;
  
  // Parameterizable slots
  parameterSlots: TemplateParameterSlot[];
  
  // Metadata
  isActive: boolean;
  usageCount: number;
  lastUsedAt?: string;
}

export interface TemplateParameterSlot {
  name: string;
  label: string;
  type: 'module' | 'parameter' | 'threshold' | 'environment' | 'action';
  defaultValue?: string | number;
  options?: string[];
  required: boolean;
}

// Error types for deterministic failure handling
export type QATwinError = 
  | { type: 'incomplete_intent'; missingFields: string[]; message: string }
  | { type: 'unknown_vocabulary'; unknownTerms: UnknownTerm[]; message: string }
  | { type: 'graph_generation_failed'; reason: string; requiredInputs: string[] }
  | { type: 'execution_blocked'; blockingReason: string }
  | { type: 'validation_failed'; errors: string[] };
