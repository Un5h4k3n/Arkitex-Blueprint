'use server';

import { createAdminClient } from '@/lib/supabase/admin';
import { generateStakeholderQuestionnaireAction } from './generate-stakeholder-questionnaire';
import { generateStakeholderForm2 } from '../services/stakeholder-form2-generator';
import { generateStakeholderForm3 } from '../services/stakeholder-form3-generator';
import { extractInsightsFromStakeholderForms, sendCompletionNotification } from '../services/extract-insights';
import { createInsightAction } from '@/features/insights/actions/create-insight';
import { DynamicFormSchema } from '@/features/dynamic-forms/types';
import { saveDynamicFormAction } from '@/features/dynamic-forms/actions/save-form';
import bcrypt from 'bcryptjs';

interface ActionResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Generate Form 1 for a stakeholder
 * This is called automatically when a stakeholder is created
 */
export async function generateStakeholderForm1Action(
  stakeholderId: string,
  additionalContext?: string
): Promise<ActionResult<DynamicFormSchema>> {
  try {
    const supabase = createAdminClient();

    // Fetch stakeholder
    const { data: stakeholder, error: stakeholderError } = await supabase
      .from('stakeholders')
      .select('*')
      .eq('id', stakeholderId)
      .single();

    if (stakeholderError || !stakeholder) {
      return { success: false, error: `Stakeholder not found (${stakeholderError?.message || 'unknown error'})` };
    }

    // Explicitly fetch project and company context due to lacking foreign key constraints
    let project = null;
    let company = null;
    
    if (stakeholder.project_id) {
      const { data: projectData } = await supabase
        .from('projects')
        .select(`
          id,
          name,
          description,
          company_id,
          intended_systems
        `)
        .eq('id', stakeholder.project_id)
        .single();
        
      if (projectData) {
        project = projectData;

        
        if (projectData.company_id) {
          const { data: companyData } = await supabase
            .from('companies')
            .select('name, industry')
            .eq('id', projectData.company_id)
            .single();
            
          if (companyData) {
            company = companyData;
          }
        }
      }
    }

    const department = {} as any; // No FK array representation expected for departments from stakeholders directly without a relation

    // Fetch existing insights for this project to use as context
    let existingInsights: string[] = [];
    if (stakeholder.project_id) {
      const { data: insights } = await supabase
        .from('insights')
        .select('content')
        .eq('project_id', stakeholder.project_id)
        .order('created_at', { ascending: false })
        .limit(20);

      if (insights) {
        existingInsights = insights.map(i => {
          try {
            const parsed = JSON.parse(i.content);
            return `${parsed.title}: ${parsed.description}`;
          } catch (e) {
            return i.content;
          }
        });
      }
      
      // Inject Intended Systems Context
      if (project && project.intended_systems && Array.isArray(project.intended_systems) && project.intended_systems.length > 0) {
        const systemsStr = project.intended_systems.map((s: any) => `${s.name} (${s.category} - ${s.vendor})`).join(', ');
        existingInsights.push(`INTENDED TARGET SYSTEMS: The solution MUST integrate with or consider the following existing systems: ${systemsStr}`);
      }
    }
    
    // Inject explicitly supplied additional context prior to generation
    if (additionalContext && additionalContext.trim().length > 0) {
      existingInsights.push(`MANUAL PRE-GENERATION CONTEXT (NOTES & SOURCES): ${additionalContext}`);
    }

    // Fetch other stakeholders to know who has been interviewed
    let otherStakeholders: { name: string; role: string }[] = [];
    if (stakeholder.project_id) {
      const { data: others } = await supabase
        .from('stakeholders')
        .select('name, role')
        .eq('project_id', stakeholder.project_id)
        .neq('id', stakeholderId);

      if (others) {
        otherStakeholders = others.map(o => ({
          name: o.name,
          role: o.role as string || 'Stakeholder',
        }));
      }
    }

    // Generate Form 1 using existing questionnaire generator
    const result = await generateStakeholderQuestionnaireAction({
      stakeholderName: stakeholder.name,
      stakeholderRole: stakeholder.role as string,
      stakeholderSeniority: stakeholder.seniority || 'mid',
      projectName: project?.name || 'Project',
      projectDescription: project?.description || undefined,
      companyName: company?.name || 'Company',
      companyIndustry: company?.industry || 'Technology',
      departmentName: department?.name || undefined,
      departmentType: department?.type || undefined,
      existingInsights,
      otherStakeholders,
    });

    if (!result.success || !result.data) {
      return { success: false, error: result.error };
    }

    // Save form to database
    const saveResult = await saveDynamicFormAction(result.data);
    
    if (!saveResult.success || !saveResult.data) {
      return { success: false, error: saveResult.error || 'Failed to save form schema' };
    }

    // Save form ID to stakeholder
    const { error: updateError } = await supabase
      .from('stakeholders')
      .update({ form_id: saveResult.data.id })
      .eq('id', stakeholderId);

    if (updateError) {
      console.error('Failed to update stakeholder with form ID:', updateError);
    }

    return { success: true, data: result.data };
  } catch (error) {
    console.error('Error generating stakeholder form 1:', error);
    return { success: false, error: 'Failed to generate form' };
  }
}

/**
 * Save Form 1 and generate Form 2
 */
export async function saveStakeholderForm1Action(
  stakeholderId: string,
  formData: Record<string, any>
): Promise<ActionResult<DynamicFormSchema>> {
  try {
    const supabase = createAdminClient();

    // Fetch stakeholder
    const { data: stakeholder, error: stakeholderError } = await supabase
      .from('stakeholders')
      .select('*')
      .eq('id', stakeholderId)
      .single();

    if (stakeholderError || !stakeholder) {
      return { success: false, error: 'Stakeholder not found' };
    }

    // Update with Form 1 data
    const { error: updateError } = await supabase
      .from('stakeholders')
      .update({
        form_data: { ...formData, form1_completed: true },
        interview_status: 'in_progress',
      })
      .eq('id', stakeholderId);

    if (updateError) {
      return { success: false, error: 'Failed to save form data' };
    }

    // Generate Form 2
    const form2Schema = await generateStakeholderForm2(
      {
        name: stakeholder.name,
        role: stakeholder.role as string,
        seniority: stakeholder.seniority || undefined,
      },
      formData
    );

    // PERSISTENCE FIX: Save Form 2 schema so it survives refresh
    await supabase
      .from('stakeholders')
      .update({
        form_data: { 
          ...formData, 
          form1_completed: true,
          next_form_schema: form2Schema // Store it for retrieval on reload
        }
      })
      .eq('id', stakeholderId);

    return { success: true, data: form2Schema };
  } catch (error) {
    console.error('Error saving stakeholder form 1:', error);
    return { success: false, error: 'Failed to save form' };
  }
}

/**
 * Save Form 2 and generate Form 3
 */
export async function saveStakeholderForm2Action(
  stakeholderId: string,
  formData: Record<string, any>
): Promise<ActionResult<DynamicFormSchema>> {
  try {
    const supabase = createAdminClient();

    // Fetch stakeholder with existing form data
    const { data: stakeholder, error: stakeholderError } = await supabase
      .from('stakeholders')
      .select('*')
      .eq('id', stakeholderId)
      .single();

    if (stakeholderError || !stakeholder) {
      return { success: false, error: 'Stakeholder not found' };
    }

    const existingFormData = (stakeholder.form_data as Record<string, any>) || {};

    // Merge Form 2 data
    const updatedFormData = {
      ...existingFormData,
      ...formData,
      form2_completed: true,
    };

    // Update stakeholder
    const { error: updateError } = await supabase
      .from('stakeholders')
      .update({
        form_data: updatedFormData,
      })
      .eq('id', stakeholderId);

    if (updateError) {
      return { success: false, error: 'Failed to save form data' };
    }

    // Generate Form 3
    const form3Schema = await generateStakeholderForm3(
      {
        name: stakeholder.name,
        role: stakeholder.role as string,
        seniority: stakeholder.seniority || undefined,
      },
      existingFormData,
      formData
    );

    // PERSISTENCE FIX: Save Form 3 schema so it survives refresh
    await supabase
      .from('stakeholders')
      .update({
        form_data: { 
          ...updatedFormData, 
          next_form_schema: form3Schema // Store it for retrieval on reload
        }
      })
      .eq('id', stakeholderId);

    return { success: true, data: form3Schema };
  } catch (error) {
    console.error('Error saving stakeholder form 2:', error);
    return { success: false, error: 'Failed to save form' };
  }
}

/**
 * Save Form 3 and mark interview as completed
 */
export async function saveStakeholderForm3Action(
  stakeholderId: string,
  formData: Record<string, any>
): Promise<ActionResult<{ completed: true }>> {
  try {
    const supabase = createAdminClient();

    // Fetch stakeholder with existing form data
    const { data: stakeholder, error: stakeholderError } = await supabase
      .from('stakeholders')
      .select('*')
      .eq('id', stakeholderId)
      .single();

    if (stakeholderError || !stakeholder) {
      return { success: false, error: 'Stakeholder not found' };
    }

    const existingFormData = (stakeholder.form_data as Record<string, any>) || {};

    // Merge all form data
    const finalFormData = {
      ...existingFormData,
      ...formData,
      form3_completed: true,
    };

    // Update stakeholder and mark complete
    const { error: updateError } = await supabase
      .from('stakeholders')
      .update({
        form_data: finalFormData,
        interview_status: 'completed',
        form_submitted_at: new Date().toISOString(),
      })
      .eq('id', stakeholderId);

    if (updateError) {
      return { success: false, error: 'Failed to save form data' };
    }

    // POST-SUBMISSION PROCESSING: Extract insights from responses
    try {
      // Fetch stakeholder with project info for context
      const { data: stakeholderWithProject } = await supabase
        .from('stakeholders')
        .select(`
          *,
          projects (
            id,
            name,
            organization_id
          )
        `)
        .eq('id', stakeholderId)
        .single();

      if (stakeholderWithProject && stakeholderWithProject.projects) {
        const project = stakeholderWithProject.projects as any;

        // Extract insights using AI
        const insightsResult = await extractInsightsFromStakeholderForms(
          {
            name: stakeholderWithProject.name,
            role: stakeholderWithProject.role as string,
            seniority: stakeholderWithProject.seniority || undefined,
          },
          finalFormData
        );

        // Save each insight to database
        for (const insight of insightsResult.insights) {
          await createInsightAction({
            projectId: project.id,
            organizationId: project.organization_id,
            content: JSON.stringify({
              type: insight.type,
              category: insight.category,
              title: insight.title,
              description: insight.description,
              impact: insight.impact,
              evidence: insight.evidence,
            }),
            source: `${stakeholderWithProject.name} (${stakeholderWithProject.role})`,
            stakeholderId: stakeholderId,
            extractedFrom: 'stakeholder_form',
            confidence: insight.confidence,
          });
        }

        console.log(`✅ Extracted ${insightsResult.insights.length} insights from ${stakeholderWithProject.name}'s responses`);

        // TODO: Send email notification to consultant
        // await sendCompletionNotification(...);
      }
    } catch (error) {
      console.error('Error processing stakeholder submission:', error);
      // Don't fail the overall submission if post-processing fails
    }

    return { success: true, data: { completed: true } };
  } catch (error) {
    console.error('Error saving stakeholder form 3:', error);
    return { success: false, error: 'Failed to complete interview' };
  }
}

/**
 * Generate shareable access link for external stakeholder submission
 */
export async function generateStakeholderAccessLinkAction(
  stakeholderId: string,
  password?: string,
  additionalContext?: string
): Promise<ActionResult<{ link: string; password?: string; expiresAt: Date }>> {
  try {
    const supabase = createAdminClient();

    // Fetch current stakeholder to check if form exists
    const { data: currentStakeholder } = await supabase
      .from('stakeholders')
      .select('form_id')
      .eq('id', stakeholderId)
      .single();
      
    // Auto-generate form if it doesn't exist yet
    if (currentStakeholder && !currentStakeholder.form_id) {
       const formResult = await generateStakeholderForm1Action(stakeholderId, additionalContext);
       if (!formResult.success) {
         return { success: false, error: `Form generation failed: ${formResult.error}` };
       }
    }

    // Generate access token
    const accessToken = crypto.randomUUID();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30); // 30 days expiration

    // Hash password if provided
    let passwordHash: string | null = null;
    if (password) {
      passwordHash = await bcrypt.hash(password, 10);
    }

    // Update stakeholder with access credentials
    const { error: updateError } = await supabase
      .from('stakeholders')
      .update({
        access_token: accessToken,
        access_password: passwordHash,
        link_expires_at: expiresAt.toISOString(),
      })
      .eq('id', stakeholderId);

    if (updateError) {
      return { success: false, error: 'Failed to generate access link' };
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const link = `${baseUrl}/interview/${accessToken}`;

    return {
      success: true,
      data: {
        link,
        password: password || undefined,
        expiresAt,
      },
    };
  } catch (error) {
    console.error('Error generating stakeholder access link:', error);
    return { success: false, error: 'Failed to generate access link' };
  }
}

/**
 * Get stakeholder by access token (for external form submission)
 */
export async function getStakeholderByTokenAction(
  token: string
): Promise<ActionResult<any>> {
  try {
    const supabase = createAdminClient();

    const { data: stakeholder, error } = await supabase
      .from('stakeholders')
      .select(`
        *,
        dynamic_forms (
          schema
        )
      `)
      .eq('access_token', token)
      .single();

    if (error || !stakeholder) {
      return { success: false, error: 'Invalid or expired link' };
    }
    
    // Explicitly fetch project context due to lacking foreign key constraints
    if (stakeholder.project_id) {
      const { data: project } = await supabase
        .from('projects')
        .select('id, name, description')
        .eq('id', stakeholder.project_id)
        .single();
        
      if (project) {
        (stakeholder as any).projects = project;
      }
    }

    // Check expiration
    if (stakeholder.link_expires_at) {
      const expiresAt = new Date(stakeholder.link_expires_at);
      if (expiresAt < new Date()) {
        return { success: false, error: 'This link has expired' };
      }
    }

    return { success: true, data: stakeholder };
  } catch (error) {
    console.error('Error fetching stakeholder by token:', error);
    return { success: false, error: 'Failed to load interview' };
  }
}

/**
 * Verify password for password-protected link
 */
export async function verifyStakeholderPasswordAction(
  token: string,
  password: string
): Promise<ActionResult<boolean>> {
  try {
    const supabase = createAdminClient();

    const { data: stakeholder, error } = await supabase
      .from('stakeholders')
      .select('access_password')
      .eq('access_token', token)
      .single();

    if (error || !stakeholder) {
      return { success: false, error: 'Invalid link' };
    }

    if (!stakeholder.access_password) {
      // No password required
      return { success: true, data: true };
    }

    const valid = await bcrypt.compare(password, stakeholder.access_password);

    if (!valid) {
      return { success: false, error: 'Incorrect password' };
    }

    return { success: true, data: true };
  } catch (error) {
    console.error('Error verifying stakeholder password:', error);
    return { success: false, error: 'Failed to verify password' };
  }
}

/**
 * Track when stakeholder first views the form
 */
export async function trackStakeholderViewAction(
  stakeholderId: string,
  ipAddress?: string
): Promise<ActionResult<void>> {
  try {
    const supabase = createAdminClient();

    const { data: stakeholder } = await supabase
      .from('stakeholders')
      .select('form_viewed_at')
      .eq('id', stakeholderId)
      .single();

    // Only track first view
    if (stakeholder && !stakeholder.form_viewed_at) {
      await supabase
        .from('stakeholders')
        .update({
          form_viewed_at: new Date().toISOString(),
          ip_address: ipAddress || null,
        })
        .eq('id', stakeholderId);
    }

    return { success: true };
  } catch (error) {
    console.error('Error tracking stakeholder view:', error);
    return { success: false, error: 'Failed to track view' };
  }
}
