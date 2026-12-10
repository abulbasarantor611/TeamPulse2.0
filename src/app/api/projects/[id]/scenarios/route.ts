import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getProjectWithSchedule, safeParseDelays } from "@/lib/project-service";
import { computeProjectSchedule, type ScheduleTaskInput } from "@/lib/scheduler";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: projectId } = await params;
    const body = await req.json();

    const name = typeof body?.name === "string" ? body.name.trim() : "";
    if (!name) {
      return NextResponse.json({ error: "Scenario name is required." }, { status: 400 });
    }
    const notes = typeof body?.notes === "string" ? body.notes.trim() : "";
    const delaysMap = safeParseDelays(JSON.stringify(body?.delaysMap ?? {}));

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        tasks: {
          include: { predecessors: { select: { predecessorId: true } } },
        },
      },
    });

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const inputs: ScheduleTaskInput[] = project.tasks.map((t) => ({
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

    const schedule = computeProjectSchedule(inputs, delaysMap, project.startDate);

    await prisma.scenario.create({
      data: {
        projectId,
        name,
        notes,
        delaysJson: JSON.stringify(delaysMap),
        totalDays: schedule.simulatedDurationDays,
        baselineDays: schedule.baselineDurationDays,
        criticalCount: schedule.criticalPathIds.length,
        riskScore: schedule.projectRiskScore,
        isBaseline: false,
      },
    });

    const updated = await getProjectWithSchedule(projectId);
    return NextResponse.json({ project: updated }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to save scenario";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
