"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, Flame, SlidersHorizontal } from "lucide-react";
import { computeProjectSchedule, type ScheduleTaskInput } from "@/lib/scheduler";

const MINI_TASKS: ScheduleTaskInput[] = [
  {
    id: "arch",
    title: "Architecture Spec",
    durationDays: 3,
    owner: "Lead",
    category: "Planning",
    riskFactor: "LOW",
    status: "COMPLETED",
    predecessorIds: [],
  },
  {
    id: "api",
    title: "Backend API",
    durationDays: 5,
    owner: "Backend",
    category: "Engineering",
    riskFactor: "HIGH",
    status: "IN_PROGRESS",
    predecessorIds: ["arch"],
  },
  {
    id: "ui",
    title: "UI Prototype",
    durationDays: 3,
    owner: "Design",
    category: "Design",
    riskFactor: "LOW",
    status: "PLANNED",
    predecessorIds: ["arch"],
  },
  {
    id: "qa",
    title: "Integration & QA",
    durationDays: 3,
    owner: "QA",
    category: "Testing",
    riskFactor: "MEDIUM",
    status: "PLANNED",
    predecessorIds: ["api", "ui"],
  },
];

export function LandingPreview() {
  const [uiDelay, setUiDelay] = useState(0);

  const schedule = useMemo(
    () =>
      computeProjectSchedule(
        MINI_TASKS,
        uiDelay > 0 ? { ui: uiDelay } : {},
        "2026-12-01"
      ),
    [uiDelay]
  );

  const maxDays = Math.max(schedule.simulatedDurationDays, 12);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-lg shadow-slate-200/60">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Interactive Pitch Preview
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {[0, 2, 4].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setUiDelay(d)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                uiDelay === d
                  ? d === 0
                    ? "bg-slate-900 text-white"
                    : "bg-amber-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {d === 0 ? "Baseline (0d)" : `Delay UI +${d}d`}
            </button>
          ))}
        </div>
      </div>

      {/* Mini KPI row */}
      <div className="mt-4 grid grid-cols-3 gap-2.5">
        <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-100">
          <div className="text-[11px] text-slate-500">Duration</div>
          <div className="font-mono text-base font-bold text-slate-900">
            {schedule.simulatedDurationDays}d{" "}
            {schedule.delayDeltaDays > 0 && (
              <span className="text-xs text-rose-600">
                (+{schedule.delayDeltaDays}d)
              </span>
            )}
          </div>
        </div>
        <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-100">
          <div className="text-[11px] text-slate-500">Critical Tasks</div>
          <div className="font-mono text-base font-bold text-rose-600">
            {schedule.criticalPathIds.length} / {schedule.tasks.length}
          </div>
        </div>
        <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-100">
          <div className="text-[11px] text-slate-500">Risk Index</div>
          <div className="font-mono text-base font-bold text-slate-900">
            {schedule.projectRiskScore}/100
          </div>
        </div>
      </div>

      {/* Mini Gantt Bars */}
      <div className="mt-4 space-y-2.5">
        {schedule.tasks.map((task) => {
          const left = (task.earlyStart / maxDays) * 100;
          const origW = (task.durationDays / maxDays) * 100;
          const delayW = (task.delayDays / maxDays) * 100;

          return (
            <div key={task.id} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 font-medium text-slate-800">
                  <span>{task.title}</span>
                  {task.isCritical && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                      <Flame className="h-2.5 w-2.5" />
                      CRIT
                    </span>
                  )}
                </div>
                <span className="font-mono text-[11px] text-slate-500">
                  D{task.earlyStart}–D{task.earlyFinish} (Float {task.totalFloat}d)
                </span>
              </div>
              <div className="relative h-4 w-full rounded bg-slate-100 overflow-hidden">
                <div
                  style={{ left: `${left}%`, width: `${origW + delayW}%` }}
                  className="absolute inset-y-0 flex rounded overflow-hidden transition-all duration-300"
                >
                  <div
                    style={{
                      width: `${(origW / (origW + delayW)) * 100}%`,
                    }}
                    className={task.isCritical ? "bg-rose-500" : "bg-indigo-600"}
                  />
                  {task.delayDays > 0 && (
                    <div
                      style={{
                        width: `${(delayW / (origW + delayW)) * 100}%`,
                      }}
                      className="bg-amber-500"
                    />
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600 border border-slate-100">
        <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
        <span>
          {uiDelay === 0 &&
            "UI Prototype has 2 days of float — small delays won't slip launch."}
          {uiDelay === 2 &&
            "Notice! +2d delay consumes all float — UI Prototype just joined the Critical Path!"}
          {uiDelay === 4 &&
            "Cascade alert: +4d UI delay shifts Critical Path and pushes QA + Launch by +2 days!"}
        </span>
      </div>
    </div>
  );
}
