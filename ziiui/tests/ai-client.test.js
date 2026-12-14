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
  it.each([
    ['What does Split Scroll do?', 'ask'],
    ['How do I change the color?', 'ask'],
    ['Who made you?', 'ask'],
    ['Make it faster', 'edit'],
    ['Could you make the background blue?', 'edit'],
    ['a softer blue gradient', 'edit'],
    ['hello', 'ask']
  ])('routes "%s" to %s without a mode selector', async (message, expected) => {
    const { classifyRequestIntent } = await import('../src/ai/client.js');
    expect(classifyRequestIntent(message)).toBe(expected);
  });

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

  it('answers a plain-language Ask request without treating the answer as component code', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ choices: [{ message: { content: 'The Text category contains text motion effects.' } }] })
    });
    vi.stubGlobal('fetch', fetchMock);

    const { askAI } = await import('../src/ai/client.js');
    const answer = await askAI({ question: 'What is in the Text category?', history: [] });

    expect(answer).toContain('Text category');
    const request = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(request.model).toBe('test/model');
    expect(request.messages.at(-1)).toEqual({ role: 'user', content: 'What is in the Text category?' });
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined();
  });
});
