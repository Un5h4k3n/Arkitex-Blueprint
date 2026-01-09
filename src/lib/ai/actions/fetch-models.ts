'use server';

export type AIProvider = 'google' | 'openai' | 'anthropic';

export interface AIModel {
  id: string;
  name: string;
  description?: string;
}

export interface FetchModelsResult {
  success: boolean;
  models?: AIModel[];
  error?: string;
}

/**
 * Fetches available models from the specified AI provider using the provided API key.
 */
export async function fetchAvailableModels(
  provider: AIProvider,
  apiKey: string
): Promise<FetchModelsResult> {
  if (!apiKey || apiKey.length < 10) {
    return { success: false, error: 'Invalid API key' };
  }

  try {
    switch (provider) {
      case 'google':
        return await fetchGoogleModels(apiKey);
      case 'openai':
        return await fetchOpenAIModels(apiKey);
      case 'anthropic':
        return await fetchAnthropicModels(apiKey);
      default:
        return { success: false, error: 'Unknown provider' };
    }
  } catch (error) {
    console.error(`Error fetching models for ${provider}:`, error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to fetch models' 
    };
  }
}

/**
 * Fetch available models from Google's Generative AI API
 */
async function fetchGoogleModels(apiKey: string): Promise<FetchModelsResult> {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`,
    { method: 'GET' }
  );

  if (!response.ok) {
    if (response.status === 400 || response.status === 401) {
      return { success: false, error: 'Invalid API key' };
    }
    return { success: false, error: `API error: ${response.status}` };
  }

  const data = await response.json();
  
  // Filter to only generative models that support generateContent
  const models: AIModel[] = (data.models || [])
    .filter((model: any) => 
      model.supportedGenerationMethods?.includes('generateContent') &&
      model.name?.includes('gemini')
    )
    .map((model: any) => ({
      id: model.name.replace('models/', ''),
      name: model.displayName || model.name.replace('models/', ''),
      description: model.description,
    }))
    .sort((a: AIModel, b: AIModel) => a.name.localeCompare(b.name));

  return { success: true, models };
}

/**
 * Fetch available models from OpenAI's API
 */
async function fetchOpenAIModels(apiKey: string): Promise<FetchModelsResult> {
  const response = await fetch('https://api.openai.com/v1/models', {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      return { success: false, error: 'Invalid API key' };
    }
    return { success: false, error: `API error: ${response.status}` };
  }

  const data = await response.json();
  
  // Filter to GPT models only (exclude embeddings, whisper, etc.)
  const models: AIModel[] = (data.data || [])
    .filter((model: any) => 
      model.id.startsWith('gpt-') && 
      !model.id.includes('instruct') &&
      !model.id.includes('vision')
    )
    .map((model: any) => ({
      id: model.id,
      name: formatOpenAIModelName(model.id),
    }))
    .sort((a: AIModel, b: AIModel) => {
      // Sort by version (gpt-4 before gpt-3.5)
      if (a.id.includes('gpt-4') && !b.id.includes('gpt-4')) return -1;
      if (!a.id.includes('gpt-4') && b.id.includes('gpt-4')) return 1;
      return a.name.localeCompare(b.name);
    });

  return { success: true, models };
}

/**
 * Fetch available models from Anthropic's API
 * Note: Anthropic doesn't have a public models list endpoint, so we return known models
 * after validating the API key with a minimal request.
 */
async function fetchAnthropicModels(apiKey: string): Promise<FetchModelsResult> {
  // Anthropic doesn't have a models list endpoint, so we validate the key
  // by making a minimal messages request that will fail fast but confirm auth
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: 'claude-3-haiku-20240307',
      max_tokens: 1,
      messages: [{ role: 'user', content: 'Hi' }],
    }),
  });

  // Accept either success or a content-related error (means key is valid)
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    
    // 401 = invalid key, other errors might just be rate limits or content issues
    if (response.status === 401) {
      return { success: false, error: 'Invalid API key' };
    }
    
    // If we got a different error, the key might still be valid
    if (response.status === 400 && errorData.error?.type !== 'authentication_error') {
      // Key is valid, return known models
    } else if (response.status !== 200 && response.status !== 400) {
      return { success: false, error: `API error: ${response.status}` };
    }
  }

  // Return known Anthropic models (they don't have a list endpoint)
  const models: AIModel[] = [
    { id: 'claude-sonnet-4-20250514', name: 'Claude Sonnet 4', description: 'Latest balanced model' },
    { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet', description: 'Fast and intelligent' },
    { id: 'claude-3-opus-20240229', name: 'Claude 3 Opus', description: 'Most powerful' },
    { id: 'claude-3-haiku-20240307', name: 'Claude 3 Haiku', description: 'Fastest and most compact' },
  ];

  return { success: true, models };
}

/**
 * Format OpenAI model ID to a human-readable name
 */
function formatOpenAIModelName(modelId: string): string {
  const nameMap: Record<string, string> = {
    'gpt-4o': 'GPT-4o',
    'gpt-4o-mini': 'GPT-4o Mini',
    'gpt-4-turbo': 'GPT-4 Turbo',
    'gpt-4-turbo-preview': 'GPT-4 Turbo Preview',
    'gpt-4': 'GPT-4',
    'gpt-3.5-turbo': 'GPT-3.5 Turbo',
  };
  
  return nameMap[modelId] || modelId.toUpperCase().replace(/-/g, ' ');
}
