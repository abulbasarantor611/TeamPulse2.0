"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  Edit3,
  Flame,
  GitBranch,
  Minus,
  Plus,
} from "lucide-react";
import type { ComputedTaskSchedule, ProjectScheduleResult } from "@/lib/scheduler";

interface DagGraphViewProps {
  schedule: ProjectScheduleResult;
  delaysMap: Record<string, number>;
  onChangeDelay: (taskId: string, delayDays: number) => void;
  onEditTask: (taskId: string) => void;
}

const NODE_WIDTH = 228;
const NODE_HEIGHT = 104;
const COL_GAP = 86;
const ROW_GAP = 26;
const PADDING = 32;

export function DagGraphView({
  schedule,
  delaysMap,
  onChangeDelay,
  onEditTask,
}: DagGraphViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(
    schedule.tasks[0]?.id ?? null
  );

  const layout = useMemo(() => {
    const tasks = schedule.tasks;
    const byLayer = new Map<number, ComputedTaskSchedule[]>();
    let maxLayer = 0;

    for (const t of tasks) {
      maxLayer = Math.max(maxLayer, t.layer);
      const list = byLayer.get(t.layer) ?? [];
      list.push(t);
      byLayer.set(t.layer, list);
    }

    let maxRowsInCol = 1;
    for (const list of byLayer.values()) {
      maxRowsInCol = Math.max(maxRowsInCol, list.length);
    }

    const totalHeight =
      PADDING * 2 + maxRowsInCol * NODE_HEIGHT + Math.max(0, maxRowsInCol - 1) * ROW_GAP;
    const totalWidth =
      PADDING * 2 + (maxLayer + 1) * NODE_WIDTH + maxLayer * COL_GAP;

    const positions = new Map<string, { x: number; y: number }>();

    for (let layer = 0; layer <= maxLayer; layer++) {
      const colTasks = byLayer.get(layer) ?? [];
      const colContentHeight =
        colTasks.length * NODE_HEIGHT + Math.max(0, colTasks.length - 1) * ROW_GAP;
      const startY = Math.max(PADDING, (totalHeight - colContentHeight) / 2);
      const x = PADDING + layer * (NODE_WIDTH + COL_GAP);

      colTasks.forEach((task, idx) => {
        const y = startY + idx * (NODE_HEIGHT + ROW_GAP);
        positions.set(task.id, { x, y });
      });
    }

    const taskById = new Map(tasks.map((t) => [t.id, t]));
    const edges: {
      id: string;
      fromId: string;
      toId: string;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      isCriticalEdge: boolean;
      isSlippedEdge: boolean;
    }[] = [];

    for (const task of tasks) {
      const toPos = positions.get(task.id);
      if (!toPos) continue;
      for (const predId of task.predecessorIds) {
        const fromPos = positions.get(predId);
        const predTask = taskById.get(predId);
        if (!fromPos || !predTask) continue;

        const isCriticalEdge =
          predTask.isCritical &&
          task.isCritical &&
          predTask.earlyFinish === task.earlyStart;
        const isSlippedEdge =
          (predTask.pushedByDays > 0 || predTask.delayDays > 0) &&
          task.pushedByDays > 0;

        edges.push({
          id: `${predId}->${task.id}`,
          fromId: predId,
          toId: task.id,
          x1: fromPos.x + NODE_WIDTH,
          y1: fromPos.y + NODE_HEIGHT / 2,
          x2: toPos.x,
          y2: toPos.y + NODE_HEIGHT / 2,
          isCriticalEdge,
          isSlippedEdge,
        });
      }
    }

    return { positions, edges, totalWidth, totalHeight, taskById };
  }, [schedule]);

  const selectedTask =
    schedule.tasks.find((t) => t.id === selectedId) ?? schedule.tasks[0] ?? null;

  if (schedule.tasks.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <p className="text-sm font-medium text-slate-600">
          Add tasks and dependencies to visualize the project DAG.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Graph Canvas */}
      <div className="xl:col-span-8 rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <GitBranch className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Task Dependency Network (DAG)
              </h3>
              <p className="text-xs text-slate-500">
                Click any node to inspect CPM metrics or inject delays
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
              Critical Path
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              Slipped / Delayed
            </span>
          </div>
        </div>

        <div className="relative overflow-auto bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:18px_18px] min-h-[460px]">
          <div
            style={{
              width: Math.max(layout.totalWidth, 720),
              height: Math.max(layout.totalHeight, 440),
            }}
            className="relative"
          >
            {/* SVG Edges */}
            <svg
              width={Math.max(layout.totalWidth, 720)}
              height={Math.max(layout.totalHeight, 440)}
              className="absolute inset-0 pointer-events-none"
            >
              <defs>
                <marker
                  id="arrow-slate"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8" />
                </marker>
                <marker
                  id="arrow-rose"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#e11d48" />
                </marker>
                <marker
                  id="arrow-amber"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#d97706" />
                </marker>
              </defs>

              {layout.edges.map((edge) => {
                const dx = Math.max(40, (edge.x2 - edge.x1) * 0.55);
                const d = `M ${edge.x1} ${edge.y1} C ${edge.x1 + dx} ${edge.y1}, ${
                  edge.x2 - dx
                } ${edge.y2}, ${edge.x2 - 4} ${edge.y2}`;

                const stroke = edge.isCriticalEdge
                  ? "#e11d48"
                  : edge.isSlippedEdge
                  ? "#d97706"
                  : "#94a3b8";
                const marker = edge.isCriticalEdge
                  ? "url(#arrow-rose)"
                  : edge.isSlippedEdge
                  ? "url(#arrow-amber)"
                  : "url(#arrow-slate)";

                return (
                  <path
                    key={edge.id}
                    d={d}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={edge.isCriticalEdge ? 2.5 : 1.75}
                    strokeDasharray={edge.isSlippedEdge && !edge.isCriticalEdge ? "5 3" : undefined}
                    markerEnd={marker}
                  />
                );
              })}
            </svg>

            {/* Task Nodes */}
            {schedule.tasks.map((task) => {
              const pos = layout.positions.get(task.id);
              if (!pos) return null;
              const isSelected = selectedTask?.id === task.id;
              const hasDelay = task.delayDays > 0;

              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => setSelectedId(task.id)}
                  style={{
                    left: pos.x,
                    top: pos.y,
                    width: NODE_WIDTH,
                    height: NODE_HEIGHT,
                  }}
                  className={`absolute rounded-xl border p-3 text-left transition shadow-xs cursor-pointer flex flex-col justify-between ${
                    isSelected ? "ring-2 ring-indigo-500 ring-offset-2" : ""
                  } ${
                    task.isCritical
                      ? "border-rose-300 bg-rose-50/90"
                      : hasDelay || task.pushedByDays > 0
                      ? "border-amber-300 bg-amber-50/90"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900 line-clamp-2 leading-snug">
                      {task.title}
                    </span>
                    {task.isCritical && (
                      <Flame className="h-3.5 w-3.5 text-rose-600 shrink-0" />
                    )}
                  </div>

                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-slate-700">
                      {task.durationDays}d
                      {hasDelay && (
                        <span className="text-amber-700 font-bold">
                          +{task.delayDays}d
                        </span>
                      )}
                    </span>
                    <span className="text-slate-500">
                      D{task.earlyStart}→D{task.earlyFinish}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                        task.totalFloat === 0
                          ? "bg-rose-100 text-rose-700"
                          : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      F:{task.totalFloat}d
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right: Node Inspector */}
      <div className="xl:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col">
        {selectedTask ? (
          <>
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  {selectedTask.category} • {selectedTask.owner}
                </span>
                <h4 className="mt-2 text-base font-bold text-slate-900">
                  {selectedTask.title}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => onEditTask(selectedTask.id)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit
              </button>
            </div>

            {selectedTask.description && (
              <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                {selectedTask.description}
              </p>
            )}

            {/* CPM Metrics Grid */}
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                <div className="text-[11px] text-slate-500">Early Window</div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
                  Day {selectedTask.earlyStart} – {selectedTask.earlyFinish}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                <div className="text-[11px] text-slate-500">Late Window</div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
                  Day {selectedTask.lateStart} – {selectedTask.lateFinish}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                <div className="text-[11px] text-slate-500">Total Float (Slack)</div>
                <div
                  className={`mt-0.5 font-mono text-sm font-semibold ${
                    selectedTask.totalFloat === 0 ? "text-rose-600" : "text-emerald-700"
                  }`}
                >
                  {selectedTask.totalFloat} days
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                <div className="text-[11px] text-slate-500">Risk Score</div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
                  {selectedTask.riskScore}/100 ({selectedTask.riskLevel})
                </div>
              </div>
            </div>

            {/* Quick Delay Injector */}
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-amber-900">
                  Simulate Delay on This Task
                </span>
                <span className="font-mono text-xs font-bold text-amber-800">
                  +{delaysMap[selectedTask.id] ?? 0}d
                </span>
              </div>
              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onChangeDelay(
                      selectedTask.id,
                      Math.max(0, (delaysMap[selectedTask.id] ?? 0) - 1)
                    )
                  }
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-amber-300 bg-white text-amber-900 hover:bg-amber-100 cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeDelay(
                      selectedTask.id,
                      (delaysMap[selectedTask.id] ?? 0) + 1
                    )
                  }
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-amber-300 bg-white text-amber-900 hover:bg-amber-100 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                {[3, 5].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onChangeDelay(selectedTask.id, d)}
                    className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100 cursor-pointer"
                  >
                    +{d}d
                  </button>
                ))}
                {(delaysMap[selectedTask.id] ?? 0) > 0 && (
                  <button
                    type="button"
                    onClick={() => onChangeDelay(selectedTask.id, 0)}
                    className="ml-auto text-xs font-medium text-amber-800 underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Dependencies Summary */}
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <div className="font-semibold text-slate-700 mb-1">
                  Depends On ({selectedTask.predecessorIds.length})
                </div>
                {selectedTask.predecessorIds.length === 0 ? (
                  <p className="text-slate-400">No predecessors (starts Day 0)</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedTask.predecessorIds.map((pid) => (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => setSelectedId(pid)}
                        className="rounded-md bg-slate-100 px-2 py-1 text-slate-700 hover:bg-slate-200 cursor-pointer"
                      >
                        {layout.taskById.get(pid)?.title ?? pid}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div className="font-semibold text-slate-700 mb-1">
                  Blocks Downstream ({selectedTask.downstreamCount} total)
                </div>
                {selectedTask.successorIds.length === 0 ? (
                  <p className="text-slate-400">Terminal task (no successors)</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedTask.successorIds.map((sid) => (
                      <button
                        key={sid}
                        type="button"
                        onClick={() => setSelectedId(sid)}
                        className="rounded-md bg-indigo-50 px-2 py-1 text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                      >
                        {layout.taskById.get(sid)?.title ?? sid}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {selectedTask.pushedByDays > 0 && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                <span>
                  Currently pushed back by <strong>+{selectedTask.pushedByDays} days</strong> from baseline.
                </span>
              </div>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}
