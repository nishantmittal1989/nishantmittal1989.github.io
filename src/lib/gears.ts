// Involute spur-gear geometry, computed at build time.
// The output is plain SVG path data, so the browser does no geometry work at all.

const inv = (a: number) => Math.tan(a) - a; // involute function

export interface GearSpec {
  id: string;
  teeth: number;
  module: number; // tooth size: pitch diameter / teeth
  pressureAngleDeg?: number;
  spokes?: number;
  labelAngleDeg?: number; // where the annotation leader points
}

export interface PlacedGear extends GearSpec {
  cx: number;
  cy: number;
  pitchR: number;
  outerR: number;
  rootR: number;
  phaseDeg: number; // static rotation so the teeth mesh
  ratio: number; // angular speed relative to the driver (sign = direction)
  path: string;
}

const f = (n: number) => +n.toFixed(1);

export function gearPath(z: number, m: number, pressureAngleDeg = 20, spokes = 5): string {
  const alpha = (pressureAngleDeg * Math.PI) / 180;
  const r = (m * z) / 2; // pitch radius
  const ra = r + m; // addendum (tip) radius
  const rf = r - 1.25 * m; // dedendum (root) radius
  const rb = r * Math.cos(alpha); // base circle radius
  // Half the tooth's angular thickness at radius R (thickness at the pitch circle is half the pitch).
  const halfAngle = (R: number) => Math.PI / (2 * z) + inv(alpha) - inv(Math.acos(Math.min(1, rb / R)));
  const rStart = Math.max(rb, rf);
  const steps = 8;
  const flank: { R: number; a: number }[] = [];
  for (let i = 0; i <= steps; i++) {
    const R = rStart + ((ra - rStart) * i) / steps;
    flank.push({ R, a: halfAngle(R) });
  }
  const pt = (R: number, a: number) => `${f(R * Math.cos(a))} ${f(R * Math.sin(a))}`;
  let d = '';
  for (let k = 0; k < z; k++) {
    const c = (2 * Math.PI * k) / z;
    const a0 = flank[0].a;
    // root up to the start of the involute (radial below the base circle)
    d += `${k === 0 ? 'M' : 'L'}${pt(rf, c - a0)} L${pt(flank[0].R, c - a0)} `;
    for (let i = 1; i <= steps; i++) d += `L${pt(flank[i].R, c - flank[i].a)} `;
    d += `A${f(ra)} ${f(ra)} 0 0 1 ${pt(ra, c + flank[steps].a)} `;
    for (let i = steps - 1; i >= 0; i--) d += `L${pt(flank[i].R, c + flank[i].a)} `;
    d += `L${pt(rf, c + a0)} `;
    const next = (2 * Math.PI * (k + 1)) / z;
    d += `A${f(rf)} ${f(rf)} 0 0 1 ${pt(rf, next - a0)} `;
  }
  d += 'Z ';
  // Hub, bore and spoke cut-outs, drawn as separate sub-paths.
  const hub = Math.max(m * 2.2, rf * 0.28);
  const bore = hub * 0.45;
  d += circle(bore) + circle(hub);
  if (spokes > 0 && rf > m * 8) {
    const rimIn = rf - m * 1.6;
    const gap = (Math.PI * 2) / spokes;
    const web = Math.min(0.35, (m * 2.4) / rimIn); // spoke half-width as an angle at the rim
    for (let s = 0; s < spokes; s++) {
      const a1 = s * gap + web;
      const a2 = (s + 1) * gap - web;
      const hubOut = hub + m * 1.2;
      const b1 = s * gap + web * (rimIn / hubOut);
      const b2 = (s + 1) * gap - web * (rimIn / hubOut);
      d += `M${pt(hubOut, b1)} L${pt(rimIn, a1)} A${f(rimIn)} ${f(rimIn)} 0 0 1 ${pt(rimIn, a2)} L${pt(hubOut, b2)} A${f(hubOut)} ${f(hubOut)} 0 0 0 ${pt(hubOut, b1)} Z `;
    }
  }
  return d.trim();
}

function circle(R: number) {
  return `M${f(R)} 0 A${f(R)} ${f(R)} 0 1 1 ${f(-R)} 0 A${f(R)} ${f(R)} 0 1 1 ${f(R)} 0 Z `;
}

/**
 * Lay out a gear train. The first gear is the driver; each later gear meshes with the
 * gear named in `meshWith`, sitting at `angleDeg` around it. Centre distance and tooth
 * phase are solved so every pair meshes exactly, and each gear's speed follows from the
 * tooth counts (meshing gears turn the other way at a ratio of z_driver / z_driven).
 */
export function layoutTrain(
  driver: GearSpec & { cx: number; cy: number },
  chain: (GearSpec & { meshWith: string; angleDeg: number })[],
): PlacedGear[] {
  const placed = new Map<string, PlacedGear>();
  const make = (g: GearSpec, cx: number, cy: number, phaseDeg: number, ratio: number): PlacedGear => ({
    ...g,
    cx, cy, phaseDeg, ratio,
    pitchR: (g.module * g.teeth) / 2,
    outerR: (g.module * g.teeth) / 2 + g.module,
    rootR: (g.module * g.teeth) / 2 - 1.25 * g.module,
    path: gearPath(g.teeth, g.module, g.pressureAngleDeg, g.spokes ?? 5),
  });
  placed.set(driver.id, make(driver, driver.cx, driver.cy, 0, 1));
  for (const g of chain) {
    const p = placed.get(g.meshWith);
    if (!p) throw new Error(`Gear ${g.id} meshes with unknown gear ${g.meshWith}`);
    if (p.module !== g.module) throw new Error(`Gears ${p.id} and ${g.id} need the same module to mesh`);
    const beta = (g.angleDeg * Math.PI) / 180;
    const dist = p.pitchR + (g.module * g.teeth) / 2;
    const cx = p.cx + dist * Math.cos(beta);
    const cy = p.cy + dist * Math.sin(beta);
    // Fraction of a tooth pitch at which the parent's tooth sits on the line of centres.
    const pitchP = 360 / p.teeth;
    const fp = ((((g.angleDeg - p.phaseDeg) / pitchP) % 1) + 1) % 1;
    // Put a gap of the new gear exactly opposite the parent's tooth (fp + fg = 0.5 of a pitch).
    const phaseDeg = g.angleDeg + 180 - (360 / g.teeth) * (0.5 - fp);
    const ratio = -p.ratio * (p.teeth / g.teeth);
    placed.set(g.id, make(g, f(cx), f(cy), f(phaseDeg), +ratio.toFixed(4)));
  }
  return [...placed.values()];
}
