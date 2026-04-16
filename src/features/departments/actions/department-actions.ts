'use server';

import { createAdminClient } from '@/lib/supabase/admin';
import { Department, DepartmentInsert, DepartmentUpdate } from '@/features/departments/types';

export interface DepartmentActionResult<T = Department> {
  success: boolean;
  data?: T;
  error?: string;
}

// Get all departments for a company
export async function getDepartmentsAction(companyId: string): Promise<DepartmentActionResult<Department[]>> {
  try {
    const supabase = createAdminClient();
    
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
      type: (row as Record<string, unknown>).type as Department['type'] || 'department',
      parentId: (row as Record<string, unknown>).parent_id as string | null,
      contactName: (row as Record<string, unknown>).contact_name as string | null,
      contactEmail: (row as Record<string, unknown>).contact_email as string | null,
      budget: (row as Record<string, unknown>).budget as number | null,
      headcount: (row as Record<string, unknown>).headcount as number | null,
      description: (row as Record<string, unknown>).description as string | null,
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
    const supabase = createAdminClient();

    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    const { data, error } = await supabase
      .from('departments')
      .insert({
        id,
        company_id: department.companyId,
        name: department.name,
        type: department.type || 'department',
        parent_id: department.parentId || null,
        contact_name: department.contactName || null,
        contact_email: department.contactEmail || null,
        budget: department.budget ?? null,
        headcount: department.headcount ?? null,
        description: department.description || null,
        created_at: now,
        updated_at: now,
      } as any)
      .select()
      .single();

    if (error) throw error;

    const created: Department = {
      id: data.id,
      companyId: data.company_id,
      name: data.name,
      type: (data as Record<string, unknown>).type as Department['type'] || 'department',
      parentId: (data as Record<string, unknown>).parent_id as string | null,
      contactName: (data as Record<string, unknown>).contact_name as string | null,
      contactEmail: (data as Record<string, unknown>).contact_email as string | null,
      budget: (data as Record<string, unknown>).budget as number | null,
      headcount: (data as Record<string, unknown>).headcount as number | null,
      description: (data as Record<string, unknown>).description as string | null,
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
    const supabase = createAdminClient();

    const updatePayload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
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
      .update(updatePayload as any)
      .eq('id', departmentId)
      .select()
      .single();

    if (error) throw error;

    const updated: Department = {
      id: data.id,
      companyId: data.company_id,
      name: data.name,
      type: (data as Record<string, unknown>).type as Department['type'] || 'department',
      parentId: (data as Record<string, unknown>).parent_id as string | null,
      contactName: (data as Record<string, unknown>).contact_name as string | null,
      contactEmail: (data as Record<string, unknown>).contact_email as string | null,
      budget: (data as Record<string, unknown>).budget as number | null,
      headcount: (data as Record<string, unknown>).headcount as number | null,
      description: (data as Record<string, unknown>).description as string | null,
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
    const supabase = createAdminClient();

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
