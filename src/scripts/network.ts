// A network of nodes with small signals travelling between them. Every signal follows a fixed route
// through the network, and its place on that route depends only on `travel`, which the scroll drives:
// scroll down and the data flows forward, scroll up and it flows back. A couple of signals never stop.
import * as THREE from 'three';

const UNITS_PER_PX = 0.01; // how far signals travel for each pixel scrolled
const IDLE_SPEED = 0.85; // units per second on the home page, when nobody is scrolling
const ALWAYS_ON = 2; // signals that keep passing by on every page, even while someone is reading
const ALWAYS_ON_SPEED = 1.4; // units per second
const EASE_MS = 220;
const TAIL = 80; // sprites in each signal's tail
const MAX_TAIL = 3.2; // longest tail, in units

type Net = { nodes: THREE.Vector3[]; size: number[]; links: number[][]; edges: [number, number][] };
type Signal = { path: THREE.Vector3[]; ids: number[]; at: number[]; total: number; offset: number; speed: number; size: number };

let seed = 11;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const between = (a: number, b: number) => a + (b - a) * rnd();

/** Scatter nodes with some space between them, then link each one to its neighbours and a few further away. */
function buildNet(count: number, w: number, h: number, zNear: number, zFar: number, gap: number, reach: number): Net {
  const nodes: THREE.Vector3[] = [], size: number[] = [];
  for (let tries = 0; nodes.length < count && tries < 9000; tries++) {
    const y = (rnd() + rnd() - 1) * h; // denser towards the middle
    const p = new THREE.Vector3(between(-w, w), y, between(zFar, zNear));
    if (nodes.some((n) => Math.hypot(n.x - p.x, n.y - p.y) < gap)) continue;
    nodes.push(p); size.push(rnd() < 0.2 ? between(1.5, 2) : between(0.6, 1.1));
  }
  const links: number[][] = nodes.map(() => []), edges: [number, number][] = [];
  const link = (a: number, b: number) => {
    if (a === b || links[a].includes(b)) return;
    links[a].push(b); links[b].push(a); edges.push([a, b]);
  };
  nodes.forEach((p, i) => {
    const near = nodes.map((q, j) => [p.distanceTo(q), j]).sort((a, b) => a[0] - b[0]).slice(1);
    const hub = size[i] > 1.4;
    for (const [, j] of near.slice(0, hub ? 4 : 2)) link(i, j);
    const far = near.filter(([d]) => d > reach * 0.45 && d < reach);
    for (let k = 0; k < (hub ? 3 : 1) && far.length; k++) link(i, far[Math.floor(rnd() * far.length)][1]);
  });
  return { nodes, size, links, edges };
}

/** A route that hops from node to node without turning straight back, staying on the nodes that `inside` allows. */
function buildSignal(net: Net, size: number, inside: (p: THREE.Vector3) => boolean = () => true): Signal {
  const open = net.links.map((to) => to.filter((n) => inside(net.nodes[n])));
  const starts = net.nodes.map((_, i) => i).filter((i) => inside(net.nodes[i]) && open[i].length > 1);
  let here = starts[Math.floor(rnd() * starts.length)], before = -1;
  const ids = [here], at = [0];
  for (let i = 0; i < 40; i++) {
    const on = open[here].filter((n) => n !== before);
    const next = on.length ? on[Math.floor(rnd() * on.length)] : before;
    at.push(at[i] + net.nodes[here].distanceTo(net.nodes[next]));
    before = here; here = next; ids.push(here);
  }
  const total = at[at.length - 1];
  return { path: ids.map((i) => net.nodes[i]), ids, at, total, offset: rnd() * total, speed: between(0.7, 1.35), size };
}

/* ---------- Shaders ---------- */
// Colour depends on the place on screen: gold on the left, copper in the middle, magenta on the right.
const RAMP = /* glsl */ `
  vec3 ramp(float x) {
    vec3 c = mix(vec3(0.95, 0.74, 0.20), vec3(0.86, 0.40, 0.17), smoothstep(0.0, 0.42, x));
    c = mix(c, vec3(0.80, 0.17, 0.46), smoothstep(0.38, 0.72, x));
    return mix(c, vec3(0.66, 0.10, 0.60), smoothstep(0.7, 1.0, x));
  }`;
// Things away from the focal plane spread out and dim, as they do through a lens.
const LENS = /* glsl */ `
  uniform vec2 uRes; uniform float uPx; uniform float uFocus;
  float blurOf(float depth) { return max(0.0, abs(depth - uFocus) - 2.0) * 0.95 * uPx; }`;

const GLOW = /* glsl */ `
  varying vec2 vUv; uniform float uAspect;
  ${RAMP}
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
  float rays(vec2 p, vec2 from, float freq, float reach, float k) {
    vec2 d = p - from, a = normalize(d + 1e-5) * freq; // sampled around a circle, so there is no seam
    float r = pow(noise(a + k), 3.5) + 0.7 * pow(noise(a * 2.7 + k + 9.0), 5.0);
    return r * exp(-length(d) / reach) * smoothstep(0.0, 0.12, length(d));
  }
  void main() {
    vec2 p = vec2((vUv.x - 0.5) * uAspect, vUv.y - 0.5);
    float w = uAspect * 0.5;
    float cloud = fbm(p * vec2(1.7, 2.6) + 3.0);
    float band = exp(-pow((p.y - 0.06 + 0.10 * sin(p.x * 1.7)) / 0.30, 2.0));
    float light = band * pow(cloud, 2.2) * 1.25;
    light += 1.0 * rays(p, vec2(-w * 0.92, 0.10), 5.0, 0.42, 22.0);
    light += 0.7 * rays(p, vec2(-w * 0.08, 0.62), 6.0, 0.45, 5.0);
    light += 0.8 * rays(p, vec2(w * 0.62, 0.20), 5.5, 0.42, 12.0);
    light += 0.30 * exp(-length(p - vec2(-w * 0.9, 0.08)) / 0.28);
    light += 0.16 * exp(-abs(p.y - 0.03 - p.x * 0.03) / 0.018) * smoothstep(-0.1, 0.5, p.x);
    light = 0.72 * (1.0 - exp(-1.5 * light)); // rolls off smoothly, so it never burns out behind the text
    vec3 c = ramp(vUv.x) * light;
    c += vec3(1.0, 0.86, 0.78) * pow(light, 3.0) * 0.35;
    gl_FragColor = vec4(c + ramp(vUv.x) * 0.025, 1.0);
  }`;

const additive = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending };

export function mountNetwork(canvas: HTMLCanvasElement) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'low-power' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the shaders already write display colours
  renderer.autoClear = false;
  const lens = { uRes: { value: new THREE.Vector2() }, uPx: { value: 1 }, uFocus: { value: 26 } };

  /* ---------- Glow, painted once per window size and then reused ---------- */
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.PlaneGeometry(2, 2);
  const FULL = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const baked = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false });
  const glowMat = new THREE.ShaderMaterial({ vertexShader: FULL, fragmentShader: GLOW, uniforms: { uAspect: { value: 1 } }, depthTest: false });
  const glowScene = new THREE.Scene().add(new THREE.Mesh(quad, glowMat));
  const backMat = new THREE.ShaderMaterial({
    vertexShader: FULL, depthTest: false, depthWrite: false,
    uniforms: { uMap: { value: baked.texture }, uShift: { value: new THREE.Vector2() } },
    // The grain hides colour banding in the dark areas.
    fragmentShader: `varying vec2 vUv; uniform sampler2D uMap; uniform vec2 uShift;
      void main() {
        float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
        gl_FragColor = vec4(texture2D(uMap, (vUv - 0.5) * 0.92 + 0.5 + uShift).rgb + grain * 0.012, 1.0);
      }`,
  });
  const backScene = new THREE.Scene().add(new THREE.Mesh(quad, backMat));

  /* ---------- Network ---------- */
  const scene = new THREE.Scene();
  const nets = [
    buildNet(120, 36, 19, -9, -18, 2.2, 11), // far away and out of focus
    buildNet(84, 21, 11.5, 1.6, -2, 1.7, 8.5), // in focus
  ];
  const nodes = nets.flatMap((n) => n.nodes);
  const firstId = [0, nets[0].nodes.length];

  const lines = new THREE.InstancedBufferGeometry();
  lines.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3));
  lines.setIndex([0, 1, 2, 0, 2, 3]);
  const ends = nets.flatMap((n) => n.edges.map(([a, b]) => [n.nodes[a], n.nodes[b]]));
  lines.setAttribute('aFrom', new THREE.InstancedBufferAttribute(new Float32Array(ends.flatMap(([a]) => a.toArray())), 3));
  lines.setAttribute('aTo', new THREE.InstancedBufferAttribute(new Float32Array(ends.flatMap(([, b]) => b.toArray())), 3));
  lines.setAttribute('aAlpha', new THREE.InstancedBufferAttribute(new Float32Array(ends.map(() => between(0.35, 0.8))), 1));
  const lineMat = new THREE.ShaderMaterial({
    ...additive, uniforms: lens, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 aFrom, aTo; attribute float aAlpha;
      varying float vSide, vCore, vSpread, vAlpha, vX;
      ${LENS}
      void main() {
        vec4 a = projectionMatrix * viewMatrix * vec4(aFrom, 1.0), b = projectionMatrix * viewMatrix * vec4(aTo, 1.0);
        vec2 sa = a.xy / a.w * uRes * 0.5, sb = b.xy / b.w * uRes * 0.5;
        vec2 dir = normalize(sb - sa + 1e-4);
        float depth = mix(a.w, b.w, position.x);
        vCore = 0.62 * uPx; vSpread = blurOf(depth) + 0.7 * uPx;
        float halfWidth = vCore + vSpread * 1.6;
        vec2 s = mix(sa, sb, position.x) + vec2(-dir.y, dir.x) * position.y * halfWidth;
        vSide = position.y * halfWidth; vAlpha = aAlpha; vX = s.x / uRes.x + 0.5;
        gl_Position = vec4(s / (uRes * 0.5), 0.0, 1.0);
      }`,
    fragmentShader: `varying float vSide, vCore, vSpread, vAlpha, vX;
      ${RAMP}
      void main() {
        float soft = clamp(vSpread / (vCore * 6.0), 0.0, 1.0);
        float shape = 1.0 - smoothstep(max(0.0, vCore - vSpread), vCore + vSpread * 1.6, abs(vSide));
        vec3 c = mix(mix(vec3(1.0, 0.95, 0.90), ramp(vX), 0.22), ramp(vX), soft * 0.85);
        gl_FragColor = vec4(c * shape * vAlpha * mix(1.0, 0.26, soft), 1.0);
      }`,
  });
  const lineMesh = new THREE.Mesh(lines, lineMat);

  // Nodes and signals are round sprites. aGlow lights a node up as a signal passes through it.
  const sprite = (heat: string) => new THREE.ShaderMaterial({
    ...additive, uniforms: lens,
    vertexShader: `attribute float aSize, aGlow; varying float vR, vBlur, vHalf, vGlow, vX;
      ${LENS}
      void main() {
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
        vBlur = blurOf(gl_Position.w); vGlow = aGlow;
        vR = aSize * uPx * uFocus / gl_Position.w;
        vHalf = (vR + vBlur) * 1.3 + vR * 3.6 + 1.5 * uPx;
        vX = gl_Position.x / gl_Position.w * 0.5 + 0.5;
        gl_PointSize = vHalf * 2.0;
      }`,
    fragmentShader: `varying float vR, vBlur, vHalf, vGlow, vX;
      ${RAMP}
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0 * vHalf;
        float edge = vBlur + 0.8;
        float disc = 1.0 - smoothstep(max(0.0, vR - edge * 0.5), vR + edge, d);
        float halo = pow(max(0.0, 1.0 - d / vHalf), 2.6);
        float soft = clamp(vBlur / (vR * 1.5 + 0.01), 0.0, 1.0);
        vec3 tint = ramp(vX);
        ${heat}
      }`,
  });
  const nodeGeo = new THREE.BufferGeometry().setFromPoints(nodes);
  const nodeGlow = new Float32Array(nodes.length);
  nodeGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(nets.flatMap((n, k) => n.size.map((s) => s * (k ? 3.3 : 6.5))), 1));
  nodeGeo.setAttribute('aGlow', new THREE.BufferAttribute(nodeGlow, 1));
  const nodeMat = sprite(`
        vec3 c = mix(vec3(1.0, 0.96, 0.92), tint, soft * 0.8) * disc * mix(0.92, 0.5, soft);
        gl_FragColor = vec4(c + tint * halo * (0.22 + 1.5 * vGlow) * mix(1.0, 0.4, soft), 1.0);`);

  const signals = [
    ...Array.from({ length: 34 }, () => buildSignal(nets[0], 1.9)),
    ...Array.from({ length: 58 }, () => buildSignal(nets[1], between(1.7, 2.5))),
    // These stay where they can be seen: beside the write-up, or across the middle of a phone.
    ...Array.from({ length: ALWAYS_ON }, () => ({
      ...buildSignal(nets[1], 2.7, (p) => Math.abs(p.y) < 7 && (innerWidth <= 700 ? Math.abs(p.x) < 6 : p.x > 2.5 && p.x < 13)),
      speed: between(0.85, 1.15),
    })),
  ];
  const FAR_SIGNALS = 34;
  const n = signals.length * TAIL;
  const sigPos = new Float32Array(n * 3), sigGlow = new Float32Array(n), sigSize = new Float32Array(n);
  signals.forEach((s, i) => { for (let k = 0; k < TAIL; k++) sigSize[i * TAIL + k] = s.size * (1 - 0.5 * (k / TAIL)); });
  const sigGeo = new THREE.BufferGeometry();
  sigGeo.setAttribute('position', new THREE.BufferAttribute(sigPos, 3));
  sigGeo.setAttribute('aGlow', new THREE.BufferAttribute(sigGlow, 1));
  sigGeo.setAttribute('aSize', new THREE.BufferAttribute(sigSize, 1));
  const sigMat = sprite(`
        vec3 hot = mix(tint * 1.25, vec3(1.0), 0.18);
        gl_FragColor = vec4((vec3(1.0, 0.97, 0.90) * disc * mix(1.0, 0.12, soft) + hot * halo * mix(1.1, 0.6, soft)) * vGlow, 1.0);`);
  const nodePoints = new THREE.Points(nodeGeo, nodeMat), sigPoints = new THREE.Points(sigGeo, sigMat);
  for (const o of [lineMesh, nodePoints, sigPoints]) { o.frustumCulled = false; scene.add(o); }

  const spot = new THREE.Vector3();
  const tailFor = (v: number) => (v / (Math.abs(v) + 0.4)) * Math.min(MAX_TAIL, 0.7 + Math.abs(v) * 0.16);
  function placeSignals() {
    nodeGlow.fill(0);
    signals.forEach((s, i) => {
      const always = i >= signals.length - ALWAYS_ON;
      const travel = flowed + (always ? steady : idle), tail = tailFor(always ? speed + ALWAYS_ON_SPEED * (still ? 0 : 1) : speed);
      const head = (((s.offset + travel * s.speed) % s.total) + s.total) % s.total;
      const fade = Math.min(1, head / 2, (s.total - head) / 2); // routes begin and end out of sight
      let hop = 0;
      while (hop < s.at.length - 2 && s.at[hop + 1] < head) hop++;
      const base = firstId[i < FAR_SIGNALS ? 0 : 1];
      for (const h of [hop, hop + 1]) {
        const id = base + s.ids[h], d = (head - s.at[h]) / 0.55;
        nodeGlow[id] = Math.max(nodeGlow[id], Math.exp(-d * d) * fade);
      }
      for (let k = 0; k < TAIL; k++) {
        const q = k / TAIL, d = THREE.MathUtils.clamp(head - tail * q, 0, s.total);
        while (hop > 0 && s.at[hop] > d) hop--;
        while (hop < s.at.length - 2 && s.at[hop + 1] < d) hop++;
        spot.lerpVectors(s.path[hop], s.path[hop + 1], (d - s.at[hop]) / (s.at[hop + 1] - s.at[hop]));
        const j = i * TAIL + k;
        spot.toArray(sigPos, j * 3);
        sigGlow[j] = fade * (k ? 0.24 * (1 - q) ** 1.6 * Math.min(1, Math.abs(tail) / 1.2) : 1);
      }
    });
    sigGeo.attributes.position.needsUpdate = sigGeo.attributes.aGlow.needsUpdate = nodeGeo.attributes.aGlow.needsUpdate = true;
  }

  /* ---------- Movement ---------- */
  const camera = new THREE.PerspectiveCamera(35, 1, 1, 120);
  const root = document.documentElement;
  const isOpen = () => !('home' in root.dataset) || root.classList.contains('open');
  let flowed = 0, idle = 0, steady = 0, wound = 0; // units moved by scrolling, by the home page drift and by the signals that never stop, and pixels scrolled on a page too short to scroll
  let listed = 0; // pixels the home page timeline has scrolled inside its own area
  let speed = 0, calm = isOpen() ? 0 : 1, pan = isOpen() ? 1 : 0;
  let last = 0, running = false;

  function draw() {
    const travel = flowed + idle;
    placeSignals();
    // A slow sway gives the layers depth as the data moves.
    const x = Math.sin(travel * 0.02) * 1.6 + pan * 1.8, y = Math.sin(travel * 0.013 + 0.6) * 0.8;
    camera.position.set(x, y, lens.uFocus.value);
    camera.lookAt(x * 0.55, y * 0.4, 0);
    backMat.uniforms.uShift.value.set(x * 0.004, y * 0.004);
    renderer.render(backScene, flat);
    renderer.render(scene, camera);
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio, 2);
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    lens.uRes.value.set(w * ratio, h * ratio);
    lens.uPx.value = ratio * THREE.MathUtils.clamp(h / 900, 0.8, 1.5);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    baked.setSize(Math.ceil(w / 2), Math.ceil(h / 2));
    glowMat.uniforms.uAspect.value = Math.max(0.9, w / h);
    renderer.setRenderTarget(baked); renderer.render(glowScene, flat); renderer.setRenderTarget(null);
    draw();
  }
  function frame(now: number) {
    const dt = Math.min(64, last ? now - last : 16), before = flowed + idle;
    last = now;
    const ease = (from: number, to: number, ms: number, snap: number) => {
      const next = from + (to - from) * (1 - Math.exp(-dt / ms));
      return Math.abs(to - next) < snap ? to : next;
    };
    flowed = ease(flowed, (scrollY + listed + wound) * UNITS_PER_PX, EASE_MS, 0.002);
    // All the data trickles on the home page. While someone is reading, only the ALWAYS_ON signals move.
    steady += (ALWAYS_ON_SPEED * dt) / 1000;
    calm = ease(calm, isOpen() ? 0 : 1, 500, 0.004);
    idle += (calm * IDLE_SPEED * dt) / 1000;
    pan = ease(pan, isOpen() ? 1 : 0, 420, 0.002);
    speed = ease(speed, ((flowed + idle - before) / dt) * 1000, 120, 0.01);
    draw();
    running = !document.hidden;
    if (running) requestAnimationFrame(frame);
  }
  const wake = () => {
    if (running || document.hidden) return;
    running = true; last = 0; requestAnimationFrame(frame);
  };

  new ResizeObserver(resize).observe(canvas);
  if (still) {
    addEventListener('profiletoggle', () => { pan = isOpen() ? 1 : 0; draw(); });
  } else {
    document.addEventListener('visibilitychange', wake);
    const list = document.querySelector<HTMLElement>('.scroller');
    list?.addEventListener('scroll', () => { listed = list.scrollTop; }, { passive: true });
    // When there is nothing to scroll under the pointer, the gesture pushes the data directly.
    const push = (px: number, target: EventTarget | null) => {
      if (root.scrollHeight > innerHeight) return;
      if (list && list.scrollHeight > list.clientHeight && list.contains(target as Node)) return;
      wound += px;
    };
    addEventListener('wheel', (e) => push(e.deltaY * (e.deltaMode ? 16 : 1), e.target), { passive: true });
    let touchY = 0;
    addEventListener('touchstart', (e) => { touchY = e.touches[0].clientY; }, { passive: true });
    addEventListener('touchmove', (e) => { const y = e.touches[0].clientY; push(touchY - y, e.target); touchY = y; }, { passive: true });
    wake();
  }
  resize();
  canvas.classList.add('ready');
}
