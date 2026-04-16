'use server';

import { google } from '@ai-sdk/google';
import { generateObject } from 'ai';
import { z } from 'zod';
import { DynamicFormSchema } from '@/features/dynamic-forms/types';

const MODELS = {
  FAST: 'gemini-2.0-flash',
  POWERFUL: 'gemini-1.5-pro',
};

/**
 * Generates Department Capabilities Form (Form 2 of 3)
 *
 * This form captures:
 * - Core competencies and capabilities
 * - Key business processes managed
 * - Service offerings (internal/external)
 * - Process maturity levels
 * - Skills and expertise
 * - Performance metrics and KPIs
 *
 * Uses context from Form 1 and company data
 */
export async function generateDepartmentCapabilitiesForm(
  departmentName: string,
  departmentType?: string,
  form1Data?: Record<string, any>,
  companyContext?: {
    name: string;
    industry?: string;
  }
): Promise<DynamicFormSchema> {
  const contextSummary = `
Department Context:
- Name: ${departmentName}
- Type: ${departmentType || 'Not specified'}
Form 1 Responses Summary:
${form1Data ? Object.entries(form1Data).map(([key, value]) => `- ${key}: ${JSON.stringify(value)}`).join('\n') : 'Not specified'}

Company Context:
- Company: ${companyContext?.name || 'Not specified'}
- Industry: ${companyContext?.industry || 'Not specified'}
`;

  const systemPrompt = `You are an expert organizational development consultant creating an intelligent capabilities assessment questionnaire.

${contextSummary}

Create a form with 5-8 questions to understand the department's capabilities and processes:

1. Core capabilities/competencies (what this department is uniquely good at)
2. Key business processes owned (end-to-end processes this department manages)
3. Service offerings (what services does this department provide?)
   - Internal services (to other departments)
   - External services (to customers, if applicable)
4. Process maturity level (ad-hoc → repeatable → defined → managed → optimized)
5. Critical skills and expertise required
6. Performance metrics/KPIs tracked
7. Capability gaps or areas needing development
8. Innovation or improvement initiatives

Field Guidelines:
- **Be CONVERSATIONAL**: Keep it engaging and professional.
- **PRIORITIZE DROPDOWNS**: Use 'range' for size/budget/amount estimates (e.g. $10k-). Use 'select' or 'multiselect' for all other categorizations.
- **VALID DROPDOWNS**: If you use 'select', 'multiselect', or 'range', you MUST provide an 'options' array with AT LEAST 2 concrete choices. Do NOT include 'Other' in the options array (it is automatically added if allowCustom is true). Dropdowns with 0 or 1 options are invalid.
- **HANDLE LISTS**: If you need a list of items, you MUST use 'allowMultiple: true' with 'type: text' or 'type: textarea'. Use a SINGULAR label for repeating fields (e.g., 'Capability' instead of 'Capabilities') so the UI button makes sense. NEVER generate a single 'textarea' for a list.
- Use 'textarea' ONLY for complex qualitative descriptions that cannot be categorized.
- Use 'scale' for maturity assessments (1-5: ad-hoc to optimized)
- Include industry-specific options for ${companyContext?.industry || 'general business'}
- Build on Form 1 context - if they mentioned specific focus areas, ask follow-ups

Tailor questions based on department function from Form 1:
- If engineering → ask about dev processes, technical debt, release cycles
- If sales → ask about sales methodologies, pipeline management, customer acquisition
- If operations → ask about process efficiency, automation, quality control
- If finance → ask about financial processes, compliance, reporting cycles
- If HR → ask about talent management, employee development, culture initiatives

Make the form feel like a natural progression from Form 1's organizational questions.`;

  const result = await generateObject({
    model: google(MODELS.FAST),
    schema: z.object({
      title: z.string(),
      description: z.string(),
      fields: z.array(
        z.object({
          id: z.string(),
          type: z.enum([
            'text', 'textarea', 'select', 'multiselect', 'boolean', 'scale', 'date', 'range',
          ] as const),
          label: z.string(),
          placeholder: z.string().optional(),
          required: z.boolean(),
          options: z.array(z.string()).optional(),
          allowCustom: z.boolean().optional(),
          allowMultiple: z.boolean().optional(),
          min: z.number().optional(),
          max: z.number().optional(),
          description: z.string().optional(),
        })
      ),
    }),
    prompt: `Generate Form 2: Department Capabilities for ${departmentName}.
Build on Form 1 responses: ${form1Data ? JSON.stringify(form1Data, null, 2) : 'Not provided'}.
Focus on core competencies, processes, and service offerings.
Create 5-8 questions.`,
    system: systemPrompt,
  });

  return {
    id: `dept-capabilities-${Date.now()}`,
    ...result.object,
    generatedAt: new Date().toISOString(),
    contextUsed: ['department_name', 'department_type', 'form1_data', 'company_context'],
    version: '1.0',
  };
}

