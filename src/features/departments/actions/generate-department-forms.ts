'use server';

import { createAdminClient } from '@/lib/supabase/admin';
import { generateDepartmentStructureForm } from '../services/dept-structure-form-generator';
import { generateDepartmentCapabilitiesForm } from '../services/dept-capabilities-form-generator';
import { generateDepartmentSystemsForm } from '../services/dept-systems-form-generator';
import { DynamicFormSchema } from '@/features/dynamic-forms/types';

interface ActionResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Generate and return Department Form 1 (Structure)
 */
export async function generateDepartmentForm1Action(
  departmentId: string
): Promise<ActionResult<DynamicFormSchema>> {
  try {
    const supabase = createAdminClient();

    // Fetch department with company context
    const { data, error: deptError } = await supabase
      .from('departments')
      .select('*, companies(*)')
      .eq('id', departmentId)
      .single();
    const department = data as any;

    if (deptError || !department) {
      return { success: false, error: 'Department not found' };
    }

    const company = department.companies as any;

    if (!company) {
      return { success: false, error: 'Department is not associated with a valid company' };
    }

    // Build company context from metadata
    const companyContext = {
      name: company.name || 'Unknown Company',
      industry: company.industry,
      businessModel: company.metadata?.business_model,
      companyStage: company.metadata?.company_stage,
    };

    // Generate form
    const formSchema = await generateDepartmentStructureForm(
      department.name,
      department.type,
      companyContext
    );

    return { success: true, data: formSchema };
  } catch (error) {
    console.error('Error generating department form 1:', error);
    return { success: false, error: 'Failed to generate form' };
  }
}

/**
 * Save Department Form 1 responses and generate Form 2
 */
export async function saveDepartmentForm1Action(
  departmentId: string,
  formData: Record<string, any>
): Promise<ActionResult<DynamicFormSchema>> {
  try {
    const supabase = createAdminClient();

    // Fetch department with company
    const { data, error: deptError } = await supabase
      .from('departments')
      .select('*, companies(*)')
      .eq('id', departmentId)
      .single();
    const department = data as any;

    if (deptError || !department) {
      return { success: false, error: 'Department not found' };
    }

    const company = department.companies as any;

    // Update department with Form 1 data
    const { error: updateError } = await supabase
      .from('departments')
      .update({
        metadata: formData,
        setup_progress: {
          ...department.setup_progress,
          form1: true,
        },
      } as any)
      .eq('id', departmentId);

    if (updateError) {
      return { success: false, error: 'Failed to save form data' };
    }

    // Build company context
    const companyContext = {
      name: company.name,
      industry: company.industry,
    };

    // Generate Form 2
    const form2Schema = await generateDepartmentCapabilitiesForm(
      department.name,
      department.type,
      formData,
      companyContext
    );

    return { success: true, data: form2Schema };
  } catch (error) {
    console.error('Error saving department form 1:', error);
    return { success: false, error: 'Failed to save form' };
  }
}

/**
 * Save Department Form 2 responses and generate Form 3
 */
export async function saveDepartmentForm2Action(
  departmentId: string,
  formData: Record<string, any>
): Promise<ActionResult<DynamicFormSchema>> {
  try {
    const supabase = createAdminClient();

    // Fetch department with company
    const { data, error: deptError } = await supabase
      .from('departments')
      .select('*, companies(*)')
      .eq('id', departmentId)
      .single();
    const department = data as any;

    if (deptError || !department) {
      return { success: false, error: 'Department not found' };
    }

    const company = department.companies as any;

    // Extract capabilities array from Form 2
    const capabilities = formData.core_capabilities || formData.capabilities || [];

    // Merge Form 2 data into metadata
    const updatedMetadata = {
      ...department.metadata,
      ...formData,
    };

    // Update department with Form 2 data
    const { error: updateError } = await supabase
      .from('departments')
      .update({
        metadata: updatedMetadata,
        capabilities: capabilities,
        setup_progress: {
          ...department.setup_progress,
          form2: true,
        },
      } as any)
      .eq('id', departmentId);

    if (updateError) {
      return { success: false, error: 'Failed to save form data' };
    }

    // Build company context with systems if available
    const companyContext = {
      name: company.name,
      industry: company.industry,
      coreSystems: company.metadata?.core_systems || [],
    };

    // Generate Form 3
    const form3Schema = await generateDepartmentSystemsForm(
      department.name,
      department.metadata,
      formData,
      companyContext
    );

    return { success: true, data: form3Schema };
  } catch (error) {
    console.error('Error saving department form 2:', error);
    return { success: false, error: 'Failed to save form' };
  }
}

/**
 * Save Department Form 3 responses and complete setup
 */
export async function saveDepartmentForm3Action(
  departmentId: string,
  formData: Record<string, any>
): Promise<ActionResult<{ completed: true }>> {
  try {
    const supabase = createAdminClient();

    // Fetch department
    const { data, error: deptError } = await supabase
      .from('departments')
      .select('*')
      .eq('id', departmentId)
      .single();
    const department = data as any;

    if (deptError || !department) {
      return { success: false, error: 'Department not found' };
    }

    // Extract pain points from Form 3
    const painPoints = formData.pain_points || formData.technology_pain_points || [];

    // Merge all form data
    const finalMetadata = {
      ...department.metadata,
      ...formData,
    };

    // Update department with Form 3 data and mark as complete
    const { error: updateError } = await supabase
      .from('departments')
      .update({
        metadata: finalMetadata,
        pain_points: painPoints,
        setup_completed: true,
        setup_progress: {
          form1: true,
          form2: true,
          form3: true,
        },
      } as any)
      .eq('id', departmentId);

    if (updateError) {
      return { success: false, error: 'Failed to save form data' };
    }

    return { success: true, data: { completed: true } };
  } catch (error) {
    console.error('Error saving department form 3:', error);
    return { success: false, error: 'Failed to complete setup' };
  }
}

/**
 * Get department setup status
 */
export async function getDepartmentSetupStatusAction(
  departmentId: string
): Promise<ActionResult<{
  setupCompleted: boolean;
  setupProgress: { form1: boolean; form2: boolean; form3: boolean };
  currentForm: number;
}>> {
  try {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from('departments' as any)
      .select('setup_completed, setup_progress')
      .eq('id', departmentId)
      .single();
    const department = data as any;

    if (error || !department) {
      return { success: false, error: 'Department not found' };
    }

    const progress = department.setup_progress || { form1: false, form2: false, form3: false };
    let currentForm = 1;

    if (progress.form1 && !progress.form2) currentForm = 2;
    else if (progress.form2 && !progress.form3) currentForm = 3;
    else if (progress.form3) currentForm = 3;

    return {
      success: true,
      data: {
        setupCompleted: department.setup_completed || false,
        setupProgress: progress,
        currentForm,
      },
    };
  } catch (error) {
    console.error('Error getting department setup status:', error);
    return { success: false, error: 'Failed to get setup status' };
  }
}
