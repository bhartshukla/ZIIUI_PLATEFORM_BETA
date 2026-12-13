import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/ai/state.js', () => ({
  getMessages: () => [{ role: 'user', text: 'Earlier request' }],
  sessionComponentId: () => 'demo-component'
}));

vi.mock('../src/ai/config.js', () => ({
  AI_API_KEY: '',
  AI_ENDPOINT: '/api/ai',
  AI_MODELS: ['test/model'],
  AI_USES_PROXY: true,
  aiIsConfigured: () => true,
  MODEL_METADATA: {},
  AI_MODEL_TIMEOUT_MS: 5000,
  AI_REQUEST_TIMEOUT_MS: 10000,
  getModelMaxTokens: () => 512
}));

vi.mock('../src/ai/context-engine.js', () => ({
  buildSmartSystemPrompt: () => 'Preserve all component functionality and animation.',
  classifyTaskIntent: () => ['style'],
  extractComponentConstraints: () => [],
  validateGeneratedCode: () => ({ ok: true }),
  logContextMetrics: () => {},
  retrieveRelevantMessages: () => [{ role: 'assistant', content: 'Earlier answer' }]
}));

afterEach(() => vi.unstubAllGlobals());

describe('AI generation request', () => {
  it('sends the assembled system prompt, conversation context, and current request', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      json: async () => ({ choices: [{ message: { content: '<div class="demo">Updated animation preview</div>' } }] })
    });
    vi.stubGlobal('fetch', fetchMock);

    const { generateCode } = await import('../src/ai/client.js');
    await generateCode({
      component: { id: 'demo-component', name: 'Demo', category: 'Text', original: '<div>Original animation</div>' },
      session: { id: 'demo-session', currentCode: '<div>Original animation</div>' },
      request: 'Keep the animation and change its color.'
    });

    const request = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(request.messages[0].role).toBe('system');
    expect(request.messages.at(-2)).toEqual({ role: 'assistant', content: 'Earlier answer' });
    expect(request.messages.at(-1)).toEqual({ role: 'user', content: 'Keep the animation and change its color.' });
    expect(request.messages).not.toEqual([{ role: 'user', text: 'Earlier request' }]);
  });
});
