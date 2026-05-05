/**
 * Risk Graph Service — Postgres-Backed Knowledge Graph
 * 
 * Models physiological relationships between signals, conditions, and composite scores.
 * BFS traversal with depth limit (max 10 hops).
 * Simplified PageRank (max 20 iterations).
 */

import { supabase } from '@/integrations/supabase/client';

// ─── Types ───

export interface GraphNode {
  id: string;
  type: string;
  label: string;
  properties: Record<string, unknown>;
  value?: number | null;
}

export interface GraphEdge {
  id: string;
  sourceId: string;
  targetId: string;
  relation: string;
  weight: number;
  properties: Record<string, unknown>;
}

export interface PatientGraph {
  nodes: Map<string, GraphNode>;
  edges: GraphEdge[];
  adjacency: Map<string, GraphEdge[]>;
}

export interface RiskPath {
  nodes: string[];
  labels: string[];
  relations: string[];
  totalWeight: number;
  description: string;
}

export interface GraphInsights {
  riskPaths: RiskPath[];
  nodeImportance: Map<string, number>;
  topRiskNodes: Array<{ label: string; importance: number }>;
}

// ─── Constants ───

const MAX_DEPTH = 10;
const MAX_PAGERANK_ITERATIONS = 20;
const DAMPING_FACTOR = 0.85;
const CONVERGENCE_THRESHOLD = 0.001;

// ─── Service ───

class RiskGraphService {
  private baseNodesCache: GraphNode[] | null = null;
  private baseEdgesCache: GraphEdge[] | null = null;
  private cacheTimestamp = 0;
  private readonly CACHE_TTL_MS = 10 * 60 * 1000;

  /**
   * Build a patient-specific graph by overlaying signal values onto the base graph.
   */
  async buildPatientGraph(
    _patientId: string,
    signalValues?: Record<string, number | null>
  ): Promise<PatientGraph> {
    const [nodes, edges] = await Promise.all([
      this.loadNodes(),
      this.loadEdges(),
    ]);

    const nodeMap = new Map<string, GraphNode>();
    for (const node of nodes) {
      const patientNode: GraphNode = { ...node };
      if (signalValues && signalValues[node.label] !== undefined) {
        patientNode.value = signalValues[node.label];
      }
      nodeMap.set(node.id, patientNode);
    }

    // Build adjacency list
    const adjacency = new Map<string, GraphEdge[]>();
    for (const edge of edges) {
      if (!adjacency.has(edge.sourceId)) adjacency.set(edge.sourceId, []);
      adjacency.get(edge.sourceId)!.push(edge);
    }

    return { nodes: nodeMap, edges, adjacency };
  }

  /**
   * BFS traversal to find weighted risk propagation paths.
   */
  inferRiskPaths(graph: PatientGraph, startLabel?: string): RiskPath[] {
    const paths: RiskPath[] = [];

    // Find starting nodes (nodes with abnormal values or all signal nodes)
    const startNodes: GraphNode[] = [];
    for (const node of graph.nodes.values()) {
      if (startLabel && node.label !== startLabel) continue;
      if (node.type === 'signal' || node.type === 'condition') {
        startNodes.push(node);
      }
    }

    for (const start of startNodes) {
      const bfsPaths = this.bfsTraverse(graph, start.id);
      paths.push(...bfsPaths);
    }

    // Sort by total weight descending
    paths.sort((a, b) => b.totalWeight - a.totalWeight);
    return paths.slice(0, 20); // Top 20 paths
  }

  /**
   * Simplified PageRank for node importance scoring.
   */
  computeNodeImportance(graph: PatientGraph): Map<string, number> {
    const nodeIds = Array.from(graph.nodes.keys());
    const n = nodeIds.length;
    if (n === 0) return new Map();

    // Initialize scores
    let scores = new Map<string, number>();
    for (const id of nodeIds) {
      scores.set(id, 1.0 / n);
    }

    // Build reverse adjacency (incoming edges)
    const incoming = new Map<string, GraphEdge[]>();
    for (const edge of graph.edges) {
      if (!incoming.has(edge.targetId)) incoming.set(edge.targetId, []);
      incoming.get(edge.targetId)!.push(edge);
    }

    // Count outgoing edges per node
    const outDegree = new Map<string, number>();
    for (const edge of graph.edges) {
      outDegree.set(edge.sourceId, (outDegree.get(edge.sourceId) || 0) + 1);
    }

    // Iterate
    for (let iter = 0; iter < MAX_PAGERANK_ITERATIONS; iter++) {
      const newScores = new Map<string, number>();
      let maxDelta = 0;

      for (const id of nodeIds) {
        let incomingScore = 0;
        const inEdges = incoming.get(id) || [];

        for (const edge of inEdges) {
          const sourceScore = scores.get(edge.sourceId) || 0;
          const sourceDegree = outDegree.get(edge.sourceId) || 1;
          incomingScore += (sourceScore / sourceDegree) * edge.weight;
        }

        const newScore = (1 - DAMPING_FACTOR) / n + DAMPING_FACTOR * incomingScore;
        newScores.set(id, newScore);

        const delta = Math.abs(newScore - (scores.get(id) || 0));
        if (delta > maxDelta) maxDelta = delta;
      }

      scores = newScores;
      if (maxDelta < CONVERGENCE_THRESHOLD) break;
    }

    return scores;
  }

  /**
   * Full graph insights: risk paths + node importance.
   */
  async getGraphInsights(
    patientId: string,
    signalValues?: Record<string, number | null>
  ): Promise<GraphInsights> {
    const graph = await this.buildPatientGraph(patientId, signalValues);
    const riskPaths = this.inferRiskPaths(graph);
    const nodeImportance = this.computeNodeImportance(graph);

    // Top risk nodes sorted by importance
    const topRiskNodes: Array<{ label: string; importance: number }> = [];
    for (const [id, importance] of nodeImportance.entries()) {
      const node = graph.nodes.get(id);
      if (node) {
        topRiskNodes.push({ label: node.label, importance });
      }
    }
    topRiskNodes.sort((a, b) => b.importance - a.importance);

    return {
      riskPaths,
      nodeImportance,
      topRiskNodes: topRiskNodes.slice(0, 10),
    };
  }

  // ─── BFS ───

  private bfsTraverse(graph: PatientGraph, startId: string): RiskPath[] {
    const paths: RiskPath[] = [];

    interface QueueItem {
      nodeId: string;
      path: string[];
      labels: string[];
      relations: string[];
      weight: number;
      depth: number;
    }

    const startNode = graph.nodes.get(startId);
    if (!startNode) return [];

    const queue: QueueItem[] = [{
      nodeId: startId,
      path: [startId],
      labels: [startNode.label],
      relations: [],
      weight: 1.0,
      depth: 0,
    }];

    const visited = new Set<string>();

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (current.depth >= MAX_DEPTH) continue;

      const edges = graph.adjacency.get(current.nodeId) || [];
      for (const edge of edges) {
        if (visited.has(`${current.nodeId}->${edge.targetId}`)) continue;
        visited.add(`${current.nodeId}->${edge.targetId}`);

        const targetNode = graph.nodes.get(edge.targetId);
        if (!targetNode) continue;

        const newPath = [...current.path, edge.targetId];
        const newLabels = [...current.labels, targetNode.label];
        const newRelations = [...current.relations, edge.relation];
        const newWeight = current.weight * edge.weight;

        // Record paths that reach condition or composite nodes
        if (targetNode.type === 'condition' || targetNode.type === 'composite') {
          const arrowPath = newLabels.map((l, i) =>
            i < newRelations.length ? `${l} →[${newRelations[i]}]→` : l
          ).join(' ');

          paths.push({
            nodes: newPath,
            labels: newLabels,
            relations: newRelations,
            totalWeight: newWeight,
            description: arrowPath,
          });
        }

        queue.push({
          nodeId: edge.targetId,
          path: newPath,
          labels: newLabels,
          relations: newRelations,
          weight: newWeight,
          depth: current.depth + 1,
        });
      }
    }

    return paths;
  }

  // ─── DB Loading ───

  private async loadNodes(): Promise<GraphNode[]> {
    if (this.baseNodesCache && Date.now() - this.cacheTimestamp < this.CACHE_TTL_MS) {
      return this.baseNodesCache;
    }

    try {
      const { data, error } = await supabase
        .from('acuvital_graph_nodes')
        .select('id, type, label, properties');

      if (error || !data) return this.baseNodesCache || [];

      this.baseNodesCache = data.map(row => ({
        id: row.id,
        type: row.type,
        label: row.label,
        properties: (row.properties as Record<string, unknown>) || {},
      }));
      this.cacheTimestamp = Date.now();
      return this.baseNodesCache;
    } catch {
      return this.baseNodesCache || [];
    }
  }

  private async loadEdges(): Promise<GraphEdge[]> {
    if (this.baseEdgesCache && Date.now() - this.cacheTimestamp < this.CACHE_TTL_MS) {
      return this.baseEdgesCache;
    }

    try {
      const { data, error } = await supabase
        .from('acuvital_graph_edges')
        .select('id, source_id, target_id, relation, weight, properties');

      if (error || !data) return this.baseEdgesCache || [];

      this.baseEdgesCache = data.map(row => ({
        id: row.id,
        sourceId: row.source_id,
        targetId: row.target_id,
        relation: row.relation,
        weight: row.weight || 1.0,
        properties: (row.properties as Record<string, unknown>) || {},
      }));
      return this.baseEdgesCache;
    } catch {
      return this.baseEdgesCache || [];
    }
  }

  clearCache(): void {
    this.baseNodesCache = null;
    this.baseEdgesCache = null;
    this.cacheTimestamp = 0;
  }
}

export const riskGraphService = new RiskGraphService();
