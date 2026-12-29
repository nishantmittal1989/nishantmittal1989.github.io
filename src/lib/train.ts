import { layoutTrain, type PlacedGear } from './gears';

export const MODULE = 9; // every gear shares one module so they can mesh

export const gears: PlacedGear[] = layoutTrain(
  { id: 'g1', labelAngleDeg: 200, teeth: 44, module: MODULE, cx: 1430, cy: 180, spokes: 6 },
  [
    { id: 'g2', labelAngleDeg: 180, teeth: 16, module: MODULE, meshWith: 'g1', angleDeg: 120, spokes: 0 },
    { id: 'g3', labelAngleDeg: 300, teeth: 28, module: MODULE, meshWith: 'g2', angleDeg: 75, spokes: 5 },
    { id: 'g4', labelAngleDeg: 100, teeth: 20, module: MODULE, meshWith: 'g3', angleDeg: 135, spokes: 0 },
    { id: 'g5', labelAngleDeg: 290, teeth: 36, module: MODULE, meshWith: 'g4', angleDeg: 170, spokes: 5 },
    { id: 'g6', labelAngleDeg: 270, teeth: 14, module: MODULE, meshWith: 'g5', angleDeg: 200, spokes: 0 },
    { id: 'g7', labelAngleDeg: 160, teeth: 48, module: MODULE, meshWith: 'g6', angleDeg: 175, spokes: 6 },
    { id: 'g8', labelAngleDeg: 250, teeth: 24, module: MODULE, meshWith: 'g7', angleDeg: 250, spokes: 4 },
  ],
);

// Fail the build if two gears that don't mesh overlap.
for (let i = 0; i < gears.length; i++) {
  for (let j = i + 2; j < gears.length; j++) {
    const a = gears[i], b = gears[j];
    if (Math.hypot(a.cx - b.cx, a.cy - b.cy) < a.outerR + b.outerR + 8) {
      throw new Error(`Gears ${a.id} and ${b.id} collide`);
    }
  }
}
