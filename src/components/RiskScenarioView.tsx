"use client";

import React from "react";
import {
  Activity,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Layers,
  Play,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import type { ProjectScheduleResult, RiskLevel } from "@/lib/scheduler";
import type { ScenarioDto } from "@/types/teampulse";

interface RiskScenarioViewProps {
  schedule: ProjectScheduleResult;
  scenarios: ScenarioDto[];
  activeDelaysMap: Record<string, number>;
  onLoadScenario: (delaysMap: Record<string, number>) => void;
  onDeleteScenario: (scenarioId: string) => void;
  onOpenSaveScenario: () => void;
}

function riskBadgeClass(level: RiskLevel): string {
  switch (level) {
    case "CRITICAL":
      return "bg-rose-100 text-rose-800 border-rose-200";
    case "HIGH":
      return "bg-amber-100 text-amber-800 border-amber-200";
    case "MEDIUM":
      return "bg-indigo-100 text-indigo-800 border-indigo-200";
    default:
      return "bg-emerald-100 text-emerald-800 border-emerald-200";
  }
}

export function RiskScenarioView({
  schedule,
  scenarios,
  activeDelaysMap,
  onLoadScenario,
  onDeleteScenario,
  onOpenSaveScenario,
}: RiskScenarioViewProps) {
  const maxScenarioDays = Math.max(
    ...scenarios.map((s) => s.totalDays),
    schedule.simulatedDurationDays,
    1
  );

  const sortedByRisk = [...schedule.tasks].sort(
    (a, b) => b.riskScore - a.riskScore || b.downstreamCount - a.downstreamCount
  );

  const taskTitleById = new Map(schedule.tasks.map((t) => [t.id, t.title]));

  return (
    <div className="space-y-6">
      {/* Top Row: Bottlenecks + Risk Table */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Bottleneck Radar */}
        <div className="xl:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
                <ShieldAlert className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Top Bottleneck &amp; Risk Drivers
                </h3>
                <p className="text-xs text-slate-500">
                  Ranked by float sensitivity, downstream fan-out &amp; uncertainty
                </p>
              </div>
            </div>
          </div>

          {schedule.bottlenecks.length === 0 ? (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              All tasks completed or no active schedule bottlenecks detected.
            </div>
          ) : (
            <div className="space-y-3">
              {schedule.bottlenecks.map((b, idx) => (
                <div
                  key={b.taskId}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-[11px] font-bold text-white">
                        {idx + 1}
                      </span>
                      <span className="text-sm font-semibold text-slate-900">
                        {b.title}
                      </span>
                    </div>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${riskBadgeClass(
                        b.riskLevel
                      )}`}
                    >
                      {b.riskScore}/100 {b.riskLevel}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600 pl-7">{b.reason}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Full Risk Breakdown */}
        <div className="xl:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Activity className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Task-Level Schedule Risk Matrix
              </h3>
              <p className="text-xs text-slate-500">
                Float buffer, downstream blast radius, and computed risk index
              </p>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Task</th>
                  <th className="py-2.5 px-2 font-semibold">Float</th>
                  <th className="py-2.5 px-2 font-semibold">Downstream</th>
                  <th className="py-2.5 px-2 font-semibold">Uncertainty</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Risk Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedByRisk.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-3 font-medium text-slate-900">
                      {t.title}
                    </td>
                    <td className="py-2.5 px-2 font-mono">
                      <span
                        className={
                          t.totalFloat === 0
                            ? "text-rose-600 font-semibold"
                            : "text-slate-600"
                        }
                      >
                        {t.totalFloat}d
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-slate-600">
                      {t.downstreamCount} task(s)
                    </td>
                    <td className="py-2.5 px-2">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                        {t.riskFactor}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <div className="w-16 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            style={{ width: `${t.riskScore}%` }}
                            className={`h-full rounded-full ${
                              t.riskScore >= 75
                                ? "bg-rose-500"
                                : t.riskScore >= 50
                                ? "bg-amber-500"
                                : t.riskScore >= 25
                                ? "bg-indigo-500"
                                : "bg-emerald-500"
                            }`}
                          />
                        </div>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${riskBadgeClass(
                            t.riskLevel
                          )}`}
                        >
                          {t.riskScore}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Bottom Row: Scenario Comparison */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <BarChart3 className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Saved Scenarios &amp; What-If Comparison
              </h3>
              <p className="text-xs text-slate-500">
                Compare baseline vs delay scenarios persisted in PostgreSQL, or load one into the simulator
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenSaveScenario}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition cursor-pointer"
          >
            <Layers className="h-3.5 w-3.5" />
            Save Current Simulation
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {scenarios.map((sc) => {
            const delta = sc.totalDays - sc.baselineDays;
            const delayEntries = Object.entries(sc.delaysMap);
            const isLoaded =
              JSON.stringify(sc.delaysMap) === JSON.stringify(activeDelaysMap);

            return (
              <div
                key={sc.id}
                className={`rounded-xl border p-4 flex flex-col justify-between transition ${
                  isLoaded
                    ? "border-indigo-400 bg-indigo-50/40 ring-1 ring-indigo-300"
                    : "border-slate-200 bg-slate-50/50 hover:border-slate-300"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-slate-900">
                          {sc.name}
                        </h4>
                        {sc.isBaseline && (
                          <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                            BASELINE
                          </span>
                        )}
                      </div>
                      {sc.notes && (
                        <p className="mt-1 text-xs text-slate-600">{sc.notes}</p>
                      )}
                    </div>
                    {!sc.isBaseline && (
                      <button
                        type="button"
                        onClick={() => onDeleteScenario(sc.id)}
                        className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                        title="Delete scenario"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Bar Comparison */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-mono font-semibold text-slate-800">
                        {sc.totalDays} days
                      </span>
                      <span
                        className={`font-mono font-semibold ${
                          delta > 0 ? "text-rose-600" : "text-emerald-700"
                        }`}
                      >
                        {delta > 0 ? `+${delta}d vs baseline` : "On baseline"}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        style={{
                          width: `${Math.min(100, (sc.totalDays / maxScenarioDays) * 100)}%`,
                        }}
                        className={`h-full rounded-full ${
                          delta > 0 ? "bg-amber-500" : "bg-indigo-600"
                        }`}
                      />
                    </div>
                  </div>

                  {/* Injected Delays */}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {delayEntries.length === 0 ? (
                      <span className="text-[11px] text-slate-500">
                        No simulated delays
                      </span>
                    ) : (
                      delayEntries.map(([tid, d]) => (
                        <span
                          key={tid}
                          className="rounded-md bg-amber-100 border border-amber-200 px-2 py-0.5 text-[11px] font-medium text-amber-900"
                        >
                          {taskTitleById.get(tid) ?? "Task"}: +{d}d
                        </span>
                      ))
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/80 flex items-center justify-between text-xs">
                  <div className="text-slate-600">
                    Critical: <strong>{sc.criticalCount}</strong> • Risk:{" "}
                    <strong>{sc.riskScore}/100</strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => onLoadScenario(sc.delaysMap)}
                    className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1 font-semibold text-indigo-700 hover:bg-indigo-50 transition cursor-pointer"
                  >
                    <Play className="h-3 w-3" />
                    Load
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
