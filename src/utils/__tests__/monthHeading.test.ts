/**
 * The heading of every calendar (journal history, a habit, the deadline of a goal): one capital, at
 * its start. "Enero De 2027" stood there as long as the style raised every word.
 */
import fs from 'fs';
import path from 'path';
import { monthHeading } from '../date';

it('raises the first letter only', () => {
  const january = new Date(2027, 0, 1);
  expect(monthHeading(january, 'es-ES')).toBe('Enero de 2027');
  expect(monthHeading(january, 'de-DE')).toBe('Januar 2027');
  expect(monthHeading(january, 'en-US')).toBe('January 2027');
});

it('leaves no text of the app to a style that raises every word', () => {
  const files = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
      const at = path.join(dir, e.name);
      if (e.isDirectory()) return e.name === '__tests__' ? [] : files(at);
      return /\.tsx?$/.test(e.name) ? [at] : [];
    });
  const root = path.resolve(__dirname, '../../..');
  const raised = ['src', 'app']
    .flatMap(dir => files(path.join(root, dir)))
    .filter(file =>
      /textTransform: 'capitalize'/.test(fs.readFileSync(file, 'utf8'))
    );
  expect(raised).toEqual([]);
});
