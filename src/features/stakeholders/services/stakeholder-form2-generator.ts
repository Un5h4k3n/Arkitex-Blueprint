'use server';

import { google, MODELS } from '@/lib/ai/client';
import { generateObject } from 'ai';
import { z } from 'zod';
import { DynamicFormSchema } from '@/features/dynamic-forms/types';

/**
 * Generates Stakeholder Form 2 (Deep Dive Follow-up)
 *
 * This form builds on Form 1 responses to:
 * - Explore pain points in detail
 * - Understand workflows and processes
 * - Identify specific challenges and blockers
 * - Capture detailed requirements
 * - Understand success criteria
 *
 * Uses context from Form 1 and stakeholder role
 */
export async function generateStakeholderForm2(
  stakeholder: {
    name: string;
    role: string;
    seniority?: string | null;
  },
  form1Data: Record<string, any>
): Promise<DynamicFormSchema> {
  const contextSummary = `
Stakeholder Context:
- Name: ${stakeholder.name}
- Role: ${stakeholder.role}
- Seniority: ${stakeholder.seniority || 'Not specified'}

Form 1 Responses Summary:
${Object.entries(form1Data).map(([key, value]) => `- ${key}: ${JSON.stringify(value)}`).join('\n')}
`;

  const systemPrompt = `You are an expert business analyst creating a deep-dive follow-up questionnaire.

${contextSummary}

Based on Form 1 responses, create Form 2 with 6-10 questions that:

1. **Follow up on Form 1 pain points**: If they mentioned challenges, dig deeper
   - What's the root cause?
   - How much time/money does this cost?
   - What have they tried before?
   - How critical is solving this?

2. **Explore workflows in detail**: If they described processes, understand them fully
   - Step-by-step current process
   - Where do bottlenecks occur?
   - Who else is involved?
   - What tools are used at each step?

3. **Capture specific requirements**: Based on their role and Form 1 responses
   - Must-have vs nice-to-have features
   - Technical constraints or preferences
   - Integration needs
   - Compliance or security requirements

4. **Understand success metrics**: How will they measure success?
   - KPIs and metrics
   - Time savings expected
   - Cost reduction targets
   - Quality improvements

5. **Identify stakeholder relationships**: Who else should be involved?
   - Who approves decisions?
   - Who uses the solution daily?
   - Who maintains it?

Field Guidelines:
- **Be CONVERSATIONAL**: Keep it engaging and professional.
- **PRIORITIZE DROPDOWNS**: Use 'range' for size/budget/amount estimates (e.g. $10k-). Use 'select' or 'multiselect' for all other categorizations.
- **VALID DROPDOWNS**: If you use 'select', 'multiselect', or 'range', you MUST provide an 'options' array with AT LEAST 2 concrete choices. Do NOT include 'Other' in the options array (it is automatically added if allowCustom is true). Dropdowns with 0 or 1 options are invalid.
- **HANDLE LISTS**: If you need a list of items, you MUST use 'allowMultiple: true' with 'type: text' or 'type: textarea'. Use a SINGULAR label for repeating fields (e.g., 'Feature' instead of 'Features') so the UI button makes sense. NEVER generate a single 'textarea' for a list.
- Use 'textarea' ONLY for complex qualitative descriptions that cannot be categorized.
- Use 'scale' for priority (1-5: low to critical), satisfaction (1-5: poor to excellent).
- Reference specific answers from Form 1 to make questions feel personalized.

Tailor questions based on role:
- If Executive → focus on ROI, strategic impact, budget, timeline
- If Technical Lead → focus on architecture, integrations, technical debt, scalability
- If Product Manager → focus on user needs, feature prioritization, roadmap
- If Operations → focus on efficiency, automation, process optimization
- If End User → focus on daily workflows, usability, pain points`;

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
    prompt: `Generate Form 2: Deep Dive Follow-up for ${stakeholder.name} (${stakeholder.role}).
Build on their Form 1 responses: ${JSON.stringify(form1Data, null, 2)}.
Create 6-10 personalized questions that explore their pain points, workflows, and requirements in detail.`,
    system: systemPrompt,
  });

  return {
    id: `stakeholder-form2-${Date.now()}`,
    ...result.object,
    generatedAt: new Date().toISOString(),
    contextUsed: ['stakeholder_info', 'form1_data'],
    version: '1.0',
  };
}

