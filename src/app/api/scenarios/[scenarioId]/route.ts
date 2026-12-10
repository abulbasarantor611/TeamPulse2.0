import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getProjectWithSchedule } from "@/lib/project-service";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ scenarioId: string }> }
) {
  try {
    const { scenarioId } = await params;
    const existing = await prisma.scenario.findUnique({ where: { id: scenarioId } });
    if (!existing) {
      return NextResponse.json({ error: "Scenario not found" }, { status: 404 });
    }
    if (existing.isBaseline) {
      return NextResponse.json({ error: "Cannot delete baseline scenario." }, { status: 400 });
    }
    await prisma.scenario.delete({ where: { id: scenarioId } });
    const project = await getProjectWithSchedule(existing.projectId);
    return NextResponse.json({ project });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete scenario";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
