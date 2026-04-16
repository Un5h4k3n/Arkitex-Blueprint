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
 * Generates Compliance & Standards Form (Form 3 of 3)
 *
 * This form captures:
 * - Regulatory compliance requirements (HIPAA, GDPR, SOC2, PCI-DSS, etc.)
 * - Industry-specific standards
 * - Data governance policies
 * - Security certifications
 * - Audit requirements
 * - Compliance maturity level
 *
 * Uses context from Forms 1 & 2 to ask relevant questions
 */
export async function generateComplianceForm(
  companyName: string,
  industry?: string,
  form1Data?: Record<string, any>,
  form2Data?: Record<string, any>
): Promise<DynamicFormSchema> {
  const contextSummary = `
Form 1 Responses Summary:
${form1Data ? Object.entries(form1Data).map(([key, value]) => `- ${key}: ${JSON.stringify(value)}`).join('\n') : 'Not specified'}

Form 2 Responses Summary:
${form2Data ? Object.entries(form2Data).map(([key, value]) => `- ${key}: ${JSON.stringify(value)}`).join('\n') : 'Not specified'}
`;

  const systemPrompt = `You are an expert compliance consultant creating an intelligent compliance & standards questionnaire.

Company Context:
- Name: ${companyName}
- Industry: ${industry || 'Not specified'}

${contextSummary}

Create a form with 5-8 questions to understand the company's compliance and standards requirements:

1. Applicable regulatory frameworks (HIPAA, GDPR, CCPA, SOC2, PCI-DSS, ISO 27001, etc.)
   - Be industry-specific: Healthcare → HIPAA, Finance → PCI-DSS, Tech → SOC2/GDPR
2. Current compliance status (not compliant, in progress, compliant, certified)
3. Data residency requirements (where data must be stored geographically)
4. Security certifications held or pursued (ISO 27001, SOC2 Type II, etc.)
5. Audit frequency and type (internal, external, third-party)
6. Data privacy requirements (retention policies, right to deletion, consent management)
7. Industry-specific standards (FINRA, FDA, FedRAMP, etc. based on industry)
8. Compliance pain points (lack of documentation, audit failures, resource constraints, etc.)

Field Guidelines:
- **Be CONVERSATIONAL**: Keep it engaging and professional.
- **PRIORITIZE DROPDOWNS**: Use 'range' for size/budget/amount estimates (e.g. $10k-). Use 'select' or 'multiselect' for all other categorizations.
- **VALID DROPDOWNS**: If you use 'select', 'multiselect', or 'range', you MUST provide an 'options' array with AT LEAST 2 concrete choices. Do NOT include 'Other' in the options array (it is automatically added if allowCustom is true). Dropdowns with 0 or 1 options are invalid.
- **HANDLE LISTS**: If you need a list of items, you MUST use 'allowMultiple: true' with 'type: text' or 'type: textarea'. Use a SINGULAR label for repeating fields (e.g., 'Standard' instead of 'Standards') so the UI button makes sense. NEVER generate a single 'textarea' for a list.
- Use 'textarea' ONLY for complex qualitative descriptions that cannot be categorized.
- Use CHECKBOX for binary compliance requirements
- Include industry-specific options based on ${industry || 'general business'}
- Use the geographic scope from Form 1 to suggest relevant data residency questions

Tailor questions based on:
- If healthcare → emphasize HIPAA, patient data protection
- If finance → emphasize PCI-DSS, SOX, financial data security
- If international → emphasize GDPR, data residency
- If SaaS/tech → emphasize SOC2, ISO 27001`;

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
    prompt: `Generate Form 3: Compliance & Standards for ${companyName}.
Build on context from previous rounds:
Form 1: ${form1Data ? JSON.stringify(form1Data, null, 2) : 'Not provided'}
Form 2: ${form2Data ? JSON.stringify(form2Data, null, 2) : 'Not provided'}
Create 5-8 questions.
Be industry-specific based on ${industry || 'general business'}.`,
    system: systemPrompt,
  });

  return {
    id: `compliance-standards-${Date.now()}`,
    ...result.object,
    generatedAt: new Date().toISOString(),
    contextUsed: ['company_name', 'industry', 'form1_data', 'form2_data'],
    version: '1.0',
  };
}

