'use server';

import { createAdminClient } from '@/lib/supabase/admin';
import { DynamicFormSchema } from '../types';

export async function saveDynamicFormAction(schema: DynamicFormSchema): Promise<{ success: boolean; data?: { id: string }; error?: string }> {
  console.log('[saveDynamicFormAction] starting with schema:', JSON.stringify(schema, null, 2));
  try {
    const supabase = createAdminClient();
    
    // Insert form schema
    console.log('[saveDynamicFormAction] inserting into dynamic_forms');
    const { data, error } = await supabase
      .from('dynamic_forms')
      .insert({
        title: schema.title,
        description: schema.description,
        schema: schema, // Store full JSON
        context_used: schema.contextUsed,
      } as any)
      .select('id')
      .single();

    console.log('[saveDynamicFormAction] insert result:', { data, error });

    if (error) throw error;

    return { success: true, data: { id: data.id } };
  } catch (error: any) {
    console.error('[saveDynamicFormAction] caught exception:', error);
    return { success: false, error: `Failed to save form schema. Database Error: ${error?.message || error?.details || JSON.stringify(error)}` };
  }
}
