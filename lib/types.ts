export type Role = "hr" | "manager" | "employee";
export type ReviewStatus = "draft" | "submitted" | "finalised";

export type User = {
  id: number;
  name: string;
  email: string;
  role: Role;
  job_title: string;
  department: string;
  manager_id: number | null;
};

export type Standard = {
  id: number;
  name: string;
  description: string;
  anchors: string[];
  active: boolean;
};

export type Cycle = {
  id: number;
  name: string;
  starts_on: string;
  ends_on: string;
  status: "open" | "closed";
};

export type Incident = {
  id: number;
  kind: "positive" | "negative";
  happened_on: string;
  description: string;
  standard: string | null;
  author: string;
};

// One row per review, with its scores folded in.
export type ReviewRow = {
  id: number;
  cycle_id: number;
  employee_id: number;
  employee: string;
  job_title: string;
  department: string;
  manager_id: number;
  manager: string;
  manager_title: string;
  status: ReviewStatus;
  scores: number[];
  incident_count: number;
};

export type ReviewDetail = ReviewRow & {
  cycle: string;
  cycle_status: "open" | "closed";
  starts_on: string;
  ends_on: string;
  summary: string;
  hr_note: string;
  finalised_by: string | null;
  finalised_at: Date | null;
  employee_comment: string;
  acknowledged_at: Date | null;
};

export type Rating = {
  standard_id: number;
  score: number;
  reason: string;
  manager_score: number | null;
  adjust_reason: string;
};

export type FormState = { error?: string; ok?: string; celebrate?: boolean };
