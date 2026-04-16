'use server';

import { createAdminClient } from '@/lib/supabase/admin';
import { DynamicFormSchema } from '../types';

export async function getDynamicFormAction(formId: string): Promise<{
  success: boolean;
  data?: DynamicFormSchema;
  error?: string;
}> {
  try {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from('dynamic_forms')
      .select('*')
      .eq('id', formId)
      .single();

    if (error) throw error;

    // Extract the schema from the stored data
    const schema: DynamicFormSchema = data.schema as any as DynamicFormSchema;

    return { success: true, data: schema };
  } catch (error) {
    console.error('Failed to get dynamic form:', error);
    return { success: false, error: 'Failed to load form schema' };
  }
}
