// Department Types and Interfaces
// These types define the structure for managing organizational units within companies

export type DepartmentType = 
  | 'department' 
  | 'division' 
  | 'agency' 
  | 'business_unit' 
  | 'subsidiary';

export interface Department {
  id: string;
  companyId: string;
  name: string;
  type: DepartmentType;
  parentId?: string | null;
  contactName?: string | null;
  contactEmail?: string | null;
  budget?: number | null;
  headcount?: number | null;
  description?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface DepartmentInsert {
  companyId: string;
  name: string;
  type: DepartmentType;
  parentId?: string | null;
  contactName?: string | null;
  contactEmail?: string | null;
  budget?: number | null;
  headcount?: number | null;
  description?: string | null;
}

export interface DepartmentUpdate {
  name?: string;
  type?: DepartmentType;
  parentId?: string | null;
  contactName?: string | null;
  contactEmail?: string | null;
  budget?: number | null;
  headcount?: number | null;
  description?: string | null;
}

// For hierarchical tree display
export interface DepartmentNode extends Department {
  children: DepartmentNode[];
  level: number;
}

// Department type display labels
export const DEPARTMENT_TYPE_LABELS: Record<DepartmentType, string> = {
  department: 'Department',
  division: 'Division',
  agency: 'Agency',
  business_unit: 'Business Unit',
  subsidiary: 'Subsidiary',
};

// Department type icons (for use with lucide-react)
export const DEPARTMENT_TYPE_ICONS: Record<DepartmentType, string> = {
  department: 'Building2',
  division: 'GitBranch',
  agency: 'Landmark',
  business_unit: 'Briefcase',
  subsidiary: 'Building',
};
