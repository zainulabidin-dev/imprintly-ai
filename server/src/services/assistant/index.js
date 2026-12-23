import { localTemplateProvider } from './localTemplateProvider.js';

/**
 * Assistant provider selection.
 *
 * Today only the local template assistant ships (AI_PROVIDER=local, the
 * default) because no AI API key is available. To plug in a real AI
 * provider later:
 *   1. Add a module implementing the provider interface documented in
 *      localTemplateProvider.js (id, label, isAiModel, generateOutline).
 *   2. Register it in PROVIDERS below, reading its key from AI_API_KEY.
 *   3. Set AI_PROVIDER=<its id> in server/.env.
 * Unknown providers fall back to the local template assistant and say so,
 * rather than pretending an AI model answered.
 */
const PROVIDERS = {
  local: localTemplateProvider,
};

export function createAssistant(config) {
  const requested = config.aiProvider || 'local';
  const provider = PROVIDERS[requested];
  if (!provider) {
    return {
      provider: localTemplateProvider,
      notice: `AI_PROVIDER "${requested}" is not available in this build; using the local template assistant instead.`,
    };
  }
  return { provider, notice: null };
}
