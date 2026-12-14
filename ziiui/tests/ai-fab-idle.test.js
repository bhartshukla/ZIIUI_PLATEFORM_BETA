import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { initAIMascot } from '../src/pages/library/ai-mascot.js';

describe('Animated 3D AI Orb Mascot (#aiFab)', () => {
  const cssPath = resolve(__dirname, '../src/styles/style.css');
  const htmlPath = resolve(__dirname, '../index.html');
  const css = readFileSync(cssPath, 'utf-8');
  const html = readFileSync(htmlPath, 'utf-8');

  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = `
      <button class="ai-fab" id="aiFab" type="button" aria-label="Edit current component with AI">
        <span class="ai-fab-icon-wrap" aria-hidden="true">
          <span class="ai-orb" id="aiOrb">
            <span class="ai-orb-core"></span>
            <span class="ai-orb-caustics"></span>
            <span class="ai-orb-eyes" id="aiOrbEyes">
              <span class="ai-orb-eye ai-orb-eye--left"></span>
              <span class="ai-orb-eye ai-orb-eye--right"></span>
            </span>
            <span class="ai-orb-specular"></span>
            <span class="ai-orb-rim"></span>
          </span>
        </span>
        <span class="ai-fab-label">Edit with AI</span>
      </button>
    `;
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('replaces the old sparkle/cursor icon with the 3D glass orb mascot markup in index.html', () => {
    expect(html).toContain('id="aiFab"');
    expect(html).toContain('class="ai-fab"');
    expect(html).toContain('aria-label="Edit current component with AI"');
    expect(html).toContain('id="aiOrb"');
    expect(html).toContain('class="ai-orb"');
    expect(html).toContain('id="aiOrbEyes"');
    expect(html).toContain('class="ai-orb-eye ai-orb-eye--left"');
    expect(html).toContain('class="ai-orb-eye ai-orb-eye--right"');
    expect(html).toContain('class="ai-fab-label"');
    expect(html).not.toContain('class="ai-spark"');
    expect(html).not.toContain('class="ai-cursor"');
  });

  it('styles the 3D orb with deep blue/cyan core, purple/pink caustics, specular highlight, and white eyes', () => {
    expect(css).toMatch(/\.ai-orb\s*\{[^}]*border-radius:\s*50%/);
    expect(css).toMatch(/\.ai-orb\s*\{[^}]*animation:\s*ai-orb-float\s+4\.5s\s+ease-in-out\s+infinite,\s*ai-orb-breathe\s+4\.5s\s+ease-in-out\s+infinite/);
    expect(css).toMatch(/\.ai-orb-caustics\s*\{[^}]*rgba\(168,\s*85,\s*247/);
    expect(css).toMatch(/\.ai-orb-caustics\s*\{[^}]*rgba\(236,\s*72,\s*153/);
    expect(css).toMatch(/\.ai-orb-eye\s*\{[^}]*background:\s*#FFFFFF/);
    expect(css).toMatch(/\.ai-orb-eye\.is-blinking\s*\{[^}]*transform:\s*scaleY\(0\.08\)/);
  });

  it('keeps the Edit with AI label visible and responsive on the floating action pill', () => {
    const baseFabMatch = css.match(/\.ai-fab\s*\{([^}]+)\}/);
    expect(baseFabMatch).toBeTruthy();
    const baseFabBody = baseFabMatch[1];

    expect(baseFabBody).not.toMatch(/animation:/);
    expect(baseFabBody).toContain('width: 156px');
    expect(baseFabBody).toContain('height: 56px');
    expect(baseFabBody).toContain('border-radius: 9999px');
    expect(css).toMatch(/\.ai-fab:hover,\s*\.ai-fab:focus-visible\s*\{[^}]*width:\s*156px;/);
    expect(css).toMatch(/\.ai-fab-label\s*\{[^}]*max-width:\s*95px;[^}]*opacity:\s*1;/);
    expect(css).toMatch(/\.ai-fab:hover\s+\.ai-orb,\s*\.ai-fab:focus-visible\s+\.ai-orb\s*\{[^}]*transform:\s*scale\(1\.08\)/);
  });

  it('respects prefers-reduced-motion and pauses animations when tab is hidden', () => {
    expect(css).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[^}]*\.ai-orb[^}]*animation:\s*none\s*!important/s);
    expect(css).toMatch(/\.ai-orb\.is-tab-hidden[^{]*\{[^}]*animation-play-state:\s*paused\s*!important/);
  });

  it('automatically blinks and looks around on natural intervals, and reacts to pointer hover', () => {
    const cleanup = initAIMascot(document, {
      matchMedia: () => ({ matches: false, addEventListener: null, removeEventListener: null })
    });

    const eyesWrap = document.getElementById('aiOrbEyes');
    const eyes = Array.from(document.querySelectorAll('.ai-orb-eye'));
    const fab = document.getElementById('aiFab');
    const orb = document.getElementById('aiOrb');

    // Advance 5 seconds so at least one blink & one gaze occur
    vi.advanceTimersByTime(5000);
    expect(eyesWrap.style.transform).toMatch(/translate3d\(/);

    // Mock orb bounding rect for pointer tracking
    orb.getBoundingClientRect = () => ({ left: 100, top: 100, width: 38, height: 38 });
    const moveEvt = new Event('pointermove');
    Object.defineProperty(moveEvt, 'clientX', { value: 165 });
    Object.defineProperty(moveEvt, 'clientY', { value: 105 });
    Object.defineProperty(moveEvt, 'pointerType', { value: 'mouse' });
    fab.dispatchEvent(moveEvt);

    expect(eyesWrap.style.transform).toContain('translate3d(3.60px');

    // Pointer leave returns eyes to center
    fab.dispatchEvent(new Event('pointerleave'));
    expect(eyesWrap.style.transform).toBe('translate3d(0.00px, 0.00px, 0)');

    // Eyes are still intact and not stuck blinking
    expect(eyes.length).toBe(2);
    cleanup();
  });
});
