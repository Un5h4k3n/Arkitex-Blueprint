'use server';

import { google, MODELS } from '@/lib/ai/client';
import { generateObject } from 'ai';
import { z } from 'zod';
import { DynamicField } from '../types';

export async function autofillFieldsAction(
  formTitle: string,
  contextUsed: string[],
  fieldsToFill: DynamicField[]
): Promise<Record<string, any>> {
  if (!fieldsToFill || fieldsToFill.length === 0) {
    return {};
  }

  // Generate dynamic Zod Schema with `.describe()` for AI awareness
  const shape: Record<string, any> = {};

  fieldsToFill.forEach((field) => {
    let validator: z.ZodTypeAny;

    const baseDescription = `Question: ${field.label}. ${field.description || ''} ${field.aiHint || ''}`;

    switch (field.type) {
      case 'text':
      case 'textarea':
        validator = z.string()
          .describe(`${baseDescription}. Provide a detailed text answer.`);
        break;
      
      case 'select':
      case 'range':
        validator = z.string()
          .describe(`${baseDescription}. MUST be exactly one of these options: [${field.options?.join(', ')}]`);
        break;
      
      case 'multiselect':
        validator = z.array(z.string())
          .describe(`${baseDescription}. Select zero or more applicable items from: [${field.options?.join(', ')}]`);
        break;
      
      case 'scale':
        validator = z.number()
          .describe(`${baseDescription}. Pick a number between ${field.min || 1} and ${field.max || 5}.`);
        break;
      
      case 'boolean':
        validator = z.boolean()
          .describe(`${baseDescription}.`);
        break;
      
      case 'date':
        validator = z.string()
          .describe(`${baseDescription}. Provide an ISO date string (YYYY-MM-DD).`);
        break;
      
      default:
        validator = z.string().describe(baseDescription);
    }

    // Handle multi-instance (repeating fields)
    if (field.allowMultiple) {
      validator = z.array(validator)
        .describe(`${baseDescription}. Provide a list (array) of zero or more appropriate values.`);
    }

    // Always make it optional so the AI doesn't crash if it absolutely can't guess,
    // though we instruct it to try its best.
    shape[field.id] = validator.optional();
  });

  const dynamicZodSchema = z.object(shape);

  const contextBlock = contextUsed && contextUsed.length > 0 
    ? `Context:\n${contextUsed.map(c => `- ${c}`).join('\n')}` 
    : 'No prior context available.';

  const systemPrompt = `You are an intelligent data-entry assistant.
Your job is to auto-fill a questionnaire titled: "${formTitle}".

${contextBlock}

Instructions:
1. Make your best educated guess for the requested fields based on the Context.
2. If the context does not explicitly provide the answer, use your broad industry knowledge to infer a highly plausible, standard answer. Do not leave it blank if possible.
3. For multiselect/select/range fields, you MUST choose from the provided options array verbatim. Do not invent options.
4. For fields where 'allowMultiple' is true, provide a LIST (array) of items. Each item should be a succinct, individual response.
5. Provide realistic, professional business responses.`;

  try {
    const result = await generateObject({
      model: google(MODELS.FAST),
      schema: dynamicZodSchema,
      prompt: 'Please fill out the following fields with your best inferences.',
      system: systemPrompt,
    });

    return result.object;
  } catch (error) {
    console.error('Failed to autofill fields:', error);
    throw new Error('Failed to generate autofill responses.');
  }
}
