// palette.js — measured palette (metrics.json "palette"); names describe USE, not any subject.
export const P = {
  ink: '#05180d',
  sky: '#064ca8', skyDeep: '#0a3f93', wall: '#3a67b4', wallShade: '#355992', navy: '#0d263e', navyFloor: '#14304f',
  coral: '#eb7b7e', coralLit: '#f29a8c', paleRose: '#e0b5c2', lilacSclera: '#dcc0d8',
  teal: '#316f81', tealDark: '#1c4c6d', redOrange: '#ef5d42', orange: '#e77352', ochre: '#c58651',
  khaki: '#cfc286', khakiDark: '#938f77', ash: '#aec2c9', lilac: '#8194b7', slate: '#5f6073', slateDark: '#42425a',
  rose: '#e06e7e', roseDark: '#bc5d77', mauve: '#c87e8a', peach: '#f08a90', gold: '#f3a848', mustard: '#ebc34b',
  brown: '#6f583d', maroon: '#763734', straw: '#c8742c', strawLight: '#e9a04a', cream: '#efe3c6', bone: '#f1e7cf',
  rim: '#ffc46a', moon: '#cfe6f7', flame: '#ffb347', flameCore: '#fff0a8', stubble: '#9a86b8', teeth: '#efe0a0',
};
// skin / costume presets for building original characters (mix freely; keep 1 warm skin against cool BG)
export const SKINS = { rose: [P.rose, P.roseDark], orange: ['#ef6a45', '#c94e32'], pink: ['#f08a90', '#d06a74'], magenta: ['#d86890', '#b04c72'], tan: ['#e39a6a', '#b8724a'] };
export const CLOTH = { teal: [P.teal, P.tealDark], red: [P.redOrange, '#b83a26'], orange: [P.orange, '#b8502e'], slate: [P.slate, P.slateDark], mustard: [P.mustard, '#b8902a'], lilac: [P.paleRose, '#b890a8'], ochre: [P.ochre, '#8a5a30'], navy: ['#2c3f6e', '#1a2748'] };
