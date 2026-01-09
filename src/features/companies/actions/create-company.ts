'use server';

import { auth } from '@clerk/nextjs/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { InsertCompany } from '@/features/companies/types';
import { revalidatePath } from 'next/cache';

export async function createCompanyAction(data: Omit<InsertCompany, 'organization_id' | 'id'>) {
  const { orgId } = await auth();

  if (!orgId) {
    return { success: false, error: 'Unauthorized: No Organization ID found' };
  }

  const supabase = createAdminClient();

  const { data: company, error } = await supabase
    .from('companies')
    .insert({
      ...data,
      organization_id: orgId,
    })
    .select()
    .single();

  if (error) {
    console.error('Failed to create company:', error);
    return { success: false, error: error.message };
  }

  revalidatePath('/dashboard');
  return { success: true, data: company };
}
