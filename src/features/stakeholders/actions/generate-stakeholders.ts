'use server';

import { createAdminClient } from '@/lib/supabase/admin';
import { getProjectByIdAction } from '@/features/projects/actions/get-project';
import { getPersonnelAction, Personnel } from '@/features/personnel';
import { generateObject } from 'ai';
import { google } from '@/lib/ai/client';
import { z } from 'zod';
import { StakeholderInsert } from '../types';

export async function generateStakeholdersAction(projectId: string): Promise<{ success: boolean; data?: StakeholderInsert[]; error?: string }> {
  try {
    const supabase = createAdminClient();
    
    // 1. Get Project context
    const { data: project } = await getProjectByIdAction(projectId);
    if (!project) throw new Error('Project not found');

    // 2. Fetch Grounding Context: Company Personnel
    const { data: personnelList } = await getPersonnelAction(project.companyId);
    const hasPersonnel = personnelList && personnelList.length > 0;

    let personnelContextStr = '';
    if (hasPersonnel) {
      personnelContextStr = personnelList.map(p => 
        `- ${p.name} (${p.role}${p.department_id ? ', Dept ID: ' + p.department_id : ''}${p.seniority ? ', Seniority: ' + p.seniority : ''})\n  Expertise: ${p.expertise_notes || 'N/A'}`
      ).join('\n');
    }

    // 3. Query Gemini to generate stakeholders based on the project scope and personnel context
    const promptContext = `
      You are an expert enterprise business analyst and solutions architect.
      We are configuring stakeholders for a new project: "${project.name}"
      Description: ${project.description || 'N/A'}
      
      Here are the scoping answers determined so far (in JSON format):
      ${JSON.stringify(project.formData || {}, null, 2)}
      
      ${hasPersonnel 
        ? `CRITICAL INSTRUCTION: You MUST select stakeholders ONLY from the following official company personnel directory. Do not invent fictitious names under any circumstances.
          If no personnel fits a crucial required role, you MUST output the name EXACTLY as "TBD - [Role]" (e.g. "TBD - Chief Technical Officer").
          
          Company Personnel Directory:
          ${personnelContextStr}`
        : `CRITICAL INSTRUCTION: There is NO personnel directory provided. You MUST NOT invent any fictitious human names (e.g., do not use John Doe, Jane Smith, etc.). For all required stakeholders, you MUST output the name EXACTLY as "TBD - [Role]" (e.g. "TBD - Compliance Lead").`}
      
      Based on this information, suggest the top 4-6 stakeholders who NEED to be interviewed to gather comprehensive technical and business requirements.
      Make sure to include a mix of executive sponsors, technical leads, and end-users, aligning exactly with the scope provided.
    `;

    const result = await generateObject({
      model: google('gemini-2.0-flash'),
      output: 'array',
      schema: z.object({
        name: z.string().describe(hasPersonnel ? 'Must be an exact name from the Directory or match the format "TBD - [Role]" exactly.' : 'Must match the format "TBD - [Role]" exactly. DO NOT use human names.'),
        role: z.string().describe('The organizational role or title.'),
        seniority: z.enum(['executive', 'senior', 'mid', 'junior', 'external']).optional().describe('Applicable seniority level.'),
        involvementLevel: z.enum(['primary', 'secondary', 'advisory', 'reviewer']).describe('Expected involvement in the project.'),
        notes: z.string().describe('A brief explanation (1-2 sentences) of WHY this person must be interviewed and what perspective they bring.'),
      }),
      prompt: promptContext,
    });

    if (!result.object || result.object.length === 0) {
      throw new Error('AI failed to generate stakeholders.');
    }

    // 4. Prepare inserts
    const inserts: StakeholderInsert[] = result.object.map(sh => {
      // Find matching personnel to link ID (only if Name matches safely and not Pending)
      let personnelId: string | undefined = undefined;
      if (hasPersonnel && !sh.name.startsWith('TBD')) {
        const match = personnelList.find(p => p.name.toLowerCase() === sh.name.toLowerCase());
        if (match) personnelId = match.id;
      }

      return {
        projectId: project.id,
        personnelId,
        name: sh.name,
        role: sh.role,
        seniority: sh.seniority || 'mid',
        involvementLevel: sh.involvementLevel,
        notes: sh.notes,
        interviewStatus: 'pending',
      };
    });

    // 5. Insert into the DB
    const dbInserts = inserts.map(sh => ({
      project_id: sh.projectId,
      personnel_id: sh.personnelId || null,
      name: sh.name,
      role: sh.role,
      seniority: sh.seniority,
      involvement_level: sh.involvementLevel,
      notes: sh.notes,
      interview_status: sh.interviewStatus,
    }));

    const { error: insertError } = await supabase
      .from('stakeholders')
      .insert(dbInserts as any[]);

    if (insertError) {
      console.error('Failed to insert generated stakeholders:', insertError);
      throw insertError;
    }

    return { success: true, data: inserts };
  } catch (error: any) {
    console.error('Failed to generate stakeholders with AI:', error);
    return { success: false, error: error.message || 'Operation failed' };
  }
}
