import { Database } from '@/lib/supabase/types';

export type Company = Database['public']['Tables']['companies']['Row'];
export type InsertCompany = Database['public']['Tables']['companies']['Insert'];
export type UpdateCompany = Database['public']['Tables']['companies']['Update'];

export interface CompanyLookupResult {
  name: string;
  domain: string;
  industry: string | null;
  size: string | null;
  location: string | null;
  description?: string;
  confidence: number;
}
