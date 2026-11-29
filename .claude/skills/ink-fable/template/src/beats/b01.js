// b01.js — example beat with 3 shots: SC01 HELD_DRIFT (MCU) → whip_h → SC02 PUNCH_IN → hard → SC04 PULL_REVEAL.
// Replace drawings and times with your own; times come from words.json (findWord) so the picture follows the voice.
import { heldDrift, punchIn, pullReveal } from '../../.claude/skills/ink-fable/lib/shots.js';
import { frame } from '../../.claude/skills/ink-fable/lib/camera.js';
import { P, SKINS, CLOTH } from '../../.claude/skills/ink-fable/lib/palette.js';
import { drawPerson, drawHead, blinkLid } from '../../.claude/skills/ink-fable/lib/people.js';
import { sky, moon, wall, floor, crowd } from '../../.claude/skills/ink-fable/lib/env.js';
import { on2 } from '../../.claude/skills/ink-fable/lib/timing.js';

const hero = { skin: SKINS.rose, headShape: 'egg', nose: 'bulb', hair: 'fringe', hairColor: P.ash, beard: 'long', beardColor: P.ash,
  moustache: 'droop', moustacheColor: '#c9d6dc', age: 0.8, hat: { type: 'cap', color: P.bone }, body: { build: 'lean', robe: CLOTH.teal, sash: P.bone } };

export function beat(words) {
  const T = (i) => words[Math.min(i, words.length - 1)].start;
  const t1 = T(4) - 6 / 24, t2 = T(9) - 6 / 24, end = words[words.length - 1].end + 0.6;
  return [
    heldDrift(0, t1, [
      { depth: 3, fn: (c) => { sky(c); moon(c, 760, 330, 80); } },
      { depth: 1, rim: true, fn: (c, lt) => drawPerson(c, hero, { x: 540, y: 2200, s: 2.3, head: { expr: 'weary', lid: blinkLid(on2(lt), [0.9]) ?? 0.5 } }, 1) },
    ], { f: frame(540, 1000, 1.0), rate: 0.05, out: { type: 'whip_h', dir: 1 } }),
    punchIn(t1, t2, [
      { depth: 1, fn: (c, lt) => { wall(c, [-400, -400, 1900, 2800], { seed: 4 }); c.save(); c.translate(540, 980); c.scale(5, 5); drawHead(c, hero, { expr: 'alert' }, 3); c.restore(); } },
    ], { f: frame(540, 1000, 0.9), to: frame(540, 900, 1.9), at: T(7), out: { type: 'hard' } }),
    pullReveal(t2, end, [
      { depth: 2, fn: (c) => { sky(c); crowd(c, -300, 1150, 1700, { size: 60, seed: 3 }); } },
      { depth: 1, rim: true, fn: (c) => { floor(c, [-600, 1150, 2300, 1400], { pebbles: 40 }); drawPerson(c, hero, { x: 540, y: 1500, s: 0.9 }, 2); } },
    ], { f: frame(540, 1050, 2.2), to: frame(540, 1150, 0.9), at: T(11) }),
  ];
}
