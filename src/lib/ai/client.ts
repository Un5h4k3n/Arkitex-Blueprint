import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createAnthropic } from '@ai-sdk/anthropic';

// Providers
export const google = createGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
});

export const anthropic = createAnthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export const PROVIDERS = {
  GOOGLE: 'google',
  ANTHROPIC: 'anthropic',
} as const;

export const MODELS = {
  // Anthropic
  CLAUDE_SONNET_4: 'claude-sonnet-4-20250514',
  CLAUDE_3_5_SONNET: 'claude-3-5-sonnet-20241022',
  CLAUDE_3_OPUS: 'claude-3-opus-20240229',
  
  // Google - Use actual model IDs from API
  GEMINI_2_FLASH: 'gemini-2.0-flash',
  GEMINI_1_5_PRO: 'gemini-1.5-pro',
  GEMINI_1_5_FLASH: 'gemini-1.5-flash',
  
  // Semantic Aliases
  FAST: 'gemini-2.0-flash',
  POWERFUL: 'claude-sonnet-4-20250514',
  REASONING: 'claude-3-opus-20240229',
} as const;

export type Provider = typeof PROVIDERS[keyof typeof PROVIDERS];
export type Model = typeof MODELS[keyof typeof MODELS];

