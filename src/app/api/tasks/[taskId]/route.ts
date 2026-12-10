import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getProjectWithSchedule } from "@/lib/project-service";
import { validateDag, type ScheduleTaskInput } from "@/lib/scheduler";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = await params;
    const body = await req.json();

    const existing = await prisma.task.findUnique({
      where: { id: taskId },
      include: { predecessors: { select: { predecessorId: true } } },
    });

    if (!existing) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    const projectId = existing.projectId;

    // Validate cycle if predecessorIds are updated
    let nextPredecessorIds: string[] | undefined;
    if (Array.isArray(body?.predecessorIds)) {
      const candidateSet = new Set<string>();
      for (const item of body.predecessorIds) {
        if (typeof item === "string") candidateSet.add(item);
      }
      const candidatePreds = Array.from(candidateSet);
      if (candidatePreds.includes(taskId)) {
        return NextResponse.json(
          { error: "A task cannot depend on itself (self-loop detected)." },
          { status: 400 }
        );
      }

      const projectTasks = await prisma.task.findMany({
        where: { projectId },
        include: { predecessors: { select: { predecessorId: true } } },
      });

      const validTaskIds = new Set(projectTasks.map((t) => t.id));
      nextPredecessorIds = candidatePreds.filter((pid) => validTaskIds.has(pid));

      const dagInputs: Pick<ScheduleTaskInput, "id" | "predecessorIds">[] = projectTasks.map(
        (t) => ({
          id: t.id,
          predecessorIds:
            t.id === taskId
              ? nextPredecessorIds!
              : t.predecessors.map((p) => p.predecessorId),
        })
      );

      const dagCheck = validateDag(dagInputs);
      if (!dagCheck.valid) {
        const titleMap = new Map(projectTasks.map((t) => [t.id, t.title]));
        const cycleNames = (dagCheck.cycleIds ?? [])
          .map((id) => titleMap.get(id) ?? id)
          .join(" -> ");
        return NextResponse.json(
          {
            error: `Circular dependency detected: ${cycleNames}. Dependencies must form a DAG.`,
          },
          { status: 400 }
        );
      }
    }

    const updateData: {
      title?: string;
      description?: string;
      durationDays?: number;
      owner?: string;
      category?: string;
      riskFactor?: string;
      status?: string;
    } = {};

    if (typeof body?.title === "string" && body.title.trim()) {
      updateData.title = body.title.trim();
    }
    if (typeof body?.description === "string") {
      updateData.description = body.description.trim();
    }
    if (body?.durationDays !== undefined) {
      updateData.durationDays = Math.max(1, Math.min(365, Math.round(Number(body.durationDays) || 1)));
    }
    if (typeof body?.owner === "string" && body.owner.trim()) {
      updateData.owner = body.owner.trim();
    }
    if (typeof body?.category === "string" && body.category.trim()) {
      updateData.category = body.category.trim();
    }
    if (body?.riskFactor !== undefined) {
      const rf = String(body.riskFactor).toUpperCase();
      if (["LOW", "MEDIUM", "HIGH"].includes(rf)) updateData.riskFactor = rf;
    }
    if (body?.status !== undefined) {
      const st = String(body.status).toUpperCase();
      if (["PLANNED", "IN_PROGRESS", "COMPLETED"].includes(st)) updateData.status = st;
    }

    await prisma.$transaction(async (tx) => {
      await tx.task.update({
        where: { id: taskId },
        data: updateData,
      });

      if (nextPredecessorIds !== undefined) {
        await tx.taskDependency.deleteMany({ where: { taskId } });
        if (nextPredecessorIds.length > 0) {
          await tx.taskDependency.createMany({
            data: nextPredecessorIds.map((predecessorId) => ({
              taskId,
              predecessorId,
            })),
          });
        }
      }
    });

    const project = await getProjectWithSchedule(projectId);
    return NextResponse.json({ project });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update task";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = await params;
    const existing = await prisma.task.findUnique({ where: { id: taskId } });
    if (!existing) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }
    await prisma.task.delete({ where: { id: taskId } });
    const project = await getProjectWithSchedule(existing.projectId);
    return NextResponse.json({ project });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete task";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
