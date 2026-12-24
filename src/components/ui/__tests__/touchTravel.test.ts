/**
 * With IOS_SYNCHRONOUSLY_UPDATE_UI_PROPS on, a panel moved by a Reanimated transform
 * alone leaves its buttons where they were in React Native's tree: measured on
 * 2026-12-24, every button of the open habit form reported itself 900 pt too low, and
 * a press with a slightly moving finger is then dropped. `...TOUCH_TRAVEL` keeps such
 * a panel in the tree (see touchTravel.ts).
 */
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(__dirname, '../../../..');

/** Every panel that travels and holds something to press: [file, animated style]. */
const PANELS: [string, string][] = [
  ['ui/sheets.tsx', 'panelStyle'],
  ['ui/windowFrame.tsx', 'cardStyle'],
  ['ui/primitives.tsx', 'riseStyle'],
  ['moments/MomentWindows.tsx', 'cardStyle'],
  ['achievements/TrophyWindow.tsx', 'panelStyle'],
  ['habits/composer/HabitComposer.tsx', 'sheetStyle'],
  ['habits/composer/HabitComposer.tsx', 'barStyle'],
  ['goals/composer/GoalComposer.tsx', 'sheetStyle'],
  ['goals/composer/GoalComposer.tsx', 'barStyle'],
  ['onboarding/parts.tsx', 'style'],
];

describe('panels that travel with something to press', () => {
  it('the switch this protects against is on (off = this file can go)', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    expect(pkg.reanimated.staticFeatureFlags.IOS_SYNCHRONOUSLY_UPDATE_UI_PROPS).toBe(true);
  });

  it.each(PANELS)('%s – %s stays in the tree', (file, style) => {
    const code = fs.readFileSync(path.join(ROOT, 'src/components', file), 'utf8');
    const travels = new RegExp(
      `const ${style} = useAnimatedStyle\\(\\(\\) => \\(\\{\\s*\\.\\.\\.TOUCH_TRAVEL,`
    );
    expect(code).toMatch(travels);
  });
});
