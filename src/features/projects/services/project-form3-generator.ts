'use server';

import { google, MODELS } from '@/lib/ai/client';
import { generateObject } from 'ai';
import { z } from 'zod';
import { DynamicFormSchema, DynamicField } from '@/features/dynamic-forms/types';

/**
 * Generates Project Setup Form 3 (Final Details & Constraints)
 * 
 * This final form captures:
 * - Budget and resource allocation
 * - Timeline and milestones
 * - Risk assessment and mitigation
 * - Success metrics and KPIs
 * - Communication and governance
 */
export async function generateProjectForm3(
  context: {
    projectName: string;
    companyName: string;
    industry: string;
    departmentName?: string;
  },
  form1Data: Record<string, any>,
  form2Data: Record<string, any>
): Promise<DynamicFormSchema> {
  const contextSummary = `
Project Context:
- Project Name: ${context.projectName}
- Company: ${context.companyName}
- Industry: ${context.industry}

Themes from earlier rounds:
- Scoping:
${Object.entries(form1Data).map(([key, value]) => `  - ${key}: ${JSON.stringify(value)}`).join('\n')}
- Technical:
${Object.entries(form2Data).map(([key, value]) => `  - ${key}: ${JSON.stringify(value)}`).join('\n')}
`;

  const systemPrompt = `You are an expert Project Management Consultant and Program Manager.
Your goal is to generate Step 3 (Final Details & Constraints) of a project scoping questionnaire.

${contextSummary}

Based on previous responses, create Form 3 with 6-10 questions that:

1. **Resources & Budget**:
   - What is the anticipated budget range for this phase?
   - What internal team resources (headcount) are committed?
   - Is there specialized equipment or external hosting cost to consider?

2. **Timeline & Milestones**:
   - What are the non-negotiable hard dates (e.g. trade shows, regulatory deadlines)?
   - When is the ideal "Go-Live" date?
   - What are the phase-one vs phase-two priorities?

3. **Risks & Mitigation**:
   - What are the "Project Killers" or major concerns?
   - Are there dependencies on external regulatory bodies or other inflight projects?
   - What is the organization's appetite for risk?

4. **Success Metrics & KPIs**:
   - How will we unequivocally measure the success of this project? (Be specific: "reduce churn by 10%", "automate 5 hours of manual work/week")
   - Who approves the final outcome?

5. **Communication & Governance**:
   - How frequently should stakeholders be updated?
   - What is the decision-making framework (e.g. RACI)?

Field Guidelines:
- **Be CONVERSATIONAL**: Keep it engaging and professional.
- **PRIORITIZE DROPDOWNS**: Use 'range' for Budget ($10k-$50k, etc.) and Timeline (1-3 months, etc.).
- **VALID DROPDOWNS**: If you use 'select', 'multiselect', or 'range', you MUST provide an 'options' array with AT LEAST 2 concrete choices. Do NOT include 'Other' in the options array (it is automatically added if allowCustom is true). Dropdowns with 0 or 1 options are invalid.
- **HANDLE LISTS**: If you need a list of items, you MUST use 'allowMultiple: true' with 'type: text' or 'type: textarea'. Use a SINGULAR label for repeating fields (e.g., 'Risk' instead of 'Risks') so the UI button makes sense. NEVER generate a single 'textarea' for a list.
- Use 'scale' for risk and urgency.
- Use 'textarea' for open-ended "Anything else we missed?" wrap-up.
- Keep this form slightly shorter (6-8 questions) as they have already answered two rounds.`;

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
    prompt: `Generate Project Setup Form 3: Final Details for "${context.projectName}".
This is the final round. Focus on budget, timeline, risk, and KPIs.
Context from previous rounds: ${JSON.stringify({ form1: form1Data, form2: form2Data }, null, 2)}`,
    system: systemPrompt,
  });

  return {
    id: `project-form3-${crypto.randomUUID()}`,
    ...result.object,
    generatedAt: new Date().toISOString(),
    contextUsed: ['project_context', 'history_data'],
    version: '1.0',
    fields: result.object.fields.map(f => ({
      ...f,
      id: f.id || crypto.randomUUID(),
    })) as DynamicField[],
  };
}
