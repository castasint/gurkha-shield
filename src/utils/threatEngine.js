/**
 * Threat Identification Engine v2
 *
 * Connection-aware scoring that factors in:
 * 1. Component type match (base)
 * 2. Connection count (attack surface breadth)
 * 3. Data sensitivity on edges
 * 4. Trust boundary crossings
 * 5. External exposure
 * 6. Human-in-the-loop presence
 * 7. Chain depth (cascading risk)
 */

import { SEVERITY_CONFIG } from "../data/constants";

// ─── Topology Analysis ──────────────────────────────────────────

/**
 * Analyze the architecture topology for scoring factors
 */
function analyzeTopology(architecture) {
  const { components, connections, trust_boundaries } = architecture;

  // Connection counts per component
  const connectionCounts = {};
  components.forEach((c) => { connectionCounts[c.id] = 0; });
  (connections || []).forEach((cn) => {
    connectionCounts[cn.source] = (connectionCounts[cn.source] || 0) + 1;
    connectionCounts[cn.target] = (connectionCounts[cn.target] || 0) + 1;
  });

  // High-sensitivity connection ratio per component
  const highSensRatio = {};
  components.forEach((c) => {
    const myConns = (connections || []).filter(
      (cn) => cn.source === c.id || cn.target === c.id
    );
    const highConns = myConns.filter((cn) => cn.data_sensitivity === "high");
    highSensRatio[c.id] = myConns.length > 0 ? highConns.length / myConns.length : 0;
  });

  // Trust boundary crossings per connection
  const boundaryMap = {};
  (trust_boundaries || []).forEach((tb) => {
    tb.component_ids.forEach((id) => { boundaryMap[id] = tb.id; });
  });

  const boundaryCrossings = {};
  components.forEach((c) => { boundaryCrossings[c.id] = 0; });
  (connections || []).forEach((cn) => {
    const srcBoundary = boundaryMap[cn.source];
    const tgtBoundary = boundaryMap[cn.target];
    if (srcBoundary !== tgtBoundary) {
      boundaryCrossings[cn.source] = (boundaryCrossings[cn.source] || 0) + 1;
      boundaryCrossings[cn.target] = (boundaryCrossings[cn.target] || 0) + 1;
    }
  });

  // External exposure
  const externalFlags = {};
  components.forEach((c) => {
    externalFlags[c.id] = c.properties?.external === true;
  });

  // Human-in-the-loop detection
  const hasHumanInLoop = components.some(
    (c) => c.type === "monitor" || c.type === "gateway"
  );

  // Chain depth (max hops from any agent to a data_store/api/tool)
  const chainDepths = {};
  components.forEach((c) => {
    if (c.type === "agent") {
      chainDepths[c.id] = computeChainDepth(c.id, connections || [], components);
    }
  });

  // Max connections for normalization
  const maxConns = Math.max(...Object.values(connectionCounts), 1);

  return {
    connectionCounts,
    maxConns,
    highSensRatio,
    boundaryCrossings,
    externalFlags,
    hasHumanInLoop,
    chainDepths,
  };
}

/**
 * BFS chain depth from a component to leaf tools/data stores
 */
function computeChainDepth(startId, connections, components) {
  const adj = {};
  connections.forEach((cn) => {
    if (!adj[cn.source]) adj[cn.source] = [];
    adj[cn.source].push(cn.target);
  });

  const visited = new Set();
  const queue = [{ id: startId, depth: 0 }];
  let maxDepth = 0;

  while (queue.length > 0) {
    const { id, depth } = queue.shift();
    if (visited.has(id)) continue;
    visited.add(id);
    maxDepth = Math.max(maxDepth, depth);

    (adj[id] || []).forEach((next) => {
      if (!visited.has(next)) {
        queue.push({ id: next, depth: depth + 1 });
      }
    });
  }

  return maxDepth;
}


// ─── Threat Scoring ─────────────────────────────────────────────

/**
 * Compute a topology-aware risk score for a single threat
 * against a specific component
 *
 * Returns a score from 0-100
 */
function computeThreatScore(threat, componentId, topology) {
  const baseSeverity = SEVERITY_CONFIG[threat.severity]?.weight || 1;

  // Factor 1: Connection count (more connections = more attack surface)
  const connNormalized = topology.connectionCounts[componentId] / topology.maxConns;
  const connFactor = 1 + 0.2 * connNormalized;

  // Factor 2: High-sensitivity connection ratio
  const sensFactor = 1 + 0.3 * (topology.highSensRatio[componentId] || 0);

  // Factor 3: Trust boundary crossings
  const crossings = Math.min(topology.boundaryCrossings[componentId] || 0, 4);
  const boundaryFactor = 1 + 0.25 * (crossings / 4);

  // Factor 4: External exposure
  const externalFactor = topology.externalFlags[componentId] ? 1.15 : 1.0;

  // Factor 5: Human-in-the-loop (reduces autonomy-related risks)
  const autonomyThreats = ["ASI08", "ASI10", "LLM06", "ASI06"];
  const hilFactor = topology.hasHumanInLoop && autonomyThreats.includes(threat.id)
    ? 0.85 : 1.0;

  // Factor 6: Chain depth (cascading risks)
  const chainDepth = topology.chainDepths[componentId] || 0;
  const cascadingThreats = ["ASI06", "ASI07", "ASI05"];
  const chainFactor = cascadingThreats.includes(threat.id)
    ? 1 + 0.1 * Math.min(chainDepth, 5) : 1.0;

  // Combine all factors
  const rawScore = baseSeverity * connFactor * sensFactor * boundaryFactor
    * externalFactor * hilFactor * chainFactor;

  // Normalize to 0-100
  return Math.min(Math.round((rawScore / 4) * 100), 100);
}


// ─── Public API ─────────────────────────────────────────────────

/**
 * Identify applicable threats with topology-aware scoring
 */
export function identifyThreats(architecture, threatDB) {
  if (!architecture?.components?.length) return [];

  const componentTypes = new Set(architecture.components.map((c) => c.type));
  const topology = analyzeTopology(architecture);

  const applicable = threatDB
    .filter((threat) => threat.applies.some((type) => componentTypes.has(type)))
    .map((threat) => {
      // Find all affected components
      const affectedComponents = architecture.components
        .filter((c) => threat.applies.includes(c.type))
        .map((c) => c.id);

      // Compute per-component scores and take the max
      const componentScores = affectedComponents.map((cId) =>
        computeThreatScore(threat, cId, topology)
      );
      const maxScore = Math.max(...componentScores, 0);

      // Determine effective severity based on topology scoring
      let effectiveSeverity = threat.severity;
      if (maxScore > 85 && threat.severity !== "critical") {
        effectiveSeverity = "critical"; // Topology escalation
      } else if (maxScore > 65 && threat.severity === "medium") {
        effectiveSeverity = "high"; // Topology escalation
      }

      return {
        ...threat,
        affectedComponents,
        topologyScore: maxScore,
        effectiveSeverity,
        escalated: effectiveSeverity !== threat.severity,
        componentScores: Object.fromEntries(
          affectedComponents.map((id, i) => [id, componentScores[i]])
        ),
      };
    })
    .sort((a, b) => {
      // Sort by effective severity first, then by topology score
      const sevDiff =
        (SEVERITY_CONFIG[b.effectiveSeverity]?.weight || 0) -
        (SEVERITY_CONFIG[a.effectiveSeverity]?.weight || 0);
      if (sevDiff !== 0) return sevDiff;
      return b.topologyScore - a.topologyScore;
    });

  return applicable;
}

/**
 * Calculate overall risk score (0-100)
 */
export function calculateRiskScore(threats) {
  if (!threats.length) return 0;
  // Use topology scores if available, else fall back to severity weights
  const totalScore = threats.reduce((sum, t) => {
    if (t.topologyScore !== undefined) {
      return sum + t.topologyScore;
    }
    return sum + (SEVERITY_CONFIG[t.severity]?.weight || 0) * 25;
  }, 0);
  return Math.min(Math.round(totalScore / threats.length), 100);
}

/**
 * Get severity counts (using effective severity if escalated)
 */
export function getSeverityCounts(threats) {
  const counts = { critical: 0, high: 0, medium: 0, low: 0 };
  threats.forEach((t) => {
    const sev = t.effectiveSeverity || t.severity;
    counts[sev]++;
  });
  return counts;
}

/**
 * Get topology analysis summary for display
 */
export function getTopologySummary(architecture) {
  if (!architecture?.components) return null;
  const topology = analyzeTopology(architecture);

  const externalCount = Object.values(topology.externalFlags).filter(Boolean).length;
  const totalCrossings = Object.values(topology.boundaryCrossings).reduce((a, b) => a + b, 0) / 2;
  const highSensConns = (architecture.connections || []).filter(
    (c) => c.data_sensitivity === "high"
  ).length;
  const maxChainDepth = Math.max(...Object.values(topology.chainDepths), 0);

  return {
    externalComponents: externalCount,
    trustBoundaryCrossings: Math.round(totalCrossings),
    highSensitivityConnections: highSensConns,
    maxChainDepth,
    hasHumanInLoop: topology.hasHumanInLoop,
    mostConnected: Object.entries(topology.connectionCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3)
      .map(([id, count]) => ({ id, count })),
  };
}
