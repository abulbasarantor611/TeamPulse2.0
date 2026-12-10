"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Calendar,
  CheckCircle2,
  Database,
  Flame,
  FolderPlus,
  GitBranch,
  Layers,
  ListChecks,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { computeProjectSchedule } from "@/lib/scheduler";
import type { ProjectDetail, ProjectSummary } from "@/types/teampulse";
import { GanttSimulatorView } from "./GanttSimulatorView";
import { DagGraphView } from "./DagGraphView";
import { TaskEditorModal, TaskManagerView } from "./TaskManagerView";
import { RiskScenarioView } from "./RiskScenarioView";

type TabId = "simulator" | "graph" | "tasks" | "risk";

export function TeamPulseWorkspace() {
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<TabId>("simulator");
  const [delaysMap, setDelaysMap] = useState<Record<string, number>>({});
  const [taskModal, setTaskModal] = useState<{
    mode: "create" | "edit";
    taskId: string | null;
  } | null>(null);

  // Modals
  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const [newProjName, setNewProjName] = useState("");
  const [newProjDesc, setNewProjDesc] = useState("");
  const [newProjStart, setNewProjStart] = useState("");
  const [creatingProj, setCreatingProj] = useState(false);

  const [saveScenarioOpen, setSaveScenarioOpen] = useState(false);
  const [scenarioName, setScenarioName] = useState("");
  const [scenarioNotes, setScenarioNotes] = useState("");
  const [savingScenario, setSavingScenario] = useState(false);

  const loadProjects = useCallback(async (preferredId?: string) => {
    try {
      const res = await fetch("/api/projects", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to load projects");
      const list: ProjectSummary[] = data.projects ?? [];
      setProjects(list);

      const targetId =
        preferredId && list.some((p) => p.id === preferredId)
          ? preferredId
          : list[0]?.id ?? null;
      setSelectedProjectId(targetId);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to connect to API");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadProjectDetail = useCallback(async (projectId: string) => {
    try {
      const res = await fetch(`/api/projects/${projectId}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to load project");
      setProject(data.project);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load project");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/projects", { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Failed to load projects");
        if (cancelled) return;
        const list: ProjectSummary[] = data.projects ?? [];
        setProjects(list);
        setSelectedProjectId((prev) =>
          prev && list.some((p) => p.id === prev) ? prev : list[0]?.id ?? null
        );
        setErrorMsg(null);
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : "Failed to connect to API");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedProjectId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/projects/${selectedProjectId}`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Failed to load project");
        if (!cancelled) {
          setProject(data.project);
          setErrorMsg(null);
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : "Failed to load project");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedProjectId]);

  const liveSchedule = useMemo(() => {
    if (!project) return null;
    return computeProjectSchedule(project.tasks, delaysMap, project.startDate);
  }, [project, delaysMap]);

  const handleChangeDelay = useCallback((taskId: string, delayDays: number) => {
    setDelaysMap((prev) => {
      const next = { ...prev };
      if (delayDays <= 0) {
        delete next[taskId];
      } else {
        next[taskId] = delayDays;
      }
      return next;
    });
  }, []);

  const handleResetDelays = useCallback(() => {
    setDelaysMap({});
  }, []);

  const handleRefreshProject = useCallback(async () => {
    if (!selectedProjectId) return;
    await Promise.all([
      loadProjectDetail(selectedProjectId),
      loadProjects(selectedProjectId),
    ]);
  }, [selectedProjectId, loadProjectDetail, loadProjects]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjName.trim()) return;
    setCreatingProj(true);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newProjName,
          description: newProjDesc,
          startDate: newProjStart,
        }),
      });
      const data = await res.json();
      if (res.ok && data.project?.id) {
        setNewProjectOpen(false);
        setNewProjName("");
        setNewProjDesc("");
        await loadProjects(data.project.id);
        setActiveTab("tasks");
      }
    } finally {
      setCreatingProj(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!project) return;
    if (!window.confirm(`Delete project "${project.name}" and all its tasks?`)) return;
    await fetch(`/api/projects/${project.id}`, { method: "DELETE" });
    await loadProjects();
  };

  const handleSaveScenario = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project || !scenarioName.trim()) return;
    setSavingScenario(true);
    try {
      const res = await fetch(`/api/projects/${project.id}/scenarios`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: scenarioName,
          notes: scenarioNotes,
          delaysMap,
        }),
      });
      if (res.ok) {
        setSaveScenarioOpen(false);
        setScenarioName("");
        setScenarioNotes("");
        await handleRefreshProject();
        setActiveTab("risk");
      }
    } finally {
      setSavingScenario(false);
    }
  };

  const handleDeleteScenario = async (scenarioId: string) => {
    if (!project) return;
    await fetch(`/api/scenarios/${scenarioId}`, { method: "DELETE" });
    await handleRefreshProject();
  };

  const handleLoadScenario = (loadedDelays: Record<string, number>) => {
    setDelaysMap({ ...loadedDelays });
    setActiveTab("simulator");
  };

  const activeDelayCount = Object.keys(delaysMap).length;
  const totalInjectedDays = Object.values(delaysMap).reduce((a, b) => a + b, 0);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Workspace Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <Link
              href="/"
              className="flex items-center gap-2.5 shrink-0 group"
              title="Back to Startup Overview"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs group-hover:bg-indigo-700 transition">
                <Activity className="h-5 w-5" />
              </div>
              <div className="hidden sm:block">
                <div className="text-sm font-bold tracking-tight text-slate-900">
                  TeamPulse
                </div>
                <div className="text-[10px] font-medium text-slate-500">
                  Dependency &amp; Risk Simulator
                </div>
              </div>
            </Link>

            <div className="h-6 w-px bg-slate-200 hidden sm:block" />

            {/* Project Switcher */}
            <div className="flex items-center gap-2 min-w-0">
              <select
                value={selectedProjectId ?? ""}
                onChange={(e) => {
                  setDelaysMap({});
                  setSelectedProjectId(e.target.value);
                }}
                className="max-w-[260px] sm:max-w-xs truncate rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.baselineDurationDays}d)
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => {
                  setNewProjStart(new Date().toISOString().slice(0, 10));
                  setNewProjectOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shrink-0 cursor-pointer"
              >
                <FolderPlus className="h-3.5 w-3.5 text-indigo-600" />
                <span className="hidden md:inline">New Project</span>
              </button>

              {project && projects.length > 1 && (
                <button
                  type="button"
                  onClick={handleDeleteProject}
                  className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-400 hover:border-rose-200 hover:text-rose-600 transition cursor-pointer"
                  title="Delete current project"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden lg:inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800">
              <Database className="h-3 w-3 text-emerald-600" />
              PostgreSQL + Prisma
            </span>
            <Link
              href="/"
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              Pitch Overview
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 sm:px-6 py-6 space-y-6">
        {errorMsg && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {loading || !project || !liveSchedule ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            Loading TeamPulse workspace and computing critical path...
          </div>
        ) : (
          <>
            {/* Project Description & Simulation Status Banner */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-xl font-bold text-slate-900">{project.name}</h1>
                {project.description && (
                  <p className="mt-0.5 text-sm text-slate-600">{project.description}</p>
                )}
              </div>

              {activeDelayCount > 0 ? (
                <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2.5">
                  <span className="text-xs font-semibold text-amber-900">
                    Active What-If: {activeDelayCount} task(s) delayed (+{totalInjectedDays}d total) •{" "}
                    {liveSchedule.impactedTaskIds.length} task(s) impacted
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setScenarioName(`What-If (+${liveSchedule.delayDeltaDays}d Impact)`);
                      setSaveScenarioOpen(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-700 cursor-pointer"
                  >
                    <Save className="h-3 w-3" />
                    Save Scenario
                  </button>
                  <button
                    type="button"
                    onClick={handleResetDelays}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-600">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Showing Baseline Schedule (no active what-if delays)
                </div>
              )}
            </div>

            {/* KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>Projected Duration</span>
                  <SlidersHorizontal className="h-4 w-4 text-indigo-500" />
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-bold font-mono text-slate-900">
                    {liveSchedule.simulatedDurationDays} days
                  </span>
                  {liveSchedule.delayDeltaDays > 0 ? (
                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-700">
                      +{liveSchedule.delayDeltaDays}d slip
                    </span>
                  ) : (
                    <span className="text-xs text-emerald-700 font-medium">
                      On baseline
                    </span>
                  )}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Baseline: {liveSchedule.baselineDurationDays} days
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>Expected Completion</span>
                  <Calendar className="h-4 w-4 text-indigo-500" />
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-bold font-mono text-slate-900">
                    {liveSchedule.simulatedEndDate}
                  </span>
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Start: {liveSchedule.projectStartDate}
                  {liveSchedule.delayDeltaDays > 0 && (
                    <span className="ml-2 line-through text-slate-400">
                      {liveSchedule.baselineEndDate}
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>Critical Path Tasks</span>
                  <Flame className="h-4 w-4 text-rose-500" />
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-bold font-mono text-slate-900">
                    {liveSchedule.criticalPathIds.length}
                  </span>
                  <span className="text-xs text-slate-500">
                    / {liveSchedule.tasks.length} tasks
                  </span>
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Zero-float chain governing deadline
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>Project Risk Index</span>
                  <AlertTriangle
                    className={`h-4 w-4 ${
                      liveSchedule.projectRiskScore >= 75
                        ? "text-rose-500"
                        : liveSchedule.projectRiskScore >= 50
                        ? "text-amber-500"
                        : "text-emerald-500"
                    }`}
                  />
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-bold font-mono text-slate-900">
                    {liveSchedule.projectRiskScore}/100
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      liveSchedule.projectRiskLevel === "CRITICAL"
                        ? "bg-rose-100 text-rose-700"
                        : liveSchedule.projectRiskLevel === "HIGH"
                        ? "bg-amber-100 text-amber-800"
                        : liveSchedule.projectRiskLevel === "MEDIUM"
                        ? "bg-indigo-100 text-indigo-700"
                        : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    {liveSchedule.projectRiskLevel}
                  </span>
                </div>
                <div className="mt-1 text-xs text-slate-500 truncate">
                  {liveSchedule.bottlenecks[0]
                    ? `Top driver: ${liveSchedule.bottlenecks[0].title}`
                    : "Schedule healthy"}
                </div>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
              {[
                {
                  id: "simulator" as const,
                  label: "What-If Simulator & Timeline",
                  icon: SlidersHorizontal,
                },
                {
                  id: "graph" as const,
                  label: "Dependency Graph (DAG)",
                  icon: GitBranch,
                },
                {
                  id: "tasks" as const,
                  label: `Tasks & Dependencies (${project.tasks.length})`,
                  icon: ListChecks,
                },
                {
                  id: "risk" as const,
                  label: `Risk & Scenarios (${project.scenarios.length})`,
                  icon: BarChart3,
                },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                      active
                        ? "bg-slate-900 text-white shadow-xs"
                        : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Active Tab Content */}
            {activeTab === "simulator" && (
              <GanttSimulatorView
                schedule={liveSchedule}
                delaysMap={delaysMap}
                onChangeDelay={handleChangeDelay}
                onResetDelays={handleResetDelays}
              />
            )}

            {activeTab === "graph" && (
              <DagGraphView
                schedule={liveSchedule}
                delaysMap={delaysMap}
                onChangeDelay={handleChangeDelay}
                onEditTask={(taskId) => {
                  setTaskModal({ mode: "edit", taskId });
                }}
              />
            )}

            {activeTab === "tasks" && (
              <TaskManagerView
                projectId={project.id}
                tasks={project.tasks}
                schedule={liveSchedule}
                onSelectEditTask={(taskId) =>
                  setTaskModal({ mode: "edit", taskId })
                }
                onOpenCreateTask={() =>
                  setTaskModal({ mode: "create", taskId: null })
                }
                onProjectUpdated={handleRefreshProject}
              />
            )}

            {activeTab === "risk" && (
              <RiskScenarioView
                schedule={liveSchedule}
                scenarios={project.scenarios}
                activeDelaysMap={delaysMap}
                onLoadScenario={handleLoadScenario}
                onDeleteScenario={handleDeleteScenario}
                onOpenSaveScenario={() => {
                  setScenarioName(
                    liveSchedule.delayDeltaDays > 0
                      ? `Delay Scenario (+${liveSchedule.delayDeltaDays}d)`
                      : "Schedule Snapshot"
                  );
                  setSaveScenarioOpen(true);
                }}
              />
            )}
          </>
        )}
      </main>

      {/* Task Create / Edit Modal */}
      {project && taskModal && (
        <TaskEditorModal
          key={`${taskModal.mode}-${taskModal.taskId ?? "new"}`}
          projectId={project.id}
          mode={taskModal.mode}
          tasks={project.tasks}
          initialTask={
            taskModal.taskId
              ? project.tasks.find((t) => t.id === taskModal.taskId) ?? null
              : null
          }
          onClose={() => setTaskModal(null)}
          onSaved={handleRefreshProject}
        />
      )}

      {/* New Project Modal */}
      {newProjectOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h3 className="text-base font-bold text-slate-900">Create New Project</h3>
              <button
                type="button"
                onClick={() => setNewProjectOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateProject} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Project Name *
                </label>
                <input
                  type="text"
                  required
                  value={newProjName}
                  onChange={(e) => setNewProjName(e.target.value)}
                  placeholder="e.g., AI FinTech Mobile Wallet"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={newProjDesc}
                  onChange={(e) => setNewProjDesc(e.target.value)}
                  placeholder="Brief summary of project goal..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={newProjStart}
                  onChange={(e) => setNewProjStart(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setNewProjectOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingProj}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                >
                  {creatingProj ? "Creating..." : "Create Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Save Scenario Modal */}
      {saveScenarioOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">
                  Save Simulation Scenario
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSaveScenarioOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveScenario} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Scenario Name *
                </label>
                <input
                  type="text"
                  required
                  value={scenarioName}
                  onChange={(e) => setScenarioName(e.target.value)}
                  placeholder="e.g., Backend Slip +5 Days"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Notes / Risk Assumption
                </label>
                <textarea
                  rows={2}
                  value={scenarioNotes}
                  onChange={(e) => setScenarioNotes(e.target.value)}
                  placeholder="Why might this delay happen?"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSaveScenarioOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingScenario}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                >
                  {savingScenario ? "Saving..." : "Save to PostgreSQL"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
