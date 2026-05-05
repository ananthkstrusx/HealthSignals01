/**
 * QA Twin™ Test Graph Generator
 * 
 * Upon confirmation, convert the Test Intent Card into:
 * - A deterministic Executable Test Graph
 * - Bound to runtime system state (Digital Twin)
 * 
 * If a Test Graph cannot be generated:
 * - Explain why
 * - Suggest required inputs
 */

import { 
  TestIntentCard, 
  ExecutableTestGraph, 
  TestGraphNode, 
  TestGraphEdge, 
  TestAssertion,
  QATwinError
} from '@/types/qaTwinTypes';
import { MODULE_ID_MAP } from '@/constants/qaTwinVocabulary';

export interface TestGraphGenerationResult {
  success: boolean;
  graph?: ExecutableTestGraph;
  error?: QATwinError;
}

/**
 * Generate an Executable Test Graph from a confirmed Test Intent Card
 */
export function generateTestGraph(intentCard: TestIntentCard): TestGraphGenerationResult {
  // Validate the intent card is complete
  if (!intentCard.isComplete) {
    return {
      success: false,
      error: {
        type: 'incomplete_intent',
        missingFields: intentCard.missingFields,
        message: `Cannot generate test graph: missing fields [${intentCard.missingFields.join(', ')}]`
      }
    };
  }
  
  // Validate the intent card is confirmed
  if (intentCard.status !== 'confirmed' && intentCard.status !== 'pending_confirmation') {
    return {
      success: false,
      error: {
        type: 'execution_blocked',
        blockingReason: `Intent card status is "${intentCard.status}", must be "confirmed" to generate test graph`
      }
    };
  }
  
  try {
    // Generate nodes
    const nodes = generateNodes(intentCard);
    
    // Generate edges
    const edges = generateEdges(nodes);
    
    // Generate assertions
    const assertions = generateAssertions(intentCard);
    
    // Calculate estimated duration
    const estimatedDurationMs = calculateEstimatedDuration(nodes, assertions);
    
    const graph: ExecutableTestGraph = {
      id: crypto.randomUUID(),
      intentCardId: intentCard.id,
      nodes,
      edges,
      assertions,
      generatedAt: new Date().toISOString(),
      estimatedDurationMs,
      runtimeBindings: {
        module: intentCard.where.moduleId,
        environment: intentCard.where.environment,
        confidenceThreshold: intentCard.confidence
      }
    };
    
    return { success: true, graph };
    
  } catch (error) {
    return {
      success: false,
      error: {
        type: 'graph_generation_failed',
        reason: error instanceof Error ? error.message : 'Unknown error during graph generation',
        requiredInputs: ['Valid module configuration', 'Test environment access']
      }
    };
  }
}

/**
 * Generate test graph nodes from intent card
 */
function generateNodes(intentCard: TestIntentCard): TestGraphNode[] {
  const nodes: TestGraphNode[] = [];
  
  // 1. Setup node - Initialize test environment
  nodes.push({
    id: 'setup-01',
    type: 'setup',
    operation: 'initialize_test_environment',
    parameters: {
      module: intentCard.where.moduleId,
      environment: intentCard.where.environment,
      confidenceThreshold: intentCard.confidence
    },
    dependsOn: []
  });
  
  // 2. Action nodes - Based on WHEN conditions
  for (let i = 0; i < intentCard.when.length; i++) {
    const condition = intentCard.when[i];
    nodes.push({
      id: `action-${String(i + 1).padStart(2, '0')}`,
      type: 'action',
      operation: 'trigger_condition',
      parameters: {
        condition,
        targetModule: intentCard.where.moduleId,
        what: intentCard.what
      },
      dependsOn: i === 0 ? ['setup-01'] : [`action-${String(i).padStart(2, '0')}`]
    });
  }
  
  // 3. Assertion nodes - Verify EXPECTED behavior
  const lastActionId = intentCard.when.length > 0 
    ? `action-${String(intentCard.when.length).padStart(2, '0')}`
    : 'setup-01';
    
  nodes.push({
    id: 'assert-expected-01',
    type: 'assertion',
    operation: 'verify_expected_behavior',
    parameters: {
      expected: intentCard.expected,
      module: intentCard.where.moduleId
    },
    dependsOn: [lastActionId]
  });
  
  // 4. Negative assertion nodes - Verify FORBIDDEN behavior does NOT occur
  for (let i = 0; i < intentCard.forbidden.length; i++) {
    nodes.push({
      id: `assert-forbidden-${String(i + 1).padStart(2, '0')}`,
      type: 'assertion',
      operation: 'verify_forbidden_not_occurs',
      parameters: {
        forbidden: intentCard.forbidden[i],
        module: intentCard.where.moduleId
      },
      dependsOn: [lastActionId]
    });
  }
  
  // 5. Confidence assertion - Verify AI confidence meets threshold
  nodes.push({
    id: 'assert-confidence-01',
    type: 'assertion',
    operation: 'verify_confidence_threshold',
    parameters: {
      minConfidence: intentCard.confidence,
      module: intentCard.where.moduleId
    },
    dependsOn: [lastActionId]
  });
  
  // 6. Teardown node - Clean up test environment
  const allAssertionIds = nodes.filter(n => n.type === 'assertion').map(n => n.id);
  nodes.push({
    id: 'teardown-01',
    type: 'teardown',
    operation: 'cleanup_test_environment',
    parameters: {
      module: intentCard.where.moduleId,
      environment: intentCard.where.environment
    },
    dependsOn: allAssertionIds
  });
  
  return nodes;
}

/**
 * Generate edges connecting nodes
 */
function generateEdges(nodes: TestGraphNode[]): TestGraphEdge[] {
  const edges: TestGraphEdge[] = [];
  
  for (const node of nodes) {
    for (const dependency of node.dependsOn) {
      edges.push({
        from: dependency,
        to: node.id
      });
    }
  }
  
  return edges;
}

/**
 * Generate assertions from intent card
 */
function generateAssertions(intentCard: TestIntentCard): TestAssertion[] {
  const assertions: TestAssertion[] = [];
  
  // Expected behavior assertion
  assertions.push({
    id: 'assertion-expected',
    type: 'contains',
    target: 'test_result.behavior',
    expectedValue: intentCard.expected,
    severity: intentCard.severity,
    description: `Verify expected behavior: ${intentCard.expected}`
  });
  
  // Forbidden behavior assertions
  for (let i = 0; i < intentCard.forbidden.length; i++) {
    assertions.push({
      id: `assertion-forbidden-${i + 1}`,
      type: 'not_contains',
      target: 'test_result.behavior',
      expectedValue: intentCard.forbidden[i],
      severity: 'Critical', // Forbidden behaviors are always critical
      description: `Verify forbidden behavior does NOT occur: ${intentCard.forbidden[i]}`
    });
  }
  
  // Confidence threshold assertion
  assertions.push({
    id: 'assertion-confidence',
    type: 'greater_than',
    target: 'test_result.confidence',
    expectedValue: intentCard.confidence,
    severity: intentCard.severity,
    description: `Verify AI confidence >= ${(intentCard.confidence * 100).toFixed(0)}%`
  });
  
  // Module availability assertion
  assertions.push({
    id: 'assertion-module-available',
    type: 'exists',
    target: `modules.${intentCard.where.moduleId}`,
    expectedValue: true,
    severity: 'High',
    description: `Verify module "${intentCard.where.moduleName}" is available in ${intentCard.where.environment}`
  });
  
  return assertions;
}

/**
 * Calculate estimated test duration based on graph complexity
 */
function calculateEstimatedDuration(nodes: TestGraphNode[], assertions: TestAssertion[]): number {
  // Base time per node type
  const nodeTimes: Record<string, number> = {
    setup: 500,
    action: 1000,
    assertion: 200,
    teardown: 300
  };
  
  let totalMs = 0;
  
  for (const node of nodes) {
    totalMs += nodeTimes[node.type] || 500;
  }
  
  // Add time for each assertion
  totalMs += assertions.length * 100;
  
  // Add overhead
  totalMs += 1000;
  
  return totalMs;
}

/**
 * Validate that a test graph can be executed
 */
export function validateTestGraph(graph: ExecutableTestGraph): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  // Check for at least one setup node
  if (!graph.nodes.some(n => n.type === 'setup')) {
    errors.push('Test graph must have at least one setup node');
  }
  
  // Check for at least one assertion
  if (graph.assertions.length === 0) {
    errors.push('Test graph must have at least one assertion');
  }
  
  // Check for circular dependencies
  const visited = new Set<string>();
  const recursionStack = new Set<string>();
  
  function hasCycle(nodeId: string): boolean {
    if (recursionStack.has(nodeId)) return true;
    if (visited.has(nodeId)) return false;
    
    visited.add(nodeId);
    recursionStack.add(nodeId);
    
    const node = graph.nodes.find(n => n.id === nodeId);
    if (node) {
      for (const dep of node.dependsOn) {
        if (hasCycle(dep)) return true;
      }
    }
    
    recursionStack.delete(nodeId);
    return false;
  }
  
  for (const node of graph.nodes) {
    if (hasCycle(node.id)) {
      errors.push('Test graph contains circular dependencies');
      break;
    }
  }
  
  // Check all dependencies exist
  for (const node of graph.nodes) {
    for (const dep of node.dependsOn) {
      if (!graph.nodes.some(n => n.id === dep)) {
        errors.push(`Node "${node.id}" depends on non-existent node "${dep}"`);
      }
    }
  }
  
  return { valid: errors.length === 0, errors };
}

/**
 * Bind test graph to runtime Digital Twin state
 */
export function bindToDigitalTwin(
  graph: ExecutableTestGraph,
  digitalTwinState: Record<string, unknown>
): ExecutableTestGraph {
  return {
    ...graph,
    digitalTwinState,
    runtimeBindings: {
      ...graph.runtimeBindings,
      boundAt: new Date().toISOString(),
      digitalTwinVersion: digitalTwinState.version || '1.0.0'
    }
  };
}
