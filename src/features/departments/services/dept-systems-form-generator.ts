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
 * Generates Department Systems & Tools Form (Form 3 of 3)
 *
 * This form captures:
 * - Systems and tools used daily
 * - Technology pain points
 * - Integration needs
 * - System dependencies
 * - Tool satisfaction levels
 * - Technology wish list
 *
 * Uses context from Forms 1 & 2, plus company systems data
 */
export async function generateDepartmentSystemsForm(
  departmentName: string,
  form1Data?: Record<string, any>,
  form2Data?: Record<string, any>,
  companyContext?: {
    name: string;
    industry?: string;
    coreSystems?: string[];
  }
): Promise<DynamicFormSchema> {
  const contextSummary = `
Department Context:
- Name: ${departmentName}
Form 1 Responses Summary:
${form1Data ? Object.entries(form1Data).map(([key, value]) => `- ${key}: ${JSON.stringify(value)}`).join('\n') : 'Not specified'}

Form 2 Responses Summary:
${form2Data ? Object.entries(form2Data).map(([key, value]) => `- ${key}: ${JSON.stringify(value)}`).join('\n') : 'Not specified'}

Company Context:
- Company: ${companyContext?.name || 'Not specified'}
- Industry: ${companyContext?.industry || 'Not specified'}
- Company Systems: ${companyContext?.coreSystems?.join(', ') || 'Not specified'}
`;

  const systemPrompt = `You are an expert technology consultant creating an intelligent systems and tools assessment questionnaire.

${contextSummary}

Create a form with 5-8 questions to understand the department's technology landscape and pain points:

1. Primary systems/tools used daily
   - Include company-wide systems from context: ${companyContext?.coreSystems?.join(', ') || 'CRM, ERP, etc.'}
   - Department-specific tools (project management, design tools, dev tools, analytics, etc.)
2. System integration quality (how well do systems work together?)
3. Technology pain points
   - Manual processes that should be automated
   - System limitations or bottlenecks
   - Data silos or accessibility issues
   - Performance problems
4. Tool satisfaction (1-5 scale for key systems)
5. System dependencies (critical systems this department relies on)
6. Data management practices (how is departmental data stored/organized?)
7. Technology wish list (tools or capabilities needed)
8. Training or support needs for current systems

Field Guidelines:
- **Be CONVERSATIONAL**: Keep it engaging and professional.
- **PRIORITIZE DROPDOWNS**: Use 'range' for size/budget/amount estimates (e.g. $10k-). Use 'select' or 'multiselect' for all other categorizations.
- **VALID DROPDOWNS**: If you use 'select', 'multiselect', or 'range', you MUST provide an 'options' array with AT LEAST 2 concrete choices. Do NOT include 'Other' in the options array (it is automatically added if allowCustom is true). Dropdowns with 0 or 1 options are invalid.
- **HANDLE LISTS**: If you need a list of items, you MUST use 'allowMultiple: true' with 'type: text' or 'type: textarea'. Use a SINGULAR label for repeating fields (e.g., 'System' instead of 'Systems') so the UI button makes sense. NEVER generate a single 'textarea' for a list.
- Use 'textarea' ONLY for complex qualitative descriptions that cannot be categorized.
- Use 'scale' for satisfaction ratings (1-5)
- Include function-specific tool categories based on ${form1Data?.department_function || 'general operations'}
- Reference company-wide systems to understand department-specific usage

Tailor questions based on department function and capabilities:
- If engineering → ask about dev tools, CI/CD, version control, testing tools
- If sales → ask about CRM usage, sales enablement tools, prospecting tools
- If marketing → ask about marketing automation, analytics, content management
- If operations → ask about process automation, ERP modules, workflow tools
- If finance → ask about accounting software, FP&A tools, expense management
- If HR → ask about HRIS, ATS, performance management systems

Reference the department's key processes from Form 2 to ask about system support for those processes.`;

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
    prompt: `Generate Form 3: Department Systems & Tools for ${departmentName}.
Build on previous rounds' context:
Form 1: ${form1Data ? JSON.stringify(form1Data, null, 2) : 'Not provided'}
Form 2: ${form2Data ? JSON.stringify(form2Data, null, 2) : 'Not provided'}
Focus on technology stack, pain points, and improvement opportunities.
Create 5-8 questions.
Reference company systems: ${companyContext?.coreSystems?.join(', ') || 'standard business systems'}.`,
    system: systemPrompt,
  });

  return {
    id: `dept-systems-${Date.now()}`,
    ...result.object,
    generatedAt: new Date().toISOString(),
    contextUsed: ['department_name', 'form1_data', 'form2_data', 'company_context'],
    version: '1.0',
  };
}

