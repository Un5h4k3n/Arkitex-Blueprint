

import { google, MODELS } from '@/lib/ai/client';
import { streamText, tool } from 'ai';
import { z } from 'zod';
import { createDepartmentAction, getDepartmentsAction } from '@/features/departments/actions/department-actions';

export const maxDuration = 30;

export async function POST(req: Request) {
  const { messages, pathname } = await req.json();

  // Extract company ID from pathname if present
  // Path format: /dashboard/companies/[id]
  const companyIdMatch = pathname?.match(/\/dashboard\/companies\/([^/]+)/);
  const companyId = companyIdMatch ? companyIdMatch[1] : null;

  const result = streamText({
    model: google(MODELS.FAST),
    messages,
    system: `You are the Arkitex Blueprint AI Assistant. 
    You help users define projects, discover requirements, and generate SOWs.
    You have access to the context of the current project and company.
    
    Current Context:
    - Path: ${pathname}
    - Company ID: ${companyId || 'None'}
    
    Be concise, helpful, and professional.`,
    tools: {
      getDepartments: tool({
        description: 'Get list of departments for the current company',
        parameters: z.object({}),
        execute: async () => {
          if (!companyId) return { error: 'No company context found' };
          return await getDepartmentsAction(companyId);
        },
      }),
      createDepartment: tool({
        description: 'Create a new department',
        parameters: z.object({
          name: z.string().describe('Name of the department'),
          type: z.enum(['department', 'division', 'agency', 'business_unit', 'subsidiary']).describe('Type of organizational unit'),
          description: z.string().optional().describe('Brief description'),
          headcount: z.number().optional().describe('Estimated headcount'),
        }),
        execute: async ({ name, type, description, headcount }) => {
          if (!companyId) return { error: 'No company context found' };
          return await createDepartmentAction({
            companyId,
            name,
            type: type as any,
            description: description || null,
            headcount: headcount || null,
          });
        },
      }),
    },
  });

  return result.toDataStreamResponse();
}
