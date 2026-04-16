'use server';

import { auth } from '@clerk/nextjs/server';
import { createAdminClient } from '@/lib/supabase/admin';

export interface Bookmark {
  id: string;
  userId: string;
  organizationId?: string;
  targetType: 'company' | 'project';
  targetId: string;
  createdAt: string;
}

export async function toggleBookmarkAction(targetId: string, targetType: 'company' | 'project'): Promise<{ success: boolean; bookmarked?: boolean; error?: string }> {
  try {
    const { userId, orgId } = await auth();
    if (!userId) return { success: false, error: 'Unauthorized' };

    const supabase = createAdminClient();

    // Check if it already exists
    const { data: existing } = await supabase
      .from('user_bookmarks')
      .select('id')
      .eq('user_id', userId)
      .eq('target_type', targetType)
      .eq('target_id', targetId)
      .single();

    if (existing) {
      // Remove it
      const { error } = await supabase
        .from('user_bookmarks')
        .delete()
        .eq('id', existing.id)
        
      if (error) throw error;
      return { success: true, bookmarked: false };
    } else {
      // Create it
      const { error } = await supabase
        .from('user_bookmarks')
        .insert({
          user_id: userId,
          organization_id: orgId || null,
          target_type: targetType,
          target_id: targetId
        });

      if (error) throw error;
      return { success: true, bookmarked: true };
    }

  } catch (error: any) {
    console.error('Failed to toggle bookmark:', error);
    return { success: false, error: 'Failed to toggle bookmark' };
  }
}

export async function getBookmarksAction(): Promise<{ success: boolean; data?: Bookmark[]; error?: string }> {
  try {
    const { userId } = await auth();
    if (!userId) return { success: false, error: 'Unauthorized' };

    const supabase = createAdminClient();
    
    // RLS will normally filter, but since we are using AdminClient in server actions we must be explicit
    const { data, error } = await supabase
      .from('user_bookmarks')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    const bookmarks: Bookmark[] = (data || []).map(row => ({
      id: row.id,
      userId: row.user_id,
      organizationId: row.organization_id || undefined,
      targetType: row.target_type as 'company' | 'project',
      targetId: row.target_id,
      createdAt: row.created_at
    }));

    return { success: true, data: bookmarks };
  } catch (error: any) {
    console.error('Failed to get bookmarks:', error);
    return { success: false, error: 'Failed to load bookmarks' };
  }
}
