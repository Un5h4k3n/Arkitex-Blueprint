export interface Personnel {
  id: string;
  company_id: string;
  department_id?: string | null;
  name: string;
  role: string;
  seniority?: 'executive' | 'senior' | 'mid' | 'junior' | 'external' | null;
  email?: string | null;
  expertise_notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface PersonnelInsert {
  company_id: string;
  department_id?: string | null;
  name: string;
  role: string;
  seniority?: 'executive' | 'senior' | 'mid' | 'junior' | 'external' | null;
  email?: string | null;
  expertise_notes?: string | null;
}
