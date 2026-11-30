// b02 — ACCUSATION (7.11–17.61): S05 OTS whisper → rack focus to the king on "king" · (S06–S09 follow after the gate)
import { multiKey, frame, DRIFT, FPS, on2, ease, lerp, rackFocus, P, drawPerson, drawHead, headAt, blinkLid, mouthAt, wall, floor, archWindow, lightShaft,
  castShadow, line, shape, shade, flame, W, H } from '../kit.js';
import { king, rivalA, rivalB } from '../cast.js';
import { purse } from '../props.js';

// ---- the king's hall (S05, S08, S09, S10–S15 reuse it) ----
export function hallBack(c, lt, { seed = 100, windows = [[90, 420], [770, 420]], glow = 1 } = {}) {
  wall(c, [-1800, -1400, 4700, 3600], { seed, color: P.wall, block: 120, cracks: 0.5 });
  for (const [x, y] of windows) { archWindow(c, x, y, 220, 420, { glow, seed: seed + x }); }
  for (const [x, y] of windows) lightShaft(c, x + 110, y + 200, 260, 1700, { angle: 0.42, alpha: 0.22 * glow });
  for (const [tx, sd] of [[-500, 1], [520, 2], [1580, 3]]) { line(c, [[tx, 1080], [tx, 990]], { w: 4, seed: seed + 40 + sd, color: '#3a2416' }); flame(c, tx, 985, 30, lt, { seed: seed + sd }); }
}
export function hallFloor(c, { seed = 110 } = {}) {
  floor(c, [-1800, 1560, 4700, 1800], { color: '#c8606e', cracks: 14, pebbles: 0, seed });
  for (let k = 0; k < 9; k++) line(c, [[-1800, 1600 + k * k * 22], [2900, 1600 + k * k * 22]], { w: 1.6, seed: seed + k, color: '#8a3a4e', taper: 0.01 }); // floor slab joints in perspective
  for (let k = -12; k < 14; k++) line(c, [[540 + k * 120, 1560], [540 + k * 420, 3400]], { w: 1.4, seed: seed + 50 + k, color: '#8a3a4e', taper: 0.01 });
  castShadow(c, [[-200, 1560], [300, 1560], [1600, 3400], [600, 3400]], { color: 'rgba(30,60,150,0.55)' }); // window light & shade bands
}

export function beat(words, { at, cut, q }) {
  const c5 = cut('But'), c6 = cut('He', 9.4);
  const RA = { x: 300, y: 1800, s: 1.3 }, RB = { x: 700, y: 1830, s: 1.34 };
  const HA = headAt(RA, rivalA), HB = headAt(RB, rivalB);
  const tRiv = at('rivals'), tWh = at('whisper'), tKing = at('king', 8);

  // ---------- S05 — OTS: the king's blurred crown + fur shoulder in the foreground; the rivals lean in and whisper ----------
  const s05 = multiKey(c5, c6, [
    { depth: 1.35, fn: (c, lt) => hallBack(c, lt) },
    { depth: 1.15, fn: (c) => hallFloor(c) },
    { depth: 1, rim: { strength: 0.7 }, fn: (c, lt) => {
        const t2 = on2(lt), w = Math.min(1, Math.max(0, (t2 - (tWh - c5) + 0.3) / 0.4)), lean = ease.move(w) * 0.05; // both lean toward the king's ear as the whisper starts
        const speakA = [[tWh - c5, tWh - c5 + 0.35]], speakB = [[tKing - c5 - 0.25, tKing - c5 + 0.2]];
        castShadow(c, [[RA.x - 100, RA.y], [RB.x + 140, RB.y], [RB.x + 600, RB.y + 260], [RA.x + 200, RA.y + 300]], { color: 'rgba(30,60,150,0.6)' });
        drawPerson(c, rivalA, { ...RA, lean, turn: 0.55, head: { expr: 'smug', look: [0.9, -0.2], lid: blinkLid(t2, [0.3]) ?? 0.62, mouth: mouthAt(lt, speakA, 'smile', 5) },
          armR: { hand: [-45 + (1 - w) * 30, -62 + (1 - w) * 200], grip: 'relaxed', bend: 1 }, armL: { hand: [70, 215], grip: 'relaxed', ring: true } }, 51); // hand rises to shield the whisper
        drawPerson(c, rivalB, { ...RB, lean: lean * 0.8, turn: 0.45, head: { expr: 'grin', look: [w > 0.5 ? 0.9 : -0.6, -0.2], mouth: mouthAt(lt, speakB, 'grin', 6) },
          armR: { hand: [-40 + (1 - w) * 30, -55 + (1 - w) * 200], grip: 'relaxed', bend: 1 }, armL: { hand: [60, 200], grip: 'relaxed', ring: true } }, 52);
        c.save(); c.translate(RB.x + 95 * RB.s, RB.y - 255 * RB.s); purse(c, 0.9, 53); c.restore();
      } },
    { depth: 0.7, fn: (c, lt) => { // the king in near-profile, huge and soft in the foreground right (OTS)
        drawPerson(c, king, { x: 990, y: 2194, s: 1.45, turn: -0.95, head: { expr: 'sceptic', look: [-1, 0], lid: blinkLid(on2(lt), [1.3]) ?? 0.5 }, armL: { hand: [60, 240] }, armR: { hand: [40, 240] } }, 58);
      } },
  ], [{ t: 0, f: frame((HA.x + HB.x) / 2 + 40, HA.y + 260, 1.3), drift: DRIFT.fast, },
      { t: tKing - c5 + 0.1, f: frame(640, HA.y + 300, 1.45), e: 'land', frames: 18, drift: DRIFT.med }], { bg: P.wall, out: { type: 'hard' } });
  const cam5 = s05.camera; const tk = tKing - c5;
  s05.camera = (lt, dur) => ({ ...cam5(lt, dur), aperture: 15, focus: 1 }); // OTS: the king stays soft in the foreground (DOF); the push lands on "king"

  return [s05];
}
