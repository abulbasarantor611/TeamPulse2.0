import { NextResponse } from "next/server";
import { createDemoProject, DEMO_PROJECTS } from "@/lib/seed-data";

export async function POST() {
  try {
    const created = await createDemoProject(DEMO_PROJECTS[0]);
    return NextResponse.json({ projectId: created.id }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create demo project";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
