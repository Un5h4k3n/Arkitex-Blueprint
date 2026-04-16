'use server';

import { createAdminClient } from '@/lib/supabase/admin';
import { System, SystemInsert, SystemUpdate } from '@/features/systems/types';

export interface SystemActionResult<T = System> {
  success: boolean;
  data?: T;
  error?: string;
}

// Get all systems for a company
export async function getSystemsAction(companyId: string): Promise<SystemActionResult<System[]>> {
  try {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from('systems')
      .select('*')
      .eq('company_id', companyId)
      .order('name');

    if (error) throw error;

    const systems: System[] = (data || []).map((row: any) => ({
      id: row.id,
      companyId: row.company_id,
      name: row.name,
      category: row.category as any,
      vendor: row.vendor,
      version: row.version,
      deployment: row.deployment as any,
      status: row.status as any,
      users: row.users,
      departmentIds: row.department_ids as any,
      integrations: row.integrations as any,
      apiAvailable: row.api_available,
      aiCapabilities: row.ai_capabilities as any,
      notes: row.notes,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    }));

    return { success: true, data: systems };
  } catch (error) {
    console.error('Failed to get systems:', error);
    return { success: false, error: 'Failed to load systems' };
  }
}

// Get a single system by ID
export async function getSystemAction(systemId: string): Promise<SystemActionResult> {
  try {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from('systems')
      .select('*')
      .eq('id', systemId)
      .single();

    if (error) throw error;

    const dbData = data as any;
    const system: System = {
      id: dbData.id,
      companyId: dbData.company_id,
      name: dbData.name,
      category: dbData.category as any,
      vendor: dbData.vendor,
      version: dbData.version,
      deployment: dbData.deployment as any,
      status: dbData.status as any,
      users: dbData.users,
      departmentIds: dbData.department_ids as any,
      integrations: dbData.integrations as any,
      apiAvailable: dbData.api_available,
      aiCapabilities: dbData.ai_capabilities as any,
      notes: dbData.notes,
      createdAt: new Date(dbData.created_at),
      updatedAt: new Date(dbData.updated_at),
    };

    return { success: true, data: system };
  } catch (error) {
    console.error('Failed to get system:', error);
    return { success: false, error: 'Failed to load system' };
  }
}

// Create a new system
export async function createSystemAction(system: SystemInsert): Promise<SystemActionResult> {
  try {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from('systems')
      .insert({
        company_id: system.companyId,
        name: system.name,
        category: system.category,
        vendor: system.vendor,
        version: system.version,
        deployment: system.deployment,
        status: system.status || 'active',
        users: system.users,
        department_ids: system.departmentIds as any,
        integrations: system.integrations as any,
        api_available: system.apiAvailable ?? false,
        ai_capabilities: system.aiCapabilities as any,
        notes: system.notes,
      } as any)
      .select()
      .single();

    if (error) throw error;

    const dbData = data as any;
    const created: System = {
      id: dbData.id,
      companyId: dbData.company_id,
      name: dbData.name,
      category: dbData.category as any,
      vendor: dbData.vendor,
      version: dbData.version,
      deployment: dbData.deployment as any,
      status: dbData.status as any,
      users: dbData.users,
      departmentIds: dbData.department_ids as any,
      integrations: dbData.integrations as any,
      apiAvailable: dbData.api_available,
      aiCapabilities: dbData.ai_capabilities as any,
      notes: dbData.notes,
      createdAt: new Date(dbData.created_at),
      updatedAt: new Date(dbData.updated_at),
    };

    return { success: true, data: created };
  } catch (error) {
    console.error('Failed to create system:', error);
    return { success: false, error: 'Failed to create system' };
  }
}

// Update an existing system
export async function updateSystemAction(
  systemId: string,
  updates: SystemUpdate
): Promise<SystemActionResult> {
  try {
    const supabase = createAdminClient();

    const updatePayload: Record<string, unknown> = {};
    if (updates.name !== undefined) updatePayload.name = updates.name;
    if (updates.category !== undefined) updatePayload.category = updates.category;
    if (updates.vendor !== undefined) updatePayload.vendor = updates.vendor;
    if (updates.version !== undefined) updatePayload.version = updates.version;
    if (updates.deployment !== undefined) updatePayload.deployment = updates.deployment;
    if (updates.status !== undefined) updatePayload.status = updates.status;
    if (updates.users !== undefined) updatePayload.users = updates.users;
    if (updates.departmentIds !== undefined) updatePayload.department_ids = updates.departmentIds;
    if (updates.integrations !== undefined) updatePayload.integrations = updates.integrations;
    if (updates.apiAvailable !== undefined) updatePayload.api_available = updates.apiAvailable;
    if (updates.aiCapabilities !== undefined) updatePayload.ai_capabilities = updates.aiCapabilities;
    if (updates.notes !== undefined) updatePayload.notes = updates.notes;

    const { data, error } = await supabase
      .from('systems')
      .update(updatePayload)
      .eq('id', systemId)
      .select()
      .single();

    if (error) throw error;

    const dbData = data as any;
    const updated: System = {
      id: dbData.id,
      companyId: dbData.company_id,
      name: dbData.name,
      category: dbData.category as any,
      vendor: dbData.vendor,
      version: dbData.version,
      deployment: dbData.deployment as any,
      status: dbData.status as any,
      users: dbData.users,
      departmentIds: dbData.department_ids as any,
      integrations: dbData.integrations as any,
      apiAvailable: dbData.api_available,
      aiCapabilities: dbData.ai_capabilities as any,
      notes: dbData.notes,
      createdAt: new Date(dbData.created_at),
      updatedAt: new Date(dbData.updated_at),
    };

    return { success: true, data: updated };
  } catch (error) {
    console.error('Failed to update system:', error);
    return { success: false, error: 'Failed to update system' };
  }
}

// Delete a system
export async function deleteSystemAction(systemId: string): Promise<SystemActionResult<null>> {
  try {
    const supabase = createAdminClient();

    const { error } = await supabase
      .from('systems')
      .delete()
      .eq('id', systemId);

    if (error) throw error;

    return { success: true, data: null };
  } catch (error) {
    console.error('Failed to delete system:', error);
    return { success: false, error: 'Failed to delete system' };
  }
}
