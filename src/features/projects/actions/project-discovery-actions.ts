'use server';

import { createAdminClient } from '@/lib/supabase/admin';
import { generateProjectForm2 } from '../services/project-form2-generator';
import { generateProjectForm3 } from '../services/project-form3-generator';
import { DynamicFormSchema } from '@/features/dynamic-forms/types';
import { saveDynamicFormAction } from '@/features/dynamic-forms/actions/save-form';

interface ActionResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Stage 1: Save Form 1 and create a DRAFT project, then generate Form 2
 */
export async function saveProjectStep1Action(
  context: {
    companyId: string;
    departmentId?: string;
    name: string;
    description?: string;
  },
  formData: Record<string, any>
): Promise<ActionResult<{ projectId: string; nextSchema: DynamicFormSchema }>> {
  try {
    const supabase = createAdminClient();

    // 1. Create the project record in DRAFT status
    const { data: project, error: projectError } = await supabase
      .from('projects')
      .insert({
        company_id: context.companyId,
        department_id: context.departmentId,
        name: context.name,
        description: context.description,
        status: 'draft',
        form_data: { ...formData, step1_completed: true },
      } as any)
      .select()
      .single();

    if (projectError || !project) {
      throw new Error(`Failed to create draft project: ${projectError?.message}`);
    }

    // 2. Fetch company and department info for AI context
    const { data: company } = await supabase
      .from('companies')
      .select('name, industry')
      .eq('id', context.companyId)
      .single();

    let departmentName = '';
    if (context.departmentId) {
       const { data: dept } = await supabase
         .from('departments')
         .select('name')
         .eq('id', context.departmentId)
         .single();
       departmentName = dept?.name || '';
    }

    // 3. Generate Form 2
    const nextSchema = await generateProjectForm2(
      {
        projectName: context.name,
        companyName: company?.name || 'Unknown',
        industry: company?.industry || 'General',
        departmentName: departmentName,
      },
      formData
    );

    // PERSISTENCE: Save schema for Step 2
    await supabase
      .from('projects')
      .update({
        form_data: { 
          ...formData, 
          step1_completed: true,
          next_form_schema: nextSchema
        }
      })
      .eq('id', project.id);

    return { 
      success: true, 
      data: { 
        projectId: project.id, 
        nextSchema 
      } 
    };
  } catch (error: any) {
    console.error('Error in saveProjectStep1Action:', error);
    return { success: false, error: error.message || 'Failed at step 1' };
  }
}

/**
 * Stage 2: Save Form 2 and generate Form 3
 */
export async function saveProjectStep2Action(
  projectId: string,
  formData: Record<string, any>
): Promise<ActionResult<DynamicFormSchema>> {
  try {
    const supabase = createAdminClient();

    // 1. Fetch project for context
    const { data: project, error: fetchError } = await supabase
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .single();

    if (fetchError || !project) throw new Error('Project not found');

    const existingFormData = (project.form_data as Record<string, any>) || {};
    const updatedFormData = {
      ...existingFormData,
      ...formData,
      step2_completed: true,
    };

    // 2. Update project
    const { error: updateError } = await supabase
      .from('projects')
      .update({ form_data: updatedFormData })
      .eq('id', projectId);

    if (updateError) throw new Error('Failed to update project data');

    // 3. Fetch company context
    const { data: company } = await supabase
      .from('companies')
      .select('name, industry')
      .eq('id', project.company_id)
      .single();

    // 4. Generate Form 3
    const nextSchema = await generateProjectForm3(
      {
        projectName: project.name,
        companyName: company?.name || 'Unknown',
        industry: company?.industry || 'General',
      },
      existingFormData,
      formData
    );

    // PERSISTENCE: Save schema for Step 3
    await supabase
      .from('projects')
      .update({
        form_data: { 
          ...updatedFormData, 
          next_form_schema: nextSchema
        }
      })
      .eq('id', projectId);

    return { success: true, data: nextSchema };
  } catch (error: any) {
    console.error('Error in saveProjectStep2Action:', error);
    return { success: false, error: error.message || 'Failed at step 2' };
  }
}

/**
 * Stage 3: Save Form 3 and mark project as ACTIVE
 */
export async function saveProjectStep3Action(
  projectId: string,
  formData: Record<string, any>
): Promise<ActionResult<{ completed: true }>> {
  try {
    const supabase = createAdminClient();

    // 1. Fetch project
    const { data: project, error: fetchError } = await supabase
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .single();

    if (fetchError || !project) throw new Error('Project not found');

    const existingFormData = (project.form_data as Record<string, any>) || {};
    const finalFormData = {
      ...existingFormData,
      ...formData,
      step3_completed: true,
    };

    // 2. Final update - transition to active
    const { error: updateError } = await supabase
      .from('projects')
      .update({
        form_data: finalFormData,
        status: 'active',
      })
      .eq('id', projectId);

    if (updateError) throw new Error('Failed to complete project discovery');

    return { success: true, data: { completed: true } };
  } catch (error: any) {
    console.error('Error in saveProjectStep3Action:', error);
    return { success: false, error: error.message || 'Failed at step 3' };
  }
}
