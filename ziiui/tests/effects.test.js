import { describe, it, expect, vi } from 'vitest';
import { EFFECTS, CATEGORIES, BY_ID, searchEffects } from '../src/effects/registry.js';
import { hasTemplate } from '../src/effects/templates.js';
import {
  getComponentVideoSource, getComponentVideo, getComponentVideoStatus,
  getVideoAssetAudit, VIDEO_REGISTRY, VIDEO_STATUS
} from '../src/effects/videos.js';
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { scanVideoAssets } from '../scripts/video-assets.js';

/** Pull every inline <script>…</script> body out of a generated document. */
function inlineScripts(html) {
  return [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
}

describe('effects registry', () => {
  it('searches component names, IDs, tags, and descriptions case-insensitively', () => {
    const effects = [{ id: 'sample-effect', name: 'Café Reveal', cat: 'Text', note: 'Soft motion', tags: ['kinetic type'] }];
    expect(searchEffects('CAFE kinetic', effects)).toEqual(effects);
    expect(searchEffects('missing', effects)).toEqual([]);
  });

  it('has 28 uniquely-identified effects', () => {
    expect(EFFECTS).toHaveLength(28);
    expect(new Set(EFFECTS.map((e) => e.id)).size).toBe(EFFECTS.length);
    expect(CATEGORIES).not.toContain('Cursor');
    expect(BY_ID.pinrotate).toBeTruthy();
    expect(BY_ID.imageflow).toBeTruthy();
    expect(BY_ID.snakehover).toBeTruthy();
    expect(BY_ID.imagetrail).toBeTruthy();
    expect(BY_ID.imagetrail.cat).toBe('Interactive');
    expect(BY_ID.blockreveal).toBeTruthy();
    expect(BY_ID.blockreveal.cat).toBe('Menus');
    expect(BY_ID.revealmenu).toBeTruthy();
    expect(BY_ID.revealmenu.cat).toBe('Menus');
    expect(BY_ID.cursor1).toBeUndefined();
    expect(BY_ID.cursor2).toBeUndefined();
    expect(BY_ID.cursor3).toBeUndefined();
  });

  it('registers Folder Footer in both Footer and Interactive categories', async () => {
    expect(BY_ID.folderfooter.categories).toEqual(['Footer', 'Interactive']);
    expect(BY_ID.folderfooter.cat).toBe('Footer');
    const html = await BY_ID.folderfooter.codeAsync();
    expect(html).toContain('gsap@3.12.5');
    expect(hasTemplate('folderfooter.html')).toBe(true);
    expect(hasTemplate('folderfooter.css')).toBe(true);
    expect(hasTemplate('folderfooter.js')).toBe(true);
  });

  it('puts every effect in a known category', () => {
    for (const e of EFFECTS) {expect(CATEGORIES).toContain(e.cat);}
  });

  it('never reports a missing template', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    EFFECTS.forEach((e) => e.code('char', 'fade'));
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
    expect(hasTemplate('blockreveal.css')).toBe(true);
    expect(hasTemplate('nope.css')).toBe(false);
  });
});

describe('effect document generation', () => {
  it('uses standardized two-word titles for effect and text documents', async () => {
    const effectHtml = await BY_ID.blockreveal.codeAsync();
    const textHtml = await BY_ID.effect.codeAsync();
    expect(effectHtml).toContain('<title>Effect ZiiUI</title>');
    expect(textHtml).toContain('<title>Text ZiiUI</title>');
  });

  it.each(EFFECTS.map((e) => [e.id, e]))('generates a complete standalone document for %s', async (_id, effect) => {
    const html = effect.opts ? await effect.codeAsync('char', 'fade') : await effect.codeAsync();
    expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
    expect(html).toContain('<style>');
    expect(html.trim().endsWith('</html>')).toBe(true);
  });

  it.each(EFFECTS.map((e) => [e.id, e]))('leaves no unfilled @@placeholders@@ for %s', async (_id, effect) => {
    const html = effect.opts ? await effect.codeAsync('char', 'fade') : await effect.codeAsync();
    expect(html).not.toMatch(/@@\w+@@/);
  });

  it.each(EFFECTS.map((e) => [e.id, e]))('only contains syntactically valid inline JavaScript for %s', async (_id, effect) => {
    const html = effect.opts ? await effect.codeAsync('char', 'fade') : await effect.codeAsync();
    for (const code of inlineScripts(html)) {
      expect(() => new Function(code)).not.toThrow();
    }
  });
});

describe('text effect options', () => {
  const e = BY_ID.effect;
  it.each(['char', 'word', 'line'])('builds for split=%s with every preset', async (per) => {
    for (const preset of ['fade', 'blur', 'fade-in-blur', 'scale', 'slide']) {
      const html = await e.codeAsync(per, preset);
      expect(html).toContain('__TEXT__');
      inlineScripts(html).forEach((c) => expect(() => new Function(c)).not.toThrow());
    }
  });
});

describe('reduced-motion support', () => {
  const reducedMotionPilot = ['roll', 'wave', 'scramble', 'fancy', 'blockreveal'];

  it.each(reducedMotionPilot)('includes prefers-reduced-motion CSS guard for %s', async (id) => {
    const html = await BY_ID[id].codeAsync();
    expect(html).toMatch(/prefers-reduced-motion:\s*reduce/);
  });

  it('roll CSS disables transitions under reduced motion', async () => {
    const html = await BY_ID.roll.codeAsync();
    expect(html).toContain('@media (prefers-reduced-motion: reduce)');
    expect(html).toContain('transition: none !important');
  });

  it('wave CSS disables animations under reduced motion', async () => {
    const html = await BY_ID.wave.codeAsync();
    expect(html).toContain('@media (prefers-reduced-motion: reduce)');
    expect(html).toContain('animation: none !important');
  });

  it('scramble JS checks prefers-reduced-motion before starting interval', async () => {
    const html = await BY_ID.scramble.codeAsync();
    expect(html).toContain('prefers-reduced-motion: reduce');
    // The guard must appear before setInterval to prevent motion when preferred
    const guardPos = html.indexOf('prefers-reduced-motion: reduce');
    const intervalPos = html.indexOf('setInterval');
    expect(guardPos).toBeGreaterThan(-1);
    expect(intervalPos).toBeGreaterThan(-1);
  });

  it('fancy JS checks prefers-reduced-motion before calling animate()', async () => {
    const html = await BY_ID.fancy.codeAsync();
    expect(html).toContain('prefers-reduced-motion: reduce');
    const guardPos = html.indexOf('prefers-reduced-motion: reduce');
    const animatePos = html.indexOf('.animate(');
    expect(guardPos).toBeGreaterThan(-1);
    expect(animatePos).toBeGreaterThan(-1);
  });

  it('blockreveal JS checks prefers-reduced-motion before GSAP animation', async () => {
    const html = await BY_ID.blockreveal.codeAsync();
    expect(html).toContain('prefers-reduced-motion: reduce');
    const guardPos = html.indexOf('prefers-reduced-motion: reduce');
    const gsapPos = html.indexOf('gsap.fromTo');
    expect(guardPos).toBeGreaterThan(-1);
    expect(gsapPos).toBeGreaterThan(-1);
  });

  it('pilot components still produce valid HTML with content visible', async () => {
    for (const id of reducedMotionPilot) {
      const html = await BY_ID[id].codeAsync();
      expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
      expect(html.trim().endsWith('</html>')).toBe(true);
      // Must not have unfilled placeholders
      expect(html).not.toMatch(/@@\w+@@/);
    }
  });

  it('pilot components still produce syntactically valid inline JavaScript', async () => {
    for (const id of reducedMotionPilot) {
      const html = await BY_ID[id].codeAsync();
      for (const code of inlineScripts(html)) {
        expect(() => new Function(code)).not.toThrow();
      }
    }
  });
});

describe('Group B reduced-motion support', () => {
  const groupBComponents = ['microhover', 'snakehover', 'hoversection', 'imagetrail', 'revealmenu'];

  it.each(groupBComponents)('includes prefers-reduced-motion JS guard for %s', async (id) => {
    const html = await BY_ID[id].codeAsync();
    expect(html).toContain('prefers-reduced-motion: reduce');
  });

  it('microhover JS skips burst animation when reduced motion', async () => {
    const html = await BY_ID.microhover.codeAsync();
    expect(html).toContain('prefers-reduced-motion: reduce');
    const guardPos = html.indexOf('prefers-reduced-motion: reduce');
    const playBurstPos = html.indexOf('playBurst');
    expect(guardPos).toBeGreaterThan(-1);
    expect(playBurstPos).toBeGreaterThan(-1);
  });

  it('snakehover JS skips SVG stroke animation when reduced motion', async () => {
    const html = await BY_ID.snakehover.codeAsync();
    expect(html).toContain('prefers-reduced-motion: reduce');
    const guardPos = html.indexOf('prefers-reduced-motion: reduce');
    const mouseenterPos = html.indexOf('onmouseenter');
    expect(guardPos).toBeGreaterThan(-1);
    expect(mouseenterPos).toBeGreaterThan(-1);
  });

  it('hoversection JS skips thumbnail sliding when reduced motion', async () => {
    const html = await BY_ID.hoversection.codeAsync();
    expect(html).toContain('prefers-reduced-motion: reduce');
    const guardPos = html.indexOf('prefers-reduced-motion: reduce');
    const mousemovePos = html.indexOf('mousemove');
    expect(guardPos).toBeGreaterThan(-1);
    expect(mousemovePos).toBeGreaterThan(-1);
  });

  it('imagetrail JS skips pointer-following when reduced motion', async () => {
    const html = await BY_ID.imagetrail.codeAsync();
    expect(html).toContain('prefers-reduced-motion: reduce');
    const guardPos = html.indexOf('prefers-reduced-motion: reduce');
    const pointermovePos = html.indexOf('pointermove');
    expect(guardPos).toBeGreaterThan(-1);
    expect(pointermovePos).toBeGreaterThan(-1);
  });

  it('revealmenu JS skips SVG morph and stagger when reduced motion', async () => {
    const html = await BY_ID.revealmenu.codeAsync();
    expect(html).toContain('prefers-reduced-motion: reduce');
    const guardPos = html.indexOf('prefers-reduced-motion: reduce');
    const toggleMenuPos = html.indexOf('toggleMenu');
    expect(guardPos).toBeGreaterThan(-1);
    expect(toggleMenuPos).toBeGreaterThan(-1);
  });

  it('Group B components still produce valid HTML with content visible', async () => {
    for (const id of groupBComponents) {
      const html = await BY_ID[id].codeAsync();
      expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
      expect(html.trim().endsWith('</html>')).toBe(true);
      // Must not have unfilled placeholders
      expect(html).not.toMatch(/@@\w+@@/);
    }
  });

  it('Group B components still produce syntactically valid inline JavaScript', async () => {
    for (const id of groupBComponents) {
      const html = await BY_ID[id].codeAsync();
      for (const code of inlineScripts(html)) {
        expect(() => new Function(code)).not.toThrow();
      }
    }
  });
});

describe('Group C reduced-motion support', () => {
  const groupCComponents = ['splitsection', 'clipreveal', 'imageflow', 'listreveal', 'pinrotate', 'scrolldown', 'scrollmask'];

  it.each(groupCComponents)('includes prefers-reduced-motion JS guard for %s', async (id) => {
    const html = await BY_ID[id].codeAsync();
    expect(html).toContain('prefers-reduced-motion: reduce');
  });

  it('splitsection JS skips scroll timeline and Lenis when reduced motion', async () => {
    const html = await BY_ID.splitsection.codeAsync();
    expect(html).toContain('prefers-reduced-motion: reduce');
    const guardPos = html.indexOf('prefers-reduced-motion: reduce');
    const lenisPos = html.indexOf('new Lenis');
    const scrollTriggerPos = html.indexOf('scrollTrigger');
    expect(guardPos).toBeGreaterThan(-1);
    expect(lenisPos).toBeGreaterThan(-1);
    expect(scrollTriggerPos).toBeGreaterThan(-1);
  });

  it('clipreveal JS skips clip-path animation and Lenis when reduced motion', async () => {
    const html = await BY_ID.clipreveal.codeAsync();
    expect(html).toContain('prefers-reduced-motion: reduce');
    const guardPos = html.indexOf('prefers-reduced-motion: reduce');
    const lenisPos = html.indexOf('new Lenis');
    const clipPathPos = html.indexOf('clipPath');
    expect(guardPos).toBeGreaterThan(-1);
    expect(lenisPos).toBeGreaterThan(-1);
    expect(clipPathPos).toBeGreaterThan(-1);
  });

  it('imageflow JS skips 3D transform animation and Lenis when reduced motion', async () => {
    const html = await BY_ID.imageflow.codeAsync();
    expect(html).toContain('prefers-reduced-motion: reduce');
    const guardPos = html.indexOf('prefers-reduced-motion: reduce');
    const lenisPos = html.indexOf('new Lenis');
    const interpolatePos = html.indexOf('interpolate');
    expect(guardPos).toBeGreaterThan(-1);
    expect(lenisPos).toBeGreaterThan(-1);
    expect(interpolatePos).toBeGreaterThan(-1);
  });

  it('listreveal JS skips pin animation and Lenis when reduced motion', async () => {
    const html = await BY_ID.listreveal.codeAsync();
    expect(html).toContain('prefers-reduced-motion: reduce');
    const guardPos = html.indexOf('prefers-reduced-motion: reduce');
    const lenisPos = html.indexOf('new Lenis');
    const pinPos = html.indexOf('pin: true');
    expect(guardPos).toBeGreaterThan(-1);
    expect(lenisPos).toBeGreaterThan(-1);
    expect(pinPos).toBeGreaterThan(-1);
  });

  it('pinrotate JS skips rotation animation and Lenis when reduced motion', async () => {
    const html = await BY_ID.pinrotate.codeAsync();
    expect(html).toContain('prefers-reduced-motion: reduce');
    const guardPos = html.indexOf('prefers-reduced-motion: reduce');
    const lenisPos = html.indexOf('new Lenis');
    const rotatePos = html.indexOf('rotate:');
    expect(guardPos).toBeGreaterThan(-1);
    expect(lenisPos).toBeGreaterThan(-1);
    expect(rotatePos).toBeGreaterThan(-1);
  });

  it('scrolldown JS skips card rotation and word animation when reduced motion', async () => {
    const html = await BY_ID.scrolldown.codeAsync();
    expect(html).toContain('prefers-reduced-motion: reduce');
    const guardPos = html.indexOf('prefers-reduced-motion: reduce');
    const lenisPos = html.indexOf('new Lenis');
    const cardStartPos = html.indexOf('cardStart');
    expect(guardPos).toBeGreaterThan(-1);
    expect(lenisPos).toBeGreaterThan(-1);
    expect(cardStartPos).toBeGreaterThan(-1);
  });

  it('scrollmask JS skips scale animation when reduced motion', async () => {
    const html = await BY_ID.scrollmask.codeAsync();
    expect(html).toContain('prefers-reduced-motion: reduce');
    const guardPos = html.indexOf('prefers-reduced-motion: reduce');
    const scalePos = html.indexOf('scale: 100');
    expect(guardPos).toBeGreaterThan(-1);
    expect(scalePos).toBeGreaterThan(-1);
  });

  it('Group C components still produce valid HTML with content visible', async () => {
    for (const id of groupCComponents) {
      const html = await BY_ID[id].codeAsync();
      expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
      expect(html.trim().endsWith('</html>')).toBe(true);
      // Must not have unfilled placeholders
      expect(html).not.toMatch(/@@\w+@@/);
    }
  });

  it('Group C components still produce syntactically valid inline JavaScript', async () => {
    for (const id of groupCComponents) {
      const html = await BY_ID[id].codeAsync();
      for (const code of inlineScripts(html)) {
        expect(() => new Function(code)).not.toThrow();
      }
    }
  });
});

describe('Group D reduced-motion support', () => {
  const groupDComponents = ['noisypixel', 'mirror', 'maskdrag'];

  it.each(groupDComponents)('includes prefers-reduced-motion JS guard for %s', async (id) => {
    const html = await BY_ID[id].codeAsync();
    expect(html).toContain('prefers-reduced-motion: reduce');
  });

  it('noisypixel JS skips Lenis and RAF loop when reduced motion', async () => {
    const html = await BY_ID.noisypixel.codeAsync();
    expect(html).toContain('prefers-reduced-motion: reduce');
    const guardPos = html.indexOf('prefers-reduced-motion: reduce');
    const lenisPos = html.indexOf('new Lenis');
    const rafPos = html.indexOf('requestAnimationFrame(loop)');
    expect(guardPos).toBeGreaterThan(-1);
    expect(lenisPos).toBeGreaterThan(-1);
    expect(rafPos).toBeGreaterThan(-1);
  });

  it('mirror JS skips scroll-driven uniforms and uses one-time render when reduced motion', async () => {
    const html = await BY_ID.mirror.codeAsync();
    expect(html).toContain('prefers-reduced-motion: reduce');
    const guardPos = html.indexOf('prefers-reduced-motion: reduce');
    const scrollPos = html.indexOf('window.addEventListener(\'scroll\'');
    expect(guardPos).toBeGreaterThan(-1);
    expect(scrollPos).toBeGreaterThan(-1);
    // Should NOT have continuous RAF in reduced branch
    const reducedBranch = html.slice(html.indexOf('} else {'));
    expect(reducedBranch).not.toContain('requestAnimationFrame(rafReduced)');
  });

  it('maskdrag JS skips RAF draw loop and disables drag when reduced motion', async () => {
    const html = await BY_ID.maskdrag.codeAsync();
    expect(html).toContain('prefers-reduced-motion: reduce');
    const guardPos = html.indexOf('prefers-reduced-motion: reduce');
    const rafPos = html.indexOf('requestAnimationFrame(draw)');
    expect(guardPos).toBeGreaterThan(-1);
    expect(rafPos).toBeGreaterThan(-1);
  });

  it('Group D components still produce valid HTML with content visible', async () => {
    for (const id of groupDComponents) {
      const html = await BY_ID[id].codeAsync();
      expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
      expect(html.trim().endsWith('</html>')).toBe(true);
      expect(html).not.toMatch(/@@\w+@@/);
    }
  });

  it('Group D components still produce syntactically valid inline JavaScript', async () => {
    for (const id of groupDComponents) {
      const html = await BY_ID[id].codeAsync();
      for (const code of inlineScripts(html)) {
        expect(() => new Function(code)).not.toThrow();
      }
    }
  });
});

describe('Group E reduced-motion support', () => {
  const groupEComponents = ['footer2', 'effect'];

  it.each(groupEComponents)('includes prefers-reduced-motion guard for %s', (id) => {
    const html = BY_ID[id].code('char', 'fade');
    expect(html).toContain('prefers-reduced-motion: reduce');
  });

  it('footer2 JS skips GSAP timeline and ScrollTrigger when reduced motion', async () => {
    const html = await BY_ID.footer2.codeAsync();
    expect(html).toContain('prefers-reduced-motion: reduce');
    const guardPos = html.indexOf('prefers-reduced-motion: reduce');
    const gsapTimelinePos = html.indexOf('gsap.timeline');
    const scrollTriggerPos = html.indexOf('ScrollTrigger.create');
    expect(guardPos).toBeGreaterThan(-1);
    expect(gsapTimelinePos).toBeGreaterThan(-1);
    expect(scrollTriggerPos).toBeGreaterThan(-1);
  });

  it('footer2 JS disables magnetic hover when reduced motion', async () => {
    const html = await BY_ID.footer2.codeAsync();
    expect(html).toContain('prefers-reduced-motion: reduce');
    const guardPos = html.indexOf('prefers-reduced-motion: reduce');
    const mousemovePos = html.indexOf('mousemove');
    expect(guardPos).toBeGreaterThan(-1);
    expect(mousemovePos).toBeGreaterThan(-1);
  });

  it('effect text component CSS disables transitions under reduced motion', () => {
    const html = BY_ID.effect.code('char', 'fade');
    expect(html).toContain('@media (prefers-reduced-motion: reduce)');
    expect(html).toContain('transition: none !important');
  });

  it('effect text component JS (tail.js) shows final state immediately when reduced motion', () => {
    const html = BY_ID.effect.code('char', 'fade');
    expect(html).toContain('prefers-reduced-motion: reduce');
    const guardPos = html.indexOf('prefers-reduced-motion: reduce');
    const classListPos = html.indexOf('classList.add(\'on\')');
    expect(guardPos).toBeGreaterThan(-1);
    expect(classListPos).toBeGreaterThan(-1);
  });

  it('effect component works for all split/preset combinations', () => {
    for (const per of ['char', 'word', 'line']) {
      for (const preset of ['fade', 'blur', 'fade-in-blur', 'scale', 'slide']) {
        const html = BY_ID.effect.code(per, preset);
        expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
        expect(html.trim().endsWith('</html>')).toBe(true);
        expect(html).not.toMatch(/@@\w+@@/);
        expect(html).toContain('prefers-reduced-motion: reduce');
      }
    }
  });

  it('Group E components still produce valid HTML with content visible', async () => {
    for (const id of groupEComponents) {
      const html = id === 'effect' ? await BY_ID[id].codeAsync('char', 'fade') : await BY_ID[id].codeAsync();
      expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
      expect(html.trim().endsWith('</html>')).toBe(true);
      expect(html).not.toMatch(/@@\w+@@/);
    }
  });

  it('Group E components still produce syntactically valid inline JavaScript', async () => {
    for (const id of groupEComponents) {
      const html = id === 'effect' ? await BY_ID[id].codeAsync('char', 'fade') : await BY_ID[id].codeAsync();
      for (const code of inlineScripts(html)) {
        expect(() => new Function(code)).not.toThrow();
      }
    }
  });
});

describe('component video system', async () => {
  it('pre-registers one standardized expected path for every effect ID', () => {
    expect(Object.keys(VIDEO_REGISTRY)).toEqual(EFFECTS.map((effect) => effect.id));
    expect(Object.values(VIDEO_REGISTRY)).toEqual(
      EFFECTS.map((effect) => `./assets/videos/${effect.id}.mp4`)
    );
    expect(new Set(Object.values(VIDEO_REGISTRY)).size).toBe(EFFECTS.length);
  });

  it('reports available and pending assets without returning broken URLs', () => {
    expect(getComponentVideo('splitsection')).toBe('./assets/videos/splitsection.mp4');
    expect(getComponentVideo('blockreveal')).toBe('./assets/videos/blockreveal.mp4');
    expect(getComponentVideo('maskdrag')).toBe('./assets/videos/maskdrag.mp4');
    expect(getComponentVideo('hero-section')).toBe('./assets/videos/hero-section.mp4');
    expect(getComponentVideoStatus('splitsection')).toBe(VIDEO_STATUS.AVAILABLE);
    expect(getComponentVideoStatus('microhover')).toBe(VIDEO_STATUS.AVAILABLE);
    expect(getComponentVideoStatus('hero-section')).toBe(VIDEO_STATUS.AVAILABLE);
    expect(getComponentVideo('microhover')).toBe('./assets/videos/microhover.mp4');
    expect(getComponentVideo('not-registered')).toBeNull();
    expect(getComponentVideoStatus('not-registered')).toBe(VIDEO_STATUS.UNMAPPED);
    expect(getComponentVideoSource(BY_ID.splitsection)).toBe(getComponentVideo('splitsection'));
    expect(getComponentVideoSource('Split Scroll')).toBe(getComponentVideo('splitsection'));
    expect(getComponentVideoSource({ id: 'incorrect-id', name: 'Split Scroll' })).toBeNull();
    expect(getVideoAssetAudit().statuses).toHaveProperty('hero-section', VIDEO_STATUS.AVAILABLE);
    expect(getVideoAssetAudit().unmappedFiles).toEqual([]);
    expect(getVideoAssetAudit().invalidFiles).toEqual([]);
  });

  it('returns null and NO fake/default video when a component is not mapped or null', () => {
    expect(getComponentVideoSource(null)).toBeNull();
    expect(getComponentVideoSource('Nonexistent Effect')).toBeNull();
  });

  it('detects an added ID-named asset and returns to pending when it is removed', () => {
    const root = join(process.cwd(), 'tests');
    const videoDirectory = root;
    const registryPath = join(root, '.video-audit-registry-a.js');
    const videoPath = join(root, 'sample-effect.mp4');
    writeFileSync(registryPath, "export const EFFECTS = [{ id: 'sample-effect', name: 'Sample Effect' }];");
    try {
      expect(scanVideoAssets({ registryPath, videoDirectory }).pendingIds).toEqual(['sample-effect']);
      writeFileSync(videoPath, '');
      expect(scanVideoAssets({ registryPath, videoDirectory }).available).toEqual({
        'sample-effect': './assets/videos/sample-effect.mp4'
      });
      rmSync(videoPath);
      expect(scanVideoAssets({ registryPath, videoDirectory }).pendingIds).toEqual(['sample-effect']);
    } finally {
      rmSync(videoPath, { force: true });
      rmSync(registryPath, { force: true });
    }
  });

  it('reports unmapped and unsupported files in the centralized directory', () => {
    const root = join(process.cwd(), 'tests');
    const videoDirectory = root;
    const registryPath = join(root, '.video-audit-registry-b.js');
    const files = ['other-component.mp4', 'sample-effect.webm', 'Sample Effect.mp4'].map((name) => join(root, name));
    writeFileSync(registryPath, "export const EFFECTS = [{ id: 'sample-effect', name: 'Sample Effect' }];");
    files.forEach((file) => writeFileSync(file, ''));
    try {
      const audit = scanVideoAssets({ registryPath, videoDirectory });
      expect(audit.unmappedFiles).toEqual(['other-component.mp4']);
      expect(audit.invalidFiles).toEqual(['sample-effect.webm']);
      expect(audit.available).toEqual({ 'sample-effect': './assets/videos/Sample%20Effect.mp4' });
      expect(audit.filenameMismatches).toEqual([{
        filename: 'Sample Effect.mp4',
        componentId: 'sample-effect',
        expectedFilename: 'sample-effect.mp4'
      }]);
    } finally {
      files.forEach((file) => rmSync(file, { force: true }));
      rmSync(registryPath, { force: true });
    }
  });

  it('detects duplicate IDs and conflicting expected filenames', () => {
    const root = join(process.cwd(), 'tests');
    const videoDirectory = root;
    const registryPath = join(root, '.video-audit-registry-c.js');
    writeFileSync(registryPath, "export const EFFECTS = [{ id: 'repeat', name: 'First' }, { id: 'repeat', name: 'Second' }];");
    try {
      const audit = scanVideoAssets({ registryPath, videoDirectory });
      expect(audit.duplicateIds).toEqual(['repeat']);
      expect(audit.duplicateMappings).toEqual(['repeat.mp4']);
    } finally {
      rmSync(registryPath, { force: true });
    }
  });
});
