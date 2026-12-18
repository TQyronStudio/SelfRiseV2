/**
 * Release audit 7.1.0 (2026-12-17): a screen that reads today's date once per render
 * (`const today = today()` in the component body) keeps yesterday after the app
 * sleeps over midnight — tab screens stay mounted and nothing re-renders them on
 * return. On the Habits tab a morning tap then un-ticked YESTERDAY's habit and took
 * its XP back; a journal entry was dated yesterday. `useToday()` follows the clock
 * (midnight timer + return to foreground), so components must use it.
 *
 * Reading the date fresh inside a handler (`toggle(id, today())`) is fine — only a
 * value captured at component level goes stale. Hooks and plain logic files are not
 * scanned: they take `today` as an argument.
 */
import * as fs from 'fs';
import * as path from 'path';

const ROOT = path.resolve(__dirname, '../../..');
const DIRS = ['src/components', 'src/screens', 'app'];
// A component-level constant (2-space indent) computed from the clock.
const STALE_TODAY =
  /^ {2}const \w+ = (?:today|todayString|getToday)\(\);|^ {2}const \w+ = formatDateToString\(new Date\(\)\);/m;

function tsxFiles(dir: string): string[] {
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) return [];
  return fs.readdirSync(abs, { withFileTypes: true }).flatMap(entry => {
    const rel = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === '__tests__' ? [] : tsxFiles(rel);
    return entry.name.endsWith('.tsx') ? [rel] : [];
  });
}

describe('screens follow the clock over midnight', () => {
  it('no component captures today once per render (use useToday)', () => {
    const offenders = DIRS.flatMap(tsxFiles).filter(file =>
      STALE_TODAY.test(fs.readFileSync(path.join(ROOT, file), 'utf8'))
    );
    expect(offenders).toEqual([]);
  });
});
