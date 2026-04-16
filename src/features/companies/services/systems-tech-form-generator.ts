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
 * Generates Systems & Technology Form (Form 2 of 3)
 *
 * This form captures:
 * - Core business systems (CRM, ERP, HRIS, etc.)
 * - Technology stack maturity
 * - Integration landscape
 * - Cloud vs on-premise deployment
 * - Key system pain points
 * - Technology investment priorities
 *
 * Uses context from Form 1 to ask relevant questions
 */
export async function generateSystemsTechForm(
  companyName: string,
  industry?: string,
  form1Data?: Record<string, any>
): Promise<DynamicFormSchema> {
  const contextSummary = `
Form 1 Responses Summary:
${form1Data ? Object.entries(form1Data).map(([key, value]) => `- ${key}: ${JSON.stringify(value)}`).join('\n') : 'Not specified'}
`;

  const systemPrompt = `You are an expert technology consultant creating an intelligent systems inventory questionnaire.

Company Context:
- Name: ${companyName}
- Industry: ${industry || 'Not specified'}

${contextSummary}

Create a form with 5-8 questions to understand the company's technology landscape:
1. Core business systems in use (CRM, ERP, HRIS, Finance, Project Management, etc.)
2. Technology maturity level (1-5 scale: legacy → modern)
3. Deployment model (on-premise, cloud, hybrid)
4. Integration capabilities (manual processes, point-to-point, API-driven, enterprise service bus, etc.)
5. Data management approach (siloed, partially integrated, centralized)
6. Technology pain points (performance issues, lack of integration, outdated systems, etc.)
7. IT team structure (in-house, outsourced, hybrid)
8. Technology investment priorities for next 12-24 months

Field Guidelines:
- **Be CONVERSATIONAL**: Keep it engaging and professional.
- **PRIORITIZE DROPDOWNS**: Use 'range' for size/budget/amount estimates (e.g. $10k-). Use 'select' or 'multiselect' for all other categorizations.
- **VALID DROPDOWNS**: If you use 'select', 'multiselect', or 'range', you MUST provide an 'options' array with AT LEAST 2 concrete choices. Do NOT include 'Other' in the options array (it is automatically added if allowCustom is true). Dropdowns with 0 or 1 options are invalid.
- **HANDLE LISTS**: If you need a list of items, you MUST use 'allowMultiple: true' with 'type: text' or 'type: textarea'. Use a SINGULAR label for repeating fields (e.g., 'System' instead of 'Systems') so the UI button makes sense. NEVER generate a single 'textarea' for a list.
- Use 'textarea' ONLY for complex qualitative descriptions that cannot be categorized.
- Use SCALE for maturity assessments (1-5)
- Include industry-specific system options based on ${industry || 'general business'}
- Make the form feel like a natural discovery conversation

Use the Form 1 context to ask relevant follow-up questions.
For example, if they're focused on "digital transformation", emphasize modern tech stack questions.`;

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
    prompt: `Generate Form 2: Systems & Technology for ${companyName}.
Build on Form 1 responses: ${form1Data ? JSON.stringify(form1Data, null, 2) : 'Not provided'}.
Create 5-8 personalized questions focused on technology stack, system integration, and IT maturity.`,
    system: systemPrompt,
  });

  return {
    id: `systems-tech-${Date.now()}`,
    ...result.object,
    generatedAt: new Date().toISOString(),
    contextUsed: ['company_name', 'industry', 'form1_data'],
    version: '1.0',
  };
}

