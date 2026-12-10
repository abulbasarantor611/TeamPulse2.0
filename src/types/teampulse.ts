import type {
  ProjectScheduleResult,
  RiskLevel,
  ScheduleTaskInput,
} from "@/lib/scheduler";

export interface ProjectSummary {
  id: string;
  name: string;
  description: string;
  startDate: string;
  taskCount: number;
  scenarioCount: number;
  baselineDurationDays: number;
  baselineEndDate: string;
  criticalCount: number;
  projectRiskScore: number;
  projectRiskLevel: RiskLevel;
}

export interface ScenarioDto {
  id: string;
  projectId: string;
  name: string;
  notes: string;
  delaysMap: Record<string, number>;
  totalDays: number;
  baselineDays: number;
  criticalCount: number;
  riskScore: number;
  isBaseline: boolean;
  createdAt: string;
}

export interface ProjectDetail {
  id: string;
  name: string;
  description: string;
  startDate: string;
  createdAt: string;
  updatedAt: string;
  tasks: ScheduleTaskInput[];
  scenarios: ScenarioDto[];
  schedule: ProjectScheduleResult;
}
