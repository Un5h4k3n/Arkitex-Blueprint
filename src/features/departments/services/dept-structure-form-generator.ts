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
 * Generates Department Structure Form (Form 1 of 3)
 *
 * This form captures:
 * - Department function/purpose
 * - Organizational structure (reporting lines, hierarchy level)
 * - Team size and composition overview
 * - Strategic focus areas
 * - Primary responsibilities
 * - Collaboration patterns with other departments
 *
 * Uses company context to ask relevant questions
 */
export async function generateDepartmentStructureForm(
  departmentName: string,
  departmentType?: string,
  companyContext?: {
    name: string;
    industry?: string;
    businessModel?: string;
    companyStage?: string;
  }
): Promise<DynamicFormSchema> {
  const contextSummary = companyContext
    ? `
Company Context:
- Company: ${companyContext.name}
- Industry: ${companyContext.industry || 'Not specified'}
- Business Model: ${companyContext.businessModel || 'Not specified'}
- Stage: ${companyContext.companyStage || 'Not specified'}
`
    : 'No company context available';

  const systemPrompt = `You are an expert organizational consultant creating an intelligent department structure questionnaire.

Department: ${departmentName}
Type: ${departmentType || 'Not specified'}

${contextSummary}

Create a form with 5-8 questions to understand the department's structure and organization:

1. Department function (operations, sales, engineering, support, finance, HR, etc.)
2. Primary mission/purpose (what is this department responsible for?)
3. Organizational level (executive, senior management, operational, support)
4. Reporting structure (who does this department report to?)
5. Team size and composition (number of people, key roles)
6. Strategic focus areas for next 12 months
7. Cross-functional collaboration (which departments do you work with most?)
8. Decision-making authority level (autonomous, collaborative, directive)

Field Guidelines:
- **Be CONVERSATIONAL**: Keep it engaging and professional.
- **PRIORITIZE DROPDOWNS**: Use 'range' for size/budget/amount estimates (e.g. $10k-). Use 'select' or 'multiselect' for all other categorizations.
- **VALID DROPDOWNS**: If you use 'select', 'multiselect', or 'range', you MUST provide an 'options' array with AT LEAST 2 concrete choices. Do NOT include 'Other' in the options array (it is automatically added if allowCustom is true). Dropdowns with 0 or 1 options are invalid.
- **HANDLE LISTS**: If you need a list of items, you MUST use 'allowMultiple: true' with 'type: text' or 'type: textarea'. Use a SINGULAR label for repeating fields (e.g., 'Department' instead of 'Departments') so the UI button makes sense. NEVER generate a single 'textarea' for a list.
- Use 'textarea' ONLY for complex qualitative descriptions that cannot be categorized.
- Use 'scale' for questions about autonomy, collaboration frequency (1-5)
- Make questions relevant to ${companyContext?.industry || 'general business'}
- Consider ${companyContext?.companyStage || 'established company'} stage when framing questions

For example:
- If company is a startup → ask about rapid growth challenges, wearing multiple hats
- If company is enterprise → ask about process maturity, governance structures
- If tech company → emphasize agile practices, innovation focus
- If manufacturing → emphasize operational efficiency, safety, quality

Output a form schema that feels conversational yet professional.`;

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
    prompt: `Generate Form 1: Department Structure for ${departmentName}.
Focus on understanding organizational placement, team composition, and strategic focus.
Create 5-8 questions.
Use company context (${companyContext?.industry || 'general business'}, ${companyContext?.companyStage || 'established'}) to make questions relevant.`,
    system: systemPrompt,
  });

  return {
    id: `dept-structure-${Date.now()}`,
    ...result.object,
    generatedAt: new Date().toISOString(),
    contextUsed: ['department_name', 'department_type', 'company_context'],
    version: '1.0',
  };
}

