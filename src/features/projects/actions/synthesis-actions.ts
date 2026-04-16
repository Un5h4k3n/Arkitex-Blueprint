'use server';

import { createAdminClient } from '@/lib/supabase/admin';
import { synthesizeProjectRequirements } from '../services/synthesis-service';

export async function executeProjectSynthesisAction(projectId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createAdminClient();

    // Set processing status
    await supabase.from('projects')
      .update({ synthesis_status: 'processing' })
      .eq('id', projectId);

    // 1. Fetch Project
    const { data: project, error: projErr } = await supabase
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .single();

    if (projErr || !project) throw new Error('Project not found');

    // 2. Fetch Insights (Includes Stakeholder and Manual insights)
    const { data: insights } = await supabase
      .from('insights')
      .select('*')
      .eq('project_id', projectId);

    const manualInsights = insights?.filter(i => i.extracted_from === 'manual') || [];
    const stakeholderInsights = insights?.filter(i => i.extracted_from === 'stakeholder_form') || [];

    // Execute AI Service
    const synthesisResult = await synthesizeProjectRequirements({
      projectName: project.name,
      projectDescription: project.description,
      projectScoping: project.form_data,
      intendedSystems: project.intended_systems || [],
      projectSources: manualInsights,
      stakeholderInsights: stakeholderInsights
    });

    if (!synthesisResult.success) {
      // Mark as failed
      await supabase.from('projects')
        .update({ synthesis_status: 'failed' })
        .eq('id', projectId);
      return { success: false, error: synthesisResult.error };
    }

    // Save synthesis result
    await supabase.from('projects')
      .update({
        synthesis_status: 'completed',
        synthesis_data: synthesisResult.data
      })
      .eq('id', projectId);

    return { success: true };
  } catch (error: any) {
    console.error('Action Error executeProjectSynthesisAction:', error);
    
    // Mark as failed
    const supabase = createAdminClient();
    await supabase.from('projects')
      .update({ synthesis_status: 'failed' })
      .eq('id', projectId);

    return { success: false, error: error.message || 'Internal Server Error' };
  }
}

export async function updateProjectSynthesisDataAction(projectId: string, updates: any): Promise<{success: boolean, error?: string}> {
    try {
        const supabase = createAdminClient();
        
        // 1. Fetch current synthesis data
        const { data: project } = await supabase
            .from('projects')
            .select('synthesis_data')
            .eq('id', projectId)
            .single();

        if (!project || !project.synthesis_data) throw new Error('Synthesis data not found');

        // 2. Merge update
        const updatedData = {
           ...project.synthesis_data,
           ...updates
        };

        const { error } = await supabase
            .from('projects')
            .update({ synthesis_data: updatedData })
            .eq('id', projectId);

        if (error) throw error;
        
        return { success: true };
    } catch(err: any) {
        return { success: false, error: err.message };
    }
}
