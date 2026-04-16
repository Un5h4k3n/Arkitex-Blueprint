'use server';

import { createAdminClient } from '@/lib/supabase/admin';

interface CreateInsightParams {
  projectId: string;
  organizationId: string;
  content: string;
  source: string;
  stakeholderId?: string;
  extractedFrom?: 'stakeholder_form' | 'discovery_chat' | 'manual';
  confidence?: number;
}

interface ActionResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Create a new insight in the database
 */
export async function createInsightAction(
  params: CreateInsightParams
): Promise<ActionResult<{ id: string }>> {
  try {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from('insights')
      .insert({
        project_id: params.projectId,
        organization_id: params.organizationId,
        content: params.content,
        source: params.source,
        stakeholder_id: params.stakeholderId || null,
        extracted_from: params.extractedFrom || null,
        confidence: params.confidence || 0.8,
      })
      .select('id')
      .single();

    if (error) {
      console.error('Error creating insight:', error);
      return { success: false, error: error.message };
    }

    return { success: true, data: { id: data.id } };
  } catch (error) {
    console.error('Error creating insight:', error);
    return { success: false, error: 'Failed to create insight' };
  }
}

/**
 * Get all insights for a project
 */
export async function getInsightsAction(
  projectId: string
): Promise<ActionResult<any[]>> {
  try {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from('insights')
      .select('*')
      .eq('project_id', projectId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching insights:', error);
      return { success: false, error: error.message };
    }

    return { success: true, data: data || [] };
  } catch (error) {
    console.error('Error fetching insights:', error);
    return { success: false, error: 'Failed to fetch insights' };
  }
}
