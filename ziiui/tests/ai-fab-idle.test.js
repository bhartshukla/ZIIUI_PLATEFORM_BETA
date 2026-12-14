import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { initAIMascot } from '../src/pages/library/ai-mascot.js';

describe('ZiiUI AI chat launcher', () => {
  const cssPath = resolve(__dirname, '../src/styles/style.css');
  const htmlPath = resolve(__dirname, '../index.html');
  const css = readFileSync(cssPath, 'utf-8');
  const html = readFileSync(htmlPath, 'utf-8');

  it('shows a chat icon and accessible chat label instead of the animated orb', () => {
    expect(html).toContain('aria-label="Chat with ZiiUI AI"');
    expect(html).toContain('class="ri-chat-3-line ai-fab-chat-icon"');
    expect(html).toContain('<span class="ai-fab-label">Chat with AI</span>');
    expect(html).not.toContain('id="aiOrb"');
    expect(css).toMatch(/\.ai-fab-chat-icon\s*\{[^}]*color:\s*#fff/s);
  });

  it('uses a readable, non-wrapping chat send button', () => {
    expect(html).toContain('class="ri-chat-3-line ai-send-icon"');
    expect(html).toContain('<span>Send</span>');
    expect(css).toMatch(/\.ai-generate-btn\s*\{[^}]*white-space:\s*nowrap/s);
  });

  it('keeps the legacy mascot initializer safe when the chat icon is active', () => {
    document.body.innerHTML = '<button id="aiFab"><i class="ai-fab-chat-icon"></i></button>';
    expect(() => initAIMascot(document, window)).not.toThrow();
    document.body.innerHTML = '';
  });
});
