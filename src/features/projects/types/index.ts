export interface Project {
  id: string;
  companyId: string;
  departmentId?: string; // Optional scoping to department
  name: string;
  description?: string;
  status: 'draft' | 'active' | 'completed' | 'on_hold';
  formId?: string; // Link to the dynamic form schema used
  formData?: Record<string, any>; // The structured data from the form
  intendedSystems?: any[]; // The system JSON selected
  synthesisStatus?: 'pending' | 'processing' | 'completed' | 'failed';
  synthesisData?: any;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProjectInput {
  companyId: string;
  departmentId?: string;
  name: string;
  description?: string;
  formId: string;
  formData: Record<string, any>;
}
