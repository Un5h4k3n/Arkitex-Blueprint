'use server';

import { createClient } from '@/lib/supabase/server';
import { DynamicFormSchema } from '../types';

export async function saveDynamicFormAction(schema: DynamicFormSchema): Promise<{ success: boolean; data?: { id: string }; error?: string }> {
  try {
    const supabase = await createClient();
    
    // Insert form schema
    const { data, error } = await supabase
      .from('dynamic_forms')
      .insert({
        title: schema.title,
        description: schema.description,
        schema: schema, // Store full JSON
        context_used: schema.contextUsed,
      })
      .select('id')
      .single();

    if (error) throw error;

    return { success: true, data: { id: data.id } };
  } catch (error) {
    console.error('Failed to save dynamic form:', error);
    return { success: false, error: 'Failed to save form schema' };
  }
}
