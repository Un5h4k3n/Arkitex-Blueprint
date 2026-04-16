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
 * Generates Company Basics Form (Form 1 of 3)
 *
 * This form captures:
 * - Business model (B2B, B2C, B2B2C, marketplace, etc.)
 * - Market position (startup, growth, mature, enterprise)
 * - Revenue model (subscription, transaction, licensing, etc.)
 * - Strategic goals (expand market, improve efficiency, digital transformation, etc.)
 * - Geographic scope (local, regional, national, international)
 */
export async function generateCompanyBasicsForm(
  companyName: string,
  industry?: string,
  existingData?: Record<string, any>
): Promise<DynamicFormSchema> {
  const systemPrompt = `You are an expert business analyst creating an intelligent questionnaire.

Company Context:
- Name: ${companyName}
- Industry: ${industry || 'Not specified'}

Create a form with 5-8 questions to understand the company's basics:
1. Business model (B2B, B2C, B2B2C, marketplace, platform, etc.)
2. Company stage (startup, growth, mature, enterprise)
3. Revenue model (subscription, transaction, licensing, advertising, hybrid, etc.)
4. Primary strategic goals (expand market share, improve efficiency, digital transformation, etc.)
5. Geographic scope (local, regional, national, international, global)
6. Key differentiators (what makes this company unique)
7. Target customer segments
8. Major challenges currently facing the business

Field Guidelines:
- **Be CONVERSATIONAL**: Keep it engaging and professional.
- **PRIORITIZE DROPDOWNS**: Use 'range' for size/budget/amount estimates (e.g. $10k-). Use 'select' or 'multiselect' for all other categorizations.
- **VALID DROPDOWNS**: If you use 'select', 'multiselect', or 'range', you MUST provide an 'options' array with AT LEAST 2 concrete choices. Do NOT include 'Other' in the options array (it is automatically added if allowCustom is true). Dropdowns with 0 or 1 options are invalid.
- **HANDLE LISTS**: If you need a list of items, you MUST use 'allowMultiple: true' with 'type: text' or 'type: textarea'. Use a SINGULAR label for repeating fields (e.g., 'Goal' instead of 'Goals') so the UI button makes sense. NEVER generate a single 'textarea' for a list.
- Use 'textarea' ONLY for complex qualitative descriptions that cannot be categorized.
- Use SCALE for maturity/satisfaction questions (1-5)
- Each field should extract actionable business intelligence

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
    prompt: `Generate Form 1: Company Basics for ${companyName}.
Focus on understanding the core business model, market position, and strategic direction.
Create 5-8 questions.`,
    system: systemPrompt,
  });

  return {
    id: `company-basics-${Date.now()}`,
    ...result.object,
    generatedAt: new Date().toISOString(),
    contextUsed: ['company_name', 'industry'],
    version: '1.0',
  };
}

