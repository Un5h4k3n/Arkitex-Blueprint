export type DynamicFieldType = 'text' | 'textarea' | 'select' | 'multiselect' | 'scale' | 'date' | 'boolean';

export interface DynamicField {
  id: string;
  type: DynamicFieldType;
  label: string;
  placeholder?: string;
  description?: string;
  options?: string[]; // For select/multiselect
  required: boolean;
  min?: number; // For scale/number
  max?: number; // For scale/number
  aiHint?: string; // Guidance for AI when processing responses
  defaultValue?: any;
}

export interface DynamicFormSchema {
  id: string;
  title: string;
  description: string;
  fields: DynamicField[];
  generatedAt: string; // ISO Date
  contextUsed: string[]; // What context tokens were used (e.g. company_id, industry)
  version: string;
}

export interface FormSubmission {
  id: string;
  formId: string;
  projectId?: string;
  responses: Record<string, any>;
  submittedAt: string;
  submittedBy: string;
}
