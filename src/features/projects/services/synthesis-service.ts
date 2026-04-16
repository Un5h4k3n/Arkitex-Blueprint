import { z } from 'zod';
import { generateObject } from 'ai';
import { google } from '@ai-sdk/google';

// React Flow node/edge typing
const FlowNodeSchema = z.object({
  id: z.string(),
  type: z.literal('custom').describe('Always use "custom" for nodes to utilize the enriched UI layout.'),
  position: z.object({ x: z.number().describe('Can be 0, layout is auto-calculated'), y: z.number().describe('Can be 0, layout is auto-calculated') }),
  data: z.object({ 
    label: z.string(),
    description: z.string().describe('A short 1-2 sentence description of what this node does or represents.'),
    nodeType: z.enum(['system', 'database', 'process', 'actor']).describe('Categorize the functional nature of the node.'),
    status: z.enum(['existing', 'planned']).describe('Is this currently owned by the company or planned to be built/acquired?'),
    technologies: z.array(z.string()).describe('Specific tech stack, protocols, or platforms used here').optional(),
    capabilities: z.array(z.string()).describe('Key capabilities or functions this node provides').optional()
  })
});

const FlowEdgeSchema = z.object({
  id: z.string(),
  source: z.string(),
  target: z.string(),
  label: z.string().optional(),
  animated: z.boolean().optional()
});

const UserStorySchema = z.object({
  id: z.string(),
  title: z.string(),
  asA: z.string(),
  iWantTo: z.string(),
  soThat: z.string(),
  acceptanceCriteria: z.array(z.string()),
  storyPoints: z.number().describe('Story points from 1, 2, 3, 5, 8, 13')
});

const EpicSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  userStories: z.array(UserStorySchema)
});

const SystemIntegrationSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.string().describe('e.g., CRM, ERP, Auth'),
  vendor: z.string().optional(),
  integrationDetails: z.string().describe('How this system is utilized'),
  recommendations: z.string().describe('Architectural recommendations regarding this system')
});

export const ProjectSynthesisSchema = z.object({
  flows: z.object({
    nodes: z.array(FlowNodeSchema),
    edges: z.array(FlowEdgeSchema)
  }).describe('Visual flowcharts mapping out system or user processes'),
  
  epics: z.array(EpicSchema).describe('The decomposed Agile features'),
  
  systems: z.array(SystemIntegrationSchema).describe('The systems necessary to complete the project'),
  
  risks: z.array(z.string()).describe('Identified project risks and potential mitigations'),
  exclusions: z.array(z.string()).describe('Specific items or features that are out of scope'),
  milestones: z.array(z.object({
    name: z.string(),
    description: z.string()
  })).describe('Key project milestones and timeline markers'),
  
  estimations: z.object({
    totalHours: z.number(),
    estimatedDurationWeeks: z.number(),
    assumptions: z.array(z.string()).describe('Assumptions made for these estimates')
  })
});

export type ProjectSynthesis = z.infer<typeof ProjectSynthesisSchema>;

export async function synthesizeProjectRequirements(params: {
  projectName: string;
  projectDescription: string;
  projectScoping: Record<string, any>;
  intendedSystems: any[];
  stakeholderInsights: any[];
  projectSources: any[];
}) {
  const {
    projectName,
    projectDescription,
    projectScoping,
    intendedSystems,
    stakeholderInsights,
    projectSources
  } = params;
  
  const systemPrompt = `
You are a Staff Technical Product Manager and Cloud Architect analyzing discovery data from multiple stakeholders to synthesize a technical roadmap.
Review the provided Scoping Data, Target Systems, and Stakeholder Insights.

Create a comprehensive project synthesis containing:
1. "flows": Map out the top-level user flow or system architecture. Return nodes (type: "custom") and edges compatible with React Flow standard format. 
   - CRITICAL: You MUST include edges mapping out the connections. Edges must use exact node IDs for 'source' and 'target', and must include a 'label' describing the action (e.g. "authenticates", "writes data").
   - Nodes must include extremely detailed 'description', 'nodeType', 'status', 'technologies', and 'capabilities' in their data blocks to provide rich architectural context.
   - Positions can be x:0, y:0 as layout is auto-handled.
2. "epics": Formulate high-level Epics and component User Stories following Agile standard "As a... I want to... So that...". Assign story points.
3. "systems": Map out system integration details based on the intended systems list. Validate how they will interact.
4. "estimations": Calculate a holistic timeline estimate in hours and weeks, detailing your assumptions.
5. "risks", "exclusions", "milestones": Provide thorough arrays of project risks, explicitly out-of-scope items (exclusions), and narrative timeline milestones.
  `;

  const inputContent = `
# Project: ${projectName}
${projectDescription || 'No description provided.'}

## Extracted Scoping Metrics:
${JSON.stringify(projectScoping, null, 2)}

## Systems Nominated by Discovery Team:
${JSON.stringify(intendedSystems || [], null, 2)}

## Stakeholder Interview Insights:
${JSON.stringify(stakeholderInsights || [], null, 2)}

## Additional Documented Sources/Notes:
${JSON.stringify(projectSources || [], null, 2)}
  `;

  try {
    const { object } = await generateObject({
      model: google('gemini-2.5-flash'),
      schema: ProjectSynthesisSchema,
      system: systemPrompt,
      prompt: inputContent,
      temperature: 0.2, // Keep it deterministic and analytical
    });

    return { success: true, data: object };
  } catch (error) {
    console.error('Synthesis Generation Error:', error);
    return { success: false, error: 'Failed to generate requirements synthesis.' };
  }
}
