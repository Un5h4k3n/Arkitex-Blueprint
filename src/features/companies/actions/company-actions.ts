'use server';

import { auth } from '@clerk/nextjs/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { CompanyLookupResult } from '@/features/companies/types';

export interface CompanyActionResult<T = CompanyLookupResult> {
  success: boolean;
  data?: T;
  error?: string;
}

// Get a single company by ID
export async function getCompanyAction(companyId: string): Promise<CompanyActionResult> {
  try {
    const { orgId } = await auth();
    const supabase = createAdminClient();
    
    let query = supabase.from('companies').select('*').eq('id', companyId);
    
    if (orgId) {
      query = query.or(`organization_id.eq.${orgId},organization_id.is.null`);
    } else {
      query = query.is('organization_id', null);
    }

    const { data, error } = await query.single();

    if (error) throw error;

    const row = data as any;
    const company: CompanyLookupResult = {
      id: row.id,
      name: row.name,
      domain: row.domain || '',
      industry: row.industry,
      size: row.size,
      location: row.location,
      description: '',
      confidence: 1,
    };

    return { success: true, data: company };
  } catch (error) {
    console.error('Failed to get company:', error);
    return { success: false, error: 'Failed to load company' };
  }
}

// Get all companies for the current organization
export async function getCompaniesAction(): Promise<CompanyActionResult<CompanyLookupResult[]>> {
  try {
    const { orgId } = await auth();
    const supabase = createAdminClient();
    
    let query = supabase.from('companies').select('*');
    
    if (orgId) {
      query = query.or(`organization_id.eq.${orgId},organization_id.is.null`);
    } else {
      query = query.is('organization_id', null);
    }

    const { data, error } = await query.order('name');

    if (error) throw error;

    const companies: CompanyLookupResult[] = (data as any[] || []).map(row => ({
      id: row.id,
      name: row.name,
      domain: row.domain || '',
      industry: row.industry,
      size: row.size,
      location: row.location,
      description: '',
      confidence: 1,
    }));

    return { success: true, data: companies };
  } catch (error) {
    console.error('Failed to get companies:', error);
    return { success: false, error: 'Failed to load companies' };
  }
}

// Update a company
export async function updateCompanyAction(
  companyId: string, 
  updates: Partial<CompanyLookupResult>
): Promise<CompanyActionResult> {
  try {
    const { orgId } = await auth();
    const supabase = createAdminClient();

    const updatePayload: Record<string, unknown> = {};
    if (updates.name !== undefined) updatePayload.name = updates.name;
    if (updates.domain !== undefined) updatePayload.domain = updates.domain;
    if (updates.industry !== undefined) updatePayload.industry = updates.industry;
    if (updates.size !== undefined) updatePayload.size = updates.size;
    if (updates.location !== undefined) updatePayload.location = updates.location;

    let query = supabase
      .from('companies')
      .update(updatePayload as any)
      .eq('id', companyId);
    
    if (orgId) {
      query = query.or(`organization_id.eq.${orgId},organization_id.is.null`);
    } else {
      query = query.is('organization_id', null);
    }

    const { data, error } = await query.select().single();

    if (error) throw error;

    const row = data as any;
    const company: CompanyLookupResult = {
      id: row.id,
      name: row.name,
      domain: row.domain || '',
      industry: row.industry,
      size: row.size,
      location: row.location,
      description: '',
      confidence: 1,
    };

    return { success: true, data: company };
  } catch (error) {
    console.error('Failed to update company:', error);
    return { success: false, error: 'Failed to update company' };
  }
}

// Delete a company
export async function deleteCompanyAction(companyId: string): Promise<CompanyActionResult<null>> {
  try {
    const { orgId } = await auth();
    const supabase = createAdminClient();

    let query = supabase
      .from('companies')
      .delete()
      .eq('id', companyId);
      
    if (orgId) {
      query = query.or(`organization_id.eq.${orgId},organization_id.is.null`);
    } else {
      query = query.is('organization_id', null);
    }

    const { error } = await query;

    if (error) throw error;

    return { success: true, data: null };
  } catch (error) {
    console.error('Failed to delete company:', error);
    return { success: false, error: 'Failed to delete company' };
  }
}
