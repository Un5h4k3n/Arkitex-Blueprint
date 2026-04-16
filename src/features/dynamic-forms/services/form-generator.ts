import { google, MODELS } from '@/lib/ai/client';
import { generateObject } from 'ai';
import { z } from 'zod';
import { DynamicFormSchema, DynamicField } from '../types';

// Zod schema for the AI to adhere to
const fieldSchema = z.object({
  id: z.string(),
  type: z.enum(['text', 'textarea', 'select', 'multiselect', 'scale', 'date', 'boolean', 'range']),
  label: z.string(),
  placeholder: z.string().optional(),
  description: z.string().optional(),
  options: z.array(z.string()).optional(),
  required: z.boolean(),
  allowCustom: z.boolean().optional().describe('For selects: adds an "Other" option with text input'),
  allowMultiple: z.boolean().optional().describe('Allows user to add multiple instances of this field'),
  min: z.number().optional(),
  max: z.number().optional(),
  aiHint: z.string().optional(),
});

const formSchemaSchema = z.object({
  analysis: z.object({
    contextSummary: z.string().describe('Summary of the existing context and what is already known.'),
    knowledgeGaps: z.array(z.string()).describe('Specific gaps in our knowledge that this questionnaire must fill without asking redundant questions.'),
  }).describe('Internal reasoning to validate questions against context before generating them.'),
  title: z.string(),
  description: z.string(),
  fields: z.array(fieldSchema),
});

interface GenerateFormParams {
  companyName: string;
  industry: string;
  departmentName?: string;
  departmentType?: string;
}

export async function generateProjectSetupForm({ 
  companyName, 
  industry, 
  departmentName,
  departmentType 
}: GenerateFormParams): Promise<DynamicFormSchema> {
  
  const systemPrompt = `You are an expert Project Management Consultant.
  Your goal is to generate a project scoping questionnaire for a new engagement with:
  Company: ${companyName}
  Industry: ${industry}
  ${departmentName ? `Department: ${departmentName} (${departmentType})` : ''}

  Create a structured form to gather essential information about the project.
  Key areas to cover:
  1. Project Objectives (What are we trying to achieve?)
  2. Success Metrics (KPIs, OKRs)
  3. Constraints (Budget, Timeline, Resources)
  4. Target Audience / Users
  5. Technical Requirements or Integrations

  Adhere to best practices for data collection:
  - **Be CONVERSATIONAL**: Use a friendly, human-centric tone. Avoid overly clinical or robotic phrasing. 
      - Instead of "Project Objectives", use "What does a 'win' look like for this project in your eyes?"
      - Instead of "Constraints", use "Are there any hard boundaries we should know about, like a specific launch date or budget ceiling?"
  - PRIORITIZE DROPDOWNS OVER FREEFORM TEXT WHENEVER POSSIBLE to reduce manual keying.
  - **VALID DROPDOWNS**: If you use 'select', 'multiselect', or 'range', you MUST provide an 'options' array with AT LEAST 2 concrete choices. Do NOT include 'Other' in the options array (it is added automatically if allowCustom is true). Dropdowns with 0 or 1 options are invalid.
  - **VALID DROPDOWNS**: If you use 'select', 'multiselect', or 'range', you MUST provide an 'options' array with AT LEAST 2 concrete choices. Do NOT include 'Other' in the options array (it is added automatically if allowCustom is true). Dropdowns with 0 or 1 options are invalid.
  - If a question has likely standard answers but might have unique ones, use 'select' and set 'allowCustom: true'. This allows the user to pick from your list or type their own.
  - **HANDLE LISTS (MANDATORY)**: If you need a list of items (e.g., 'KPIs', 'Integrations', 'Security Requirements'), you MUST use 'allowMultiple: true' with 'type: text' or 'type: textarea'.
      - NEVER generate a single 'textarea' for a list.
      - Use a SINGULAR label for repeating fields (e.g., 'Integration' or 'KPI' instead of 'List of Integrations') so the UI button ('Add another Integration') makes sense.
  - Use 'range' for budget estimates, timeline constraints, team sizes, and headcounts (e.g., "$10k-$50k", "1-3 months", etc.) Provide the specific 'options' array for the dropdown.
  - Use 'select' or 'multiselect' for standard categories (e.g., Priority, Platform, Tech Stack). Provide the specific 'options' array.
  - Use 'boolean' for yes/no questions (e.g. requires integration?).
  - Use 'textarea' ONLY for qualitative questions where structured fields + 'Other' or 'allowMultiple' would be insufficient.
  - Use 'scale' for quantifiable impacts (e.g., 1-10 Urgency).
  - Keep the form concise (max 8-10 questions).
  
  Do not ask for basic company info we already know. Focus on the PROJECT definition.
  
  **Workflow**: 
  First, output the 'analysis' object to summarize what you already know and what you need to ask. Then, generate the 'fields' ensuring NO duplicate questions and strict adherence to the field constraints.`;

  const result = await generateObject({
    model: google(MODELS.FAST),
    schema: formSchemaSchema,
    prompt: 'Generate the project setup form schema.',
    system: systemPrompt,
  });

  return {
    id: crypto.randomUUID(),
    title: result.object.title,
    description: result.object.description,
    fields: result.object.fields.map(f => ({
      ...f,
      id: f.id || crypto.randomUUID(), // Ensure ID exists
    })) as DynamicField[],
    generatedAt: new Date().toISOString(),
    contextUsed: [companyName, industry, departmentName || ''].filter(Boolean),
    version: '1.0',
  };
}
