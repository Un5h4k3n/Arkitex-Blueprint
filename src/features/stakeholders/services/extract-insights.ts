'use server';

import { google } from '@ai-sdk/google';
import { generateObject } from 'ai';
import { z } from 'zod';

const MODELS = {
  FAST: 'gemini-2.0-flash',
  POWERFUL: 'gemini-1.5-pro',
};

interface InsightExtractionResult {
  insights: Array<{
    type: 'pain_point' | 'requirement' | 'opportunity' | 'constraint';
    category: 'process' | 'technical' | 'organizational' | 'compliance';
    title: string;
    description: string;
    impact: 'critical' | 'high' | 'medium' | 'low';
    confidence: number;
    evidence: string[];
  }>;
}

/**
 * Extract insights from stakeholder form responses using AI
 *
 * This analyzes all 3 forms' responses to identify:
 * - Pain points (what's not working)
 * - Requirements (what they need)
 * - Opportunities (what could be improved)
 * - Constraints (limitations, compliance, technical)
 */
export async function extractInsightsFromStakeholderForms(
  stakeholder: {
    name: string;
    role: string;
    seniority?: string | null;
  },
  formData: Record<string, any>
): Promise<InsightExtractionResult> {
  const systemPrompt = `You are an expert requirements analyst extracting key insights from stakeholder interview responses.

Stakeholder: ${stakeholder.name} (${stakeholder.role}, ${stakeholder.seniority || 'unspecified seniority'})

Interview Responses:
${JSON.stringify(formData, null, 2)}

Your task is to extract actionable insights from these responses. Categorize each insight as:

**Types:**
- pain_point: Something that's broken, inefficient, or causing problems
- requirement: Something explicitly needed or requested
- opportunity: Something that could be improved or optimized
- constraint: A limitation, compliance need, or technical restriction

**Categories:**
- process: Related to workflows, procedures, operations
- technical: Related to technology, systems, integrations
- organizational: Related to people, structure, culture
- compliance: Related to regulations, security, legal requirements

**Impact Levels:**
- critical: Blocking current work, urgent need
- high: Significant impact on efficiency or outcomes
- medium: Notable improvement or concern
- low: Nice-to-have or minor issue

For each insight:
1. Provide a clear, concise title (5-10 words)
2. Write a detailed description (2-3 sentences)
3. Assess the impact level based on the stakeholder's tone and context
4. Assign confidence (0.0-1.0) based on how explicit the insight is
5. Include evidence: direct quotes or paraphrased statements from their responses

Focus on insights that are:
- Actionable (can inform design or requirements)
- Specific (not vague generalizations)
- Backed by evidence from their responses
- Relevant to project success

Extract 5-15 insights total. Prioritize quality over quantity.`;

  const result = await generateObject({
    model: google(MODELS.POWERFUL),
    schema: z.object({
      insights: z.array(
        z.object({
          type: z.enum(['pain_point', 'requirement', 'opportunity', 'constraint']),
          category: z.enum(['process', 'technical', 'organizational', 'compliance']),
          title: z.string(),
          description: z.string(),
          impact: z.enum(['critical', 'high', 'medium', 'low']),
          confidence: z.number().min(0).max(1),
          evidence: z.array(z.string()),
        })
      ),
    }),
    prompt: `Extract key insights from this stakeholder's interview responses.
Stakeholder: ${stakeholder.name} (${stakeholder.role})
Analyze their responses across all 3 forms and identify 5-15 actionable insights.`,
    system: systemPrompt,
  });

  return result.object;
}

/**
 * Send email notification to consultant when stakeholder completes forms
 */
export async function sendCompletionNotification(
  stakeholder: {
    name: string;
    role: string;
    email: string | null;
  },
  project: {
    name: string;
    id: string;
  },
  consultantEmail: string
): Promise<void> {
  // TODO: Implement email sending with Resend or similar service
  console.log('📧 Email notification (not implemented yet):', {
    to: consultantEmail,
    subject: `Stakeholder Interview Completed: ${stakeholder.name}`,
    project: project.name,
    stakeholder: stakeholder.name,
    role: stakeholder.role,
    dashboardLink: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/projects/${project.id}/stakeholders`,
  });

  // For now, just log it
  // In production, integrate with Resend, SendGrid, or similar
}

