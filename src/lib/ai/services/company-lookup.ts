import { generateObject } from 'ai';
import { z } from 'zod';
import { google, MODELS } from '@/lib/ai/client';

export const CompanyLookupSchema = z.object({
  name: z.string().describe('Official legal name of the company'),
  domain: z.string().describe('Primary website domain (e.g., google.com)'),
  industry: z.string().nullable().describe('Primary industry sector'),
  size: z.string().nullable().describe('Estimated employee count range (e.g., 100-500)'),
  location: z.string().nullable().describe('Headquarters location (City, State/Country)'),
  description: z.string().optional().describe('Brief 1-sentence description'),
  confidence: z.number().describe('Confidence score from 0 to 1'),
});

export type CompanyLookupResult = z.infer<typeof CompanyLookupSchema>;

interface LookupResponse {
  match: CompanyLookupResult | null;
  alternatives: CompanyLookupResult[];
}

export async function lookupCompany(query: string): Promise<LookupResponse> {
  const result = await generateObject({
    model: google(MODELS.FAST),
    schema: z.object({
      match: CompanyLookupSchema.nullable().describe('The best single match if high confidence, else null'),
      alternatives: z.array(CompanyLookupSchema).describe('List of potential matches including partial name matches'),
    }),
    prompt: `Find company details for: "${query}". 
    
    IMPORTANT: Be lenient with partial name matches. If the query is a partial company name (e.g., "Sabine Oil" for "Sabine Oil & Gas LLC"), still return it as a match or alternative.
    
    Rules:
    - If query closely matches a known company, return it as 'match' with high confidence.
    - If query is partial or ambiguous (e.g., "Acme", "Sabine Oil"), return relevant candidates in 'alternatives' (up to 5).
    - Include companies where the query is a subset of the full legal name.
    - If no company is found at all, return null for match and empty alternatives.

    Required fields:
    - 'description': Provide a concise 1-sentence description of what the company does.
    - 'size': Use these standard ranges: "1-10", "11-50", "51-200", "201-500", "501-1000", "1001-5000", "5000+".
    - 'industry': Use specific but standard B2B industry terms (e.g., "Enterprise Software", "Oil & Gas", "FinTech", "Logistics").
    - 'location': Include city and state/country (e.g., "Houston, TX" or "London, UK").
    
    Focus on finding real, established companies. Include both US and international companies.`,
  });

  return result.object;
}

