'use server';

import { createAdminClient } from '@/lib/supabase/admin';
import { Personnel, PersonnelInsert } from '../types';

export interface PersonnelActionResult<T = Personnel> {
  success: boolean;
  data?: T;
  error?: string;
}

export async function getPersonnelAction(companyId: string): Promise<PersonnelActionResult<Personnel[]>> {
  try {
    const supabase = createAdminClient();
    
    const { data, error } = await supabase
      .from('company_personnel' as any)
      .select('*')
      .eq('company_id', companyId)
      .order('name');

    if (error) throw error;

    const personnel: Personnel[] = ((data as any[]) || []).map((row: any) => ({
      id: row.id,
      company_id: row.company_id,
      department_id: row.department_id,
      name: row.name,
      role: row.role,
      seniority: row.seniority,
      email: row.email,
      expertise_notes: row.expertise_notes,
      created_at: row.created_at,
      updated_at: row.updated_at,
    }));

    return { success: true, data: personnel };
  } catch (error: any) {
    console.error('Failed to get personnel:', error);
    return { success: false, error: 'Failed to load personnel.' };
  }
}

export async function createPersonnelAction(personnel: PersonnelInsert): Promise<PersonnelActionResult> {
  try {
    const supabase = createAdminClient();
    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    const { data, error } = await supabase
      .from('company_personnel' as any)
      .insert({
        id,
        company_id: personnel.company_id,
        department_id: personnel.department_id || null,
        name: personnel.name,
        role: personnel.role,
        seniority: personnel.seniority || null,
        email: personnel.email || null,
        expertise_notes: personnel.expertise_notes || null,
        created_at: now,
        updated_at: now,
      })
      .select()
      .single();

    if (error) throw error;

    return { success: true, data: data as any as Personnel };
  } catch (error: any) {
    console.error('Failed to create personnel:', error);
    return { success: false, error: 'Failed to create personnel.' };
  }
}

export async function updatePersonnelAction(
  personnelId: string, 
  updates: Partial<PersonnelInsert>
): Promise<PersonnelActionResult> {
  try {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from('company_personnel' as any)
      .update(updates)
      .eq('id', personnelId)
      .select()
      .single();

    if (error) throw error;

    return { success: true, data: data as any as Personnel };
  } catch (error: any) {
    console.error('Failed to update personnel:', error);
    return { success: false, error: 'Failed to update personnel.' };
  }
}

export async function deletePersonnelAction(personnelId: string): Promise<PersonnelActionResult<null>> {
  try {
    const supabase = createAdminClient();

    const { error } = await supabase
      .from('company_personnel' as any)
      .delete()
      .eq('id', personnelId);

    if (error) throw error;

    return { success: true, data: null };
  } catch (error: any) {
    console.error('Failed to delete personnel:', error);
    return { success: false, error: 'Failed to delete personnel.' };
  }
}

export async function getPersonnelForProjectAction(projectId: string): Promise<PersonnelActionResult<Personnel[]>> {
  try {
    const supabase = createAdminClient();

    // First get project to get companyId
    const { data: project, error: pError } = await supabase
      .from('projects')
      .select('company_id')
      .eq('id', projectId)
      .single();

    if (pError || !project) throw pError || new Error('Project not found');

    const { data, error } = await supabase
      .from('company_personnel' as any)
      .select('*')
      .eq('company_id', project.company_id)
      .order('name');

    if (error) throw error;

    const personnel: Personnel[] = ((data as any[]) || []).map((row: any) => ({
      id: row.id,
      company_id: row.company_id,
      department_id: row.department_id,
      name: row.name,
      role: row.role,
      seniority: row.seniority,
      email: row.email,
      expertise_notes: row.expertise_notes,
      created_at: row.created_at as string,
      updated_at: row.updated_at,
    }));

    return { success: true, data: personnel };
  } catch (error: any) {
    console.error('Failed to get personnel for project:', error);
    return { success: false, error: 'Failed to load personnel.' };
  }
}
