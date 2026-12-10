import { prisma } from "./prisma";
import { computeProjectSchedule, type ScheduleTaskInput } from "./scheduler";

export async function getProjectWithSchedule(projectId: string) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      tasks: {
        orderBy: { createdAt: "asc" },
        include: {
          predecessors: {
            select: { predecessorId: true },
          },
        },
      },
      scenarios: {
        orderBy: [{ isBaseline: "desc" }, { createdAt: "asc" }],
      },
    },
  });

  if (!project) return null;

  const scheduleInputs: ScheduleTaskInput[] = project.tasks.map((t) => ({
    id: t.id,
    title: t.title,
    description: t.description,
    durationDays: t.durationDays,
    owner: t.owner,
    category: t.category,
    riskFactor: t.riskFactor,
    status: t.status,
    predecessorIds: t.predecessors.map((p) => p.predecessorId),
  }));

  const baselineSchedule = computeProjectSchedule(scheduleInputs, {}, project.startDate);

  return {
    id: project.id,
    name: project.name,
    description: project.description,
    startDate: project.startDate.toISOString().slice(0, 10),
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
    tasks: scheduleInputs,
    scenarios: project.scenarios.map((s) => ({
      id: s.id,
      projectId: s.projectId,
      name: s.name,
      notes: s.notes,
      delaysMap: safeParseDelays(s.delaysJson),
      totalDays: s.totalDays,
      baselineDays: s.baselineDays,
      criticalCount: s.criticalCount,
      riskScore: s.riskScore,
      isBaseline: s.isBaseline,
      createdAt: s.createdAt.toISOString(),
    })),
    schedule: baselineSchedule,
  };
}

export function safeParseDelays(jsonStr: string): Record<string, number> {
  try {
    const parsed = JSON.parse(jsonStr);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const clean: Record<string, number> = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === "number" && Number.isFinite(v) && v > 0) {
          clean[k] = Math.round(v);
        }
      }
      return clean;
    }
  } catch {
    // ignore malformed json
  }
  return {};
}
