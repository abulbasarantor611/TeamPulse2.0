"use client";

import React from "react";
import {
  AlertTriangle,
  Clock,
  Flame,
  Minus,
  Plus,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import type { ComputedTaskSchedule, ProjectScheduleResult } from "@/lib/scheduler";

interface GanttSimulatorViewProps {
  schedule: ProjectScheduleResult;
  delaysMap: Record<string, number>;
  onChangeDelay: (taskId: string, delayDays: number) => void;
  onResetDelays: () => void;
  onSelectTask?: (task: ComputedTaskSchedule) => void;
}

export function GanttSimulatorView({
  schedule,
  delaysMap,
  onChangeDelay,
  onResetDelays,
  onSelectTask,
}: GanttSimulatorViewProps) {
  const tasks = schedule.tasks;
  const maxDays = Math.max(schedule.simulatedDurationDays, schedule.baselineDurationDays, 10);
  const totalDelays = Object.values(delaysMap).reduce((a, b) => a + b, 0);

  // Build day tick marks every ~2 or 3 days depending on project length
  const step = maxDays > 28 ? 5 : maxDays > 16 ? 3 : 2;
  const ticks: number[] = [];
  for (let d = 0; d <= maxDays; d += step) {
    ticks.push(d);
  }
  if (ticks[ticks.length - 1] !== maxDays) ticks.push(maxDays);

  if (tasks.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <p className="text-sm font-medium text-slate-600">
          No tasks in this project yet. Add tasks in the &ldquo;Tasks &amp; Dependencies&rdquo; tab to simulate schedules.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Left: What-If Delay Controls */}
      <div className="xl:col-span-5 rounded-2xl border border-slate-200 bg-white shadow-xs flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <SlidersHorizontal className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                What-If Delay Simulator
              </h3>
              <p className="text-xs text-slate-500">
                Inject hypothetical delays to inspect cascade impact
              </p>
            </div>
          </div>
          {totalDelays > 0 && (
            <button
              onClick={onResetDelays}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>

        <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
          {tasks.map((task) => {
            const delay = delaysMap[task.id] ?? 0;
            return (
              <div
                key={task.id}
                className={`px-5 py-3.5 transition ${
                  delay > 0
                    ? "bg-amber-50/50"
                    : task.isCritical
                    ? "bg-rose-50/25"
                    : "hover:bg-slate-50/70"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-medium text-slate-900 truncate">
                        {task.title}
                      </span>
                      {task.isCritical && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                          <Flame className="h-2.5 w-2.5" />
                          CRITICAL
                        </span>
                      )}
                      {task.becameCritical && (
                        <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                          NEW CRITICAL
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono">
                        Base: {task.durationDays}d
                        {delay > 0 && (
                          <span className="text-amber-700 font-semibold">
                            {" "}
                            +{delay}d = {task.effectiveDuration}d
                          </span>
                        )}
                      </span>
                      <span>•</span>
                      <span>Float: {task.totalFloat}d</span>
                      {task.pushedByDays > 0 && (
                        <>
                          <span>•</span>
                          <span className="font-medium text-rose-600">
                            Slipped +{task.pushedByDays}d
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Stepper */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onChangeDelay(task.id, Math.max(0, delay - 1))}
                      disabled={delay === 0}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                      aria-label={`Decrease delay for ${task.title}`}
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span
                      className={`w-10 text-center font-mono text-xs font-semibold ${
                        delay > 0 ? "text-amber-700" : "text-slate-600"
                      }`}
                    >
                      +{delay}d
                    </span>
                    <button
                      type="button"
                      onClick={() => onChangeDelay(task.id, Math.min(20, delay + 1))}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                      aria-label={`Increase delay for ${task.title}`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Slider + Quick Presets */}
                <div className="mt-2.5 flex items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={15}
                    value={delay}
                    onChange={(e) => onChangeDelay(task.id, Number(e.target.value))}
                    className="h-1.5 w-full cursor-pointer accent-amber-600"
                  />
                  <div className="flex items-center gap-1 shrink-0">
                    {[3, 5].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() =>
                          onChangeDelay(task.id, delay === preset ? 0 : preset)
                        }
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold transition cursor-pointer ${
                          delay === preset
                            ? "bg-amber-600 text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        +{preset}d
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right: Dual-Bar Gantt Timeline */}
      <div className="xl:col-span-7 rounded-2xl border border-slate-200 bg-white shadow-xs flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Critical Path &amp; Schedule Timeline
              </h3>
              <p className="text-xs text-slate-500">
                Baseline vs simulated schedule ({schedule.projectStartDate} →{" "}
                {schedule.simulatedEndDate})
              </p>
            </div>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />
              Critical Path
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-indigo-500" />
              Float Available
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />
              Simulated Delay
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-4 rounded-sm bg-slate-300" />
              Baseline
            </span>
          </div>
        </div>

        <div className="p-5 overflow-x-auto">
          <div className="min-w-[620px]">
            {/* Day Axis Header */}
            <div className="mb-3 grid grid-cols-12 items-end gap-3 border-b border-slate-200 pb-2 text-[11px] font-mono text-slate-500">
              <div className="col-span-4 font-sans font-semibold text-slate-700">
                Task
              </div>
              <div className="col-span-8 relative h-5">
                {ticks.map((d) => {
                  const pct = (d / maxDays) * 100;
                  return (
                    <span
                      key={d}
                      style={{ left: `${pct}%` }}
                      className="absolute -translate-x-1/2"
                    >
                      D{d}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Rows */}
            <div className="space-y-3">
              {tasks.map((task) => {
                const baseLeft = (task.baselineES / maxDays) * 100;
                const baseWidth = (task.durationDays / maxDays) * 100;

                const simLeft = (task.earlyStart / maxDays) * 100;
                const simOrigWidth = (task.durationDays / maxDays) * 100;
                const simDelayWidth = (task.delayDays / maxDays) * 100;

                const isSlipped = task.pushedByDays > 0;

                return (
                  <div
                    key={task.id}
                    onClick={() => onSelectTask?.(task)}
                    className="grid grid-cols-12 items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-slate-50 transition cursor-pointer"
                  >
                    <div className="col-span-4 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`h-2 w-2 rounded-full shrink-0 ${
                            task.isCritical
                              ? "bg-rose-500"
                              : isSlipped
                              ? "bg-amber-500"
                              : "bg-indigo-500"
                          }`}
                        />
                        <span className="truncate text-xs font-medium text-slate-800">
                          {task.title}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 pl-3.5 text-[11px] text-slate-500 font-mono">
                        <span>
                          D{task.earlyStart}–D{task.earlyFinish}
                        </span>
                        {task.totalFloat > 0 ? (
                          <span className="text-emerald-700">
                            +{task.totalFloat}d float
                          </span>
                        ) : (
                          <span className="text-rose-600 font-semibold">0d float</span>
                        )}
                      </div>
                    </div>

                    <div className="col-span-8 relative h-9 flex flex-col justify-center">
                      {/* Gridlines */}
                      {ticks.map((d) => (
                        <div
                          key={d}
                          style={{ left: `${(d / maxDays) * 100}%` }}
                          className="absolute inset-y-0 w-px bg-slate-100"
                        />
                      ))}

                      {/* Baseline ghost bar when shifted */}
                      {(task.startSlippedByDays > 0 || task.delayDays > 0) && (
                        <div
                          style={{
                            left: `${baseLeft}%`,
                            width: `${Math.max(baseWidth, 1.5)}%`,
                          }}
                          title={`Baseline: Day ${task.baselineES} to Day ${task.baselineEF}`}
                          className="absolute top-0.5 h-2 rounded-full bg-slate-300/80"
                        />
                      )}

                      {/* Simulated main bar */}
                      <div
                        style={{
                          left: `${simLeft}%`,
                          width: `${Math.max(simOrigWidth + simDelayWidth, 2)}%`,
                        }}
                        title={`${task.title}: Day ${task.earlyStart}–${task.earlyFinish} (Float: ${task.totalFloat}d)`}
                        className="relative flex h-5 items-center overflow-hidden rounded-md shadow-xs"
                      >
                        <div
                          style={{
                            width:
                              simOrigWidth + simDelayWidth > 0
                                ? `${(simOrigWidth / (simOrigWidth + simDelayWidth)) * 100}%`
                                : "100%",
                          }}
                          className={`h-full flex items-center px-1.5 text-[10px] font-semibold text-white whitespace-nowrap ${
                            task.isCritical ? "bg-rose-500" : "bg-indigo-600"
                          }`}
                        >
                          {task.durationDays}d
                        </div>
                        {task.delayDays > 0 && (
                          <div
                            style={{
                              width: `${
                                (simDelayWidth / (simOrigWidth + simDelayWidth)) * 100
                              }%`,
                            }}
                            className="h-full bg-amber-500 flex items-center justify-center px-1 text-[10px] font-bold text-white whitespace-nowrap"
                          >
                            +{task.delayDays}d
                          </div>
                        )}
                      </div>

                      {/* Slip badge on right of bar */}
                      {isSlipped && (
                        <span
                          style={{
                            left: `${Math.min(92, simLeft + simOrigWidth + simDelayWidth + 1)}%`,
                          }}
                          className="absolute text-[10px] font-semibold text-rose-600 whitespace-nowrap"
                        >
                          +{task.pushedByDays}d slip
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Critical Path Summary Footer */}
        <div className="mt-auto border-t border-slate-100 bg-slate-50/80 px-5 py-3.5 rounded-b-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-rose-700">
              <AlertTriangle className="h-3.5 w-3.5" />
              Active Critical Path:
            </span>
            {schedule.criticalPathTitles.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {schedule.criticalPathTitles.map((title, idx) => (
                  <React.Fragment key={`${title}-${idx}`}>
                    <span className="rounded-md bg-white border border-rose-200 px-2 py-0.5 font-medium text-slate-800">
                      {title}
                    </span>
                    {idx < schedule.criticalPathTitles.length - 1 && (
                      <span className="text-rose-400 font-bold">→</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            ) : (
              <span className="text-slate-500">None</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
