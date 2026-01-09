'use server';

import { generateProjectSetupForm } from '../services/form-generator';
import { DynamicFormSchema } from '../types';

export async function generateProjectFormAction(
  companyName: string, 
  industry: string,
  departmentName?: string,
  departmentType?: string
): Promise<{ success: boolean; data?: DynamicFormSchema; error?: string }> {
  try {
    const schema = await generateProjectSetupForm({
      companyName,
      industry,
      departmentName,
      departmentType,
    });
    return { success: true, data: schema };
  } catch (error) {
    console.error('Failed to generate form:', error);
    return { success: false, error: 'Failed to generate form' };
  }
}
