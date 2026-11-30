// cast.js — the Short's characters: original designs built with STYLE_GUIDE §5 rules (people.js specs).
import { P, SKINS, CLOTH } from './kit.js';
import { crownHat } from './props.js';

// The builder: stocky mason, wide head, bald crown with an ash temple fringe, ENORMOUS drooping ash moustache over a
// stubble jaw, heavy ash brows, tan skin with a rose bulb nose; ochre work robe, fitted sleeves, dark leather apron.
export const builder = { skin: SKINS.tan, headShape: 'wide', nose: 'bulb', noseColor: '#e2735e', hair: 'fringe', hairColor: P.ash,
  beard: 'none', moustache: 'walrus', moustacheColor: '#b4c3cc', moustacheScale: 1.1, stubble: true, age: 0.92, brows: 2, browColor: '#6f7f8a', headScale: 0.9,
  body: { build: 'broad', robe: CLOTH.ochre, sash: '#6e4636', patches: 2 } };
// the same man forty years younger (light-cycle montages): dark hair, dark moustache, fewer lines
export const builderYoung = { ...builder, hairColor: '#2b2a3c', moustacheColor: '#2b2a3c', browColor: '#1d1a26', age: 0.25, stubble: false };

// The king: lean, long face, black goatee + thin brush moustache, tall three-point crown, red robe under a bone fur mantle.
export const king = { skin: SKINS.pink, headShape: 'long', nose: 'long', noseColor: '#e8707c', hair: 'fringe', hairColor: '#2b2a3c',
  beard: 'goatee', beardColor: '#1d1a26', moustache: 'brush', moustacheColor: '#1d1a26', age: 0.5, brows: 1,
  hat: { draw: crownHat({ tall: 1.1 }) }, body: { build: 'lean', robe: CLOTH.red, mantle: P.bone } };

// Rival A: very long face, hooked nose, narrow YELLOW eyes, tall slate cone hat, lilac robe (antagonist caricature).
export const rivalA = { skin: SKINS.magenta, headShape: 'long', nose: 'hook', noseColor: '#c25a86', hair: 'bald', beard: 'goatee', beardColor: '#1d1a26',
  moustache: 'none', sclera: '#e8cf5a', age: 0.6, brows: 2, hat: { type: 'cone', color: P.slateDark, h: 2.6 }, body: { build: 'lean', robe: CLOTH.lilac } };
// Rival B: round, wide head, tiny eyes, black curled moustache, flat teal cap, navy robe, gold purse at the belt.
export const rivalB = { skin: SKINS.pink, headShape: 'round', nose: 'bulb', noseColor: '#e86070', hair: 'bald', beard: 'none', moustache: 'curl',
  moustacheColor: '#1d1a26', sclera: '#e8cf5a', stubble: true, age: 0.45, brows: 2, hat: { type: 'cap', color: P.teal }, body: { build: 'stout', robe: CLOTH.navy } };
// Rival C (only in the gallery trucks): thin, droopy, grey moustache, mustard cone hat.
export const rivalC = { skin: SKINS.rose, headShape: 'egg', nose: 'long', hair: 'bald', beard: 'short', beardColor: P.lilac, moustache: 'droop', moustacheColor: P.lilac,
  sclera: '#e8cf5a', age: 0.7, brows: 1, hat: { type: 'cone', color: P.mustard, h: 1.6 }, body: { build: 'lean', robe: CLOTH.teal } };

// guards / soldiers: seeded variants
export const guard = (k) => ({ skin: [SKINS.tan, SKINS.pink, SKINS.orange, SKINS.rose][k % 4], headShape: ['wide', 'long', 'egg', 'round'][k % 4], nose: ['bulb', 'long', 'hook', 'bulb'][k % 4],
  hair: 'bald', beard: ['short', 'none', 'goatee', 'none'][k % 4], beardColor: '#1d1a26', moustache: ['brush', 'curl', 'droop', 'brush'][k % 4], moustacheColor: '#1d1a26',
  stubble: k % 2 === 1, age: 0.35 + (k % 3) * 0.1, brows: 2, hat: { type: 'helmet', color: P.slate }, body: { build: 'broad', robe: CLOTH.slate, armor: true } });
