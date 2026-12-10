"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Edit3,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type { ProjectScheduleResult, ScheduleTaskInput } from "@/lib/scheduler";

interface TaskManagerViewProps {
  projectId: string;
  tasks: ScheduleTaskInput[];
  schedule: ProjectScheduleResult;
  onSelectEditTask: (taskId: string) => void;
  onOpenCreateTask: () => void;
  onProjectUpdated: () => Promise<void>;
}

export function TaskManagerView({
  tasks,
  schedule,
  onSelectEditTask,
  onOpenCreateTask,
  onProjectUpdated,
}: TaskManagerViewProps) {
  const computedById = new Map(schedule.tasks.map((t) => [t.id, t]));
  const titleById = new Map(tasks.map((t) => [t.id, t.title]));

  const handleDelete = async (taskId: string, title: string) => {
    if (!window.confirm(`Delete task "${title}" and its dependency links?`)) return;
    await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });
    await onProjectUpdated();
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Tasks &amp; Dependency Definitions
          </h3>
          <p className="text-xs text-slate-500">
            Manage task durations, risk levels, and predecessor relationships (cycle-guarded DAG)
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCreateTask}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Task
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
            <tr>
              <th className="py-3 px-4 font-semibold">Task</th>
              <th className="py-3 px-3 font-semibold">Duration</th>
              <th className="py-3 px-3 font-semibold">Dependencies (Predecessors)</th>
              <th className="py-3 px-3 font-semibold">CPM Window</th>
              <th className="py-3 px-3 font-semibold">Float</th>
              <th className="py-3 px-3 font-semibold">Risk / Status</th>
              <th className="py-3 px-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tasks.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-slate-500">
                  No tasks yet. Click &ldquo;Add Task&rdquo; to build your project dependency graph.
                </td>
              </tr>
            ) : (
              tasks.map((task) => {
                const comp = computedById.get(task.id);
                return (
                  <tr key={task.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{task.title}</div>
                      <div className="text-[11px] text-slate-500">
                        {task.category} • {task.owner}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono font-semibold text-slate-800">
                      {task.durationDays}d
                    </td>
                    <td className="py-3 px-3 max-w-xs">
                      {task.predecessorIds.length === 0 ? (
                        <span className="text-slate-400">None (Start)</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {task.predecessorIds.map((pid) => (
                            <span
                              key={pid}
                              className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700"
                            >
                              {titleById.get(pid) ?? pid}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-600">
                      {comp ? `D${comp.earlyStart}–D${comp.earlyFinish}` : "-"}
                    </td>
                    <td className="py-3 px-3 font-mono">
                      {comp ? (
                        <span
                          className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                            comp.totalFloat === 0
                              ? "bg-rose-100 text-rose-700"
                              : "bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          {comp.totalFloat}d
                        </span>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            task.riskFactor === "HIGH"
                              ? "bg-rose-100 text-rose-700"
                              : task.riskFactor === "MEDIUM"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {task.riskFactor}
                        </span>
                        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                          {task.status.replace("_", " ")}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onSelectEditTask(task.id)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 cursor-pointer"
                          title="Edit task"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(task.id, task.title)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          title="Delete task"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface TaskEditorModalProps {
  projectId: string;
  mode: "create" | "edit";
  tasks: ScheduleTaskInput[];
  initialTask: ScheduleTaskInput | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export function TaskEditorModal({
  projectId,
  mode,
  tasks,
  initialTask,
  onClose,
  onSaved,
}: TaskEditorModalProps) {
  const [title, setTitle] = useState(initialTask?.title ?? "");
  const [description, setDescription] = useState(initialTask?.description ?? "");
  const [durationDays, setDurationDays] = useState(initialTask?.durationDays ?? 3);
  const [owner, setOwner] = useState(initialTask?.owner ?? "Engineering");
  const [category, setCategory] = useState(initialTask?.category ?? "Development");
  const [riskFactor, setRiskFactor] = useState<"LOW" | "MEDIUM" | "HIGH">(
    initialTask?.riskFactor === "LOW" || initialTask?.riskFactor === "HIGH"
      ? initialTask.riskFactor
      : "MEDIUM"
  );
  const [status, setStatus] = useState<"PLANNED" | "IN_PROGRESS" | "COMPLETED">(
    initialTask?.status === "IN_PROGRESS" || initialTask?.status === "COMPLETED"
      ? initialTask.status
      : "PLANNED"
  );
  const [predecessorIds, setPredecessorIds] = useState<string[]>(
    initialTask ? [...initialTask.predecessorIds] : []
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const targetTaskId = initialTask?.id ?? null;

  const togglePredecessor = (predId: string) => {
    setPredecessorIds((prev) =>
      prev.includes(predId) ? prev.filter((id) => id !== predId) : [...prev, predId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg("Task title is required.");
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const url =
        mode === "create"
          ? `/api/projects/${projectId}/tasks`
          : `/api/tasks/${targetTaskId}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          durationDays,
          owner,
          category,
          riskFactor,
          status,
          predecessorIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to save task");
        setSubmitting(false);
        return;
      }

      await onSaved();
      onClose();
    } catch {
      setErrorMsg("Network error while saving task.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h4 className="text-base font-bold text-slate-900">
            {mode === "create" ? "Create Project Task" : "Edit Task & Dependencies"}
          </h4>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Task Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Payment Gateway Integration"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short technical scope or deliverable"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Duration (Days)
              </label>
              <input
                type="number"
                min={1}
                max={365}
                value={durationDays}
                onChange={(e) => setDurationDays(Number(e.target.value) || 1)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Owner
              </label>
              <input
                type="text"
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Category
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Uncertainty / Risk Factor
              </label>
              <select
                value={riskFactor}
                onChange={(e) =>
                  setRiskFactor(e.target.value as "LOW" | "MEDIUM" | "HIGH")
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none"
              >
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(
                    e.target.value as "PLANNED" | "IN_PROGRESS" | "COMPLETED"
                  )
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none"
              >
                <option value="PLANNED">PLANNED</option>
                <option value="IN_PROGRESS">IN PROGRESS</option>
                <option value="COMPLETED">COMPLETED</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Predecessor Dependencies (Must finish before this task starts)
            </label>
            <div className="max-h-36 overflow-y-auto rounded-xl border border-slate-200 p-2.5 space-y-1.5 bg-slate-50/70">
              {tasks.filter((t) => t.id !== targetTaskId).length === 0 ? (
                <p className="text-xs text-slate-400">No other tasks available.</p>
              ) : (
                tasks
                  .filter((t) => t.id !== targetTaskId)
                  .map((candidate) => (
                    <label
                      key={candidate.id}
                      className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer hover:bg-white rounded px-1.5 py-1"
                    >
                      <input
                        type="checkbox"
                        checked={predecessorIds.includes(candidate.id)}
                        onChange={() => togglePredecessor(candidate.id)}
                        className="rounded accent-indigo-600"
                      />
                      <span className="font-medium">{candidate.title}</span>
                      <span className="ml-auto font-mono text-[11px] text-slate-400">
                        {candidate.durationDays}d
                      </span>
                    </label>
                  ))
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
            >
              {submitting
                ? "Saving..."
                : mode === "create"
                ? "Create Task"
                : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
