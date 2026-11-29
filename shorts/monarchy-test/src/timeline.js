// TEST SHORT (25 s, no voiceover): why Britain still has kings and queens. Built only from the ink-fable kit.
// Word timing is a made-up grid at the reference speaking rate (input/words.json). All characters are generic designs.
const K = '../../../.claude/skills/ink-fable/lib/';
const { scheduleCaptions, chunkWords } = await import(K + 'captions.js');
const { heldDrift, multiKey, topDown, endingWalk } = await import(K + 'shots.js');
const { frame, DRIFT } = await import(K + 'camera.js');
const { ease, lerp } = await import(K + 'ease.js');
const { P, SKINS, CLOTH } = await import(K + 'palette.js');
const { drawPerson, blinkLid, mouthAt, headAt, forearm, drawHand } = await import(K + 'people.js');
const { sky, moon, wall, floor, crowd, archWindow, lightShaft, castShadow, flat, flame, doorway, skyline } = await import(K + 'env.js');
const { dayLight, applyMultiply, glint } = await import(K + 'light.js');
const { shape, line, ellipsePts, shade } = await import(K + 'ink.js');
const { scroll, woodPlanks } = await import(K + 'props.js');
const { on2, FPS, findWord } = await import(K + 'timing.js');
const { crownHat, crown, cushion, throne, sceptre, quill, ballotBox, ballot, scaffold } = await import('./props.js');

const ERMINE = P.bone;
const oldKing = { skin: SKINS.rose, headShape: 'long', nose: 'long', hair: 'fringe', hairColor: '#2b2a3c', beard: 'goatee', beardColor: '#2b2a3c', moustache: 'droop', moustacheColor: '#2b2a3c', age: 0.45, brows: 1, hat: { draw: crownHat() }, body: { build: 'lean', robe: CLOTH.red, sash: ERMINE } };
const guard = (seed) => ({ skin: seed % 2 ? SKINS.pink : SKINS.tan, headShape: seed % 2 ? 'wide' : 'long', nose: 'bulb', hair: 'bald', beard: seed % 2 ? 'none' : 'short', beardColor: P.ink, moustache: 'brush', stubble: true, age: 0.4, brows: 2, hat: { type: 'helmet', color: P.slate }, body: { build: 'broad', robe: CLOTH.slate, armor: true } });
const youngKing = { skin: SKINS.pink, headShape: 'egg', nose: 'long', hair: 'fringe', hairColor: '#5a3a28', beard: 'none', moustache: 'brush', moustacheColor: '#5a3a28', age: 0.12, brows: 1, hat: { draw: crownHat({ tall: 0.6 }) }, body: { build: 'lean', robe: CLOTH.lilac, sash: ERMINE } };
const monarch = { skin: SKINS.rose, headShape: 'long', nose: 'bulb', hair: 'fringe', hairColor: P.ash, beard: 'none', moustache: 'none', age: 0.85, brows: 1, hat: { draw: crownHat({ tall: 1.2 }) }, body: { build: 'lean', robe: CLOTH.red, sash: ERMINE } };
const DARK = [P.slate, '#2c3f6e', P.tealDark, P.maroon, P.ochre, '#4a5a7a'];

export async function buildTimeline(wj) {
  const W = wj.words, at = (w, after = 0) => findWord(W, w, after).start, cut = (w, after = 0) => at(w, after) - 6 / FPS;
  const c1 = cut('So'), c2 = cut('After'), c3 = cut('Parliament'), c4 = cut('Within'), c5 = cut('Today'), c6 = cut('Voters'), c7 = cut('The', 19), c8 = cut('And', 21), END = 25.0;
  const tHead = at("head."), tKings = at("king's"), tOne = at('one?'), tStill = at('still'), tSon = at('son'), tTook = at('took'), tReigns = at('reigns,'), tRule = at('rule.'), tChoose = at('choose'), tSigns = at('signs'), tPower = at('power.');

  // ---------- S1 HOOK (SC01→SC04): crowned figure on a scaffold between two guards; the crown tumbles on "head" ----------
  const K1 = { x: 540, y: 1520, s: 1.45 }, H1 = headAt(K1, oldKing);
  const s1 = multiKey(0, c1, [
    { depth: 3, fn: (c) => { sky(c, { rect: [-4000, -4000, 9000, 6200] }); moon(c, 250, 380, 74, { seed: 2 }); } },
    { depth: 2, fn: (c, lt) => { skyline(c, -2200, 1080, 5600, 420, { seed: 11, towers: 5 });
        for (const [tx, sd] of [[-600, 1], [300, 2], [1500, 3]]) { line(c, [[tx, 1160], [tx, 1060]], { w: 3, seed: 30 + sd }); flame(c, tx, 1055, 34, lt, { seed: sd }); } } },
    { depth: 1, rim: true, fn: (c, lt) => {
        scaffold(c, -200, 1520, 1480, 4);
        const t2 = on2(lt), off = t2 >= tHead;
        drawPerson(c, guard(1), { x: K1.x - 330, y: 1530, s: 1.5, turn: 0.45, head: { expr: off ? 'alert' : 'stern', look: [0.6, 0] }, armR: { hand: [90, 170] } }, 21);
        drawPerson(c, guard(2), { x: K1.x + 330, y: 1530, s: 1.5, turn: -0.45, head: { expr: off ? 'shock' : 'stern', look: [-0.6, 0] }, armL: { hand: [-90, 170] } }, 22);
        const spec = off ? { ...oldKing, hat: null } : oldKing;
        drawPerson(c, spec, { ...K1, head: { expr: off ? 'shock' : 'weary', lid: off ? null : (blinkLid(t2, [0.9]) ?? 0.55) } }, 23);
        if (off) { // crown pops up 2 f (anticipation), then tumbles on an arc out of frame — fast action on 1s
          const f = (lt - tHead) * FPS, up = Math.min(1, f / 2), fall = Math.max(0, f - 2);
          const x = H1.x + 30 + fall * 22, y = H1.y - 120 * K1.s * 0.8 - up * 50 + fall * fall * 4.5;
          c.save(); c.translate(x, y); c.rotate(fall * 0.22); crown(c, 105 * K1.s * 0.8, 9); c.restore();
        }
      } },
    { depth: 0.7, fn: (c) => crowd(c, -900, 2350, 2900, { rows: 4, size: 170, seed: 5, colors: [P.redOrange, P.mustard, P.teal, P.slate, P.orange, P.ochre, P.lilac] }) },
  ], [{ t: 0, f: frame(H1.x, H1.y + 260, 1.85), drift: DRIFT.med }, { t: tKings - 0.05, f: frame(H1.x, H1.y + 600, 1.12), e: 'move', frames: 20, drift: DRIFT.med }],
  { bg: P.sky, out: { type: 'whip_h', dir: 1 } });

  // ---------- S2 TOP_DOWN (SC11) + glint + punch on "one?" ----------
  const s2 = multiKey(c1, c2, [
    { depth: 1.4, fn: (c) => { wall(c, [-1200, -1200, 3500, 4400], { seed: 41, color: P.wallShade, block: 120 }); } },
    { depth: 1, fn: (c, lt) => {
        c.save(); c.globalAlpha = 0.25; c.fillStyle = '#ffe6c8'; c.beginPath(); c.moveTo(-300, 300); c.lineTo(250, 300); c.lineTo(1400, 1800); c.lineTo(850, 1800); c.closePath(); c.fill(); c.restore();
        const t2 = on2(lt), bob = Math.sin(t2 * 2.2) * 6;
        for (const sd of [-1, 1]) forearm(c, 540 + sd * 640, 1250 + bob, 540 + sd * 300, 1030 + bob, { robe: CLOTH.slate[0], skin: SKINS.pink[0], grip: 'open', side: sd, seed: 44 + sd, w: 70, handScale: 1.6 });
        c.save(); c.translate(540, 980 + bob); cushion(c, 560, 42); c.translate(0, -40); crown(c, 330, 43); c.restore();
        glint(c, 640, 760 + bob, 40, (lt - (tStill - c1)) * FPS / 10);
      } },
  ], [{ t: 0, f: frame(540, 1100, 0.8), drift: DRIFT.med }, { t: tStill - c1, f: frame(540, 980, 1.15), e: 'move', frames: 14, drift: DRIFT.med }, { t: tOne - c1, f: frame(560, 880, 2.0), e: 'punch', frames: 8, drift: DRIFT.med }], { bg: P.wallShade, out: { type: 'whip_v', dir: 1 } });

  // ---------- S3 LIGHT_CYCLE (SC10): an empty throne while the years pass ----------
  const tCrownW = at('crown,');
  const s3 = multiKey(c2, c3, [
    { depth: 1.6, fn: (c) => { wall(c, [-1200, -1200, 3500, 3000], { seed: 51, color: P.wall, block: 110, cracks: 0.8 });
        for (const x of [120, 760]) archWindow(c, x, 380, 200, 360, { glow: 1, seed: 52 + x }); } },
    { depth: 1, fn: (c) => { floor(c, [-1200, 1500, 3500, 1500], { color: '#2a3a5a', cracks: 18, seed: 53 });
        c.save(); c.translate(540, 1560); throne(c, 360, 720, 54); c.restore();
        castShadow(c, [[380, 1640], [700, 1640], [1100, 2100], [600, 2200]]);
        for (let k = 0; k < 6; k++) line(c, [[300 + k * 90, 820], [330 + k * 90, 900]], { w: 1, seed: 60 + k, color: '#dfe6ee' }); } }, // cobweb strands
  ], [{ t: 0, f: frame(540, 1180, 0.85), drift: DRIFT.med }, { t: tCrownW - c2, f: frame(540, 1100, 1.4), e: 'move', frames: 22, drift: DRIFT.med }], { bg: P.wall,
    overlay: (ctx, lt) => applyMultiply(ctx, dayLight(0.05 + lt * 1.1).mul), out: { type: 'whip_h', dir: -1 } });

  // ---------- S4 OTS (SC06) + LAND_PUSH: rows of members watch a young crowned figure come through the door ----------
  const D4 = { x: 540, y: 1180 };
  const s4 = multiKey(c3, c4, [
    { depth: 1.8, fn: (c) => { wall(c, [-1500, -900, 3900, 2200], { seed: 61, color: P.wall, block: 110, cracks: 0.6 }); doorway(c, D4.x - 170, 640, 340, 560, { seed: 62, frame: P.coral });
        for (const [tx, sd] of [[200, 6], [880, 7]]) { line(c, [[tx, 800], [tx, 720]], { w: 3, seed: 66 + sd }); flame(c, tx, 715, 30, 0, { seed: sd }); } } },
    { depth: 1.4, fn: (c, lt) => { const t2 = on2(lt), u = Math.min(1, t2 / 2.2);
        drawPerson(c, youngKing, { x: D4.x, y: D4.y + u * 60, s: 0.75 + u * 0.25, walk: t2 * 1.6, head: { expr: 'alert' } }, 63); } },
    { depth: 1.1, fn: (c) => { crowd(c, -1200, 1560, 1600, { rows: 7, size: 120, seed: 64, colors: DARK, haze: P.wall }); crowd(c, 760, 1560, 1600, { rows: 7, size: 120, seed: 65, colors: DARK, haze: P.wall }); } },
    { depth: 0.55, fn: (c) => { crowd(c, -700, 2300, 2500, { rows: 2, size: 330, seed: 68, colors: DARK, haze: '#1d2a3a' }); } }, // backs of the nearest members, defocused
  ], [{ t: 0, f: frame(540, 1450, 0.85), drift: DRIFT.med }, { t: at('invited') - c3, f: frame(540, 1300, 1.05), e: 'move', frames: 14, drift: DRIFT.med }, { t: tSon - c3, f: frame(D4.x, D4.y - 160, 1.9), e: 'land', frames: 14, drift: DRIFT.med }], { bg: P.wallShade, out: { type: 'zoom_through' } });

  // ---------- S5 TOP_DOWN hands (SC11): the sceptre is pulled from royal hands on "took" ----------
  const s5 = multiKey(c4, c5, [
    { depth: 1.3, fn: (c) => { woodPlanks(c, [-900, -900, 2900, 3800], { color: '#9a5a44', planks: 16, seed: 71 }); } },
    { depth: 1, fn: (c, lt) => {
        c.save(); c.globalAlpha = 0.22; c.fillStyle = '#ffe6c8'; c.beginPath(); c.moveTo(-200, 500); c.lineTo(300, 500); c.lineTo(1300, 1700); c.lineTo(800, 1700); c.closePath(); c.fill(); c.restore();
        const t2 = on2(lt), u = ease.reach((t2 - (tTook - c4) + 0.1) / 0.45), y = lerp(760, 1260, Math.max(0, u));
        c.save(); c.translate(860, y); c.rotate(Math.PI / 2); sceptre(c, 640, 72); c.restore();
        const kingGrip = u < 0.15 ? 'fist' : 'open';
        for (const sd of [-1, 1]) forearm(c, 540 + sd * 300, -300, 540 + sd * 170, 720, { robe: CLOTH.red[0], skin: SKINS.rose[0], grip: kingGrip, side: -sd, ring: true, seed: 73 + sd, w: 66, handScale: 1.7 });
        if (u > 0.02) for (const sd of [-1, 1]) forearm(c, 540 + sd * 320, 2300, 540 + sd * 170, y + 70, { robe: '#1d2a3a', skin: SKINS.pink[0], grip: 'fist', side: sd, seed: 75 + sd, w: 66, handScale: 1.7 });
      } },
  ], [{ t: 0, f: frame(540, 900, 0.85), drift: DRIFT.med }, { t: tTook - c4, f: frame(700, 1050, 1.3, 0.04), e: 'punch', frames: 8, drift: DRIFT.med }, { t: tPower - c4 + 0.2, f: frame(600, 1000, 1.0, 0.04), e: 'move', frames: 16, drift: DRIFT.med }], { bg: '#9a5a44', out: { type: 'whip_v', dir: -1 } });

  // ---------- S6 LOW_ANGLE_POWER (SC13) + punch on "reigns", pull on "rule" ----------
  const M6 = { x: 540, y: 1620, s: 1.35 }, H6 = headAt(M6, monarch);
  const s6 = multiKey(c5, c6, [
    { depth: 1.7, fn: (c) => { wall(c, [-1400, -1400, 3900, 3400], { seed: 81, color: P.wall, block: 140 }); for (const x of [-220, 1060]) archWindow(c, x, 300, 200, 380, { glow: 0.9, seed: 82 + x }); } },
    { depth: 1, rim: { strength: 0.7 }, fn: (c, lt) => { const t2 = on2(lt);
        floor(c, [-1400, 1660, 3900, 1500], { color: '#7a2a34', seed: 83, cracks: 0 });
        c.save(); c.translate(540, 1660); throne(c, 520, 1050, 84); c.restore();
        const after = t2 >= tRule - c5;
        drawPerson(c, monarch, { ...M6, head: { expr: after ? 'content' : 'neutral', lid: blinkLid(t2, [0.6]) ?? null }, armL: { hand: after ? [-150, 120] : [-10, 230], grip: after ? 'open' : 'relaxed', ring: true }, armR: { hand: after ? [150, 120] : [10, 230], grip: after ? 'open' : 'relaxed' } }, 85);
      } },
  ], [{ t: 0, f: frame(540, 1250, 0.95), drift: DRIFT.med }, { t: tReigns - c5, f: frame(H6.x, H6.y + 60, 2.3), e: 'punch', frames: 8, drift: DRIFT.med },
      { t: tRule - c5 + 0.25, f: frame(540, 1300, 1.15), e: 'move', frames: 16, drift: DRIFT.med }], { bg: P.wall, out: { type: 'whip_h', dir: 1 } });

  // ---------- S7a CROWD + ballot (SC22 / SC08): a queue of voters, one ballot drops into the box on "choose" ----------
  const s7a = multiKey(c6, c7, [
    { depth: 2, fn: (c) => { sky(c, { rect: [-3000, -3000, 7000, 4200], color: '#3b6fc2' }); skyline(c, -2000, 900, 5200, 360, { seed: 91, color: P.wall, towers: 4 }); } },
    { depth: 1.3, fn: (c) => { floor(c, [-2000, 1250, 5200, 1500], { color: P.coral, pebbles: 200, cracks: 20, seed: 92 }); crowd(c, -1600, 1500, 3400, { rows: 7, size: 100, seed: 93 }); } },
    { depth: 1, fn: (c, lt) => { const t2 = on2(lt);
        c.save(); c.translate(540, 1500); ballotBox(c, 300, 260, 94); c.restore();
        const u = Math.min(1, Math.max(0, (t2 - (tChoose - c6)) / 0.5)), by = lerp(1250, 1470, ease.lift(u));
        if (u < 0.98) { c.save(); c.translate(560, by); ballot(c, 95); c.restore(); }
        forearm(c, 900, 700, 590, by - 70, { robe: P.teal, skin: SKINS.tan[0], grip: 'relaxed', side: 1, seed: 96, w: 46, handScale: 1.15 });
      } },
  ], [{ t: 0, f: frame(-200, 1350, 0.9), drift: DRIFT.med }, { t: tChoose - c6 - 0.05, f: frame(540, 1420, 1.5), e: 'move', frames: 16, drift: DRIFT.med }], { bg: '#3b6fc2', out: { type: 'hard' } });

  // ---------- S7b RACK/LAND on "signs": a ringed hand signs a scroll; the signature line grows on 2s ----------
  const s7b = multiKey(c7, c8, [
    { depth: 1.3, fn: (c) => { woodPlanks(c, [-900, -900, 2900, 3800], { color: '#8a4a44', planks: 14, seed: 101 }); } },
    { depth: 1, fn: (c, lt) => { const t2 = on2(lt), u = Math.min(1, Math.max(0, (t2 - (tSigns - c7)) / 0.9));
        c.save(); c.translate(540, 1000); c.scale(3.2, 3.2); scroll(c, { seed: 102, w: 190, h: 250 }); c.restore();
        const pts = []; for (let k = 0; k <= 30 * u; k++) { const v = k / 30; pts.push([330 + v * 380, 1260 + Math.sin(v * 18) * 22 - v * 30]); }
        if (pts.length > 1) line(c, pts, { w: 3.4, seed: 103, taper: 0.1 });
        const tip = pts[pts.length - 1] || [330, 1260];
        c.save(); c.translate(tip[0], tip[1]); quill(c, 330, 104); c.restore();
        forearm(c, 1250, 2000, tip[0] + 110, tip[1] + 90, { robe: CLOTH.red[0], skin: SKINS.rose[0], grip: 'fist', side: -1, ring: true, seed: 105, w: 70, handScale: 1.6 });
      } },
  ], [{ t: 0, f: frame(540, 1050, 1.0), drift: DRIFT.med }, { t: tSigns - c7, f: frame(560, 1180, 1.6), e: 'land', frames: 12, drift: DRIFT.med }], { bg: '#6a3438', out: { type: 'whip_h', dir: -1 } });

  // ---------- S8 ENDING_WALK (SC21): the crowned figure walks toward camera between the crowd, mid-step at the end ----------
  const s8 = multiKey(c8, END, [
    { depth: 3, fn: (c) => { sky(c, { rect: [-4000, -4000, 9000, 6000] }); moon(c, 240, 330, 80, { seed: 3 }); } },
    { depth: 2, fn: (c, lt) => { skyline(c, -2200, 1050, 5600, 420, { seed: 111, towers: 5 }); for (const [tx, sd] of [[-400, 4], [1500, 5]]) { line(c, [[tx, 1130], [tx, 1030]], { w: 3, seed: 112 + sd }); flame(c, tx, 1025, 34, lt, { seed: sd }); } } },
    { depth: 1.2, fn: (c) => { floor(c, [-2000, 1300, 5000, 1800], { color: P.navyFloor, pebbles: 260, cracks: 24, seed: 113 });
        wall(c, [-2000, 1180, 1800, 360], { seed: 117, color: P.coral, block: 100 }); wall(c, [900, 1180, 1800, 360], { seed: 118, color: P.wallShade, block: 100 });
        crowd(c, -1500, 1580, 1720, { rows: 8, size: 110, seed: 114 }); crowd(c, 880, 1580, 1720, { rows: 8, size: 110, seed: 115 }); } },
    { depth: 1, fn: (c, lt) => { const u = on2(lt) / (END - c8), x = 540, y = 1650 + u * 120; castShadow(c, [[x - 80, y], [x + 80, y], [x + 430, y + 420], [x + 160, y + 460]], { color: 'rgba(4,12,30,0.55)' }); } },
    { depth: 1, rim: true, fn: (c, lt) => { const t2 = on2(lt), u = t2 / (END - c8);
        const pose = { x: 540, y: 1650 + u * 120, s: 1.05 + u * 0.22, walk: t2 * 1.25, head: { expr: 'content' }, armL: { hand: [-20, 240] }, armR: { hand: [20, 240] } };
        drawPerson(c, monarch, pose, 116); } },
  ], [{ t: 0, f: frame(540, 1150, 1.6), drift: DRIFT.med }, { t: at('show') - c8, f: frame(540, 1300, 1.0), e: 'move', frames: 24, drift: DRIFT.med }], { bg: P.sky });

  const shots = [s1, s2, s3, s4, s5, s6, s7a, s7b, s8];
  shots.forEach((s) => { const cam = s.camera; s.camera = (lt, dur) => ({ ...cam(lt, dur), aperture: s === s4 ? 11 : 7, focus: 1 }); });
  return { duration: END, shots, captions: scheduleCaptions(chunkWords(W)) };
}
