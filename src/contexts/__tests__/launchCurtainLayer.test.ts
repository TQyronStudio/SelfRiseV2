/**
 * The launch curtain (E23) must paint above EVERY layer of the app: it is the
 * native splash lifting off. React Native stacks siblings by zIndex (iOS) /
 * elevation (Android), not by order — and the app's layers (the windows, the
 * onboarding's sky) are the curtain's siblings under the root view.
 */
import fs from 'fs';
import path from 'path';

function literalLayers(dir: string, out: number[] = []): number[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__') continue;
      literalLayers(full, out);
    } else if (/\.tsx?$/.test(entry.name)) {
      const text = fs.readFileSync(full, 'utf8');
      for (const m of text.matchAll(/(?:zIndex|elevation):\s*(\d+)/g)) out.push(Number(m[1]));
    }
  }
  return out;
}

it('LAUNCH_CURTAIN_Z is above the window layer and above any zIndex / elevation in src', () => {
  const { LAUNCH_CURTAIN_Z, WINDOW_LAYER_Z } = require('../windowLayer');
  const values = literalLayers(path.join(__dirname, '../..'));
  // A guard on the guard: the scan must reach real layers (the onboarding sky, its ask,
  // the multiplier window) — an empty scan would make the last line pass on -Infinity.
  expect(values.length).toBeGreaterThanOrEqual(3);
  expect(LAUNCH_CURTAIN_Z).toBeGreaterThan(WINDOW_LAYER_Z);
  expect(LAUNCH_CURTAIN_Z).toBeGreaterThan(Math.max(...values));
});

it('the curtain uses it', () => {
  const text = fs.readFileSync(path.join(__dirname, '../../components/ui/launchCurtain.tsx'), 'utf8');
  expect(text).toMatch(/zIndex:\s*LAUNCH_CURTAIN_Z/);
  expect(text).toMatch(/elevation:\s*LAUNCH_CURTAIN_Z/);
});
