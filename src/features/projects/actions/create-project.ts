'use server';

import { createAdminClient } from '@/lib/supabase/admin';
import { CreateProjectInput, Project } from '../types';

export async function createProjectAction(input: CreateProjectInput): Promise<{ success: boolean; data?: Project; error?: string }> {
  try {
    const supabase = createAdminClient();
    
    // In a real app, we would authenticate and check permissions here
    
    // Insert project
    const { data: projectData, error: projectError } = await supabase
      .from('projects')
      .insert({
        company_id: input.companyId,
        department_id: input.departmentId,
        name: input.name,
        description: input.description,
        status: 'draft',
        form_id: input.formId,
        form_data: input.formData, // JSONB
      } as any)
      .select()
      .single();

    if (projectError) throw projectError;

    const projectDataRaw = projectData as any;
    const project: Project = {
      id: projectDataRaw.id,
      companyId: projectDataRaw.company_id,
      departmentId: projectDataRaw.department_id as string | undefined, // align with interface
      name: projectDataRaw.name,
      description: projectDataRaw.description,
      status: projectDataRaw.status as any,
      formId: projectDataRaw.form_id,
      formData: projectDataRaw.form_data,
      createdAt: projectDataRaw.created_at,
      updatedAt: projectDataRaw.updated_at,
    };

    return { success: true, data: project };
  } catch (error: any) {
    console.error('Failed to create project. Full Error Details:');
    if (error.code || error.message || error.details) {
       console.error(JSON.stringify(error, null, 2));
    } else {
       console.error(error);
    }
    return { success: false, error: `Failed to create project. Database Error: ${error?.message || error?.details || JSON.stringify(error)}` };
  }
}

export async function getProjectsAction(companyIds?: string | string[]): Promise<{ success: boolean; data?: Project[]; error?: string }> {
    try {
        const supabase = createAdminClient();
        let query = supabase.from('projects').select('*').order('created_at', { ascending: false });
        
        if (companyIds) {
            if (Array.isArray(companyIds)) {
                if (companyIds.length > 0) {
                    query = query.in('company_id', companyIds);
                } else {
                    // Empty array, return empty quickly
                    return { success: true, data: [] };
                }
            } else {
                query = query.eq('company_id', companyIds);
            }
        }

        const { data, error } = await query;

        if (error) throw error;

        const projects: Project[] = (data || []).map((row: any) => ({
            id: row.id,
            companyId: row.company_id,
            departmentId: row.department_id,
            name: row.name,
            description: row.description,
            status: row.status as any,
            formId: row.form_id,
            formData: row.form_data,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
        }));

        return { success: true, data: projects };

    } catch (error) {
        console.error('Failed to get projects:', error);
        return { success: false, error: 'Failed to get projects' };
    }
}
