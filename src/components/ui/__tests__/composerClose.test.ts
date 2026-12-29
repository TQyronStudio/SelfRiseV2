/**
 * The two editors have their own sheet (not BottomSheet): closing one takes the keyboard along.
 * It used to stand over the page until the editor was gone, a second after "Save".
 */
import { readFileSync } from 'fs';
import { join } from 'path';

const EDITORS = [
  'goals/composer/GoalComposer.tsx',
  'habits/composer/HabitComposer.tsx',
];

it.each(EDITORS)('%s sends the keyboard away as it starts to leave', file => {
  const source = readFileSync(join(__dirname, '../..', file), 'utf8');
  const dismiss = source.split('const dismiss = () => {')[1]!.split('};')[0]!;
  expect(dismiss).toContain('Keyboard.dismiss();');
  expect(dismiss.indexOf('Keyboard.dismiss();')).toBeLessThan(
    dismiss.indexOf('withTiming(0')
  );
});
