/* Animated 3D AI Orb Mascot controller for #aiFab.
   Handles natural blinking, subtle looking around, pointer hover tracking,
   prefers-reduced-motion, and tab-visibility pausing with minimal overhead. */

const GAZE_TARGETS = [
  { x: -3.4, y: 0 },     // look left
  { x: 3.4, y: 0 },      // look right
  { x: 0, y: -2.4 },     // look slightly up
  { x: 0, y: 2.4 },      // look slightly down
  { x: -2.4, y: -1.6 },  // glance up-left
  { x: 2.4, y: -1.6 }    // glance up-right
];

function randBetween(min, max) {
  return min + Math.random() * (max - min);
}

export function initAIMascot(doc = document, win = window) {
  const fab = doc.getElementById('aiFab');
  const orb = doc.getElementById('aiOrb');
  const eyesWrap = doc.getElementById('aiOrbEyes');
  if (!fab || !orb || !eyesWrap) {return () => {};}

  const eyes = Array.from(eyesWrap.querySelectorAll('.ai-orb-eye'));
  const motionQuery = typeof win.matchMedia === 'function'
    ? win.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false, addEventListener: null, removeEventListener: null };

  let blinkTimer = null;
  let blinkResetTimer = null;
  let doubleBlinkTimer = null;
  let gazeTimer = null;
  let gazeReturnTimer = null;
  let isHovered = false;
  let isDestroyed = false;

  const isPaused = () => isDestroyed || motionQuery.matches || doc.hidden;

  function clearTimers() {
    clearTimeout(blinkTimer);
    clearTimeout(blinkResetTimer);
    clearTimeout(doubleBlinkTimer);
    clearTimeout(gazeTimer);
    clearTimeout(gazeReturnTimer);
  }

  function setEyesOffset(x, y) {
    eyesWrap.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
  }

  function triggerSingleBlink(onDone) {
    eyes.forEach((eye) => eye.classList.add('is-blinking'));
    blinkResetTimer = setTimeout(() => {
      eyes.forEach((eye) => eye.classList.remove('is-blinking'));
      if (onDone) {onDone();}
    }, 140);
  }

  function scheduleBlink() {
    clearTimeout(blinkTimer);
    if (isPaused()) {return;}

    blinkTimer = setTimeout(() => {
      if (isPaused()) {return;}
      const shouldDoubleBlink = Math.random() < 0.24;
      triggerSingleBlink(() => {
        if (isPaused()) {return;}
        if (shouldDoubleBlink) {
          doubleBlinkTimer = setTimeout(() => {
            if (!isPaused()) {triggerSingleBlink(scheduleBlink);}
          }, 115);
        } else {
          scheduleBlink();
        }
      });
    }, randBetween(2200, 4800));
  }

  function scheduleGaze() {
    clearTimeout(gazeTimer);
    clearTimeout(gazeReturnTimer);
    if (isPaused()) {return;}

    gazeTimer = setTimeout(() => {
      if (isPaused()) {return;}
      if (!isHovered) {
        const target = GAZE_TARGETS[Math.floor(Math.random() * GAZE_TARGETS.length)];
        setEyesOffset(target.x, target.y);

        gazeReturnTimer = setTimeout(() => {
          if (!isHovered && !isPaused()) {
            setEyesOffset(0, 0);
          }
          scheduleGaze();
        }, randBetween(1100, 2100));
      } else {
        scheduleGaze();
      }
    }, randBetween(2100, 4400));
  }

  function syncAnimationState() {
    if (motionQuery.matches || doc.hidden) {
      clearTimers();
      orb.classList.add('is-tab-hidden');
      eyes.forEach((eye) => eye.classList.remove('is-blinking'));
      setEyesOffset(0, 0);
    } else {
      orb.classList.remove('is-tab-hidden');
      scheduleBlink();
      scheduleGaze();
    }
  }

  function handlePointerMove(e) {
    if (isPaused() || e.pointerType === 'touch') {return;}
    isHovered = true;
    const rect = orb.getBoundingClientRect();
    if (!rect.width || !rect.height) {return;}
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / (rect.width * 0.9)));
    const dy = Math.max(-1, Math.min(1, (e.clientY - cy) / (rect.height * 0.9)));
    setEyesOffset(dx * 3.6, dy * 2.6);
  }

  function handlePointerEnter(e) {
    if (e.pointerType === 'touch') {return;}
    isHovered = true;
    handlePointerMove(e);
  }

  function handlePointerLeave() {
    isHovered = false;
    setEyesOffset(0, 0);
  }

  fab.addEventListener('pointerenter', handlePointerEnter);
  fab.addEventListener('pointermove', handlePointerMove);
  fab.addEventListener('pointerleave', handlePointerLeave);
  doc.addEventListener('visibilitychange', syncAnimationState);
  if (motionQuery.addEventListener) {
    motionQuery.addEventListener('change', syncAnimationState);
  }

  syncAnimationState();

  return () => {
    isDestroyed = true;
    clearTimers();
    fab.removeEventListener('pointerenter', handlePointerEnter);
    fab.removeEventListener('pointermove', handlePointerMove);
    fab.removeEventListener('pointerleave', handlePointerLeave);
    doc.removeEventListener('visibilitychange', syncAnimationState);
    if (motionQuery.removeEventListener) {
      motionQuery.removeEventListener('change', syncAnimationState);
    }
  };
}

