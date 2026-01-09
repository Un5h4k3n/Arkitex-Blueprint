'use server';

import { createClient } from '@/lib/supabase/server';
import { Department, DepartmentInsert, DepartmentUpdate } from '@/features/departments/types';

export interface DepartmentActionResult<T = Department> {
  success: boolean;
  data?: T;
  error?: string;
}

// Get all departments for a company
export async function getDepartmentsAction(companyId: string): Promise<DepartmentActionResult<Department[]>> {
  try {
    const supabase = await createClient();
    
    const { data, error } = await supabase
      .from('departments')
      .select('*')
      .eq('company_id', companyId)
      .order('name');

    if (error) throw error;

    // Transform snake_case to camelCase
    const departments: Department[] = (data || []).map(row => ({
      id: row.id,
      companyId: row.company_id,
      name: row.name,
      type: row.type,
      parentId: row.parent_id,
      contactName: row.contact_name,
      contactEmail: row.contact_email,
      budget: row.budget,
      headcount: row.headcount,
      description: row.description,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    }));

    return { success: true, data: departments };
  } catch (error) {
    console.error('Failed to get departments:', error);
    return { success: false, error: 'Failed to load departments' };
  }
}

// Create a new department
export async function createDepartmentAction(department: DepartmentInsert): Promise<DepartmentActionResult> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('departments')
      .insert({
        company_id: department.companyId,
        name: department.name,
        type: department.type,
        parent_id: department.parentId,
        contact_name: department.contactName,
        contact_email: department.contactEmail,
        budget: department.budget,
        headcount: department.headcount,
        description: department.description,
      })
      .select()
      .single();

    if (error) throw error;

    const created: Department = {
      id: data.id,
      companyId: data.company_id,
      name: data.name,
      type: data.type,
      parentId: data.parent_id,
      contactName: data.contact_name,
      contactEmail: data.contact_email,
      budget: data.budget,
      headcount: data.headcount,
      description: data.description,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at),
    };

    return { success: true, data: created };
  } catch (error) {
    console.error('Failed to create department:', error);
    return { success: false, error: 'Failed to create department' };
  }
}

// Update an existing department
export async function updateDepartmentAction(
  departmentId: string, 
  updates: DepartmentUpdate
): Promise<DepartmentActionResult> {
  try {
    const supabase = await createClient();

    const updatePayload: Record<string, unknown> = {};
    if (updates.name !== undefined) updatePayload.name = updates.name;
    if (updates.type !== undefined) updatePayload.type = updates.type;
    if (updates.parentId !== undefined) updatePayload.parent_id = updates.parentId;
    if (updates.contactName !== undefined) updatePayload.contact_name = updates.contactName;
    if (updates.contactEmail !== undefined) updatePayload.contact_email = updates.contactEmail;
    if (updates.budget !== undefined) updatePayload.budget = updates.budget;
    if (updates.headcount !== undefined) updatePayload.headcount = updates.headcount;
    if (updates.description !== undefined) updatePayload.description = updates.description;

    const { data, error } = await supabase
      .from('departments')
      .update(updatePayload)
      .eq('id', departmentId)
      .select()
      .single();

    if (error) throw error;

    const updated: Department = {
      id: data.id,
      companyId: data.company_id,
      name: data.name,
      type: data.type,
      parentId: data.parent_id,
      contactName: data.contact_name,
      contactEmail: data.contact_email,
      budget: data.budget,
      headcount: data.headcount,
      description: data.description,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at),
    };

    return { success: true, data: updated };
  } catch (error) {
    console.error('Failed to update department:', error);
    return { success: false, error: 'Failed to update department' };
  }
}

// Delete a department
export async function deleteDepartmentAction(departmentId: string): Promise<DepartmentActionResult<null>> {
  try {
    const supabase = await createClient();

    const { error } = await supabase
      .from('departments')
      .delete()
      .eq('id', departmentId);

    if (error) throw error;

    return { success: true, data: null };
  } catch (error) {
    console.error('Failed to delete department:', error);
    return { success: false, error: 'Failed to delete department' };
  }
}
