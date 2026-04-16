'use server';

import { google, MODELS } from '@/lib/ai/client';
import { generateObject } from 'ai';
import { z } from 'zod';
import { DynamicFormSchema } from '@/features/dynamic-forms/types';

/**
 * Generates Stakeholder Form 3 (Solution Preferences & Wrap-up)
 *
 * This final form captures:
 * - Solution preferences and constraints
 * - Technology preferences
 * - Timeline and budget constraints
 * - Risk concerns and mitigation
 * - Final thoughts and priorities
 *
 * Uses context from Forms 1 & 2
 */
export async function generateStakeholderForm3(
  stakeholder: {
    name: string;
    role: string;
    seniority?: string | null;
  },
  form1Data: Record<string, any>,
  form2Data: Record<string, any>
): Promise<DynamicFormSchema> {
  const contextSummary = `
Stakeholder Context:
- Name: ${stakeholder.name}
- Role: ${stakeholder.role}
- Seniority: ${stakeholder.seniority || 'Not specified'}

Form 1 Responses Summary:
${Object.entries(form1Data).map(([key, value]) => `- ${key}: ${JSON.stringify(value)}`).join('\n')}
Form 2 Responses Summary:
${Object.entries(form2Data).map(([key, value]) => `- ${key}: ${JSON.stringify(value)}`).join('\n')}
`;

  const systemPrompt = `You are an expert solutions consultant creating a final questionnaire to capture solution preferences and wrap up the interview.

${contextSummary}

Based on Forms 1 & 2, create Form 3 with 5-8 questions that:

1. **Solution preferences**: What kind of solution are they looking for?
   - Build vs buy vs customize
   - Cloud vs on-premise vs hybrid
   - SaaS vs custom development
   - Preferred vendors or platforms (if any)

2. **Technology constraints**: Are there technical limitations?
   - Existing tech stack to integrate with
   - Security or compliance requirements
   - Performance requirements
   - Scalability needs

3. **Timeline and budget**: Practical constraints
   - Expected timeline (6 months, 1 year, etc.)
   - Budget range or approval process
   - Internal resources available
   - External vendor dependencies

4. **Risk and concerns**: What worries them?
   - What could go wrong?
   - What are dealbreakers?
   - Change management concerns
   - Training or adoption challenges

5. **Final priorities**: Wrap-up questions
   - If you could only fix one thing, what would it be?
   - What hasn't been covered that's important?
   - Who else should we talk to?
   - Any other thoughts or concerns?

Field Guidelines:
- **Be CONVERSATIONAL**: Keep it engaging and professional.
- **PRIORITIZE DROPDOWNS**: Use 'range' for size/budget/amount estimates (e.g. $10k-). Use 'select' or 'multiselect' for all other categorizations.
- **VALID DROPDOWNS**: If you use 'select', 'multiselect', or 'range', you MUST provide an 'options' array with AT LEAST 2 concrete choices. Do NOT include 'Other' in the options array (it is automatically added if allowCustom is true). Dropdowns with 0 or 1 options are invalid.
- **HANDLE LISTS**: If you need a list of items, you MUST use 'allowMultiple: true' with 'type: text' or 'type: textarea'. Use a SINGULAR label for repeating fields (e.g., 'Risk' instead of 'Risks') so the UI button makes sense. NEVER generate a single 'textarea' for a list.
- Use 'textarea' ONLY for complex qualitative descriptions that cannot be categorized.
- Use 'scale' for priority (1-5: low to critical), satisfaction (1-5: poor to excellent).
- Keep this form shorter (5-8 questions) as they've already answered a lot
- End with an open "anything else?" question

Tailor to stakeholder context:
- If Executive → emphasize ROI, strategic fit, organizational readiness
- If Technical → emphasize architecture, integrations, technical feasibility
- If Product → emphasize user adoption, feature trade-offs, roadmap fit
- If Operations → emphasize implementation, training, change management
- If End User → emphasize usability, learning curve, support needs`;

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
    prompt: `Generate Form 3: Solution Preferences & Wrap-up for ${stakeholder.name} (${stakeholder.role}).
This is the final form in a 3-part series.
Build on their previous responses:
Form 1: ${JSON.stringify(form1Data, null, 2)}
Form 2: ${JSON.stringify(form2Data, null, 2)}
Create 5-8 questions focused on solution preferences, constraints, timeline, budget, and final thoughts.`,
    system: systemPrompt,
  });

  return {
    id: `stakeholder-form3-${Date.now()}`,
    ...result.object,
    generatedAt: new Date().toISOString(),
    contextUsed: ['stakeholder_info', 'form1_data', 'form2_data'],
    version: '1.0',
  };
}

