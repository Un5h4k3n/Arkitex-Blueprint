/**
 * Systems Types
 *
 * Defines the data models for tracking client technical infrastructure and systems.
 * Used for understanding integration requirements and proposing AI-enabled solutions.
 */

export type SystemCategory =
  | 'crm'           // Salesforce, HubSpot, Dynamics
  | 'erp'           // SAP, Oracle, NetSuite
  | 'hrms'          // Workday, ADP, BambooHR
  | 'identity'      // Active Directory, Okta, Auth0
  | 'cloud'         // AWS, Azure, GCP
  | 'database'      // SQL Server, PostgreSQL, MongoDB
  | 'analytics'     // Tableau, Power BI, Looker
  | 'communication' // Slack, Teams, Zoom
  | 'productivity'  // Microsoft 365, Google Workspace
  | 'security'      // Crowdstrike, Palo Alto, Zscaler
  | 'ecm'           // Tungsten Automation, Hyland OnBase
  | 'custom'        // Custom-built applications
  | 'other';

export type SystemDeployment = 'cloud' | 'on_premise' | 'hybrid';
export type SystemStatus = 'active' | 'legacy' | 'planned' | 'sunset';

export interface System {
  id: string;
  companyId: string;
  name: string;
  category: SystemCategory;
  vendor: string;
  version: string | null;
  deployment: SystemDeployment | null;
  status: SystemStatus;
  users: number | null;
  departmentIds: string[] | null;
  integrations: string[] | null; // IDs of other systems it integrates with
  apiAvailable: boolean;
  aiCapabilities: string[] | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface SystemInsert {
  companyId: string;
  name: string;
  category: SystemCategory;
  vendor: string;
  version?: string | null;
  deployment?: SystemDeployment | null;
  status?: SystemStatus;
  users?: number | null;
  departmentIds?: string[] | null;
  integrations?: string[] | null;
  apiAvailable?: boolean;
  aiCapabilities?: string[] | null;
  notes?: string | null;
}

export interface SystemUpdate {
  name?: string;
  category?: SystemCategory;
  vendor?: string;
  version?: string | null;
  deployment?: SystemDeployment | null;
  status?: SystemStatus;
  users?: number | null;
  departmentIds?: string[] | null;
  integrations?: string[] | null;
  apiAvailable?: boolean;
  aiCapabilities?: string[] | null;
  notes?: string | null;
}

// Category labels for UI
export const SYSTEM_CATEGORY_LABELS: Record<SystemCategory, string> = {
  crm: 'CRM',
  erp: 'ERP',
  hrms: 'HRMS',
  identity: 'Identity & Access',
  cloud: 'Cloud Platform',
  database: 'Database',
  analytics: 'Analytics & BI',
  communication: 'Communication',
  productivity: 'Productivity',
  security: 'Security',
  ecm: 'Enterprise Content Management',
  custom: 'Custom Application',
  other: 'Other',
};

// Common systems/products by category
export const COMMON_SYSTEMS: Record<SystemCategory, string[]> = {
  crm: ['Salesforce', 'HubSpot', 'Microsoft Dynamics', 'Pipedrive', 'Zoho CRM'],
  erp: ['SAP', 'Oracle', 'NetSuite', 'Microsoft Dynamics 365', 'Infor'],
  hrms: ['Workday', 'ADP', 'BambooHR', 'Namely', 'Gusto'],
  identity: ['Active Directory', 'Azure AD', 'Okta', 'Auth0', 'OneLogin'],
  cloud: ['AWS', 'Microsoft Azure', 'Google Cloud', 'Oracle Cloud', 'IBM Cloud'],
  database: ['SQL Server', 'PostgreSQL', 'MySQL', 'MongoDB', 'Oracle DB'],
  analytics: ['Tableau', 'Power BI', 'Looker', 'Qlik', 'Domo'],
  communication: ['Slack', 'Microsoft Teams', 'Zoom', 'Google Meet', 'Cisco Webex'],
  productivity: ['Microsoft 365', 'Google Workspace', 'Box', 'Dropbox', 'Atlassian'],
  security: ['Crowdstrike', 'Palo Alto', 'Zscaler', 'Cisco', 'Fortinet'],
  ecm: ['Tungsten Automation TotalAgility', 'Hyland Software OnBase', 'Content Innovation Cloud'],
  custom: ['Custom Built'],
  other: [],
};

// Integration priority levels
export const INTEGRATION_PRIORITY: Record<SystemCategory, 'critical' | 'high' | 'medium' | 'low'> = {
  identity: 'critical',
  cloud: 'critical',
  crm: 'high',
  erp: 'high',
  database: 'high',
  security: 'high',
  hrms: 'medium',
  analytics: 'medium',
  communication: 'medium',
  productivity: 'medium',
  custom: 'medium',
  ecm: 'high',
  other: 'low',
};

export const DEPLOYMENT_LABELS: Record<SystemDeployment, string> = {
  cloud: 'Cloud (SaaS)',
  on_premise: 'On-Premise',
  hybrid: 'Hybrid',
};

export const STATUS_LABELS: Record<SystemStatus, string> = {
  active: 'Active',
  legacy: 'Legacy (Needs Migration)',
  planned: 'Planned',
  sunset: 'Being Sunset',
};

export const STATUS_COLORS: Record<SystemStatus, string> = {
  active: 'border-green-500 text-green-700 bg-green-50',
  legacy: 'border-orange-500 text-orange-700 bg-orange-50',
  planned: 'border-blue-500 text-blue-700 bg-blue-50',
  sunset: 'border-red-500 text-red-700 bg-red-50',
};
