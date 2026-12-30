import { localTemplateProvider } from './localTemplateProvider.js';
import { createGeminiProvider } from './geminiProvider.js';

/**
 * Select a real model only when explicitly configured and a server-side key
 * is present. Every fallback is surfaced to the API and UI; a local template
 * response is never labelled as AI-generated.
 */
export function createAssistant(config = {}) {
  const requested = (config.aiProvider || 'local').toLowerCase();

  if (requested === 'local') {
    return { provider: localTemplateProvider, notice: null };
  }

  if (requested === 'gemini' && config.aiApiKey) {
    return { provider: createGeminiProvider(config), notice: null };
  }

  if (requested === 'gemini') {
    return {
      provider: localTemplateProvider,
      notice: 'AI_PROVIDER is set to gemini but AI_API_KEY is missing; using the local template assistant instead.',
    };
  }

  return {
    provider: localTemplateProvider,
    notice: `AI_PROVIDER "${requested}" is not available; using the local template assistant instead.`,
  };
}
