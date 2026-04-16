'use server';

import { createAdminClient } from '@/lib/supabase/admin';
import { Stakeholder, StakeholderInsert, StakeholderUpdate } from '@/features/stakeholders/types';
import { updatePersonnelAction } from '@/features/personnel/actions/personnel-actions';

export interface StakeholderActionResult<T = Stakeholder> {
  success: boolean;
  data?: T;
  error?: string;
}

// Get all stakeholders for a project
export async function getStakeholdersAction(projectId: string): Promise<StakeholderActionResult<Stakeholder[]>> {
  try {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from('stakeholders')
      .select('*')
      .eq('project_id', projectId)
      .order('created_at');

    if (error) throw error;

    const stakeholders: Stakeholder[] = (data || []).map((row: any) => ({
      id: row.id,
      projectId: row.project_id as string,
      personnelId: row.personnel_id,
      name: row.name,
      role: row.role as string,
      email: row.email,
      departmentId: row.department_id,
      seniority: row.seniority as any,
      involvementLevel: row.involvement_level as any,
      notes: row.notes,
      formId: row.form_id,
      formData: row.form_data as any,
      interviewStatus: row.interview_status as any,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    }));

    return { success: true, data: stakeholders };
  } catch (error) {
    console.error('Failed to get stakeholders:', error);
    return { success: false, error: 'Failed to load stakeholders' };
  }
}

// Get a single stakeholder by ID
export async function getStakeholderAction(stakeholderId: string): Promise<StakeholderActionResult> {
  try {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from('stakeholders')
      .select('*')
      .eq('id', stakeholderId)
      .single();

    if (error) throw error;

    const dbData = data as any;
    const stakeholder: Stakeholder = {
      id: dbData.id,
      projectId: dbData.project_id,
      personnelId: dbData.personnel_id,
      name: dbData.name,
      role: dbData.role,
      email: dbData.email,
      departmentId: dbData.department_id,
      seniority: dbData.seniority,
      involvementLevel: dbData.involvement_level,
      notes: dbData.notes,
      formId: dbData.form_id,
      formData: dbData.form_data,
      interviewStatus: dbData.interview_status,
      createdAt: new Date(dbData.created_at),
      updatedAt: new Date(dbData.updated_at),
    };


    return { success: true, data: stakeholder };
  } catch (error) {
    console.error('Failed to get stakeholder:', error);
    return { success: false, error: 'Failed to load stakeholder' };
  }
}

// Create a new stakeholder
export async function createStakeholderAction(stakeholder: StakeholderInsert): Promise<StakeholderActionResult> {
  try {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from('stakeholders')
      .insert({
        project_id: stakeholder.projectId,
        personnel_id: stakeholder.personnelId || null,
        name: stakeholder.name,
        role: stakeholder.role,
        email: stakeholder.email,
        department_id: stakeholder.departmentId,
        seniority: stakeholder.seniority,
        involvement_level: stakeholder.involvementLevel,
        notes: stakeholder.notes,
        form_id: stakeholder.formId,
        form_data: stakeholder.formData as any,
        interview_status: stakeholder.interviewStatus || 'pending',
      } as any)
      .select()
      .single();

    if (error) throw error;

    const dbData = data as any;
    const created: Stakeholder = {
      id: dbData.id,
      projectId: dbData.project_id,
      personnelId: dbData.personnel_id,
      name: dbData.name,
      role: dbData.role,
      email: dbData.email,
      departmentId: dbData.department_id,
      seniority: dbData.seniority,
      involvementLevel: dbData.involvement_level,
      notes: dbData.notes,
      formId: dbData.form_id,
      formData: dbData.form_data,
      interviewStatus: dbData.interview_status,
      createdAt: new Date(dbData.created_at),
      updatedAt: new Date(dbData.updated_at),
    };

    return { success: true, data: created };
  } catch (error) {
    console.error('Failed to create stakeholder:', error);
    return { success: false, error: 'Failed to create stakeholder' };
  }
}

// Update an existing stakeholder
export async function updateStakeholderAction(
  stakeholderId: string,
  updates: StakeholderUpdate
): Promise<StakeholderActionResult> {
  try {
    const supabase = createAdminClient();

    const updatePayload: Record<string, unknown> = {};
    if (updates.personnelId !== undefined) updatePayload.personnel_id = updates.personnelId;
    if (updates.name !== undefined) updatePayload.name = updates.name;
    if (updates.role !== undefined) updatePayload.role = updates.role;
    if (updates.email !== undefined) updatePayload.email = updates.email;
    if (updates.departmentId !== undefined) updatePayload.department_id = updates.departmentId;
    if (updates.seniority !== undefined) updatePayload.seniority = updates.seniority;
    if (updates.involvementLevel !== undefined) updatePayload.involvement_level = updates.involvementLevel;
    if (updates.notes !== undefined) updatePayload.notes = updates.notes;
    if (updates.formId !== undefined) updatePayload.form_id = updates.formId;
    if (updates.formData !== undefined) updatePayload.form_data = updates.formData;
    if (updates.interviewStatus !== undefined) updatePayload.interview_status = updates.interviewStatus;

    const { data: current, error: currentErr } = await supabase
      .from('stakeholders')
      .select('*')
      .eq('id', stakeholderId)
      .single();

    const { data, error } = await supabase
      .from('stakeholders')
      .update(updatePayload)
      .eq('id', stakeholderId)
      .select()
      .single();

    if (error) throw error;

    // Sync back to personnel table if applicable
    const personnelId = updatePayload.personnel_id || (current as any)?.personnel_id;
    if (personnelId) {
      const personnelUpdates: Record<string, any> = {};
      if (updates.name !== undefined) personnelUpdates.name = updates.name;
      if (updates.role !== undefined) personnelUpdates.role = updates.role;
      if (updates.email !== undefined) personnelUpdates.email = updates.email;
      if (updates.seniority !== undefined) personnelUpdates.seniority = updates.seniority;
      
      if (Object.keys(personnelUpdates).length > 0) {
        await updatePersonnelAction(personnelId as string, personnelUpdates);
      }
    }

    const dbData = data as any;
    const updated: Stakeholder = {
      id: dbData.id,
      projectId: dbData.project_id,
      personnelId: dbData.personnel_id,
      name: dbData.name,
      role: dbData.role,
      email: dbData.email,
      departmentId: dbData.department_id,
      seniority: dbData.seniority,
      involvementLevel: dbData.involvement_level,
      notes: dbData.notes,
      formId: dbData.form_id,
      formData: dbData.form_data,
      interviewStatus: dbData.interview_status,
      createdAt: new Date(dbData.created_at),
      updatedAt: new Date(dbData.updated_at),
    };

    return { success: true, data: updated };
  } catch (error) {
    console.error('Failed to update stakeholder:', error);
    return { success: false, error: 'Failed to update stakeholder' };
  }
}

// Delete a stakeholder
export async function deleteStakeholderAction(stakeholderId: string): Promise<StakeholderActionResult<null>> {
  try {
    const supabase = createAdminClient();

    const { error } = await supabase
      .from('stakeholders')
      .delete()
      .eq('id', stakeholderId);

    if (error) throw error;

    return { success: true, data: null };
  } catch (error) {
    console.error('Failed to delete stakeholder:', error);
    return { success: false, error: 'Failed to delete stakeholder' };
  }
}
