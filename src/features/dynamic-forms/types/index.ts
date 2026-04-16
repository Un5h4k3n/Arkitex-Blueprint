export type DynamicFieldType =
  | 'text'
  | 'textarea'
  | 'select'
  | 'multiselect'
  | 'scale'
  | 'date'
  | 'boolean'
  | 'range';   // Dropdown with pre-defined ranges (e.g. budget, headcount)

export interface DynamicField {
  id: string;
  type: DynamicFieldType;
  label: string;
  placeholder?: string;
  description?: string;
  options?: string[]; // For select/multiselect/range
  required: boolean;
  min?: number; // For scale/number
  max?: number; // For scale/number
  allowCustom?: boolean; // For select: allows "Other" option with text input
  allowMultiple?: boolean; // Allows "Add more" of this field (multi-instance)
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
