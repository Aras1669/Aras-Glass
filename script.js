/* ------------------------------------------------------------------ settings */

// The hidden HTML div is the only place to edit these values.
// Example: gokkusagi=0.8
const SETTING_MAP = {
  parilti: 'highlight',
  kenar: 'rimWidth',
  gokkusagi: 'dispersion',
  yaklasma: 'merge',
  zoom: 'zoom',
  kirinim: 'bend',
  renk: 'tint',
  golge: 'shadow'
};

const SETTING_LIMITS = {
  highlight: [0, 2],
  rimWidth: [1, 80],
  dispersion: [0, 2],
  merge: [0, 100],
  zoom: [0.5, 3],
  bend: [0, 2],
  tint: [0, 0.5],
  shadow: [0, 1]
};

function readLiquidSettings() {
  const defaults = {
    highlight: 0.75,
    rimWidth: 25,
    dispersion: 0.5,
    merge: 30,
    zoom: 1.1,
    bend: 0.75,
    tint: 0.04,
    shadow: 0.35
  };

  const settingsElement = document.getElementById('liquid-glass-settings');
  if (!settingsElement) return defaults;

  const lines = settingsElement.textContent.split(/\r?\n/);
  for (const line of lines) {
    const match = line.match(/^\s*([a-zA-ZğüşöçıİĞÜŞÖÇ]+)\s*[:=]\s*(-?(?:\d+\.?\d*|\.\d+))\s*$/i);
    if (!match) continue;

    const key = SETTING_MAP[match[1].toLocaleLowerCase('tr-TR')];
    if (!key) continue;

    const value = Number(match[2]);
    if (!Number.isFinite(value)) continue;

    const [min, max] = SETTING_LIMITS[key];
    defaults[key] = Math.max(min, Math.min(max, value));
  }

  return defaults;
}

const LIQUID_SETTINGS = readLiquidSettings();
const STRETCH_STRENGTH = 30;
const GLASS_OPTIONS = {
  rimWidth: LIQUID_SETTINGS.rimWidth,
  bend: LIQUID_SETTINGS.bend,
  dispersion: LIQUID_SETTINGS.dispersion,
  zoom: LIQUID_SETTINGS.zoom,
  highlight: LIQUID_SETTINGS.highlight,
  merge: LIQUID_SETTINGS.merge,
  tint: LIQUID_SETTINGS.tint,
  shadow: LIQUID_SETTINGS.shadow
};


/* ---------------------------------------------------------- backgrounds */

function makePattern() {
  const hero = document.getElementById('hero');
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const width = Math.max(1, Math.round(hero.clientWidth * dpr));
  const height = Math.max(1, Math.round(hero.clientHeight * dpr));
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, width, height);
  g.addColorStop(0, '#1b1464');
  g.addColorStop(0.5, '#c2185b');
  g.addColorStop(1, '#ff9800');
  x.fillStyle = g;
  x.fillRect(0, 0, width, height);
  x.strokeStyle = 'rgba(255,255,255,.4)';
  x.lineWidth = Math.max(1, dpr);
  const step = 40 * dpr;
  for (let i = 0; i <= width; i += step) {
    x.beginPath(); x.moveTo(i, 0); x.lineTo(i, height); x.stroke();
  }
  for (let j = 0; j <= height; j += step) {
    x.beginPath(); x.moveTo(0, j); x.lineTo(width, j); x.stroke();
  }
  return c.toDataURL('image/jpeg', 0.92);
}

// A second image-style background, drawn into a canvas so no external image file is needed.
function makeImageBackground() {
  const hero = document.getElementById('hero');
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const width = Math.max(1, Math.round(hero.clientWidth * dpr));
  const height = Math.max(1, Math.round(hero.clientHeight * dpr));
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const x = c.getContext('2d');

  const base = x.createLinearGradient(0, 0, width, height);
  base.addColorStop(0, '#071827');
  base.addColorStop(0.46, '#17234b');
  base.addColorStop(1, '#090b18');
  x.fillStyle = base;
  x.fillRect(0, 0, width, height);

  // Soft, overlapping light fields create a photographic/aurora-like image.
  x.save();
  x.globalCompositeOperation = 'screen';
  const blooms = [
    { px: 0.18, py: 0.20, r: 0.44, color: 'rgba(36,205,220,.72)' },
    { px: 0.78, py: 0.25, r: 0.42, color: 'rgba(137,91,255,.66)' },
    { px: 0.54, py: 0.78, r: 0.48, color: 'rgba(255,74,154,.42)' },
    { px: 0.92, py: 0.82, r: 0.34, color: 'rgba(39,125,255,.52)' }
  ];
  for (const bloom of blooms) {
    const radius = Math.max(width, height) * bloom.r;
    const radial = x.createRadialGradient(
      width * bloom.px, height * bloom.py, 0,
      width * bloom.px, height * bloom.py, radius
    );
    radial.addColorStop(0, bloom.color);
    radial.addColorStop(0.38, bloom.color.replace(/,\s*([\d.]+)\)$/, ', 0.22)'));
    radial.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = radial;
    x.fillRect(0, 0, width, height);
  }

  // Curved translucent ribbons give the background a liquid-glass feel.
  const ribbons = [
    { y: 0.22, offset: -0.18, color: 'rgba(103,234,255,.22)', line: 2.2 },
    { y: 0.49, offset: 0.13, color: 'rgba(186,151,255,.20)', line: 1.7 },
    { y: 0.76, offset: -0.08, color: 'rgba(255,150,203,.16)', line: 1.4 }
  ];
  for (const ribbon of ribbons) {
    x.beginPath();
    x.moveTo(-width * 0.08, height * ribbon.y);
    x.bezierCurveTo(
      width * 0.25, height * (ribbon.y + ribbon.offset),
      width * 0.62, height * (ribbon.y - ribbon.offset),
      width * 1.08, height * (ribbon.y + ribbon.offset * 0.35)
    );
    x.strokeStyle = ribbon.color;
    x.lineWidth = Math.max(1, dpr * ribbon.line);
    x.shadowColor = ribbon.color;
    x.shadowBlur = 26 * dpr;
    x.stroke();
  }
  x.restore();

  // A faint vignette keeps the central title legible.
  const vignette = x.createRadialGradient(
    width * 0.5, height * 0.48, Math.min(width, height) * 0.12,
    width * 0.5, height * 0.48, Math.max(width, height) * 0.72
  );
  vignette.addColorStop(0, 'rgba(3,6,17,.02)');
  vignette.addColorStop(1, 'rgba(2,4,13,.68)');
  x.fillStyle = vignette;
  x.fillRect(0, 0, width, height);

  return c.toDataURL('image/jpeg', 0.94);
}

function makeTitleTexture() {
  const hero = document.getElementById('hero');
  const title = document.getElementById('mainTitle');
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const width = Math.max(1, Math.round(hero.clientWidth * dpr));
  const height = Math.max(1, Math.round(hero.clientHeight * dpr));
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const x = c.getContext('2d');
  x.setTransform(dpr, 0, 0, dpr, 0, 0);

  const heroRect = hero.getBoundingClientRect();
  const titleRect = title.getBoundingClientRect();
  const style = getComputedStyle(title);
  x.font = style.font;
  if ('letterSpacing' in x) x.letterSpacing = style.letterSpacing;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillStyle = '#fff';
  x.shadowColor = 'rgba(255,255,255,.22)';
  x.shadowBlur = 14;
  x.fillText(
    title.textContent.trim(),
    titleRect.left - heroRect.left + titleRect.width / 2,
    titleRect.top - heroRect.top + titleRect.height / 2,
    titleRect.width
  );
  return c.toDataURL('image/png');
}

let pattern = makePattern();
let imageBackground = makeImageBackground();
let titleTexture = makeTitleTexture();
let activeBackground = 'pattern';
const glass = window.ArasGlass.create('#hero', {
  ...GLASS_OPTIONS,
  image: pattern,
  titleImage: titleTexture
});

// Keep a readable heading on devices that cannot create a WebGL2 context.
if (document.getElementById('hero').hasAttribute('data-glass-fallback')) {
  document.getElementById('mainTitle').style.color = '#fff';
}

document.querySelectorAll('[data-bg]').forEach((button) => button.addEventListener('click', () => {
  document.querySelectorAll('[data-bg]').forEach((other) => {
    const selected = other === button;
    other.classList.toggle('on', selected);
    other.setAttribute('aria-pressed', String(selected));
  });

  activeBackground = button.dataset.bg;
  glass.set({ image: activeBackground === 'pattern' ? pattern : imageBackground });
}));

// Rebuild the backgrounds and title texture when the viewport changes.
let textureRefresh = 0;
window.addEventListener('resize', () => {
  cancelAnimationFrame(textureRefresh);
  textureRefresh = requestAnimationFrame(() => {
    pattern = makePattern();
    imageBackground = makeImageBackground();
    titleTexture = makeTitleTexture();
    glass.set({
      image: activeBackground === 'pattern' ? pattern : imageBackground,
      titleImage: titleTexture
    });
  });
}, { passive: true });

/* ---------------------------------------------------------- orb physics */

const clampFlow = (value, min, max) => Math.max(min, Math.min(max, value));
const smoothStepFlow = (a, b, value) => {
  const t = clampFlow((value - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

document.querySelectorAll('.orb').forEach((orb) => {
  const label = orb.querySelector('.orb-label');
  const area = document.getElementById('hero');

  const state = {
    x: 0, y: 0,
    vx: 0, vy: 0,
    targetX: 0, targetY: 0,
    stretch: 1,
    stretchVelocity: 0,
    angle: 0,
    angleVelocity: 0,
    tailSide: 1,
    tailVelocity: 0,
    turnPulse: 0,
    turnStretch: 1,
    bouncePending: false,
    bounceActive: false,
    bounceTimer: 0,
    bounceDepth: 0.02,
    bounceRecovering: false,
    frame: 0,
    lastFrame: 0,
    dragging: null
  };

  let baseLeft = orb.offsetLeft;
  let baseTop = orb.offsetTop;
  let width = orb.offsetWidth;
  let height = orb.offsetHeight;
  const edge = 12;

  const refreshMetrics = () => {
    baseLeft = orb.offsetLeft;
    baseTop = orb.offsetTop;
    width = orb.offsetWidth;
    height = orb.offsetHeight;
  };
  window.addEventListener('resize', refreshMetrics, { passive: true });

  const bounds = () => ({
    minX: edge - baseLeft,
    maxX: Math.max(edge - baseLeft, area.clientWidth - edge - baseLeft - width),
    minY: edge - baseTop,
    maxY: Math.max(edge - baseTop, area.clientHeight - edge - baseTop - height)
  });

  const setLiquidShape = () => {
    const stretch = state.stretch;
    const angle = state.angle;
    const tailSide = state.tailSide;
    orb.style.setProperty('--flow-angle', String(angle));
    orb.style.setProperty('--flow-stretch', String(stretch));
    orb.style.setProperty('--flow-tail', String(tailSide));

    if (!label) return;
    const k = stretch - 1;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const a = 1 + k * c * c;
    const b = k * c * s;
    const d = 1 + k * s * s;
    const halfAxis = (Math.abs(c) * width + Math.abs(s) * height) * 0.5;
    const tail = k * halfAxis;
    const tx = -c * tail * tailSide;
    const ty = -s * tail * tailSide;
    label.style.transform =
      `matrix(${a.toFixed(4)}, ${b.toFixed(4)}, ${b.toFixed(4)}, ${d.toFixed(4)}, ${tx.toFixed(2)}, ${ty.toFixed(2)})`;
  };

  const targetStretchForSpeed = (speed) => {
    const response = smoothStepFlow(190, 1250, speed);
    return 1 + response * (STRETCH_STRENGTH / 100) * 0.9;
  };

  const applyBounds = (bounce = false) => {
    const b = bounds();
    if (state.x < b.minX) {
      state.x = b.minX;
      state.vx = bounce ? Math.abs(state.vx) * 0.22 : 0;
    } else if (state.x > b.maxX) {
      state.x = b.maxX;
      state.vx = bounce ? -Math.abs(state.vx) * 0.22 : 0;
    }
    if (state.y < b.minY) {
      state.y = b.minY;
      state.vy = bounce ? Math.abs(state.vy) * 0.22 : 0;
    } else if (state.y > b.maxY) {
      state.y = b.maxY;
      state.vy = bounce ? -Math.abs(state.vy) * 0.22 : 0;
    }
  };

  const finishAnimation = () => {
    state.frame = 0;
    state.lastFrame = 0;
    if (Math.abs(state.x) < 0.015 && Math.abs(state.y) < 0.015) {
      state.x = 0;
      state.y = 0;
      orb.style.transform = '';
    }
    if (Math.abs(state.stretch - 1) < 0.002) {
      state.stretch = 1;
      state.stretchVelocity = 0;
      state.angle = 0;
      state.angleVelocity = 0;
      state.tailSide = 1;
      state.tailVelocity = 0;
      state.turnPulse = 0;
      state.turnStretch = 1;
      state.bouncePending = false;
      state.bounceActive = false;
      state.bounceTimer = 0;
      state.bounceDepth = 0.02;
      state.bounceRecovering = false;
      setLiquidShape();
    }
  };

  const animate = (now) => {
    const dt = Math.min(Math.max((now - (state.lastFrame || now)) / 1000, 0), 0.032);
    state.lastFrame = now;

    const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
    const h = dt / steps;
    if (state.dragging) {
      for (let i = 0; i < steps; i++) {
        const ax = (state.targetX - state.x) * 1850 - state.vx * 82;
        const ay = (state.targetY - state.y) * 1850 - state.vy * 82;
        state.vx += ax * h;
        state.vy += ay * h;
        state.x += state.vx * h;
        state.y += state.vy * h;
      }
    } else {
      state.x += state.vx * dt;
      state.y += state.vy * dt;
      const friction = Math.exp(-16.0 * dt);
      state.vx *= friction;
      state.vy *= friction;
      applyBounds(true);
    }

    const objectSpeed = Math.hypot(state.vx, state.vy);
    const pointerSpeed = state.dragging
      ? Math.hypot(state.dragging.pointerVx, state.dragging.pointerVy)
      : 0;
    const rawPointerSpeed = state.dragging ? (state.dragging.rawSpeed || 0) : 0;

    // During a drag, the liquid direction follows the hand. Raw pointer speed
    // is also considered so the extension does not collapse at the instant a
    // fast reversal passes through a near-zero filtered velocity.
    // Direction follows the most recent valid pointer segment, not the orb's
    // delayed position spring. This is important when the hand turns 90°.
    const liveDirectionSpeed = state.dragging
      ? Math.hypot(state.dragging.directionVx, state.dragging.directionVy)
      : 0;
    const usePointerDirection = state.dragging && liveDirectionSpeed > 32;
    const motionVx = usePointerDirection ? state.dragging.directionVx : state.vx;
    const motionVy = usePointerDirection ? state.dragging.directionVy : state.vy;
    const speed = Math.max(
      objectSpeed,
      pointerSpeed * (state.dragging ? 0.72 : 0),
      rawPointerSpeed * (state.dragging ? 0.58 : 0)
    );

    // Keep the previous extension magnitude alive while its direction turns.
    // This prevents the old tail from shrinking to a circle before the new
    // tail appears on the opposite side.
    state.turnPulse *= Math.exp(-dt * 9.0);
    // Release the retained stretch faster once the pointer is no longer held.
    state.turnStretch = 1 + (state.turnStretch - 1) * Math.exp(-dt * (state.dragging ? 3.2 : 8.0));
    const targetStretch = Math.max(
      targetStretchForSpeed(speed),
      state.turnStretch
    ) + state.turnPulse * 0.12;
    // A firmer spring and stronger damping bring the orb back promptly
    // without making the return feel rigid or oscillatory.
    if (state.bounceActive) {
      state.bounceTimer += dt;
      if (state.bounceTimer >= 0.12) state.bounceActive = false;
    }
    const springTarget = state.bounceActive
      ? 1 - state.bounceDepth
      : (state.bounceRecovering && !state.dragging ? 1 : targetStretch);
    const springStrength = state.bounceRecovering ? 650 : 245;
    const springDamping = state.bounceRecovering ? 51 : 29;
    const shapeAcceleration = (springTarget - state.stretch) * springStrength -
      state.stretchVelocity * springDamping;
    state.stretchVelocity += shapeAcceleration * dt;
    state.stretch += state.stretchVelocity * dt;
    state.stretch = clampFlow(state.stretch, 0.78, 3.7);
    if (state.bounceRecovering && !state.bounceActive &&
        Math.abs(state.stretch - 1) < 0.002 && Math.abs(state.stretchVelocity) < 0.035) {
      state.bounceRecovering = false;
    }

    // Arm one brief inward bounce only after a clearly large stretch has
    // nearly recovered; small deformations return normally without bouncing.
    const currentSpeedForBounce = Math.hypot(state.vx, state.vy);
    if (state.bouncePending && !state.dragging && currentSpeedForBounce < 150 &&
        state.stretch <= 1.06 && state.stretchVelocity < 0) {
      // After returning close to its resting size, briefly target a slightly
      // compressed shape, then spring back to exactly 1.0. This is a short
      // inward bounce rather than a long oscillation.
      state.bouncePending = false;
      state.bounceActive = true;
      state.bounceTimer = 0;
      state.bounceRecovering = true;
      state.turnStretch = 1;
      state.turnPulse = 0;
    }

    let targetTailSide = state.tailSide;
    let directionX = motionVx;
    let directionY = motionVy;
    const directionSpeed = Math.hypot(directionX, directionY);

    if (directionSpeed > 24) {
      // Ignore small cross-axis pointer noise. A nearly horizontal pull should
      // remain horizontal instead of stretching opposite diagonal corners.
      if (Math.abs(directionY) < Math.abs(directionX) * 0.16) directionY = 0;
      else if (Math.abs(directionX) < Math.abs(directionY) * 0.16) directionX = 0;

      const targetDirection = Math.atan2(directionY, directionX);
      let delta = targetDirection - state.angle;
      // The stretch axis is a LINE, not an arrow: angle and angle + PI describe
      // the same axis. Rotate the axis by at most 90 degrees, while the tail
      // side below changes independently. This prevents a left/right reversal
      // from swinging the whole stretched orb through a diagonal.
      delta = ((delta + Math.PI * 0.5) % Math.PI + Math.PI) % Math.PI - Math.PI * 0.5;
      const representedTarget = state.angle + delta;
      targetTailSide = Math.cos(targetDirection - representedTarget) >= 0 ? 1 : -1;

      // A new pointer direction should replace the old axis quickly. Use a
      // critically-damped, higher-frequency spring and discard most angular
      // momentum on a clear turn so a vertical pull cannot linger after the
      // hand has already moved horizontally.
      if (state.dragging && state.dragging.directionChanged) {
        state.angleVelocity *= 0.12;
        state.dragging.directionChanged = false;
      }
      const angularFrequency = 28;
      const angularAcceleration = delta * angularFrequency * angularFrequency -
        state.angleVelocity * 2 * angularFrequency;
      state.angleVelocity += angularAcceleration * dt;
      state.angleVelocity = clampFlow(state.angleVelocity, -22, 22);
      state.angle += state.angleVelocity * dt;
    } else {
      state.angleVelocity *= Math.exp(-dt * 8);
    }

    // The tail migrates across the orb on its own damped spring. On a pure
    // left/right reversal the ellipse stays horizontal while its trailing end
    // moves smoothly from one side to the other.
    const tailAcceleration = (targetTailSide - state.tailSide) * 105 - state.tailVelocity * 20;
    state.tailVelocity += tailAcceleration * dt;
    state.tailSide += state.tailVelocity * dt;
    state.tailSide = clampFlow(state.tailSide, -1, 1);

    orb.style.transform = `translate3d(${state.x.toFixed(2)}px, ${state.y.toFixed(2)}px, 0)`;
    setLiquidShape();

    const moving = Math.hypot(state.vx, state.vy) > 4.0 ||
      Math.abs(state.x - state.targetX) > 0.12 || Math.abs(state.y - state.targetY) > 0.12;
    const shaping = Math.abs(state.stretch - 1) > 0.002 ||
      Math.abs(state.stretchVelocity) > 0.018 || state.turnPulse > 0.01 ||
      Math.abs(state.turnStretch - 1) > 0.002 || Math.abs(state.angleVelocity) > 0.02 ||
      state.bounceActive || state.bounceRecovering ||
      Math.abs(state.tailSide - targetTailSide) > 0.002 || Math.abs(state.tailVelocity) > 0.02;

    if (state.dragging || moving || shaping) {
      state.frame = requestAnimationFrame(animate);
    } else {
      state.vx = state.vy = 0;
      state.targetX = state.x;
      state.targetY = state.y;
      finishAnimation();
    }
  };

  const startAnimation = () => {
    if (state.frame) return;
    state.lastFrame = performance.now();
    state.frame = requestAnimationFrame(animate);
  };

  const updatePointerVelocity = (drag, point) => {
    const time = Number.isFinite(point.timeStamp) ? point.timeStamp : performance.now();
    const elapsed = Math.max(1, time - drag.lastTime);
    const dx = point.clientX - drag.lastX;
    const dy = point.clientY - drag.lastY;
    const rawVx = clampFlow((dx / elapsed) * 1000, -2600, 2600);
    const rawVy = clampFlow((dy / elapsed) * 1000, -2600, 2600);
    const rawSpeed = Math.hypot(rawVx, rawVy);

    const previousDirectionSpeed = Math.hypot(drag.directionVx, drag.directionVy);
    const directionDot = rawSpeed > 0 && previousDirectionSpeed > 0
      ? (rawVx * drag.directionVx + rawVy * drag.directionVy) /
        (rawSpeed * previousDirectionSpeed)
      : 1;
    // Detect any meaningful turn (including vertical -> horizontal), not only
    // a 180° reversal. The prior code recognised only negative dot products,
    // which allowed a perpendicular turn to inherit the old direction.
    const isDirectionChange = rawSpeed > 65 && previousDirectionSpeed > 65 && directionDot < 0.72;

    const velocityAlpha = 1 - Math.exp(-elapsed / (isDirectionChange ? 8 : 28));
    drag.pointerVx += (rawVx - drag.pointerVx) * velocityAlpha;
    drag.pointerVy += (rawVy - drag.pointerVy) * velocityAlpha;
    drag.rawSpeed = rawSpeed;

    if (rawSpeed > 42) {
      if (isDirectionChange) {
        // Switch the direction vector immediately; its orientation matters more
        // than a long average of the old and new velocities.
        drag.directionVx = rawVx;
        drag.directionVy = rawVy;
        drag.directionChanged = true;
      } else {
        const directionAlpha = 1 - Math.exp(-elapsed / 16);
        drag.directionVx += (rawVx - drag.directionVx) * directionAlpha;
        drag.directionVy += (rawVy - drag.directionVy) * directionAlpha;
      }
    }

    // Preserve the stretch amount briefly through a direction change, but do
    // not preserve the old direction itself.
    if (isDirectionChange) {
      const held = targetStretchForSpeed(rawSpeed * 0.72);
      state.turnStretch = Math.max(state.turnStretch, state.stretch, held);
      state.turnPulse = Math.max(state.turnPulse, clampFlow(rawSpeed / 1050, 0.35, 0.85));
    }

    drag.rawVx = rawVx;
    drag.rawVy = rawVy;
    drag.lastX = point.clientX;
    drag.lastY = point.clientY;
    drag.lastTime = time;
  };

  orb.addEventListener('pointerdown', (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    event.preventDefault();
    const now = performance.now();
    state.dragging = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      anchorX: state.x,
      anchorY: state.y,
      lastX: event.clientX,
      lastY: event.clientY,
      lastTime: now,
      pointerVx: state.vx,
      pointerVy: state.vy,
      directionVx: state.vx,
      directionVy: state.vy,
      directionChanged: false,
      rawVx: state.vx,
      rawVy: state.vy,
      rawSpeed: Math.hypot(state.vx, state.vy),
    };
    state.vx *= 0.35;
    state.vy *= 0.35;
    state.targetX = state.x;
    state.targetY = state.y;
    orb.classList.add('dragging');
    try { orb.setPointerCapture(event.pointerId); } catch (_) { /* optional capture */ }
    startAnimation();
  });

  orb.addEventListener('pointermove', (event) => {
    const drag = state.dragging;
    if (!drag || (event.pointerId !== undefined && event.pointerId !== drag.pointerId)) return;
    const samples = typeof event.getCoalescedEvents === 'function'
      ? event.getCoalescedEvents()
      : [event];
    for (const sample of (samples.length ? samples : [event])) updatePointerVelocity(drag, sample);

    const b = bounds();
    state.targetX = clampFlow(drag.anchorX + event.clientX - drag.startX, b.minX, b.maxX);
    state.targetY = clampFlow(drag.anchorY + event.clientY - drag.startY, b.minY, b.maxY);
    startAnimation();
  });

  const stopDrag = (event) => {
    const drag = state.dragging;
    if (!drag || (event?.pointerId !== undefined && event.pointerId !== drag.pointerId)) return;
    if (event && Number.isFinite(event.clientX) && Number.isFinite(event.clientY)) {
      updatePointerVelocity(drag, event);
    }
    state.dragging = null;
    state.targetX = state.x;
    state.targetY = state.y;
    orb.classList.remove('dragging');

    state.vx = clampFlow(state.vx * 0.42 + drag.pointerVx * 0.025, -900, 900);
    state.vy = clampFlow(state.vy * 0.42 + drag.pointerVy * 0.025, -900, 900);
    const releaseSpeed = Math.hypot(state.vx, state.vy);
    state.stretchVelocity -= Math.min(2.4, releaseSpeed / 650 * 0.9);
    // Arm a subtle inward bounce only for a visibly strong deformation.
    state.bouncePending = state.stretch >= 1.22;
    state.bounceDepth = state.bouncePending
      ? clampFlow((state.stretch - 1.18) * 0.12, 0.018, 0.04)
      : 0.02;
    startAnimation();
  };

  orb.addEventListener('pointerup', stopDrag);
  orb.addEventListener('pointercancel', stopDrag);
  orb.addEventListener('lostpointercapture', stopDrag);
  setLiquidShape();
});
