'use server';

import { createAdminClient } from '@/lib/supabase/admin';

export async function updateProjectSystemsAction(
  projectId: string,
  intendedSystems: any[]
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createAdminClient();
    
    const { error } = await supabase
      .from('projects')
      .update({ intended_systems: intendedSystems })
      .eq('id', projectId);

    if (error) {
      console.error('Failed to update project systems:', error);
      return { success: false, error: 'Failed to update systems' };
    }

    return { success: true };
  } catch (error) {
    console.error('Error in updateProjectSystemsAction:', error);
    return { success: false, error: 'Internal server error' };
  }
}
