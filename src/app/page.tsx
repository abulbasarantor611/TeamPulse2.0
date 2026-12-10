import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Cpu,
  Database,
  GitBranch,
  Layers,
  ShieldAlert,
  SlidersHorizontal,
} from "lucide-react";
import { LandingPreview } from "@/components/LandingPreview";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-slate-900">
                TeamPulse
              </span>
              <span className="ml-2 hidden sm:inline-block rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                v1.0 Simulator
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#problem" className="hover:text-slate-900 transition">
              Problem &amp; Solution
            </a>
            <a href="#features" className="hover:text-slate-900 transition">
              Capabilities
            </a>
            <a href="#architecture" className="hover:text-slate-900 transition">
              Architecture
            </a>
          </nav>

          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-600 transition shadow-xs"
          >
            Launch Simulator
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <Cpu className="h-3.5 w-3.5" />
              Project Dependency &amp; Risk Simulator
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.12]">
              Predict task delays before they derail your{" "}
              <span className="text-indigo-600">launch deadline.</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
              TeamPulse transforms static task lists into an interactive{" "}
              <strong className="text-slate-800">Critical Path Method (CPM)</strong>{" "}
              simulation engine. Map task dependencies, detect bottlenecks, and run
              real-time what-if delay scenarios with full database persistence.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700 transition shadow-sm"
              >
                Open Live Workspace
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Explore Capabilities
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Cycle-Safe DAG Validation
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Live Float &amp; Critical Path Shift
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Saved Scenario Comparison
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <LandingPreview />
          </div>
        </div>
      </section>

      {/* Problem & Solution */}
      <section id="problem" className="mx-auto max-w-6xl px-4 sm:px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-6">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-700">
              The Problem
            </span>
            <h2 className="mt-2 text-xl font-bold text-slate-900">
              Why software &amp; startup teams miss deadlines
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Traditional Kanban boards treat tasks as isolated cards. Teams rarely
              know which non-critical tasks can safely slip, which tasks have zero
              slack, or how a 3-day backend delay cascades through QA and launch.
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-6">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              The TeamPulse Solution
            </span>
            <h2 className="mt-2 text-xl font-bold text-slate-900">
              Algorithmic schedule visibility &amp; what-if testing
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              By modeling tasks as a Directed Acyclic Graph (DAG) and running
              forward/backward CPM passes, TeamPulse highlights exact bottlenecks,
              computes risk blast radius, and lets teams test delay scenarios
              before committing.
            </p>
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section id="features" className="mx-auto max-w-6xl px-4 sm:px-6 pb-16">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-slate-900">
            Core Platform Capabilities
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Everything built into TeamPulse for effective planning and risk management
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              icon: GitBranch,
              color: "bg-indigo-50 text-indigo-600",
              title: "Task Dependency DAG",
              desc: "Define predecessor links with automatic Kahn's topological sorting and DFS circular-dependency prevention.",
            },
            {
              icon: Layers,
              color: "bg-rose-50 text-rose-600",
              title: "Critical Path Engine",
              desc: "Calculates Early/Late Start & Finish, Total Float, and pinpoints the zero-slack chain governing your deadline.",
            },
            {
              icon: SlidersHorizontal,
              color: "bg-amber-50 text-amber-600",
              title: "What-If Delay Simulator",
              desc: "Inject delays on any task and observe real-time Gantt shifts, downstream slips, and critical path transitions.",
            },
            {
              icon: ShieldAlert,
              color: "bg-emerald-50 text-emerald-600",
              title: "Risk & Scenario Matrix",
              desc: "Ranks bottleneck tasks by fan-out and float sensitivity, and compares saved delay scenarios in PostgreSQL.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.color}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Architecture Footer */}
      <section
        id="architecture"
        className="border-t border-slate-200 bg-white py-12 mt-auto"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Database className="h-4 w-4 text-indigo-600" />
              Software Engineering Stack
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Next.js App Router • TypeScript • PostgreSQL • Prisma ORM • Tailwind CSS • O(V + E) CPM Scheduler
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 transition"
            >
              <BarChart3 className="h-4 w-4" />
              Start Live Demo
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
