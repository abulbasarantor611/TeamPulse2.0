export type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type TaskRiskFactor = "LOW" | "MEDIUM" | "HIGH";
export type TaskStatus = "PLANNED" | "IN_PROGRESS" | "COMPLETED";

export interface ScheduleTaskInput {
  id: string;
  title: string;
  description?: string;
  durationDays: number;
  owner: string;
  category: string;
  riskFactor: TaskRiskFactor | string;
  status: TaskStatus | string;
  predecessorIds: string[];
}

export interface ComputedTaskSchedule {
  id: string;
  title: string;
  description: string;
  durationDays: number;
  delayDays: number;
  effectiveDuration: number;
  owner: string;
  category: string;
  riskFactor: TaskRiskFactor;
  status: TaskStatus;
  predecessorIds: string[];
  successorIds: string[];
  // Baseline CPM
  baselineES: number;
  baselineEF: number;
  baselineLS: number;
  baselineLF: number;
  baselineFloat: number;
  baselineCritical: boolean;
  // Simulated CPM
  earlyStart: number;
  earlyFinish: number;
  lateStart: number;
  lateFinish: number;
  totalFloat: number;
  isCritical: boolean;
  // Simulation impact
  pushedByDays: number;
  startSlippedByDays: number;
  becameCritical: boolean;
  // Graph & Risk metrics
  layer: number;
  downstreamCount: number;
  riskScore: number;
  riskLevel: RiskLevel;
}

export interface BottleneckInsight {
  taskId: string;
  title: string;
  riskScore: number;
  riskLevel: RiskLevel;
  downstreamCount: number;
  totalFloat: number;
  reason: string;
}

export interface ProjectScheduleResult {
  valid: boolean;
  cycleTitles?: string[];
  projectStartDate: string;
  baselineDurationDays: number;
  simulatedDurationDays: number;
  delayDeltaDays: number;
  baselineEndDate: string;
  simulatedEndDate: string;
  criticalPathIds: string[];
  criticalPathTitles: string[];
  impactedTaskIds: string[];
  projectRiskScore: number;
  projectRiskLevel: RiskLevel;
  tasks: ComputedTaskSchedule[];
  bottlenecks: BottleneckInsight[];
}

export interface DagValidationResult {
  valid: boolean;
  order: string[];
  cycleIds?: string[];
}

function normalizeRiskFactor(value: string): TaskRiskFactor {
  const upper = value.toUpperCase();
  if (upper === "LOW" || upper === "HIGH") return upper;
  return "MEDIUM";
}

function normalizeStatus(value: string): TaskStatus {
  const upper = value.toUpperCase();
  if (upper === "IN_PROGRESS" || upper === "COMPLETED") return upper;
  return "PLANNED";
}

export function addDaysIso(startDate: Date | string, days: number): string {
  const d = new Date(startDate);
  if (Number.isNaN(d.getTime())) {
    const fallback = new Date();
    fallback.setUTCDate(fallback.getUTCDate() + days);
    return fallback.toISOString().slice(0, 10);
  }
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Validates that tasks + predecessor links form a Directed Acyclic Graph (DAG)
 * and returns topological order via Kahn's algorithm.
 */
export function validateDag(tasks: Pick<ScheduleTaskInput, "id" | "predecessorIds">[]): DagValidationResult {
  const taskSet = new Set(tasks.map((t) => t.id));
  const inDegree = new Map<string, number>();
  const adj = new Map<string, string[]>();

  for (const t of tasks) {
    inDegree.set(t.id, 0);
    adj.set(t.id, []);
  }

  for (const t of tasks) {
    const uniquePreds = Array.from(new Set(t.predecessorIds)).filter(
      (pid) => pid !== t.id && taskSet.has(pid)
    );
    for (const pid of uniquePreds) {
      adj.get(pid)!.push(t.id);
      inDegree.set(t.id, (inDegree.get(t.id) ?? 0) + 1);
    }
    if (t.predecessorIds.includes(t.id)) {
      return { valid: false, order: [], cycleIds: [t.id, t.id] };
    }
  }

  const queue: string[] = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }

  const order: string[] = [];
  while (queue.length > 0) {
    const current = queue.shift()!;
    order.push(current);
    for (const next of adj.get(current) ?? []) {
      const nextDeg = (inDegree.get(next) ?? 0) - 1;
      inDegree.set(next, nextDeg);
      if (nextDeg === 0) queue.push(next);
    }
  }

  if (order.length === tasks.length) {
    return { valid: true, order };
  }

  // Find a cycle path using DFS for clear user feedback
  const state = new Map<string, 0 | 1 | 2>(); // 0=unvisited, 1=visiting, 2=visited
  const stack: string[] = [];
  let cycleIds: string[] = [];

  const dfs = (node: string): boolean => {
    state.set(node, 1);
    stack.push(node);
    for (const next of adj.get(node) ?? []) {
      const nextState = state.get(next) ?? 0;
      if (nextState === 1) {
        const idx = stack.indexOf(next);
        cycleIds = [...stack.slice(idx), next];
        return true;
      }
      if (nextState === 0 && dfs(next)) return true;
    }
    stack.pop();
    state.set(node, 2);
    return false;
  };

  for (const t of tasks) {
    if ((state.get(t.id) ?? 0) === 0) {
      if (dfs(t.id)) break;
    }
  }

  return { valid: false, order: [], cycleIds };
}

/**
 * Checks whether adding `predecessorId -> taskId` would create a cycle.
 */
export function wouldCreateCycle(
  tasks: Pick<ScheduleTaskInput, "id" | "predecessorIds">[],
  taskId: string,
  predecessorId: string
): { createsCycle: boolean; cycleIds?: string[] } {
  if (taskId === predecessorId) {
    return { createsCycle: true, cycleIds: [taskId, taskId] };
  }
  const augmented = tasks.map((t) =>
    t.id === taskId
      ? { ...t, predecessorIds: Array.from(new Set([...t.predecessorIds, predecessorId])) }
      : t
  );
  const res = validateDag(augmented);
  return { createsCycle: !res.valid, cycleIds: res.cycleIds };
}

interface CpmPassResult {
  es: Map<string, number>;
  ef: Map<string, number>;
  ls: Map<string, number>;
  lf: Map<string, number>;
  float: Map<string, number>;
  critical: Set<string>;
  totalDays: number;
}

function runCpmPass(
  order: string[],
  predMap: Map<string, string[]>,
  succMap: Map<string, string[]>,
  durations: Map<string, number>
): CpmPassResult {
  const es = new Map<string, number>();
  const ef = new Map<string, number>();
  const ls = new Map<string, number>();
  const lf = new Map<string, number>();
  const float = new Map<string, number>();
  const critical = new Set<string>();

  // Forward pass
  for (const id of order) {
    const preds = predMap.get(id) ?? [];
    let start = 0;
    for (const pid of preds) {
      const pef = ef.get(pid) ?? 0;
      if (pef > start) start = pef;
    }
    const dur = durations.get(id) ?? 1;
    es.set(id, start);
    ef.set(id, start + dur);
  }

  let totalDays = 0;
  for (const finish of ef.values()) {
    if (finish > totalDays) totalDays = finish;
  }

  // Backward pass
  for (let i = order.length - 1; i >= 0; i--) {
    const id = order[i];
    const succs = succMap.get(id) ?? [];
    let finish = totalDays;
    if (succs.length > 0) {
      finish = Math.min(...succs.map((sid) => ls.get(sid) ?? totalDays));
    }
    const dur = durations.get(id) ?? 1;
    lf.set(id, finish);
    ls.set(id, finish - dur);

    const slack = (ls.get(id) ?? 0) - (es.get(id) ?? 0);
    float.set(id, slack);
    if (slack === 0 && totalDays > 0) {
      critical.add(id);
    }
  }

  return { es, ef, ls, lf, float, critical, totalDays };
}

function scoreToRiskLevel(score: number): RiskLevel {
  if (score >= 75) return "CRITICAL";
  if (score >= 50) return "HIGH";
  if (score >= 25) return "MEDIUM";
  return "LOW";
}

/**
 * Computes full Baseline vs Simulated Critical Path schedule, cascade impacts,
 * DAG visualization layers, and project risk assessment.
 */
export function computeProjectSchedule(
  rawTasks: ScheduleTaskInput[],
  delaysMap: Record<string, number> = {},
  projectStartDate: Date | string = new Date()
): ProjectScheduleResult {
  const startIso = addDaysIso(projectStartDate, 0);

  if (rawTasks.length === 0) {
    return {
      valid: true,
      projectStartDate: startIso,
      baselineDurationDays: 0,
      simulatedDurationDays: 0,
      delayDeltaDays: 0,
      baselineEndDate: startIso,
      simulatedEndDate: startIso,
      criticalPathIds: [],
      criticalPathTitles: [],
      impactedTaskIds: [],
      projectRiskScore: 0,
      projectRiskLevel: "LOW",
      tasks: [],
      bottlenecks: [],
    };
  }

  const taskById = new Map(rawTasks.map((t) => [t.id, t]));
  const predMap = new Map<string, string[]>();
  const succMap = new Map<string, string[]>();

  for (const t of rawTasks) {
    predMap.set(t.id, []);
    succMap.set(t.id, []);
  }

  for (const t of rawTasks) {
    const cleanPreds = Array.from(new Set(t.predecessorIds)).filter(
      (pid) => taskById.has(pid) && pid !== t.id
    );
    predMap.set(t.id, cleanPreds);
    for (const pid of cleanPreds) {
      succMap.get(pid)!.push(t.id);
    }
  }

  const dag = validateDag(rawTasks);
  if (!dag.valid) {
    return {
      valid: false,
      cycleTitles: dag.cycleIds?.map((id) => taskById.get(id)?.title ?? id),
      projectStartDate: startIso,
      baselineDurationDays: 0,
      simulatedDurationDays: 0,
      delayDeltaDays: 0,
      baselineEndDate: startIso,
      simulatedEndDate: startIso,
      criticalPathIds: [],
      criticalPathTitles: [],
      impactedTaskIds: [],
      projectRiskScore: 100,
      projectRiskLevel: "CRITICAL",
      tasks: [],
      bottlenecks: [],
    };
  }

  const baselineDurations = new Map<string, number>();
  const simulatedDurations = new Map<string, number>();
  for (const t of rawTasks) {
    const baseDur = Math.max(1, Math.round(t.durationDays));
    const delay = Math.max(0, Math.round(delaysMap[t.id] ?? 0));
    baselineDurations.set(t.id, baseDur);
    simulatedDurations.set(t.id, baseDur + delay);
  }

  const baselineCpm = runCpmPass(dag.order, predMap, succMap, baselineDurations);
  const simCpm = runCpmPass(dag.order, predMap, succMap, simulatedDurations);

  // Compute DAG layer (depth) for clean graph rendering
  const layerMap = new Map<string, number>();
  for (const id of dag.order) {
    const preds = predMap.get(id) ?? [];
    const layer = preds.length === 0 ? 0 : Math.max(...preds.map((p) => (layerMap.get(p) ?? 0) + 1));
    layerMap.set(id, layer);
  }

  // Compute transitive downstream count per task
  const downstreamCountMap = new Map<string, number>();
  for (const t of rawTasks) {
    const visited = new Set<string>();
    const stack = [...(succMap.get(t.id) ?? [])];
    while (stack.length > 0) {
      const curr = stack.pop()!;
      if (!visited.has(curr)) {
        visited.add(curr);
        for (const nxt of succMap.get(curr) ?? []) {
          stack.push(nxt);
        }
      }
    }
    downstreamCountMap.set(t.id, visited.size);
  }

  const computedTasks: ComputedTaskSchedule[] = dag.order.map((id) => {
    const t = taskById.get(id)!;
    const baseDur = baselineDurations.get(id)!;
    const simDur = simulatedDurations.get(id)!;
    const delayDays = simDur - baseDur;

    const baselineES = baselineCpm.es.get(id)!;
    const baselineEF = baselineCpm.ef.get(id)!;
    const baselineLS = baselineCpm.ls.get(id)!;
    const baselineLF = baselineCpm.lf.get(id)!;
    const baselineFloat = baselineCpm.float.get(id)!;
    const baselineCritical = baselineCpm.critical.has(id);

    const earlyStart = simCpm.es.get(id)!;
    const earlyFinish = simCpm.ef.get(id)!;
    const lateStart = simCpm.ls.get(id)!;
    const lateFinish = simCpm.lf.get(id)!;
    const totalFloat = simCpm.float.get(id)!;
    const isCritical = simCpm.critical.has(id);

    const pushedByDays = earlyFinish - baselineEF;
    const startSlippedByDays = earlyStart - baselineES;
    const becameCritical = !baselineCritical && isCritical;

    const riskFactor = normalizeRiskFactor(t.riskFactor);
    const status = normalizeStatus(t.status);
    const downstreamCount = downstreamCountMap.get(id) ?? 0;

    // Risk score heuristic (0-100)
    const baseRisk = riskFactor === "HIGH" ? 55 : riskFactor === "MEDIUM" ? 30 : 12;
    const floatRisk = isCritical ? 25 : totalFloat <= 2 ? 12 : 0;
    const fanoutRisk = Math.min(15, downstreamCount * 4);
    const delayPenalty = delayDays > 0 ? Math.min(10, delayDays * 2) : 0;
    const completedDiscount = status === "COMPLETED" ? 0.25 : 1;

    const rawScore = Math.round((baseRisk + floatRisk + fanoutRisk + delayPenalty) * completedDiscount);
    const riskScore = Math.max(5, Math.min(100, rawScore));

    return {
      id: t.id,
      title: t.title,
      description: t.description ?? "",
      durationDays: baseDur,
      delayDays,
      effectiveDuration: simDur,
      owner: t.owner,
      category: t.category,
      riskFactor,
      status,
      predecessorIds: predMap.get(id) ?? [],
      successorIds: succMap.get(id) ?? [],
      baselineES,
      baselineEF,
      baselineLS,
      baselineLF,
      baselineFloat,
      baselineCritical,
      earlyStart,
      earlyFinish,
      lateStart,
      lateFinish,
      totalFloat,
      isCritical,
      pushedByDays,
      startSlippedByDays,
      becameCritical,
      layer: layerMap.get(id) ?? 0,
      downstreamCount,
      riskScore,
      riskLevel: scoreToRiskLevel(riskScore),
    };
  });

  const criticalTasks = computedTasks.filter((t) => t.isCritical);
  const criticalPathIds = criticalTasks.map((t) => t.id);
  const criticalPathTitles = criticalTasks.map((t) => t.title);
  const impactedTaskIds = computedTasks.filter((t) => t.pushedByDays > 0).map((t) => t.id);

  const avgRisk =
    computedTasks.reduce((acc, t) => acc + t.riskScore, 0) / Math.max(1, computedTasks.length);
  const criticalAvgRisk =
    criticalTasks.length > 0
      ? criticalTasks.reduce((acc, t) => acc + t.riskScore, 0) / criticalTasks.length
      : avgRisk;
  const delayFactorBonus =
    simCpm.totalDays > baselineCpm.totalDays
      ? Math.min(15, (simCpm.totalDays - baselineCpm.totalDays) * 2)
      : 0;

  const projectRiskScore = Math.min(
    100,
    Math.round(avgRisk * 0.4 + criticalAvgRisk * 0.6 + delayFactorBonus)
  );

  const bottlenecks: BottleneckInsight[] = [...computedTasks]
    .filter((t) => t.status !== "COMPLETED")
    .sort((a, b) => b.riskScore - a.riskScore || b.downstreamCount - a.downstreamCount)
    .slice(0, 3)
    .map((t) => {
      const reasons: string[] = [];
      if (t.isCritical) reasons.push("Zero float (on critical path)");
      else if (t.totalFloat <= 2) reasons.push(`Only ${t.totalFloat}d float buffer`);
      if (t.downstreamCount > 0) reasons.push(`Blocks ${t.downstreamCount} downstream task(s)`);
      if (t.riskFactor === "HIGH") reasons.push("Marked high uncertainty");
      if (t.delayDays > 0) reasons.push(`Simulated +${t.delayDays}d delay`);
      return {
        taskId: t.id,
        title: t.title,
        riskScore: t.riskScore,
        riskLevel: t.riskLevel,
        downstreamCount: t.downstreamCount,
        totalFloat: t.totalFloat,
        reason: reasons.join(" • ") || "Moderate schedule sensitivity",
      };
    });

  return {
    valid: true,
    projectStartDate: startIso,
    baselineDurationDays: baselineCpm.totalDays,
    simulatedDurationDays: simCpm.totalDays,
    delayDeltaDays: simCpm.totalDays - baselineCpm.totalDays,
    baselineEndDate: addDaysIso(startIso, baselineCpm.totalDays),
    simulatedEndDate: addDaysIso(startIso, simCpm.totalDays),
    criticalPathIds,
    criticalPathTitles,
    impactedTaskIds,
    projectRiskScore,
    projectRiskLevel: scoreToRiskLevel(projectRiskScore),
    tasks: computedTasks,
    bottlenecks,
  };
}
