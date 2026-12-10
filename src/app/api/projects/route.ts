import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeProjectSchedule, type ScheduleTaskInput } from "@/lib/scheduler";
import { ensureDemoProjectsSeeded } from "@/lib/seed-data";

export async function GET() {
  try {
    await ensureDemoProjectsSeeded();

    const projects = await prisma.project.findMany({
      orderBy: { createdAt: "asc" },
      include: {
        tasks: {
          include: {
            predecessors: { select: { predecessorId: true } },
          },
        },
        _count: {
          select: { scenarios: true },
        },
      },
    });

    const summaries = projects.map((p) => {
      const inputs: ScheduleTaskInput[] = p.tasks.map((t) => ({
        id: t.id,
        title: t.title,
        description: t.description,
        durationDays: t.durationDays,
        owner: t.owner,
        category: t.category,
        riskFactor: t.riskFactor,
        status: t.status,
        predecessorIds: t.predecessors.map((pr) => pr.predecessorId),
      }));
      const schedule = computeProjectSchedule(inputs, {}, p.startDate);
      return {
        id: p.id,
        name: p.name,
        description: p.description,
        startDate: p.startDate.toISOString().slice(0, 10),
        taskCount: p.tasks.length,
        scenarioCount: p._count.scenarios,
        baselineDurationDays: schedule.baselineDurationDays,
        baselineEndDate: schedule.baselineEndDate,
        criticalCount: schedule.criticalPathIds.length,
        projectRiskScore: schedule.projectRiskScore,
        projectRiskLevel: schedule.projectRiskLevel,
      };
    });

    return NextResponse.json({ projects: summaries });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load projects";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const description = typeof body?.description === "string" ? body.description.trim() : "";
    const startDateRaw = typeof body?.startDate === "string" ? body.startDate : undefined;

    if (!name) {
      return NextResponse.json({ error: "Project name is required." }, { status: 400 });
    }

    const startDate = startDateRaw ? new Date(startDateRaw) : new Date();
    if (Number.isNaN(startDate.getTime())) {
      return NextResponse.json({ error: "Invalid startDate." }, { status: 400 });
    }

    const project = await prisma.project.create({
      data: {
        name,
        description,
        startDate,
        scenarios: {
          create: {
            name: "Baseline Schedule",
            notes: "Initial baseline snapshot",
            delaysJson: "{}",
            totalDays: 0,
            baselineDays: 0,
            criticalCount: 0,
            riskScore: 0,
            isBaseline: true,
          },
        },
      },
    });

    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create project";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
