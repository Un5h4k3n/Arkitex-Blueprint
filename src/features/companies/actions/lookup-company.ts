'use server';

import { lookupCompany } from '@/lib/ai/services/company-lookup';
import { CompanyLookupResult } from '@/features/companies/types';

export async function lookupCompanyAction(query: string) {
  try {
    const result = await lookupCompany(query);
    return { success: true, data: result };
  } catch (error) {
    console.error('Company lookup failed:', error);
    return { success: false, error: 'Failed to look up company' };
  }
}
