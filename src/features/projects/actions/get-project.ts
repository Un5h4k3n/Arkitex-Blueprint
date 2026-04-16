'use server';

import { createAdminClient } from '@/lib/supabase/admin';
import { Project } from '../types';

export async function getProjectByIdAction(projectId: string): Promise<{ success: boolean; data?: Project; error?: string }> {
  try {
    const supabase = createAdminClient();
    
    const { data: projectData, error } = await supabase
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return { success: false, error: 'Project not found' };
      }
      throw error;
    }

    if (!projectData) {
      return { success: false, error: 'Project not found' };
    }

    const projectDataRaw = projectData as any;
    const project: Project = {
      id: projectDataRaw.id,
      companyId: projectDataRaw.company_id,
      departmentId: projectDataRaw.department_id as string | undefined,
      name: projectDataRaw.name,
      description: projectDataRaw.description,
      status: projectDataRaw.status as any,
      formId: projectDataRaw.form_id,
      formData: projectDataRaw.form_data,
      intendedSystems: projectDataRaw.intended_systems || [],
      synthesisStatus: projectDataRaw.synthesis_status || 'pending',
      synthesisData: projectDataRaw.synthesis_data,
      createdAt: projectDataRaw.created_at,
      updatedAt: projectDataRaw.updated_at,
    };

    return { success: true, data: project };
  } catch (error: any) {
    console.error('Failed to get project:', error);
    return { success: false, error: 'Failed to retrieve project' };
  }
}
