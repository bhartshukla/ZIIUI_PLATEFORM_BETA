/** Same-origin OpenRouter proxy. The provider key remains server-side. */
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const MODELS_URL = 'https://openrouter.ai/api/v1/models?output_modalities=text';
const MAX_PAYLOAD_BYTES = 500_000;
const MAX_MESSAGES = 60;
const MAX_MESSAGE_CHARS = 200_000;

function json(statusCode, body) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    body: JSON.stringify(body)
  };
}

function safeModelError(status) {
  if (status === 429) {return 'Free AI capacity is busy. Please try again shortly.';}
  if (status === 401 || status === 403) {return 'The AI service is not authorized. Please contact the site owner.';}
  return 'The AI service is temporarily unavailable. Please try again.';
}

function isRetryable(status) {
  return status === 404 || status === 408 || status === 429 || status >= 500;
}

async function callModel(payload, model, apiKey) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25_000);
  try {
    const response = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://ziiui.netlify.app',
        'X-Title': 'ZiiUI'
      },
      body: JSON.stringify({ ...payload, model }),
      signal: controller.signal
    });
    let data = null;
    try { data = await response.json(); } catch { /* handled as an upstream error */ }
    return { response, data };
  } finally {
    clearTimeout(timer);
  }
}

async function getFreeFallbackModels(apiKey) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8_000);
  try {
    const response = await fetch(MODELS_URL, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: controller.signal
    });
    if (!response.ok) {return [];}
    const data = await response.json();
    return (Array.isArray(data?.data) ? data.data : [])
      .filter((model) => model?.id && model.id !== 'openrouter/free' &&
        Number(model?.pricing?.prompt) === 0 && Number(model?.pricing?.completion) === 0 &&
        (!model?.architecture?.output_modalities || model.architecture.output_modalities.includes('text')))
      .slice(0, 3)
      .map((model) => model.id);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function handler(event) {
  if (event.httpMethod !== 'POST') {return json(405, { error: 'Method not allowed.' });}
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {return json(503, { error: 'AI service is not configured on the server.' });}

  let body;
  try { body = event.body ? JSON.parse(event.body) : null; } catch { return json(400, { error: 'Invalid request.' }); }
  if (!body || typeof body !== 'object' || Array.isArray(body) || !Array.isArray(body.messages) ||
      body.messages.length < 1 || body.messages.length > MAX_MESSAGES) {
    return json(400, { error: 'Invalid request.' });
  }
  const requestedModel = typeof body.model === 'string' ? body.model : '';
  if (requestedModel !== 'openrouter/free' && !/^[a-z0-9._-]+\/[a-z0-9._-]+:free$/i.test(requestedModel)) {
    return json(400, { error: 'Only free AI models are available.' });
  }
  const validMessages = body.messages.every((message) => message &&
    ['system', 'user', 'assistant'].includes(message.role) &&
    typeof message.content === 'string' && message.content.length <= MAX_MESSAGE_CHARS);
  if (!validMessages) {return json(400, { error: 'Invalid request.' });}

  const { model: _model, stream: _stream, ...input } = body;
  const payload = {
    ...input,
    stream: false,
    max_tokens: Math.max(256, Math.min(Number.parseInt(input.max_tokens, 10) || 4096, 32768))
  };
  if (Buffer.byteLength(JSON.stringify(payload), 'utf8') > MAX_PAYLOAD_BYTES) {
    return json(413, { error: 'Request is too large.' });
  }

  let lastStatus = 503;
  let firstAttempt;
  try {
    firstAttempt = await callModel(payload, requestedModel, apiKey);
    if (firstAttempt.response.ok && firstAttempt.data?.choices?.length) {return json(200, firstAttempt.data);}
    lastStatus = firstAttempt.response.status || 502;
    if (lastStatus === 401 || lastStatus === 403) {return json(503, { error: safeModelError(lastStatus) });}
    if (!isRetryable(lastStatus) || requestedModel !== 'openrouter/free') {
      return json(lastStatus === 429 ? 429 : 503, { error: safeModelError(lastStatus) });
    }
  } catch {
    lastStatus = 502;
  }

  for (const model of await getFreeFallbackModels(apiKey)) {
    try {
      const { response, data } = await callModel(payload, model, apiKey);
      if (response.ok && data?.choices?.length) {return json(200, data);}
      lastStatus = response.status || 502;
      if (lastStatus === 401 || lastStatus === 403) {return json(503, { error: safeModelError(lastStatus) });}
      if (!isRetryable(lastStatus)) {break;}
    } catch {
      lastStatus = 502;
    }
  }
  return json(lastStatus === 429 ? 429 : 503, { error: safeModelError(lastStatus) });
}
