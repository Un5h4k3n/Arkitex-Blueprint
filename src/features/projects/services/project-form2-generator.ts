'use server';

import { google, MODELS } from '@/lib/ai/client';
import { generateObject } from 'ai';
import { z } from 'zod';
import { DynamicFormSchema, DynamicField } from '@/features/dynamic-forms/types';

/**
 * Generates Project Setup Form 2 (Deep Dive)
 * 
 * This form builds on Form 1 (initial scoping) to:
 * - Define detailed technical requirements
 * - Explore integration points and dependencies
 * - Map out key user personas and user journeys
 * - Identify security, compliance, and infrastructure needs
 */
export async function generateProjectForm2(
  context: {
    projectName: string;
    companyName: string;
    industry: string;
    departmentName?: string;
  },
  form1Data: Record<string, any>
): Promise<DynamicFormSchema> {
  const contextSummary = `
Project Context:
- Project Name: ${context.projectName}
- Company: ${context.companyName}
- Industry: ${context.industry}
${context.departmentName ? `- Department: ${context.departmentName}` : ''}

Form 1 Responses (Initial Scoping):
${Object.entries(form1Data).map(([key, value]) => `- ${key}: ${JSON.stringify(value)}`).join('\n')}
`;

  const systemPrompt = `You are an expert Project Management Consultant and Technical Architect.
Your goal is to generate Step 2 (Deep Dive) of a project scoping questionnaire.

${contextSummary}

Based on Form 1 responses, create Form 2 with 6-10 questions that:

1. **Detailed Technical Requirements**: If they mentioned specific technologies or high-level goals, explore them.
   - What existing systems must this connect to?
   - What are the critical performance or availability triggers?
   - What data sources are involved and what is their volume?

2. **Integration & Dependencies**:
   - Identify specific API needs or legacy system migrations.
   - What external vendors or third-party services are involved?
   - Are there hardware dependencies?

3. **User Personas & Journeys**:
   - Who are the different types of users?
   - What are their primary actions in the system?
   - Are there specific accessibility or localization needs?

4. **Security & Compliance**:
   - What regulatory frameworks apply (GDPR, HIPAA, SOC2)?
   - What are the data retention or residency requirements?
   - What level of authentication and authorization is needed?

Field Guidelines:
- **Be CONVERSATIONAL**: Use a friendly, human-centric tone.
- **PRIORITIZE DROPDOWNS**: Use 'range' for estimates. Use 'select' or 'multiselect' for categories.
- **VALID DROPDOWNS**: If you use 'select', 'multiselect', or 'range', you MUST provide an 'options' array with AT LEAST 2 concrete choices. Do NOT include 'Other' in the options array (it is automatically added if allowCustom is true). Dropdowns with 0 or 1 options are invalid.
- **HANDLE LISTS**: If you need a list of items, you MUST use 'allowMultiple: true' with 'type: text' or 'type: textarea'. Use a SINGULAR label for repeating fields (e.g., 'System' instead of 'Systems') so the UI button makes sense. NEVER generate a single 'textarea' for a list.
- Use 'textarea' ONLY for complex qualitative descriptions.
- Reference specific answers from Form 1 to make questions feel personalized.

Create 6-10 questions that move the project from "Idea" toward "Blueprint".`;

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
    prompt: `Generate Project Setup Form 2: Deep Dive for "${context.projectName}".
Build on these initial responses: ${JSON.stringify(form1Data, null, 2)}.
Create 6-10 personalized questions focused on technical depth, integrations, and user personas.`,
    system: systemPrompt,
  });

  return {
    id: `project-form2-${crypto.randomUUID()}`,
    ...result.object,
    generatedAt: new Date().toISOString(),
    contextUsed: ['project_context', 'form1_data'],
    version: '1.0',
    fields: result.object.fields.map(f => ({
      ...f,
      id: f.id || crypto.randomUUID(),
    })) as DynamicField[],
  };
}
