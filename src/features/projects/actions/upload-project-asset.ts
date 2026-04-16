'use server';

import { auth } from '@clerk/nextjs/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { analyzeProjectImage } from '@/features/ai/services/vision-service';
import { createInsightAction } from '@/features/insights/actions/create-insight';
import { revalidatePath } from 'next/cache';

export async function uploadProjectAssetAction(formData: FormData) {
  const { userId } = await auth();
  if (!userId) {
    return { success: false, error: 'Unauthorized' };
  }

  const projectId = formData.get('projectId') as string;
  const organizationId = formData.get('organizationId') as string;
  const file = formData.get('file') as File;

  if (!file || !projectId || !organizationId) {
    return { success: false, error: 'Missing required fields' };
  }

  const supabase = createAdminClient();

  try {
    // 1. Upload to Storage
    const fileExt = file.name.split('.').pop();
    const fileName = `${crypto.randomUUID()}.${fileExt}`;
    const filePath = `${projectId}/${fileName}`;

    // Note: Creating the bucket 'project-assets' if it doesn't exist is tricky via SDK without admin keys and specific setup.
    // We assume the bucket is created or the admin policy allows this.
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('project-assets')
      .upload(filePath, file, {
        contentType: file.type,
        upsert: true
      });

    if (uploadError) {
      console.error('Storage Error:', uploadError);
      return { success: false, error: `Storage Error: ${uploadError.message}. Please ensure the 'project-assets' bucket exists in your Supabase dashboard.` };
    }

    const { data: { publicUrl } } = supabase.storage
      .from('project-assets')
      .getPublicUrl(filePath);

    // 2. AI Analysis if image
    let aiAnalysis = '';
    const isImage = file.type.startsWith('image/');

    if (isImage) {
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      aiAnalysis = await analyzeProjectImage(buffer, file.type);
    }

    // 3. Save to project_assets table
    const { data: assetData, error: assetError } = await supabase
      .from('project_assets')
      .insert({
        project_id: projectId,
        organization_id: organizationId,
        file_name: file.name,
        file_url: publicUrl,
        asset_type: isImage ? 'image' : 'document',
        ai_analysis: aiAnalysis || null,
        metadata: {
          size: file.size,
          type: file.type
        }
      })
      .select()
      .single();

    if (assetError) throw assetError;

    // 4. Create companion insight if analysis exists
    if (aiAnalysis) {
      const insightContent = JSON.stringify({
        title: `Visual Analysis: ${file.name}`,
        description: aiAnalysis,
        sourceUrl: publicUrl
      });

      await createInsightAction({
        projectId,
        organizationId,
        content: insightContent,
        source: `Visual Source: ${file.name}`,
        extractedFrom: 'manual',
        confidence: 0.9
      });
    }

    revalidatePath(`/dashboard/projects/${projectId}`);
    return { success: true, data: assetData };

  } catch (error: any) {
    console.error('Upload process error:', error);
    return { success: false, error: error.message || 'Processing failed' };
  }
}
