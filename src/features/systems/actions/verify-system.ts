'use server';

import { google } from '@ai-sdk/google';
import { generateObject } from 'ai';
import { z } from 'zod';
import { SystemCategory } from '../types';

const MODELS = {
  FAST: 'gemini-2.0-flash',
};

export async function verifySystemAction(vendor: string, product: string) {
  const systemPrompt = `You are a technical analyst expert in Enterprise IT infrastructure, SaaS platforms, and software integrations.
Your goal is to verify if a provided Vendor and Product exist and provide structured technical metadata about them.

If the product is well-known, provide accurate details. If it's ambiguous, give your best estimate based on the names.`;

  try {
    const { object } = await generateObject({
      model: google(MODELS.FAST),
      system: systemPrompt,
      schema: z.object({
        isValid: z.boolean().describe('Whether this vendor and product pair seems legitimate and existing.'),
        suggestedCategory: z.enum(['crm', 'erp', 'hrms', 'identity', 'cloud', 'database', 'analytics', 'communication', 'productivity', 'security', 'ecm', 'custom', 'other']).describe('The most appropriate category for this system.'),
        apiAvailable: z.boolean().describe('Whether this product typically offers a public API for integrations.'),
        shortDescription: z.string().describe('A 1-sentence technical summary of what this system does.'),
        confidence: z.number().min(0).max(1).describe('Your confidence level in this verification.'),
      }),
      prompt: `Verify the following system:
Vendor: ${vendor}
Product: ${product}`,
    });

    return { success: true, data: object };
  } catch (error: any) {
    console.error('System Verification Error:', error);
    return { success: false, error: error.message || 'Failed to verify system' };
  }
}
