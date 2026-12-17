import { readFileSync } from 'node:fs';
export const source = (name) => readFileSync(new URL('../spy-demo/src/' + name + '.js', import.meta.url), 'utf8');
import rules from '../spy-demo/src/game.js';
export function load() {
  const MAPS = JSON.parse(readFileSync(new URL('../spy-demo/layouts.json', import.meta.url)));
  return { ...rules, MAPS };
}
export function seed(n) {
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
}
