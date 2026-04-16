/**
 * Stakeholder Types
 *
 * Defines the data models for stakeholders in the project discovery process.
 * Stakeholders are individuals who will be interviewed during the questioning phase.
 */

export type StakeholderSeniority = 'executive' | 'senior' | 'mid' | 'junior' | 'external';
export type StakeholderInvolvementLevel = 'primary' | 'secondary' | 'advisory' | 'reviewer';
export type StakeholderInterviewStatus = 'pending' | 'in_progress' | 'completed' | 'skipped';

export interface Stakeholder {
  id: string;
  projectId: string;
  name: string;
  role: string; // e.g., "Product Manager", "CEO", "End User"
  email: string | null;
  departmentId: string | null;
  seniority: StakeholderSeniority | null;
  involvementLevel: StakeholderInvolvementLevel | null;
  notes: string | null;
  formId: string | null; // AI-generated questionnaire for this stakeholder
  formData: Record<string, unknown> | null; // Their responses
  interviewStatus: StakeholderInterviewStatus;
  createdAt: Date;
  updatedAt: Date;
  personnelId?: string | null;
  // External form submission fields
  accessToken?: string | null;
  accessPassword?: string | null;
  linkExpiresAt?: Date | null;
  formSubmittedAt?: Date | null;
  formViewedAt?: Date | null;
  ipAddress?: string | null;
  notificationSent?: boolean;
}

export interface StakeholderInsert {
  projectId: string;
  name: string;
  role: string;
  email?: string | null;
  departmentId?: string | null;
  seniority?: StakeholderSeniority | null;
  involvementLevel?: StakeholderInvolvementLevel | null;
  notes?: string | null;
  formId?: string | null;
  formData?: Record<string, unknown> | null;
  interviewStatus?: StakeholderInterviewStatus;
  personnelId?: string | null;
}

export interface StakeholderUpdate {
  name?: string;
  role?: string;
  email?: string | null;
  departmentId?: string | null;
  seniority?: StakeholderSeniority | null;
  involvementLevel?: StakeholderInvolvementLevel | null;
  notes?: string | null;
  formId?: string | null;
  formData?: Record<string, unknown> | null;
  interviewStatus?: StakeholderInterviewStatus;
  personnelId?: string | null;
}

// Common stakeholder roles for suggestions
export const COMMON_STAKEHOLDER_ROLES = [
  'CEO / Founder',
  'CTO / Technical Lead',
  'Product Manager',
  'Project Manager',
  'Business Analyst',
  'UX Designer',
  'Developer',
  'QA / Tester',
  'End User',
  'Marketing Manager',
  'Sales Representative',
  'Customer Support',
  'Operations Manager',
  'Finance / Budget Owner',
  'Legal / Compliance',
  'External Consultant',
] as const;

export const SENIORITY_LABELS: Record<StakeholderSeniority, string> = {
  executive: 'Executive (C-Suite)',
  senior: 'Senior (10+ years)',
  mid: 'Mid-Level (5-10 years)',
  junior: 'Junior (0-5 years)',
  external: 'External Stakeholder',
};

export const INVOLVEMENT_LABELS: Record<StakeholderInvolvementLevel, string> = {
  primary: 'Primary Decision Maker',
  secondary: 'Secondary Stakeholder',
  advisory: 'Advisory/Consultant',
  reviewer: 'Reviewer Only',
};

export const STATUS_LABELS: Record<StakeholderInterviewStatus, string> = {
  pending: 'Pending Interview',
  in_progress: 'In Progress',
  completed: 'Completed',
  skipped: 'Skipped',
};
