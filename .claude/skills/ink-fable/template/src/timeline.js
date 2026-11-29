// timeline.js — the ONE global timeline. Beats are modules returning shots; captions come from words.json.
// Copy this folder to the project root; serve the repo root (render.mjs --root .) so ../.claude/... resolves.
import { scheduleCaptions, chunkWords } from '../.claude/skills/ink-fable/lib/captions.js';
import { beat as b01 } from './beats/b01.js';

export function buildTimeline(wordsJson) {
  const words = wordsJson.words;
  const duration = Math.ceil((words[words.length - 1].end + 0.6) * 24) / 24; // set to the voiceover length
  const shots = [...b01(words)];
  return { duration, shots, captions: scheduleCaptions(chunkWords(words)) };
}
