import { prisma } from "./prisma";
import { computeProjectSchedule, type ScheduleTaskInput } from "./scheduler";

export interface DemoTaskSpec {
  key: string;
  title: string;
  description: string;
  durationDays: number;
  owner: string;
  category: string;
  riskFactor: "LOW" | "MEDIUM" | "HIGH";
  status: "PLANNED" | "IN_PROGRESS" | "COMPLETED";
  predecessors: string[];
}

export interface DemoScenarioSpec {
  name: string;
  notes: string;
  isBaseline: boolean;
  delaysByKey: Record<string, number>;
}

export interface DemoProjectSpec {
  name: string;
  description: string;
  startDateOffsetDays: number;
  tasks: DemoTaskSpec[];
  scenarios: DemoScenarioSpec[];
}

export const DEMO_PROJECTS: DemoProjectSpec[] = [
  {
    name: "TeamPulse v1.0 SaaS Launch",
    description:
      "End-to-end engineering, infrastructure, and GTM launch plan for our B2B project risk simulator platform.",
    startDateOffsetDays: 0,
    tasks: [
      {
        key: "spec",
        title: "Product Spec & Graph Architecture",
        description: "Define CPM engine requirements, DAG schema, and UX wireframes.",
        durationDays: 3,
        owner: "Product Lead",
        category: "Planning",
        riskFactor: "LOW",
        status: "COMPLETED",
        predecessors: [],
      },
      {
        key: "db",
        title: "PostgreSQL & Prisma Data Layer",
        description: "Implement relational schema for projects, tasks, dependencies, and scenarios.",
        durationDays: 4,
        owner: "Backend Eng",
        category: "Backend",
        riskFactor: "MEDIUM",
        status: "IN_PROGRESS",
        predecessors: ["spec"],
      },
      {
        key: "cpm",
        title: "Critical Path & Risk Engine",
        description: "Topological sort, forward/backward pass, float calculation, and risk scoring.",
        durationDays: 5,
        owner: "Systems Eng",
        category: "Core Engine",
        riskFactor: "HIGH",
        status: "IN_PROGRESS",
        predecessors: ["spec"],
      },
      {
        key: "design",
        title: "Design System & Interactive UI Kit",
        description: "Tailwind tokens, timeline bars, risk badges, and responsive layout.",
        durationDays: 4,
        owner: "UI/UX Designer",
        category: "Design",
        riskFactor: "LOW",
        status: "COMPLETED",
        predecessors: ["spec"],
      },
      {
        key: "api",
        title: "REST API & Validation Endpoints",
        description: "CRUD routes for tasks, cycle-safe dependency linking, and scenario snapshots.",
        durationDays: 4,
        owner: "Backend Eng",
        category: "Backend",
        riskFactor: "MEDIUM",
        status: "PLANNED",
        predecessors: ["db", "cpm"],
      },
      {
        key: "graph_ui",
        title: "DAG Network & Gantt Visualizer",
        description: "Interactive dependency graph with critical-path highlight and baseline comparison.",
        durationDays: 5,
        owner: "Frontend Eng",
        category: "Frontend",
        riskFactor: "HIGH",
        status: "PLANNED",
        predecessors: ["design", "api"],
      },
      {
        key: "sim_ui",
        title: "What-If Delay Simulator Console",
        description: "Real-time delay sliders, cascade impact readout, and scenario saving.",
        durationDays: 3,
        owner: "Frontend Eng",
        category: "Frontend",
        riskFactor: "MEDIUM",
        status: "PLANNED",
        predecessors: ["api"],
      },
      {
        key: "qa",
        title: "Integration Testing & Load Audit",
        description: "Verify cycle prevention, CPM math accuracy, and end-to-end persistence.",
        durationDays: 3,
        owner: "QA Lead",
        category: "Testing",
        riskFactor: "MEDIUM",
        status: "PLANNED",
        predecessors: ["graph_ui", "sim_ui"],
      },
      {
        key: "docs",
        title: "Pitch Deck & Launch Docs",
        description: "Prepare university demo script, architecture slides, and onboarding guide.",
        durationDays: 2,
        owner: "Founder",
        category: "GTM",
        riskFactor: "LOW",
        status: "PLANNED",
        predecessors: ["design"],
      },
      {
        key: "launch",
        title: "Production Release & Demo Day",
        description: "Final rehearsal, production build verification, and live university presentation.",
        durationDays: 2,
        owner: "Full Team",
        category: "Release",
        riskFactor: "MEDIUM",
        status: "PLANNED",
        predecessors: ["qa", "docs"],
      },
    ],
    scenarios: [
      {
        name: "Baseline Schedule",
        notes: "Initial nominal plan with zero task delays.",
        isBaseline: true,
        delaysByKey: {},
      },
      {
        name: "Core Engine Slip (+4d)",
        notes: "Simulates 4-day delay on Critical Path & Risk Engine due to edge-case DAG bugs.",
        isBaseline: false,
        delaysByKey: { cpm: 4 },
      },
      {
        name: "Design + Frontend Bottleneck",
        notes: "Design slips 3 days and Simulator Console slips 4 days concurrently.",
        isBaseline: false,
        delaysByKey: { design: 3, sim_ui: 4 },
      },
    ],
  },
  {
    name: "Campus Smart Transit App",
    description:
      "Real-time university shuttle tracker combining GPS telemetry, commuter mobile app, and route analytics.",
    startDateOffsetDays: 2,
    tasks: [
      {
        key: "survey",
        title: "Route Mapping & Stop Survey",
        description: "Measure shuttle loop timings and GPS dead zones across campus.",
        durationDays: 2,
        owner: "Ops Team",
        category: "Research",
        riskFactor: "LOW",
        status: "COMPLETED",
        predecessors: [],
      },
      {
        key: "gps",
        title: "IoT GPS Telemetry Module",
        description: "Configure bus GPS beacons and MQTT ingestion pipeline.",
        durationDays: 6,
        owner: "Hardware Lead",
        category: "IoT",
        riskFactor: "HIGH",
        status: "IN_PROGRESS",
        predecessors: ["survey"],
      },
      {
        key: "eta",
        title: "ETA Prediction Service",
        description: "Compute live arrival estimates from historical loop speeds.",
        durationDays: 4,
        owner: "Backend Eng",
        category: "Backend",
        riskFactor: "MEDIUM",
        status: "PLANNED",
        predecessors: ["survey"],
      },
      {
        key: "mobile",
        title: "Student Mobile Map UI",
        description: "Live bus markers, next-shuttle countdown, and stop alerts.",
        durationDays: 5,
        owner: "Mobile Eng",
        category: "Mobile",
        riskFactor: "MEDIUM",
        status: "PLANNED",
        predecessors: ["eta"],
      },
      {
        key: "pilot",
        title: "Live Shuttle Field Trial",
        description: "End-to-end 3-bus campus pilot test with student beta testers.",
        durationDays: 3,
        owner: "Full Team",
        category: "Testing",
        riskFactor: "HIGH",
        status: "PLANNED",
        predecessors: ["gps", "mobile"],
      },
      {
        key: "rollout",
        title: "Campus-Wide Rollout",
        description: "QR posters at bus stops and official university launch.",
        durationDays: 2,
        owner: "Ops Team",
        category: "Release",
        riskFactor: "LOW",
        status: "PLANNED",
        predecessors: ["pilot"],
      },
    ],
    scenarios: [
      {
        name: "Baseline Schedule",
        notes: "Original campus rollout timeline.",
        isBaseline: true,
        delaysByKey: {},
      },
      {
        name: "GPS Hardware Customs Delay (+5d)",
        notes: "GPS beacon shipment delayed by 5 days.",
        isBaseline: false,
        delaysByKey: { gps: 5 },
      },
    ],
  },
];

export async function createDemoProject(spec: DemoProjectSpec) {
  const startDate = new Date();
  startDate.setUTCHours(0, 0, 0, 0);
  startDate.setUTCDate(startDate.getUTCDate() + spec.startDateOffsetDays);

  const project = await prisma.project.create({
    data: {
      name: spec.name,
      description: spec.description,
      startDate,
    },
  });

  const keyToId = new Map<string, string>();
  for (const t of spec.tasks) {
    const created = await prisma.task.create({
      data: {
        projectId: project.id,
        title: t.title,
        description: t.description,
        durationDays: t.durationDays,
        owner: t.owner,
        category: t.category,
        riskFactor: t.riskFactor,
        status: t.status,
      },
    });
    keyToId.set(t.key, created.id);
  }

  for (const t of spec.tasks) {
    const taskId = keyToId.get(t.key)!;
    for (const predKey of t.predecessors) {
      const predecessorId = keyToId.get(predKey);
      if (predecessorId) {
        await prisma.taskDependency.create({
          data: { taskId, predecessorId },
        });
      }
    }
  }

  const scheduleInputs: ScheduleTaskInput[] = spec.tasks.map((t) => ({
    id: keyToId.get(t.key)!,
    title: t.title,
    description: t.description,
    durationDays: t.durationDays,
    owner: t.owner,
    category: t.category,
    riskFactor: t.riskFactor,
    status: t.status,
    predecessorIds: t.predecessors.map((pk) => keyToId.get(pk)!).filter(Boolean),
  }));

  for (const sc of spec.scenarios) {
    const delaysMap: Record<string, number> = {};
    for (const [key, val] of Object.entries(sc.delaysByKey)) {
      const tid = keyToId.get(key);
      if (tid && val > 0) delaysMap[tid] = val;
    }
    const result = computeProjectSchedule(scheduleInputs, delaysMap, startDate);
    await prisma.scenario.create({
      data: {
        projectId: project.id,
        name: sc.name,
        notes: sc.notes,
        delaysJson: JSON.stringify(delaysMap),
        totalDays: result.simulatedDurationDays,
        baselineDays: result.baselineDurationDays,
        criticalCount: result.criticalPathIds.length,
        riskScore: result.projectRiskScore,
        isBaseline: sc.isBaseline,
      },
    });
  }

  return project;
}

export async function ensureDemoProjectsSeeded() {
  const count = await prisma.project.count();
  if (count > 0) return false;
  for (const spec of DEMO_PROJECTS) {
    await createDemoProject(spec);
  }
  return true;
}
