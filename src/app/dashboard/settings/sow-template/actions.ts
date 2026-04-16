'use server';

import { createAdminClient } from '@/lib/supabase/admin';
import { revalidatePath } from 'next/cache';

export async function saveSowTemplate(name: string, fileData: string) {
  try {
    const supabase = createAdminClient();

    // The trigger will automatically deactivate other templates when is_active = true
    const { data, error } = await supabase
      .from('sow_templates')
      .insert({
        name,
        file_data: fileData,
        is_active: true
      })
      .select()
      .single();

    if (error) throw error;

    revalidatePath('/dashboard/settings/sow-template');
    return { success: true, data };
  } catch (error: any) {
    console.error('Error saving SOW template:', error);
    return { success: false, error: error.message };
  }
}

export async function getActiveSowTemplate() {
    try {
        const supabase = createAdminClient();
        const { data, error } = await supabase
          .from('sow_templates')
          .select('id, name, created_at')
          .eq('is_active', true)
          .single();
    
        if (error && error.code !== 'PGRST116') throw error; // PGRST116 is not found
    
        return { success: true, template: data };
    } catch(err: any) {
        return { success: false, error: err.message };
    }
}

export async function getTemplateData(id: string) {
    try {
        const supabase = createAdminClient();
        const { data, error } = await supabase
          .from('sow_templates')
          .select('file_data, name')
          .eq('id', id)
          .single();
    
        if (error) throw error;
    
        return { success: true, data };
    } catch(err: any) {
        return { success: false, error: err.message };
    }
}
