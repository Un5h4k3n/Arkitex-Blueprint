'use server';

import { auth } from '@clerk/nextjs/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { revalidatePath } from 'next/cache';

interface CreateCompanyInput {
  name: string;
  domain?: string | null;
  industry?: string | null;
  size?: string | null;
  location?: string | null;
}

export async function createCompanyAction(data: CreateCompanyInput): Promise<{ success: boolean; data?: any; error?: string }> {
  const { orgId, userId } = await auth();

  // We need at least a userId to track who created it, but orgId can be null for personal workspace
  if (!userId) {
    return { success: false, error: 'Unauthorized: No User ID found' };
  }

  const supabase = createAdminClient();

  // Check for duplicates by name within the same org or personal space
  let query = supabase
    .from('companies')
    .select('id')
    .eq('name', data.name);
    
  if (orgId) {
    query = query.or(`organization_id.eq.${orgId},organization_id.is.null`);
  } else {
    query = query.is('organization_id', null);
  }

  const { data: existing } = await query;

  if (existing && existing.length > 0) {
    return { success: false, error: 'A company with this name already exists.' };
  }

  const id = crypto.randomUUID();

  const { data: company, error } = await supabase
    .from('companies')
    .insert({
      id,
      name: data.name,
      domain: data.domain || null,
      industry: data.industry || null,
      size: data.size || null,
      location: data.location || null,
      organization_id: orgId || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) {
    console.error('Failed to create company:', error);
    return { success: false, error: error.message };
  }

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/companies');
  return { success: true, data: company };
}
