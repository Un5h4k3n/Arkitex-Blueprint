'use server';

import { createClient } from '@/lib/supabase/server';
import { CompanyLookupResult } from '@/features/companies/types';

export interface CompanyActionResult<T = CompanyLookupResult> {
  success: boolean;
  data?: T;
  error?: string;
}

// Get a single company by ID
export async function getCompanyAction(companyId: string): Promise<CompanyActionResult> {
  try {
    const supabase = await createClient();
    
    const { data, error } = await supabase
      .from('companies')
      .select('*')
      .eq('id', companyId)
      .single();

    if (error) throw error;

    const company: CompanyLookupResult = {
      name: data.name,
      domain: data.domain || '',
      industry: data.industry,
      size: data.size,
      location: data.location,
      description: data.description || '',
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
    const supabase = await createClient();
    
    const { data, error } = await supabase
      .from('companies')
      .select('*')
      .order('name');

    if (error) throw error;

    const companies: CompanyLookupResult[] = (data || []).map(row => ({
      name: row.name,
      domain: row.domain || '',
      industry: row.industry,
      size: row.size,
      location: row.location,
      description: row.description || '',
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
    const supabase = await createClient();

    const updatePayload: Record<string, unknown> = {};
    if (updates.name !== undefined) updatePayload.name = updates.name;
    if (updates.domain !== undefined) updatePayload.domain = updates.domain;
    if (updates.industry !== undefined) updatePayload.industry = updates.industry;
    if (updates.size !== undefined) updatePayload.size = updates.size;
    if (updates.location !== undefined) updatePayload.location = updates.location;
    if (updates.description !== undefined) updatePayload.description = updates.description;

    const { data, error } = await supabase
      .from('companies')
      .update(updatePayload)
      .eq('id', companyId)
      .select()
      .single();

    if (error) throw error;

    const company: CompanyLookupResult = {
      name: data.name,
      domain: data.domain || '',
      industry: data.industry,
      size: data.size,
      location: data.location,
      description: data.description || '',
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
    const supabase = await createClient();

    const { error } = await supabase
      .from('companies')
      .delete()
      .eq('id', companyId);

    if (error) throw error;

    return { success: true, data: null };
  } catch (error) {
    console.error('Failed to delete company:', error);
    return { success: false, error: 'Failed to delete company' };
  }
}
