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
  id?: string;
  setup_completed?: boolean;
  setup_progress?: {
    form1: boolean;
    form2: boolean;
    form3: boolean;
  };
  metadata?: Record<string, any>;
  compliance_standards?: any[];
}
