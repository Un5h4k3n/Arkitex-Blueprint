'use server';

import { google, MODELS } from '@/lib/ai/client';
import { generateObject } from 'ai';
import { z } from 'zod';
import { DynamicFormSchema, DynamicField } from '@/features/dynamic-forms/types';

const dynamicFieldSchema = z.object({
  id: z.string(),
  type: z.enum(['text', 'textarea', 'select', 'multiselect', 'scale', 'date', 'boolean', 'range']),
  label: z.string(),
  placeholder: z.string().optional(),
  options: z.array(z.string()).optional(),
  required: z.boolean(),
  allowCustom: z.boolean().optional().describe('For selects: adds an "Other" option with text input'),
  allowMultiple: z.boolean().optional().describe('Allows user to add multiple instances of this field'),
  aiHint: z.string(),
});

const dynamicFormSchema = z.object({
  analysis: z.object({
    contextSummary: z.string().describe('Summary of existing context, noting what we already know to avoid asking redundant questions.'),
    knowledgeGaps: z.array(z.string()).describe('Specific gaps in our knowledge that this questionnaire must fill.'),
  }).describe('Internal reasoning to validate questions against existing context before generating them.'),
  title: z.string(),
  description: z.string(),
  fields: z.array(dynamicFieldSchema),
});

export interface StakeholderQuestionnaireContext {
  stakeholderName: string;
  stakeholderRole: string;
  stakeholderSeniority?: string;
  projectName: string;
  projectDescription?: string;
  companyName: string;
  companyIndustry: string;
  departmentName?: string;
  departmentType?: string;
  // New context fields
  existingInsights?: string[];
  otherStakeholders?: { name: string; role: string }[];
}

export interface QuestionnaireGenerationResult {
  success: boolean;
  data?: DynamicFormSchema;
  error?: string;
}

/**
 * Generate a role-specific questionnaire for a stakeholder
 *
 * This AI service analyzes the stakeholder's role, seniority, and project context
 * to generate a tailored set of interview questions.
 */
export async function generateStakeholderQuestionnaireAction(
  context: StakeholderQuestionnaireContext
): Promise<QuestionnaireGenerationResult> {
  try {
    const prompt = `You are generating a stakeholder interview questionnaire for a B2B project discovery process.

**Context:**
- Stakeholder: ${context.stakeholderName}
- Role: ${context.stakeholderRole}
${context.stakeholderSeniority ? `- Seniority: ${context.stakeholderSeniority}` : ''}
- Project: ${context.projectName}
${context.projectDescription ? `- Project Description: ${context.projectDescription}` : ''}
- Company: ${context.companyName} (${context.companyIndustry})
${context.departmentName ? `- Department: ${context.departmentName} (${context.departmentType || 'N/A'})` : ''}

${context.otherStakeholders && context.otherStakeholders.length > 0 ? `
**Other Stakeholders involved in this project:**
${context.otherStakeholders.map(s => `- ${s.name} (${s.role})`).join('\n')}
` : ''}

${context.existingInsights && context.existingInsights.length > 0 ? `
**Existing Project Insights (Key Findings):**
${context.existingInsights.map(i => `- ${i}`).join('\n')}
` : ''}

**Your Task:**
Generate a tailored questionnaire (8-15 questions) to interview this stakeholder. The questions should:

1. **Be role-specific**: Tailor questions to their perspective and expertise.
2. **Match seniority level**: Adjust complexity (Executive strategy vs. Tactical junior).
3. **Be CONVERSATIONAL**: Use a friendly, human-centric tone. Avoid overly clinical or robotic phrasing. 
    - Instead of "Identify the top 3-5 KPIs," use "What are the 3-5 key indicators that would tell you this project was a huge success?"
    - Avoid "State your requirements."
4. **Be discovery-focused**: Open-ended questions that uncover pain points, goals, and requirements.
5. **USE EXISTING CONTEXT AS REFERENCE**: 
    - **Avoid Redundancy**: Do not ask for basic information already covered in "Existing Project Insights" unless you are asking to VALIDATE or DEEPEN those insights.
    - **Fill Gaps**: Identify what we don't know yet based on the roles of the current stakeholder vs. "Other Stakeholders".
    - **Connect the dots**: Reference existing findings if relevant (e.g. "We've heard that [Insight X] is a major challenge. How does this specifically impact your workflow?").

6. **Use appropriate field types (PRIORITIZE DROPDOWNS):**
    - range: Use for budget sizes, timelines, headcounts, or other quantitative scopes.
    - select/multiselect: Categorization or defined choices. 
    - **VALID DROPDOWNS**: If you use 'select', 'multiselect', or 'range', you MUST provide an 'options' array with AT LEAST 2 concrete choices. Do NOT include 'Other' in the options (it is added automatically if allowCustom is true). Dropdowns with 0 or 1 options are invalid.
    - **REDUCE FREEFORM TEXT**: If a question has likely standard answers but might have unique ones, use 'type: select' and set 'allowCustom: true' instead of using a 'textarea'.
    - **HANDLE LISTS (MANDATORY)**: If you need a list of items (e.g., 'KPIs', 'Integrations', 'Requirements'), you MUST use 'allowMultiple: true' with 'type: text' or 'type: textarea'. 
        - NEVER generate a single 'textarea' for a list. 
        - Use a SINGULAR label for repeating fields (e.g., 'KPI' or 'Target Metric' instead of 'List of KPIs') so the UI button ('Add another KPI') makes sense.
    - boolean: Yes/no questions.
    - scale: Priority, satisfaction, importance ratings (1-5 or 1-10).
    - textarea: ONLY for low-structure, high-complexity qualitative exploration where structured fields + 'Other' or 'allowMultiple' would be insufficient.

6. **Include AI hints**: Each field should have an aiHint explaining what insights to extract from the response.

**Workflow**: 
First, output the 'analysis' object to summarize what you already know and what you need to ask. Then, generate the 'fields' ensuring NO duplicate questions and strict adherence to the field constraints.

Generate the questionnaire now.`;

    const { object } = await generateObject({
      model: google(MODELS.FAST),
      schema: dynamicFormSchema,
      prompt,
    });

    // Transform to DynamicFormSchema
    const schema: DynamicFormSchema = {
      id: crypto.randomUUID(),
      title: object.title,
      description: object.description,
      fields: object.fields as DynamicField[],
      generatedAt: new Date().toISOString(),
      contextUsed: [
        `Stakeholder: ${context.stakeholderName} (${context.stakeholderRole})`,
        `Project: ${context.projectName}`,
        `Company: ${context.companyName}`,
        `Insights Referenced: ${context.existingInsights?.length || 0}`,
      ],
      version: '1.0',
    };

    return { success: true, data: schema };
  } catch (error) {
    console.error('Failed to generate stakeholder questionnaire:', error);
    return {
      success: false,
      error: 'Failed to generate questionnaire. Please try again.',
    };
  }
}
