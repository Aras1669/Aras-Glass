(function (global) {
'use strict';

const MAX_SHAPES = 12;
let instanceCount = 0;

const DEFAULTS = {
  selector: '[data-glass]',
  rimWidth: 25,
  bend: 0,
  dispersion: 0.5,
  zoom: 1.1,
  highlight: 0.75,
  merge: 30,
  tint: 0.04,
  shadow: 0.35,
  image: null,
  titleImage: null,
  base: '#090a1a',
  colors: ['#ff4f9a', '#4f7dff', '#2fd9c0', '#ffb04f'],
  maxDpr: 1.5,
  transparentCanvas: false,
};

/* ------------------------------------------------------------------ shaders */

const VERT = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
#define MAX ${MAX_SHAPES}

uniform vec2  uRes;
uniform float uTime;
uniform int   uCount;
uniform vec4  uRect[MAX];
uniform float uRad[MAX];
uniform float uAngle[MAX];
uniform float uStretch[MAX];
uniform float uTail[MAX];
uniform float uRim, uBend, uDisp, uZoom, uHl, uTint, uShadow, uDpr, uMerge;
uniform int   uMode;
uniform sampler2D uTex;
uniform sampler2D uTitleTex;
uniform vec2  uTexSize;
uniform float uLod;
uniform int   uTransparentCanvas;
uniform vec3  uBase;
uniform vec3  uCols[4];

out vec4 outColor;

vec3 glow(vec2 p) {
  float a = uRes.x / uRes.y;
  vec2 q = p / uRes.y;
  vec3 col = uBase;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    vec2 c = vec2(0.5 + 0.42 * sin(uTime * (0.17 + 0.05 * fi) + fi * 1.9),
                  0.5 + 0.38 * cos(uTime * (0.13 + 0.04 * fi) + fi * 2.7));
    c.x *= a;
    vec2 d = q - c;
    col += uCols[i] * exp(-dot(d, d) * 2.6) * 0.8;
  }
  return 1.0 - exp(-col * 1.5);
}

vec3 bg(vec2 p) {
  vec3 background;
  if (uMode == 1) {
    float s = max(uRes.x / uTexSize.x, uRes.y / uTexSize.y);
    vec2 uv = (p - 0.5 * uRes) / (uTexSize * s) + 0.5;
    background = textureLod(uTex, uv, uLod).rgb;
  } else {
    background = glow(p);
  }

  // The centre heading is part of the background texture and refracts through the orbs.
  vec4 title = texture(uTitleTex, p / uRes);
  return mix(background, title.rgb, title.a);
}

float sdRR(vec2 p, vec2 hs, float r) {
  vec2 q = abs(p) - hs + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

float shapeD(int i, vec2 p, float grow) {
  vec4 R = uRect[i];
  vec2 hs = R.zw * 0.5;
  vec2 delta = p - (R.xy + hs);
  float angle = uAngle[i];
  vec2 axis = vec2(cos(angle), sin(angle));
  vec2 side = vec2(-axis.y, axis.x);
  float stretch = clamp(uStretch[i], 0.78, 4.0);
  float tailSide = clamp(uTail[i], -1.0, 1.0);
  float halfAxis = dot(abs(axis), hs);
  float tailOffset = (stretch - 1.0) * halfAxis * tailSide;
  vec2 draggedDelta = delta + axis * tailOffset;
  vec2 local = vec2(dot(draggedDelta, axis) / stretch, dot(draggedDelta, side));
  float radius = min(uRad[i] + grow, min(hs.x, hs.y));
  float d = sdRR(local, hs, radius);

  vec2 q = abs(local) - hs + radius;
  vec2 outside = max(q, vec2(0.0));
  vec2 grad;
  if (length(outside) > 0.0001) {
    grad = sign(local) * normalize(outside);
  } else if (q.x > q.y) {
    grad = vec2(sign(local.x), 0.0);
  } else {
    grad = vec2(0.0, sign(local.y));
  }
  float distanceScale = max(length(vec2(grad.x / stretch, grad.y)), 0.0001);
  return d / distanceScale;
}

float smin(float a, float b, float k) {
  // A zero merge radius means a hard union; avoid the 0/0 in smooth-min.
  if (k <= 0.0001) return min(a, b);
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}

float field(vec2 p, float grow) {
  float D = 1e5;
  for (int i = 0; i < MAX; i++) {
    if (i >= uCount) break;
    D = smin(D, shapeD(i, p, grow), uMerge);
  }
  return D;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float D = field(p, 0.0);

  float sd = field(p - vec2(0.0, 10.0 * uDpr), 0.0);
  float sh = 1.0 - smoothstep(-8.0 * uDpr, 28.0 * uDpr, sd);
  vec3 col = bg(p) * (1.0 - uShadow * sh * sh);

  if (uCount > 0 && D < 0.5) {
    float depth = max(-D, 0.0);
    float t = clamp(depth / uRim, 0.0, 1.0);
    float u = 1.0 - t;
    float m = 1.0 - sqrt(max(1.0 - u * u, 0.0));

    float rr = uRim * 0.5;
    float e = 1.0;
    vec2 g = vec2(field(p + vec2(e, 0.0), rr) - field(p - vec2(e, 0.0), rr),
                  field(p + vec2(0.0, e), rr) - field(p - vec2(0.0, e), rr));
    vec2 n = g / max(length(g), 1e-4);

    float dmin = 1e5;
    for (int i = 0; i < MAX; i++) {
      if (i >= uCount) break;
      dmin = min(dmin, shapeD(i, p, 0.0));
    }
    float sw = max(uMerge * 0.5, 1.0);
    vec2 csum = vec2(0.0);
    float wsum = 0.0;
    for (int i = 0; i < MAX; i++) {
      if (i >= uCount) break;
      float w = exp(-(shapeD(i, p, 0.0) - dmin) / sw);
      vec4 R = uRect[i];
      vec2 hs = R.zw * 0.5;
      vec2 axis = vec2(cos(uAngle[i]), sin(uAngle[i]));
      float tailOffset = (clamp(uStretch[i], 0.78, 4.0) - 1.0) *
        dot(abs(axis), hs) * clamp(uTail[i], -1.0, 1.0);
      vec2 refractCenter = R.xy + hs - axis * tailOffset;
      csum += w * refractCenter;
      wsum += w;
    }
    vec2 c = csum / wsum;

    vec2 off = -n * m * uRim * uBend;
    vec2 sp = c + (p - c) / uZoom;
    vec3 gc;
    gc.r = bg(sp + off * (1.0 - uDisp)).r;
    gc.g = bg(sp + off).g;
    gc.b = bg(sp + off * (1.0 + uDisp)).b;

    gc -= max(gc - 0.58, 0.0) * 0.7;
    gc = mix(gc, vec3(1.0), uTint);

    vec2 L = normalize(vec2(-0.55, -0.83));
    float line = 1.0 - smoothstep(0.0, 2.2 * uDpr, depth);
    float f1 = pow(max(dot(n, L), 0.0), 5.0);
    float f2 = pow(max(dot(n, -L), 0.0), 5.0) * 0.35;
    float broad = 1.0 - smoothstep(0.0, uRim * 0.6, depth);
    gc += uHl * ((f1 + f2) * line + 0.10 * f1 * broad * broad);

    col = mix(col, gc, clamp(0.5 - D, 0.0, 1.0));
  }

  col += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  float outputAlpha = uTransparentCanvas == 1 ? clamp(0.5 - D, 0.0, 1.0) : 1.0;
  outColor = vec4(col, outputAlpha);
}`;

/* ------------------------------------------------------------------ helpers */

function toRGB(c) {
  if (Array.isArray(c)) return [Number(c[0]) || 0, Number(c[1]) || 0, Number(c[2]) || 0];
  let s = String(c).trim().replace('#', '');
  if (s.length === 3) s = s.split('').map((x) => x + x).join('');
  if (!/^[0-9a-f]{6}$/i.test(s)) return [0.5, 0.5, 0.5];
  const n = parseInt(s, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const to255 = (c) => toRGB(c).map((v) => Math.round(v * 255)).join(',');

function readRadius(cs, w, h) {
  const corners = [
    cs.borderTopLeftRadius, cs.borderTopRightRadius,
    cs.borderBottomRightRadius, cs.borderBottomLeftRadius,
  ];
  let best = 0;
  for (const v of corners) {
    const parts = String(v || '0').trim().split(/\s+/);
    const rx = resolveLen(parts[0], w);
    const ry = resolveLen(parts[1] !== undefined ? parts[1] : parts[0], h);
    best = Math.max(best, Math.min(rx, ry));
  }
  return Math.min(best, Math.min(w, h) / 2);
}

function resolveLen(s, ref) {
  const v = parseFloat(s);
  if (!isFinite(v)) return 0;
  return String(s).endsWith('%') ? (v / 100) * ref : v;
}

const NEUTRALISE = [
  ['background-color', 'transparent'],
  ['background-image', 'none'],
  ['backdrop-filter', 'none'],
  ['-webkit-backdrop-filter', 'none'],
];

function neutralise(el) {
  const saved = NEUTRALISE.map(([p]) => [p, el.style.getPropertyValue(p), el.style.getPropertyPriority(p)]);
  for (const [p, v] of NEUTRALISE) el.style.setProperty(p, v, 'important');
  return saved;
}

function restore(el, saved) {
  for (const [p, v, pri] of saved) {
    if (v) el.style.setProperty(p, v, pri);
    else el.style.removeProperty(p);
  }
}

const areaStyleStates = new WeakMap();

function acquireArea(area) {
  let state = areaStyleStates.get(area);
  if (!state) {
    state = {
      count: 0,
      position: area.style.getPropertyValue('position'),
      positionPriority: area.style.getPropertyPriority('position'),
      isolation: area.style.getPropertyValue('isolation'),
      isolationPriority: area.style.getPropertyPriority('isolation')
    };
    areaStyleStates.set(area, state);
  }
  state.count++;
  if (getComputedStyle(area).position === 'static') area.style.setProperty('position', 'relative');
  area.style.setProperty('isolation', 'isolate');

  let released = false;
  return function releaseArea() {
    if (released) return;
    released = true;
    state.count--;
    if (state.count > 0) return;
    if (state.position) area.style.setProperty('position', state.position, state.positionPriority);
    else area.style.removeProperty('position');
    if (state.isolation) area.style.setProperty('isolation', state.isolation, state.isolationPriority);
    else area.style.removeProperty('isolation');
    areaStyleStates.delete(area);
  };
}

/* --------------------------------------------------------------------- main */

function createLiquidGlass(areaOrSelector, userOptions) {
  const noop = { set() { return noop; }, refresh() {}, destroy() {} };
  if (typeof window === 'undefined' || typeof document === 'undefined') return noop;

  const area = typeof areaOrSelector === 'string'
    ? document.querySelector(areaOrSelector)
    : areaOrSelector;
  if (!area || area.nodeType !== 1) {
    console.warn('[aras-no-glass] area element not found');
    return noop;
  }

  const uid = ++instanceCount;
  const opts = { ...DEFAULTS };

  let destroyed = false, fallback = false, lost = false;
  let dirty = true, pendingScan = false;
  let W = 1, H = 1, dpr = 1;
  let onScreen = true, pageVisible = !document.hidden, reduced = false;
  let time = 0, last = 0, raf = 0, running = false;
  let imgToken = 0, imgEl = null, imgReady = false, texW = 1, texH = 1;
  let titleToken = 0, titleImg = null;
  let canvas = null, gl = null, prog = null, tex = null, titleTex = null, dummyTex = null, U = {};
  let styleEl = null, savedAreaBg = null;
  let io = null, ro = null, mo = null, mq = null;
  let colArr = new Float32Array(12);
  let baseVec = [0, 0, 0];

  const glassEls = new Map();
  const cur = new Float32Array(102);
  const prev = new Float32Array(102);

  // Shared between instances that render separate [aras-no-glass] targets in one parent.
  const releaseArea = acquireArea(area);

  function applyColors() {
    const list = Array.isArray(opts.colors) && opts.colors.length ? opts.colors : DEFAULTS.colors;
    for (let i = 0; i < 4; i++) {
      const c = toRGB(list[i % list.length]);
      colArr[i * 3] = c[0]; colArr[i * 3 + 1] = c[1]; colArr[i * 3 + 2] = c[2];
    }
    baseVec = toRGB(opts.base);
  }

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(s);
      gl.deleteShader(s);
      throw new Error('shader compile failed: ' + log);
    }
    return s;
  }

  function initGL() {
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error('program link failed: ' + gl.getProgramInfoLog(prog));
    }
    U = {};
    ['uRes', 'uTime', 'uCount', 'uRim', 'uBend', 'uDisp', 'uZoom', 'uHl', 'uTint',
      'uShadow', 'uDpr', 'uMerge', 'uMode', 'uTex', 'uTitleTex', 'uTexSize', 'uLod',
      'uTransparentCanvas', 'uBase',
      'uRect[0]', 'uRad[0]', 'uAngle[0]', 'uStretch[0]', 'uTail[0]', 'uCols[0]'].forEach((n) => {
      U[n.replace('[0]', '')] = gl.getUniformLocation(prog, n);
    });
    gl.useProgram(prog);
    gl.uniform1i(U.uTex, 0);
    gl.uniform1i(U.uTitleTex, 1);

    dummyTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, dummyTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  }

  function uploadTexture(img) {
    let src = img;
    let w = img.naturalWidth, h = img.naturalHeight;
    const max = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    if (w > max || h > max) {
      const k = max / Math.max(w, h);
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.floor(w * k));
      c.height = Math.max(1, Math.floor(h * k));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      src = c; w = c.width; h = c.height;
    }
    if (tex) gl.deleteTexture(tex);
    tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    texW = w; texH = h;
  }

  function uploadTitleTexture(img) {
    if (titleTex) gl.deleteTexture(titleTex);
    titleTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, titleTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  function loadTitleImage(src) {
    const token = ++titleToken;
    titleImg = null;
    if (titleTex && gl) { gl.deleteTexture(titleTex); titleTex = null; }
    if (!src || fallback || !gl) { dirty = true; return; }
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (destroyed || token !== titleToken || !gl) return;
      try {
        uploadTitleTexture(img);
        titleImg = img;
      } catch (err) {
        console.warn('[aras-no-glass] title texture could not be uploaded', err);
      }
      dirty = true;
    };
    img.onerror = () => {
      if (token === titleToken) console.warn('[aras-no-glass] title texture failed to load');
    };
    img.src = src;
  }

  function loadImage(src) {
    const token = ++imgToken;
    imgReady = false;
    imgEl = null;
    dirty = true;
    if (!src || fallback) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      if (destroyed || token !== imgToken || !gl) return;
      try {
        uploadTexture(img);
        imgEl = img;
        imgReady = true;
      } catch (err) {
        console.warn('[aras-no-glass] image could not be used as a texture. Using the glow instead.', err);
      }
      dirty = true;
    };
    img.onerror = () => {
      if (token === imgToken) console.warn('[aras-no-glass] image failed to load: ' + src);
    };
    img.src = src;
  }

  function cssGlow() {
    const cols = (opts.colors && opts.colors.length ? opts.colors : DEFAULTS.colors);
    const pos = ['18% 22%', '82% 18%', '24% 86%', '78% 80%'];
    const layers = pos.map((p, i) =>
      `radial-gradient(48% 55% at ${p}, rgba(${to255(cols[i % cols.length])},.75), transparent 70%)`);
    return layers.join(',') + ',' + opts.base;
  }

  function applyFallbackBg() {
    if (savedAreaBg === null) {
      const cs = getComputedStyle(area);
      const clear = cs.backgroundImage === 'none' &&
        (cs.backgroundColor === 'transparent' || /rgba\(\s*0,\s*0,\s*0,\s*0\s*\)/.test(cs.backgroundColor));
      savedAreaBg = clear ? area.style.background : false;
    }
    if (savedAreaBg === false) return;
    area.style.background = opts.image
      ? `url("${String(opts.image).replace(/"/g, '%22')}") center / cover no-repeat, ${opts.base}`
      : cssGlow();
  }

  function enableFallback() {
    fallback = true;
    stop();
    if (canvas) { canvas.remove(); canvas = null; }
    const fallbackIds = new Set((area.getAttribute('data-glass-fallback') || '').split(/\s+/).filter(Boolean));
    fallbackIds.add(String(uid));
    area.setAttribute('data-glass-fallback', Array.from(fallbackIds).join(' '));
    if (!styleEl) {
      styleEl = document.createElement('style');
      document.head.appendChild(styleEl);
    }
    styleEl.textContent =
      `[data-glass-fallback~="${uid}"] ${opts.selector}{` +
      'background:rgba(255,255,255,.08);' +
      '-webkit-backdrop-filter:blur(18px) saturate(1.6);backdrop-filter:blur(18px) saturate(1.6);' +
      'box-shadow:inset 0 0 0 1px rgba(255,255,255,.18),inset 0 1px 0 rgba(255,255,255,.35)}';
    if (!opts.transparentCanvas) applyFallbackBg();
  }

  function resize() {
    if (!canvas || !gl) return;
    dpr = Math.min(window.devicePixelRatio || 1, opts.maxDpr);
    W = Math.max(area.clientWidth, 1);
    H = Math.max(area.clientHeight, 1);
    const pw = Math.max(1, Math.round(W * dpr));
    const ph = Math.max(1, Math.round(H * dpr));
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    gl.viewport(0, 0, pw, ph);
    dirty = true;
  }

  function scan() {
    if (fallback) return;
    const found = new Set(area.querySelectorAll(opts.selector));
    if (area.matches && area.matches(opts.selector)) found.add(area);
    for (const [el, saved] of glassEls) {
      if (!found.has(el)) { restore(el, saved); glassEls.delete(el); }
    }
    for (const el of found) {
      if (!glassEls.has(el)) glassEls.set(el, neutralise(el));
    }
    dirty = true;
  }

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    if (lost || destroyed || !gl) return;

    const dt = Math.min(Math.max((now - last) / 1000, 0), 0.1);
    last = now;
    if (!reduced) time += dt;

    if (pendingScan) { pendingScan = false; scan(); }
    if (Math.min(window.devicePixelRatio || 1, opts.maxDpr) !== dpr) resize();

    const ar = area.getBoundingClientRect();
    const ox = ar.left + area.clientLeft;
    const oy = ar.top + area.clientTop;

    cur.fill(0);
    let n = 0;
    for (const el of glassEls.keys()) {
      if (n >= MAX_SHAPES) break;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden') continue;
      const o = 6 + n * 4;
      cur[o] = (r.left - ox) * dpr;
      cur[o + 1] = (r.top - oy) * dpr;
      cur[o + 2] = r.width * dpr;
      cur[o + 3] = r.height * dpr;
      cur[54 + n] = readRadius(cs, r.width, r.height) * dpr;
      const angleValue = Number.parseFloat(cs.getPropertyValue('--flow-angle'));
      const stretchValue = Number.parseFloat(cs.getPropertyValue('--flow-stretch'));
      const tailValue = Number.parseFloat(cs.getPropertyValue('--flow-tail'));
      cur[66 + n] = Number.isFinite(angleValue) ? angleValue : 0;
      cur[78 + n] = Number.isFinite(stretchValue) ? Math.max(0.78, Math.min(4, stretchValue)) : 1;
      cur[90 + n] = Number.isFinite(tailValue) ? Math.max(-1, Math.min(1, tailValue)) : 1;
      n++;
    }
    cur[0] = n;
    cur[1] = canvas.width;
    cur[2] = canvas.height;
    cur[5] = reduced ? 9 : time;

    if (!dirty) {
      let same = true;
      for (let i = 0; i < 102; i++) if (cur[i] !== prev[i]) { same = false; break; }
      if (same) return;
    }
    prev.set(cur);
    dirty = false;

    const useImg = imgReady && !!tex;
    gl.useProgram(prog);
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform1f(U.uTime, cur[5]);
    gl.uniform1i(U.uCount, n);
    gl.uniform1f(U.uRim, Math.max(opts.rimWidth * dpr, 1));
    gl.uniform1f(U.uBend, opts.bend);
    gl.uniform1f(U.uDisp, opts.dispersion);
    gl.uniform1f(U.uZoom, opts.zoom);
    gl.uniform1f(U.uHl, opts.highlight);
    gl.uniform1f(U.uTint, opts.tint);
    gl.uniform1f(U.uShadow, opts.shadow);
    gl.uniform1f(U.uDpr, dpr);
    gl.uniform1f(U.uMerge, Math.max(opts.merge * dpr, 0.01));
    gl.uniform1i(U.uMode, useImg ? 1 : 0);
    gl.uniform2f(U.uTexSize, texW, texH);
    const s = Math.max(canvas.width / texW, canvas.height / texH);
    gl.uniform1f(U.uLod, useImg ? Math.max(0, Math.log2(1 / s)) : 0);
    gl.uniform1i(U.uTransparentCanvas, opts.transparentCanvas === true ? 1 : 0);
    gl.uniform3f(U.uBase, baseVec[0], baseVec[1], baseVec[2]);
    gl.uniform3fv(U.uCols, colArr);
    gl.uniform4fv(U.uRect, cur.subarray(6, 54));
    gl.uniform1fv(U.uRad, cur.subarray(54, 66));
    gl.uniform1fv(U.uAngle, cur.subarray(66, 78));
    gl.uniform1fv(U.uStretch, cur.subarray(78, 90));
    gl.uniform1fv(U.uTail, cur.subarray(90, 102));
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, useImg ? tex : dummyTex);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, titleTex || dummyTex);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function start() {
    if (running || destroyed || fallback || !gl) return;
    running = true;
    last = performance.now();
    dirty = true;
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }

  function evaluate() {
    if (onScreen && pageVisible) start(); else stop();
  }

  const onVisibility = () => { pageVisible = !document.hidden; evaluate(); };
  const onLost = (e) => { e.preventDefault(); lost = true; };
  const onRestored = () => {
    try {
      initGL();
      lost = false;
      resize();
      if (imgEl) { try { uploadTexture(imgEl); } catch (_) { imgReady = false; } }
      if (titleImg) { try { uploadTitleTexture(titleImg); } catch (_) { titleTex = null; } }
      dirty = true;
    } catch (err) {
      console.warn('[aras-no-glass] could not restore WebGL context', err);
      enableFallback();
    }
  };
  const onMotionChange = () => { reduced = !!(mq && mq.matches); dirty = true; };

  applyColors();
  Object.keys(userOptions || {}).forEach((k) => {
    if (userOptions[k] !== undefined) opts[k] = userOptions[k];
  });
  applyColors();

  try {
    canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText =
      `position:absolute;inset:0;width:100%;height:100%;z-index:${opts.transparentCanvas ? 1 : 0};pointer-events:none;display:block;`;
    gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: opts.transparentCanvas === true,
      premultipliedAlpha: false,
      powerPreference: 'low-power'
    });
    if (!gl) throw new Error('WebGL2 not available');
    area.appendChild(canvas);
    initGL();
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
  } catch (err) {
    if (gl) { const ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); }
    gl = null;
    enableFallback();
  }

  if (!fallback) {
    mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    reduced = !!(mq && mq.matches);
    if (mq) {
      if (mq.addEventListener) mq.addEventListener('change', onMotionChange);
      else if (mq.addListener) mq.addListener(onMotionChange);
    }

    document.addEventListener('visibilitychange', onVisibility);

    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => resize());
      ro.observe(area);
    }
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver((entries) => {
        onScreen = entries[entries.length - 1].isIntersecting;
        evaluate();
      });
      io.observe(area);
    }
    if (typeof MutationObserver !== 'undefined') {
      mo = new MutationObserver(() => { pendingScan = true; });
      mo.observe(area, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-glass'] });
    }

    resize();
    scan();
    loadImage(opts.image);
    loadTitleImage(opts.titleImage);
    evaluate();
  }

  function set(o) {
    if (destroyed || !o) return api;
    const imageChanged = 'image' in o && o.image !== opts.image;
    const titleChanged = 'titleImage' in o && o.titleImage !== opts.titleImage;
    const selectorChanged = 'selector' in o && o.selector !== opts.selector;
    Object.keys(o).forEach((k) => { if (o[k] !== undefined) opts[k] = o[k]; });
    applyColors();
    if ('maxDpr' in o) resize();
    if (imageChanged) loadImage(opts.image);
    if (titleChanged) loadTitleImage(opts.titleImage);
    if (selectorChanged) {
      if (fallback) enableFallback();
      else scan();
    }
    if (fallback) applyFallbackBg();
    dirty = true;
    return api;
  }

  function refresh() {
    if (destroyed) return api;
    if (fallback) return api;
    resize();
    scan();
    return api;
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    stop();
    imgToken++;
    titleToken++;
    if (io) io.disconnect();
    if (ro) ro.disconnect();
    if (mo) mo.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    if (mq) {
      if (mq.removeEventListener) mq.removeEventListener('change', onMotionChange);
      else if (mq.removeListener) mq.removeListener(onMotionChange);
    }
    for (const [el, saved] of glassEls) restore(el, saved);
    glassEls.clear();
    if (gl) {
      if (prog) gl.deleteProgram(prog);
      if (tex) gl.deleteTexture(tex);
      if (titleTex) gl.deleteTexture(titleTex);
      if (dummyTex) gl.deleteTexture(dummyTex);
      const ext = gl.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
    }
    if (canvas) {
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      canvas.remove();
    }
    if (styleEl) styleEl.remove();
    const fallbackIds = new Set((area.getAttribute('data-glass-fallback') || '').split(/\s+/).filter(Boolean));
    fallbackIds.delete(String(uid));
    if (fallbackIds.size) area.setAttribute('data-glass-fallback', Array.from(fallbackIds).join(' '));
    else area.removeAttribute('data-glass-fallback');
    if (typeof savedAreaBg === 'string') area.style.background = savedAreaBg;
    releaseArea();
    gl = canvas = prog = tex = titleTex = dummyTex = null;
  }

  const api = { set, refresh, destroy };
  return api;
}


// No-glass variant: keep the same transparent rim/highlight renderer, but
// permanently disable optical bending/refraction, including later .set() calls.
function createNoGlass(areaOrSelector, userOptions) {
  const instance = createLiquidGlass(areaOrSelector, {
    ...(userOptions || {}),
    bend: 0
  });
  const api = {
    set(options) {
      instance.set({ ...(options || {}), bend: 0 });
      return api;
    },
    refresh() {
      instance.refresh();
      return api;
    },
    destroy() {
      instance.destroy();
    }
  };
  return api;
}

const ATTRIBUTE_KEYS = {
  parilti: 'highlight', highlight: 'highlight',
  kenar: 'rimWidth', rim: 'rimWidth', rimwidth: 'rimWidth',
  gokkusagi: 'dispersion', dispersion: 'dispersion',
  yaklasma: 'merge', merge: 'merge',
  zoom: 'zoom',
  kirinim: 'bend', bend: 'bend',
  renk: 'tint', tint: 'tint',
  golge: 'shadow', shadow: 'shadow'
};
const ATTRIBUTE_LIMITS = {
  highlight: [0, 2], rimWidth: [1, 80], dispersion: [0, 2], merge: [0, 100],
  zoom: [0.5, 3], bend: [0, 2], tint: [0, 0.5], shadow: [0, 1]
};
const declarativeInstances = new Map();
let declarativeId = 0;

function parseGlassAttribute(value) {
  const options = {};
  String(value || '').split(/[;,\n]+/).forEach((part) => {
    const match = part.match(/^\s*([a-zA-ZğüşöçıİĞÜŞÖÇ]+)\s*[:=]\s*(-?(?:\d+\.?\d*|\.\d+))\s*$/i);
    if (!match) return;
    const alias = match[1].toLocaleLowerCase('tr-TR');
    const key = ATTRIBUTE_KEYS[alias];
    if (!key) return;
    const n = Number(match[2]);
    if (!Number.isFinite(n)) return;
    const [min, max] = ATTRIBUTE_LIMITS[key];
    options[key] = Math.max(min, Math.min(max, n));
  });
  return options;
}

function saveAndRaiseTarget(target) {
  const saved = {
    position: target.style.getPropertyValue('position'),
    positionPriority: target.style.getPropertyPriority('position'),
    zIndex: target.style.getPropertyValue('z-index'),
    zIndexPriority: target.style.getPropertyPriority('z-index')
  };
  const cs = getComputedStyle(target);
  if (cs.position === 'static') target.style.setProperty('position', 'relative');
  const z = Number.parseInt(cs.zIndex, 10);
  if (!Number.isFinite(z) || z < 2) target.style.setProperty('z-index', '2');
  return function restoreTarget() {
    if (saved.position) target.style.setProperty('position', saved.position, saved.positionPriority);
    else target.style.removeProperty('position');
    if (saved.zIndex) target.style.setProperty('z-index', saved.zIndex, saved.zIndexPriority);
    else target.style.removeProperty('z-index');
  };
}

function getElementArea(target) {
  const position = getComputedStyle(target).position;
  if (position === 'absolute' && target.offsetParent) return target.offsetParent;
  return target.parentElement || document.body;
}

function mountDeclarative(target) {
  if (!(target instanceof Element) || !target.hasAttribute('aras-no-glass')) return;
  const value = target.getAttribute('aras-no-glass') || '';
  const current = declarativeInstances.get(target);
  const area = getElementArea(target);
  if (current && current.value === value && current.area === area) return;
  if (current) unmountDeclarative(target);

  const id = String(++declarativeId);
  target.setAttribute('data-aras-no-glass-instance', id);
  const restoreTarget = saveAndRaiseTarget(target);
  const options = parseGlassAttribute(value);
  options.selector = `[data-aras-no-glass-instance="${id}"]`;
  options.transparentCanvas = true;
  const instance = createNoGlass(area, options);
  declarativeInstances.set(target, { value, area, id, instance, restoreTarget });
}

function unmountDeclarative(target) {
  const current = declarativeInstances.get(target);
  if (!current) return;
  current.instance.destroy();
  current.restoreTarget();
  target.removeAttribute('data-aras-no-glass-instance');
  declarativeInstances.delete(target);
}

function refreshDeclarative(root = document) {
  if (root instanceof Element && root.matches('[aras-no-glass]')) mountDeclarative(root);
  if (root.querySelectorAll) root.querySelectorAll('[aras-no-glass]').forEach(mountDeclarative);
  for (const target of Array.from(declarativeInstances.keys())) {
    if (!target.isConnected || !target.hasAttribute('aras-no-glass')) unmountDeclarative(target);
  }
}

function destroyDeclarative(target) {
  if (target instanceof Element) unmountDeclarative(target);
  else for (const element of Array.from(declarativeInstances.keys())) unmountDeclarative(element);
}

global.ArasNoGlass = {
  create: createNoGlass,
  refresh: refreshDeclarative,
  destroy: destroyDeclarative,
  defaults: Object.freeze({ ...DEFAULTS })
};

// Static markup works automatically; new elements and edited attributes can
// also be picked up without manually calling refresh().
refreshDeclarative();
if (typeof MutationObserver !== 'undefined' && document.documentElement) {
  const declarativeObserver = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'attributes' && record.target instanceof Element) {
        mountDeclarative(record.target);
      }
      for (const node of record.addedNodes || []) {
        if (node instanceof Element) refreshDeclarative(node);
      }
    }
    for (const target of Array.from(declarativeInstances.keys())) {
      if (!target.isConnected || !target.hasAttribute('aras-no-glass')) unmountDeclarative(target);
    }
  });
  declarativeObserver.observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['aras-no-glass']
  });
}

})(window);
