import test from "node:test";
import assert from "node:assert/strict";
import {
  computeProjectSchedule,
  validateDag,
  wouldCreateCycle,
  type ScheduleTaskInput,
} from "./scheduler";

const sampleTasks: ScheduleTaskInput[] = [
  {
    id: "A",
    title: "Requirements & Architecture",
    durationDays: 3,
    owner: "Product",
    category: "Planning",
    riskFactor: "LOW",
    status: "COMPLETED",
    predecessorIds: [],
  },
  {
    id: "B",
    title: "Backend API & Database",
    durationDays: 6,
    owner: "Backend",
    category: "Engineering",
    riskFactor: "HIGH",
    status: "IN_PROGRESS",
    predecessorIds: ["A"],
  },
  {
    id: "C",
    title: "UI Design & Prototypes",
    durationDays: 4,
    owner: "Design",
    category: "Design",
    riskFactor: "LOW",
    status: "PLANNED",
    predecessorIds: ["A"],
  },
  {
    id: "D",
    title: "Frontend Integration",
    durationDays: 4,
    owner: "Frontend",
    category: "Engineering",
    riskFactor: "MEDIUM",
    status: "PLANNED",
    predecessorIds: ["B", "C"],
  },
  {
    id: "E",
    title: "QA & Launch Readiness",
    durationDays: 2,
    owner: "QA",
    category: "Testing",
    riskFactor: "MEDIUM",
    status: "PLANNED",
    predecessorIds: ["D"],
  },
];

test("validates a valid DAG and returns topological order", () => {
  const result = validateDag(sampleTasks);
  assert.equal(result.valid, true);
  assert.ok(result.order.indexOf("A") < result.order.indexOf("B"));
  assert.ok(result.order.indexOf("B") < result.order.indexOf("D"));
  assert.ok(result.order.indexOf("D") < result.order.indexOf("E"));
});

test("detects circular dependencies before saving", () => {
  const check = wouldCreateCycle(sampleTasks, "A", "E");
  assert.equal(check.createsCycle, true);
  assert.ok((check.cycleIds?.length ?? 0) > 1);

  const selfCheck = wouldCreateCycle(sampleTasks, "B", "B");
  assert.equal(selfCheck.createsCycle, true);
});

test("computes accurate baseline critical path and float", () => {
  const schedule = computeProjectSchedule(sampleTasks, {}, "2026-01-01");
  assert.equal(schedule.valid, true);
  assert.equal(schedule.baselineDurationDays, 15);
  assert.equal(schedule.simulatedDurationDays, 15);
  assert.deepEqual(schedule.criticalPathIds, ["A", "B", "D", "E"]);

  const taskC = schedule.tasks.find((t) => t.id === "C")!;
  assert.equal(taskC.totalFloat, 2);
  assert.equal(taskC.isCritical, false);
});

test("simulates delay propagation and critical path shifts", () => {
  const schedule = computeProjectSchedule(sampleTasks, { C: 4 }, "2026-01-01");
  assert.equal(schedule.baselineDurationDays, 15);
  assert.equal(schedule.simulatedDurationDays, 17);
  assert.equal(schedule.delayDeltaDays, 2);

  const taskC = schedule.tasks.find((t) => t.id === "C")!;
  const taskB = schedule.tasks.find((t) => t.id === "B")!;
  const taskD = schedule.tasks.find((t) => t.id === "D")!;
  const taskE = schedule.tasks.find((t) => t.id === "E")!;

  assert.equal(taskC.isCritical, true);
  assert.equal(taskC.becameCritical, true);
  assert.equal(taskB.isCritical, false);
  assert.equal(taskB.totalFloat, 2);
  assert.equal(taskD.pushedByDays, 2);
  assert.equal(taskE.pushedByDays, 2);
  assert.deepEqual(schedule.impactedTaskIds, ["C", "D", "E"]);
});

test("computes downstream fan-out and bottlenecks", () => {
  const schedule = computeProjectSchedule(sampleTasks, {}, "2026-01-01");
  const taskA = schedule.tasks.find((t) => t.id === "A")!;
  const taskB = schedule.tasks.find((t) => t.id === "B")!;
  assert.equal(taskA.downstreamCount, 4);
  assert.equal(taskB.downstreamCount, 2);
  assert.ok(schedule.bottlenecks.length > 0);
  assert.equal(schedule.bottlenecks[0].taskId, "B");
});
