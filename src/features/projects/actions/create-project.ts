'use server';

import { createClient } from '@/lib/supabase/server';
import { CreateProjectInput, Project } from '../types';

export async function createProjectAction(input: CreateProjectInput): Promise<{ success: boolean; data?: Project; error?: string }> {
  try {
    const supabase = await createClient();
    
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
      })
      .select()
      .single();

    if (projectError) throw projectError;

    const project: Project = {
      id: projectData.id,
      companyId: projectData.company_id,
      departmentId: projectData.department_id,
      name: projectData.name,
      description: projectData.description,
      status: projectData.status,
      formId: projectData.form_id,
      formData: projectData.form_data,
      createdAt: projectData.created_at,
      updatedAt: projectData.updated_at,
    };

    return { success: true, data: project };
  } catch (error) {
    console.error('Failed to create project:', error);
    return { success: false, error: 'Failed to create project' };
  }
}

export async function getProjectsAction(companyId?: string): Promise<{ success: boolean; data?: Project[]; error?: string }> {
    try {
        const supabase = await createClient();
        let query = supabase.from('projects').select('*').order('created_at', { ascending: false });
        
        if (companyId) {
            query = query.eq('company_id', companyId);
        }

        const { data, error } = await query;

        if (error) throw error;

        const projects: Project[] = (data || []).map(row => ({
            id: row.id,
            companyId: row.company_id,
            departmentId: row.department_id,
            name: row.name,
            description: row.description,
            status: row.status,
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
