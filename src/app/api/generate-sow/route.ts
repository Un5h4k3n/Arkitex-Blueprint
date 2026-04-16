import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';

function stripMarkdown(text: string): string {
  if (!text) return text;
  let clean = text.replace(/(\*\*|__)(.*?)\1/g, '$2'); // Bold
  clean = clean.replace(/(\*|_)(.*?)\1/g, '$2'); // Italic
  clean = clean.replace(/^#+\s+/gm, ''); // Headers
  return clean;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { projectId } = body;

    if (!projectId) {
      return NextResponse.json({ error: 'Missing projectId' }, { status: 400 });
    }

    const supabase = createAdminClient();

    // Fetch the project and its synthesis data
    const { data: project, error: projError } = await supabase
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .single();

    if (projError || !project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const synthesis = project.synthesis_data;
    if (!synthesis || !synthesis.epics) {
      return NextResponse.json({ error: 'No synthesis data available for this project.' }, { status: 400 });
    }

    // Fetch the active SOW Template
    const { data: template, error: tplError } = await supabase
      .from('sow_templates')
      .select('file_data')
      .eq('is_active', true)
      .single();

    if (tplError || !template) {
      return NextResponse.json({ error: 'No active SOW template found. Please upload one in settings.' }, { status: 400 });
    }

    // Decode Base64 string to buffer
    const buffer = Buffer.from(template.file_data, 'base64');
    
    // Parse Zip
    const zip = new PizZip(buffer);
    
    // Initialize Docxtemplater
    const doc = new Docxtemplater(zip, { 
       paragraphLoop: true, 
       linebreaks: true 
    });

    // Format data for the template
    const formattedData = {
      project_name: stripMarkdown(project.name || ''),
      project_description: stripMarkdown(project.description || ''),
      total_hours: synthesis.estimations?.totalHours || 0,
      duration_weeks: synthesis.estimations?.estimatedDurationWeeks || 0,
      epics: synthesis.epics.map((epic: any) => ({
        title: stripMarkdown(epic.title),
        description: stripMarkdown(epic.description),
        userStories: epic.userStories.map((us: any) => ({
          title: stripMarkdown(us.title),
          storyPoints: us.storyPoints,
          asA: stripMarkdown(us.asA),
          acceptanceCriteriaText: stripMarkdown((us.acceptanceCriteria || []).join('\n'))
        }))
      })),
      systems: synthesis.systems || [],
      // Arrays of flat strings need to be mapped to objects for loop rendering
      risks: (synthesis.risks || []).map((r: string) => ({ description: stripMarkdown(r) })),
      exclusions: (synthesis.exclusions || []).map((e: string) => ({ description: stripMarkdown(e) })),
      assumptions: (synthesis.estimations?.assumptions || []).map((a: string) => ({ description: stripMarkdown(a) })),
      milestones: (synthesis.milestones || []).map((m: any) => ({ 
        title: stripMarkdown(m.title), 
        description: stripMarkdown(m.description) 
      }))
    };

    // Hydrate template
    doc.render(formattedData);

    // Generate output as a buffer
    const outBuffer = doc.getZip().generate({
        type: 'nodebuffer',
        compression: 'DEFLATE',
    });

    // Generate Base64 string to bypass Next.js binary streaming issues
    const base64Str = outBuffer.toString('base64');

    // Return the response as JSON containing the base64 string
    return NextResponse.json({ 
       base64: base64Str,
       filename: `Statement_of_Work_${projectId}.docx`
    }, { status: 200 });

  } catch (error: any) {
    console.error('Error generating SOW:', error);
    if (error.properties && error.properties.errors instanceof Array) {
        const errorMessages = error.properties.errors.map((e: any) => e.properties.explanation).join('\n');
        console.error('Docxtemplater parsing errors:', errorMessages);
    }
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
