'use server';

import { createAdminClient } from '@/lib/supabase/admin';
import { generateCompanyBasicsForm } from '../services/company-basics-form-generator';
import { generateSystemsTechForm } from '../services/systems-tech-form-generator';
import { generateComplianceForm } from '../services/compliance-form-generator';
import { DynamicFormSchema } from '@/features/dynamic-forms/types';

interface ActionResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Generate and save Company Form 1 (Basics)
 */
export async function generateCompanyForm1Action(
  companyId: string
): Promise<ActionResult<DynamicFormSchema>> {
  try {
    const supabase = createAdminClient();

    // Fetch company
    const { data, error: fetchError } = await supabase
      .from('companies')
      .select('*')
      .eq('id', companyId)
      .single();
    const company = data as any;

    if (fetchError || !company) {
      return { success: false, error: 'Company not found' };
    }

    // Generate form
    const formSchema = await generateCompanyBasicsForm(
      company.name,
      company.industry,
      company.metadata
    );

    return { success: true, data: formSchema };
  } catch (error) {
    console.error('Error generating company form 1:', error);
    return { success: false, error: 'Failed to generate form' };
  }
}

/**
 * Save Company Form 1 responses and generate Form 2
 */
export async function saveCompanyForm1Action(
  companyId: string,
  formData: Record<string, any>
): Promise<ActionResult<DynamicFormSchema>> {
  console.log("SERVER ACTION STARTED: saveCompanyForm1Action for", companyId);
  try {
    const supabase = createAdminClient();

    // Fetch company
    const { data, error: fetchError } = await supabase
      .from('companies')
      .select('*')
      .eq('id', companyId)
      .single();
    const company = data as any;

    if (fetchError || !company) {
      return { success: false, error: 'Company not found' };
    }

    // Update company with Form 1 data
    const { error: updateError } = await supabase
      .from('companies')
      .update({
        metadata: formData,
        setup_progress: {
          ...company.setup_progress,
          form1: true,
        },
      } as any)
      .eq('id', companyId);

    if (updateError) {
      return { success: false, error: 'Failed to save form data' };
    }

    // Generate Form 2
    const form2Schema = await generateSystemsTechForm(
      company.name,
      company.industry,
      formData
    );

    return { success: true, data: form2Schema };
  } catch (error) {
    console.error('Error saving company form 1:', error);
    return { success: false, error: 'Failed to save form' };
  }
}

/**
 * Save Company Form 2 responses and generate Form 3
 */
export async function saveCompanyForm2Action(
  companyId: string,
  formData: Record<string, any>
): Promise<ActionResult<DynamicFormSchema>> {
  try {
    const supabase = createAdminClient();

    // Fetch company
    const { data, error: fetchError } = await supabase
      .from('companies')
      .select('*')
      .eq('id', companyId)
      .single();
    const company = data as any;

    if (fetchError || !company) {
      return { success: false, error: 'Company not found' };
    }

    // Merge Form 2 data into metadata
    const updatedMetadata = {
      ...company.metadata,
      ...formData,
    };

    // Update company with Form 2 data
    const { error: updateError } = await supabase
      .from('companies')
      .update({
        metadata: updatedMetadata,
        setup_progress: {
          ...company.setup_progress,
          form2: true,
        },
      } as any)
      .eq('id', companyId);

    if (updateError) {
      return { success: false, error: 'Failed to save form data' };
    }

    // Generate Form 3
    const form3Schema = await generateComplianceForm(
      company.name,
      company.industry,
      company.metadata,
      formData
    );

    return { success: true, data: form3Schema };
  } catch (error) {
    console.error('Error saving company form 2:', error);
    return { success: false, error: 'Failed to save form' };
  }
}

/**
 * Save Company Form 3 responses and complete setup
 */
export async function saveCompanyForm3Action(
  companyId: string,
  formData: Record<string, any>
): Promise<ActionResult<{ completed: true }>> {
  try {
    const supabase = createAdminClient();

    // Fetch company
    const { data, error: fetchError } = await supabase
      .from('companies')
      .select('*')
      .eq('id', companyId)
      .single();
    const company = data as any;

    if (fetchError || !company) {
      return { success: false, error: 'Company not found' };
    }

    // Extract compliance standards from Form 3
    const complianceStandards = formData.compliance_standards || formData.regulatory_frameworks || [];

    // Merge all form data
    const finalMetadata = {
      ...company.metadata,
      ...formData,
    };

    // Update company with Form 3 data and mark as complete
    const { error: updateError } = await supabase
      .from('companies')
      .update({
        metadata: finalMetadata,
        compliance_standards: complianceStandards,
        setup_completed: true,
        setup_progress: {
          form1: true,
          form2: true,
          form3: true,
        },
      } as any)
      .eq('id', companyId);

    if (updateError) {
      return { success: false, error: 'Failed to save form data' };
    }

    return { success: true, data: { completed: true } };
  } catch (error) {
    console.error('Error saving company form 3:', error);
    return { success: false, error: 'Failed to complete setup' };
  }
}

/**
 * Get company setup status
 */
export async function getCompanySetupStatusAction(
  companyId: string
): Promise<ActionResult<{
  setupCompleted: boolean;
  setupProgress: { form1: boolean; form2: boolean; form3: boolean };
  currentForm: number;
}>> {
  try {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from('companies' as any)
      .select('setup_completed, setup_progress')
      .eq('id', companyId)
      .single();
    const company = data as any;

    if (error || !company) {
      return { success: false, error: 'Company not found' };
    }

    const progress = company.setup_progress || { form1: false, form2: false, form3: false };
    let currentForm = 1;

    if (progress.form1 && !progress.form2) currentForm = 2;
    else if (progress.form2 && !progress.form3) currentForm = 3;
    else if (progress.form3) currentForm = 3;

    return {
      success: true,
      data: {
        setupCompleted: company.setup_completed || false,
        setupProgress: progress,
        currentForm,
      },
    };
  } catch (error) {
    console.error('Error getting company setup status:', error);
    return { success: false, error: 'Failed to get setup status' };
  }
}
