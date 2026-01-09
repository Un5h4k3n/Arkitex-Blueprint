import { google, MODELS } from '@/lib/ai/client';
import { generateObject } from 'ai';
import { z } from 'zod';
import { DynamicFormSchema, DynamicField } from '../types';

// Zod schema for the AI to adhere to
const fieldSchema = z.object({
  id: z.string(),
  type: z.enum(['text', 'textarea', 'select', 'multiselect', 'scale', 'date', 'boolean']),
  label: z.string(),
  placeholder: z.string().optional(),
  description: z.string().optional(),
  options: z.array(z.string()).optional(),
  required: z.boolean(),
  min: z.number().optional(),
  max: z.number().optional(),
  aiHint: z.string().optional(),
});

const formSchemaSchema = z.object({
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
  - Use 'textarea' for open-ended qualitative questions.
  - Use 'select' or 'multiselect' for standard categories (e.g., Priority, Platform).
  - Use 'scale' for quantifiable impacts (e.g., 1-10 Urgency).
  - Keep the form concise (max 8-10 questions).
  
  Do not ask for basic company info we already know. Focus on the PROJECT definition.`;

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
