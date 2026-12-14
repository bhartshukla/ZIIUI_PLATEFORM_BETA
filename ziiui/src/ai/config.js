/*
 * AI configuration.
 *
 * AI requests always use the same-origin server-side proxy.
 */
export const AI_STATE_KEY = 'ziiui-ai-state-v2';
export const AI_ACTIVE_KEY = 'ziiui-ai-active-component';
export const AI_SETTINGS_KEY = 'ziiui-ai-settings';
export const AI_PENDING_KEY = 'ziiui-ai-pending-request';
export const AI_SCHEMA_VERSION = 4;

const env = (typeof import.meta !== 'undefined' && import.meta.env) || {};

function positiveInt(val, fallback) {
  const n = parseInt(val, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export const AI_MAX_CONTEXT_CHARS = 8000;
/** Output completion token limit (default 16,384). Configurable via VITE_AI_MAX_TOKENS. */
export const AI_MAX_TOKENS = positiveInt(env.VITE_AI_MAX_TOKENS, 16384);
/** Per-model timeout (default 45 seconds). Configurable via VITE_AI_MODEL_TIMEOUT_MS. */
export const AI_MODEL_TIMEOUT_MS = positiveInt(env.VITE_AI_MODEL_TIMEOUT_MS, 45000);
/** Overall request timeout (default 120 seconds) for the entire fallback cascade. */
export const AI_REQUEST_TIMEOUT_MS = positiveInt(env.VITE_AI_REQUEST_TIMEOUT_MS, 120000);
export const AI_MAX_VERSIONS = 30;
export const AI_MAX_MESSAGES = 60;

// Netlify Function that forwards to API using a server-side key.
const PROXY_URL = '/api/ai';

const DEFAULT_ENDPOINT = PROXY_URL;

/**
 * Six free chat models tried in priority order. OpenRouter availability may change.
 */
export const DEFAULT_MODELS = [
  'meta/muse-ember-1.1:free',
  'nvidia/nemotron-3.5-lightning:free',
  'recursive/flint-v1.1:free',
  'liquid/lfm-3-1.7b:free',
  'google/gemma-4-26b-a4b-it:free',
  'nvidia/nemotron-3-ultra-550b-a55b:free'
];

export const MODEL_METADATA = {
  'meta/muse-ember-1.1:free': {
    name: 'Meta Muse Ember 1.1 (Free)',
    context: 1000000,
    maxTokens: 16384
  },
  'nvidia/nemotron-3.5-lightning:free': {
    name: 'NVIDIA — Nemotron 3.5 Lightning (Free)',
    context: 1000000,
    maxTokens: 65536
  },
  'recursive/flint-v1.1:free': {
    name: 'Recursive Flint 1.1 (Free)',
    context: 262144,
    maxTokens: 16384
  },
  'liquid/lfm-3-1.7b:free': {
    name: 'Liquid LFM 3.1 1.7B (Free)',
    context: 32768,
    maxTokens: 8192
  },
  'google/gemma-4-26b-a4b-it:free': {
    name: 'Google Gemma 4 26B (Free)',
    context: 262144,
    maxTokens: 16384
  },
  'nvidia/nemotron-3-ultra-550b-a55b:free': {
    name: 'NVIDIA Nemotron 3 Ultra (Free)',
    context: 1000000,
    maxTokens: 16384
  }
};

/**
 * Calculates the output token limit for a specific model without exceeding
 * its verified provider maximum or the configured global budget.
 */
export function getModelMaxTokens(modelId) {
  const meta = MODEL_METADATA[modelId];
  if (meta && Number.isFinite(meta.maxTokens) && meta.maxTokens > 0) {
    return Math.min(AI_MAX_TOKENS, meta.maxTokens);
  }
  return AI_MAX_TOKENS;
}

export const AI_ENDPOINT = DEFAULT_ENDPOINT;
export const AI_USES_PROXY = true;

/** Optional model override is limited to the six configured free models. */
const modelOverride = (env.VITE_AI_MODELS || '').split(',').map((s) => s.trim())
  .filter((model) => DEFAULT_MODELS.includes(model));
export const AI_MODELS = modelOverride.length ? modelOverride : DEFAULT_MODELS;

// Retained as an empty export for compatibility with existing client tests.
export const AI_API_KEY = '';

/** True when requests can be sent (own key, or a proxy that holds the key). */
export const aiIsConfigured = () => true;
