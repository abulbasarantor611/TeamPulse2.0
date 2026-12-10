import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getProjectWithSchedule } from "@/lib/project-service";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: projectId } = await params;
    const body = await req.json();

    const title = typeof body?.title === "string" ? body.title.trim() : "";
    if (!title) {
      return NextResponse.json({ error: "Task title is required." }, { status: 400 });
    }

    const durationDays = Math.max(1, Math.min(365, Math.round(Number(body?.durationDays) || 1)));
    const description = typeof body?.description === "string" ? body.description.trim() : "";
    const owner = typeof body?.owner === "string" && body.owner.trim() ? body.owner.trim() : "Engineering";
    const category = typeof body?.category === "string" && body.category.trim() ? body.category.trim() : "Development";
    const riskFactor = ["LOW", "MEDIUM", "HIGH"].includes(String(body?.riskFactor).toUpperCase())
      ? String(body.riskFactor).toUpperCase()
      : "MEDIUM";
    const status = ["PLANNED", "IN_PROGRESS", "COMPLETED"].includes(String(body?.status).toUpperCase())
      ? String(body.status).toUpperCase()
      : "PLANNED";

    const predecessorSet = new Set<string>();
    if (Array.isArray(body?.predecessorIds)) {
      for (const item of body.predecessorIds) {
        if (typeof item === "string") predecessorSet.add(item);
      }
    }
    const predecessorIds: string[] = Array.from(predecessorSet);

    const existingTasks = await prisma.task.findMany({
      where: { projectId },
      select: { id: true },
    });
    const validIds = new Set(existingTasks.map((t) => t.id));
    const filteredPreds = predecessorIds.filter((pid) => validIds.has(pid));

    await prisma.task.create({
      data: {
        projectId,
        title,
        description,
        durationDays,
        owner,
        category,
        riskFactor,
        status,
        predecessors: {
          create: filteredPreds.map((predecessorId) => ({ predecessorId })),
        },
      },
    });

    const project = await getProjectWithSchedule(projectId);
    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create task";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
