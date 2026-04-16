
import { google, MODELS } from '@/lib/ai/client';
import { streamText, tool } from 'ai';
import { z } from 'zod';
import { createDepartmentAction, getDepartmentsAction } from '@/features/departments/actions/department-actions';
import { getCompanyAction, getCompaniesAction, deleteCompanyAction } from '@/features/companies/actions/company-actions';
import { getSystemsAction } from '@/features/systems/actions/system-actions';
import {
  createStakeholderAction,
  updateStakeholderAction,
  deleteStakeholderAction,
  getStakeholdersAction,
} from '@/features/stakeholders/actions/stakeholder-actions';
import { generateStakeholderForm1Action } from '@/features/stakeholders';

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const { messages, pathname } = await req.json();
    
    console.log('[chat] Received request:', { 
      messageCount: messages?.length,
      pathname,
      firstMessage: messages?.[0]
    });

    // Extract company ID from pathname if present
    // Path format: /dashboard/companies/[id]
    const companyIdMatch = pathname?.match(/\/dashboard\/companies\/([^/]+)/);
    const companyId = companyIdMatch ? companyIdMatch[1] : null;

    // Extract project ID from pathname if present
    // Path format: /dashboard/projects/[id]
    const projectIdMatch = pathname?.match(/\/dashboard\/projects\/([^/]+)/);
    const projectId = projectIdMatch ? projectIdMatch[1] : null;

    // Load context data if we have a company ID
    let contextData = '';
    if (companyId) {
      try {
        const [companyRes, deptsRes, systemsRes] = await Promise.all([
          getCompanyAction(companyId),
          getDepartmentsAction(companyId),
          getSystemsAction(companyId),
        ]);

        if (companyRes.success && companyRes.data) {
          const company = companyRes.data;
          contextData += `\nCompany: ${company.name}`;
          if (company.industry) contextData += `\nIndustry: ${company.industry}`;
          if (company.size) contextData += `\nSize: ${company.size} employees`;
          if (company.location) contextData += `\nLocation: ${company.location}`;
        }

        if (deptsRes.success && deptsRes.data) {
          contextData += `\nDepartments: ${deptsRes.data.length} total`;
        }

        if (systemsRes.success && systemsRes.data) {
          contextData += `\nSystems: ${systemsRes.data.length} total`;
        }
      } catch (error) {
        console.error('Failed to load context:', error);
      }
    }

    // TODO: Fix TypeScript error with conditional tools in AI SDK v6
    // Stakeholder management tools (temporarily disabled due to TS error)
    const tools = undefined;
    /* projectId
      ? {
          // Stakeholder management tools (only available in project context)
          createStakeholder: tool({
            description: 'Create a new stakeholder for the current project. Use this when the user asks to add stakeholders.',
            parameters: z.object({
              name: z.string().describe('Full name of the stakeholder'),
              role: z.string().describe('Their job title or role (e.g., "Product Manager", "CTO", "End User")'),
              email: z.string().email().optional().describe('Email address'),
              seniority: z.enum(['executive', 'senior', 'mid', 'junior', 'external']).optional().describe('Seniority level'),
              involvementLevel: z.enum(['primary', 'secondary', 'advisory', 'reviewer']).optional().describe('Level of involvement'),
              notes: z.string().optional().describe('Additional notes about this stakeholder'),
            }),
            execute: async ({ name, role, email, seniority, involvementLevel, notes }) => {
              const result = await createStakeholderAction({
                projectId: projectId!,
                name,
                role,
                email: email || null,
                seniority: seniority || null,
                involvementLevel: involvementLevel || null,
                notes: notes || null,
              });

              if (result.success && result.data) {
                // Auto-generate Form 1
                await generateStakeholderForm1Action(result.data.id);
                return {
                  success: true,
                  stakeholder: {
                    id: result.data.id,
                    name: result.data.name,
                    role: result.data.role,
                  },
                  message: `Created stakeholder "${name}" (${role}) with auto-generated initial questionnaire`,
                };
              }
              return { success: false, error: result.error || 'Failed to create stakeholder' };
            },
          }),
          listStakeholders: tool({
            description: 'List all stakeholders for the current project. Use this to see who has been added.',
            parameters: z.object({}),
            execute: async () => {
              const result = await getStakeholdersAction(projectId!);
              if (result.success && result.data) {
                return {
                  stakeholders: result.data.map(s => ({
                    id: s.id,
                    name: s.name,
                    role: s.role,
                    email: s.email,
                    status: s.interviewStatus,
                    seniority: s.seniority,
                  })),
                  total: result.data.length,
                };
              }
              return { error: result.error || 'Failed to get stakeholders' };
            },
          }),
          updateStakeholder: tool({
            description: 'Update an existing stakeholder. Use this to modify stakeholder details.',
            parameters: z.object({
              stakeholderId: z.string().describe('The UUID of the stakeholder to update'),
              name: z.string().optional().describe('Updated name'),
              role: z.string().optional().describe('Updated role'),
              email: z.string().email().optional().describe('Updated email'),
              seniority: z.enum(['executive', 'senior', 'mid', 'junior', 'external']).optional(),
              involvementLevel: z.enum(['primary', 'secondary', 'advisory', 'reviewer']).optional(),
              notes: z.string().optional().describe('Updated notes'),
            }),
            execute: async ({ stakeholderId, ...updates }) => {
              const result = await updateStakeholderAction(stakeholderId, updates);
              if (result.success) {
                return { success: true, message: 'Stakeholder updated successfully' };
              }
              return { success: false, error: result.error || 'Failed to update stakeholder' };
            },
          }),
          deleteStakeholder: tool({
            description: 'Delete a stakeholder from the project. Use this to remove stakeholders.',
            parameters: z.object({
              stakeholderId: z.string().describe('The UUID of the stakeholder to delete'),
              stakeholderName: z.string().describe('The name of the stakeholder (for confirmation)'),
            }),
            execute: async ({ stakeholderId, stakeholderName }) => {
              const result = await deleteStakeholderAction(stakeholderId);
              if (result.success) {
                return { success: true, message: `Deleted stakeholder "${stakeholderName}"` };
              }
              return { success: false, error: result.error || 'Failed to delete stakeholder' };
            },
          }),
    } : undefined; */

    const result = streamText({
      model: google(MODELS.FAST),
      messages,
      /* OLD COMPANY TOOLS (commented out):
      tools: {
        getCompanies: tool({
          description: 'Get all companies in the organization. Use this to see the full list of companies.',
          parameters: z.object({}),
          execute: async () => {
            const result = await getCompaniesAction();
            if (result.success && result.data) {
              return result.data.map(c => ({
                id: c.id,
                name: c.name,
                domain: c.domain,
                industry: c.industry,
                location: c.location,
                size: c.size,
              }));
            }
            return { error: result.error || 'Failed to get companies' };
          },
        }),
        findDuplicates: tool({
          description: 'Analyze the companies list to find potential duplicates based on name or domain similarity. Returns groups of companies that appear to be duplicates.',
          parameters: z.object({}),
          execute: async () => {
            const result = await getCompaniesAction();
            if (!result.success || !result.data) {
              return { error: result.error || 'Failed to get companies' };
            }
            
            const companies = result.data;
            const duplicates: { name: string; matches: typeof companies }[] = [];
            const checked = new Set<string>();
            
            for (const company of companies) {
              if (checked.has(company.id!)) continue;
              
              const matches = companies.filter(c => {
                if (c.id === company.id) return false;
                // Check for exact name match (case insensitive)
                if (c.name.toLowerCase() === company.name.toLowerCase()) return true;
                // Check for similar names (one contains the other)
                if (c.name.toLowerCase().includes(company.name.toLowerCase()) ||
                    company.name.toLowerCase().includes(c.name.toLowerCase())) return true;
                // Check for same domain
                if (c.domain && company.domain && c.domain === company.domain) return true;
                return false;
              });
              
              if (matches.length > 0) {
                duplicates.push({
                  name: company.name,
                  matches: [company, ...matches].map(m => ({
                    id: m.id,
                    name: m.name,
                    domain: m.domain,
                    industry: m.industry,
                  })),
                });
                matches.forEach(m => checked.add(m.id!));
                checked.add(company.id!);
              }
            }
            
            return duplicates.length > 0 
              ? { duplicateGroups: duplicates, totalDuplicates: duplicates.reduce((acc, g) => acc + g.matches.length - 1, 0) }
              : { message: 'No duplicates found' };
          },
        }),
        deleteCompany: tool({
          description: 'Delete a company by its ID. Use this to remove duplicate or unwanted companies.',
          parameters: z.object({
            companyId: z.string().describe('The UUID of the company to delete'),
            companyName: z.string().describe('The name of the company being deleted (for confirmation logging)'),
          }),
          execute: async ({ companyId, companyName }) => {
            const result = await deleteCompanyAction(companyId);
            if (result.success) {
              return { success: true, message: `Successfully deleted "${companyName}"` };
            }
            return { success: false, error: result.error || 'Failed to delete company' };
          },
        }),
      }, */
      system: `You are the Arkitex Blueprint AI Assistant.
      You help users with company setup, project discovery, requirements gathering, and SOW generation.

      Current Context:
      - Path: ${pathname}
      - Company ID: ${companyId || 'None'}
      - Project ID: ${projectId || 'None'}${contextData}

      ${projectId ? `
      You have stakeholder management tools available:
      - Use 'createStakeholder' to add new stakeholders to the project
      - Use 'listStakeholders' to see all stakeholders
      - Use 'updateStakeholder' to modify stakeholder details
      - Use 'deleteStakeholder' to remove stakeholders

      When managing stakeholders:
      1. Always use createStakeholder when users say "add a CTO" or similar
      2. Automatically infer appropriate seniority levels (CTO = executive, Developer = mid/junior)
      3. After creating stakeholders, confirm what was created
      4. Use listStakeholders to show the current team
      5. Form 1 is auto-generated when creating stakeholders

      Common stakeholder roles: CEO, CTO, Product Manager, Developer, Designer, QA Engineer, Business Analyst, End User
      ` : `
      You have tools available to manage companies:
      - Use 'getCompanies' to see all companies in the organization
      - Use 'findDuplicates' to analyze and find duplicate company entries
      - Use 'deleteCompany' to remove duplicate or unwanted companies

      When asked to find or remove duplicates:
      1. First use findDuplicates to analyze the data
      2. Present the duplicates found to the user with clear identification
      3. When approved, use deleteCompany to remove specific entries
      4. Always confirm before deleting and report what was deleted
      `}

      Be concise, helpful, and professional. Always provide actionable insights based on the context provided.`,
    });

    return result.toTextStreamResponse();
  } catch (error) {
    console.error('[chat] Error:', error);
    return new Response(JSON.stringify({ error: String(error) }), { 
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
