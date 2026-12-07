/**
 * Every `helpKey` used in the app must resolve to a real help entry — in all
 * three languages.
 *
 * WHY THE OTHER TESTS DO NOT COVER THIS: localeParity checks that DE and ES
 * mirror EN, so a key misspelt identically everywhere, or a helpKey pointing at
 * something that was never written, passes it happily. TypeScript does not help
 * either: `helpKey` is a plain string prop. The failure only shows up at
 * runtime as a tooltip rendering its own key, or nothing at all.
 *
 * This matters more since the 25-step tutorial was retired: help tooltips and
 * empty states are now the only place several features explain themselves.
 */
import { readdirSync, readFileSync, statSync } from 'fs';
import { join } from 'path';
import en from '../en';
import de from '../de';
import es from '../es';
import { RULE_SECTIONS, HELP_TOPICS, allRuleIds, parseRuleSection } from '../../constants/helpTopics';
import { ruleParams } from '../../constants/helpRuleParams';

const ROOT = join(__dirname, '../../..');
const SEARCH_DIRS = [join(ROOT, 'src'), join(ROOT, 'app')];

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === '__tests__') continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (entry.endsWith('.tsx')) out.push(full);
  }
  return out;
}

const usedKeys = new Set<string>();
for (const dir of SEARCH_DIRS) {
  for (const file of walk(dir)) {
    const source = readFileSync(file, 'utf8');
    for (const match of source.matchAll(/helpKey="([^"]+)"/g)) {
      usedKeys.add(match[1]!);
    }
  }
}

const resolve = (locale: any, key: string) =>
  key.split('.').reduce((node, part) => node?.[part], locale.help);

describe('help tooltip keys', () => {
  it('finds the tooltips that are actually wired up', () => {
    // A guard on the guard: if the scan silently matched nothing, every test
    // below would pass while checking absolutely nothing. The old bubbles go
    // one by one as their hosts are converted (7.10: the journal's two moved to
    // the quiet "i" in E12); E22 rewrites this test for the help topics.
    expect(usedKeys.size).toBeGreaterThanOrEqual(5);
  });

  for (const [name, locale] of Object.entries({ en, de, es } as Record<string, any>)) {
    describe(name, () => {
      it('has a title and content for every key used in the app', () => {
        const broken: string[] = [];
        for (const key of usedKeys) {
          const entry = resolve(locale, key);
          if (!entry || typeof entry.title !== 'string' || typeof entry.content !== 'string') {
            broken.push(key);
          }
          if (entry && (!entry.title?.trim() || !entry.content?.trim())) {
            broken.push(`${key} (empty)`);
          }
        }
        expect(broken).toEqual([]);
      });
    });
  }
});

/**
 * "How SelfRise works" (E22) and the help sheets show the same `help.rules.*`
 * texts, built from RULE_SECTIONS / HELP_TOPICS. A key renamed in the locales, a
 * section without its heading, or a {{value}} the text asks for but ruleParams
 * never supplies shows up as a raw key or a raw "{{days}}" on screen — and
 * nothing else notices: these keys live in constants, not in a `helpKey=` prop.
 */
describe('rules page and help sheet keys', () => {
  const ids = allRuleIds();

  it('has sections and rules to check', () => {
    // A guard on the guard: an emptied constant would make everything below
    // pass while asserting nothing.
    expect(RULE_SECTIONS.length).toBe(7);
    expect(ids.length).toBeGreaterThanOrEqual(17);
  });

  it('never lists the same rule twice', () => {
    expect(ids).toEqual([...new Set(ids)]);
  });

  it('every rule a help sheet opens is on the page, in the section "All the rules" opens', () => {
    for (const topic of Object.values(HELP_TOPICS)) {
      const section = RULE_SECTIONS.find(s => s.id === topic.section);
      expect(section).toBeDefined();
      for (const rule of topic.rules) expect(section!.rules).toContain(rule);
    }
  });

  it('opens a linked section only for a known id', () => {
    expect(parseRuleSection('challenge')).toBe('challenge');
    expect(parseRuleSection(['journal'])).toBe('journal');
    expect(parseRuleSection('nope')).toBeNull();
    expect(parseRuleSection(undefined)).toBeNull();
  });

  for (const [name, locale] of Object.entries({ en, de, es } as Record<string, any>)) {
    describe(name, () => {
      it('has the page title, intro, footer and its "and"', () => {
        for (const key of ['title', 'intro', 'footer', 'and']) {
          expect(typeof locale.help?.page?.[key]).toBe('string');
          expect(locale.help.page[key].trim()).toBeTruthy();
        }
      });

      it('has a heading for every section', () => {
        const broken = RULE_SECTIONS.filter(section => {
          const heading = locale.help?.page?.sections?.[section.id];
          return typeof heading !== 'string' || !heading.trim();
        }).map(section => section.id);
        expect(broken).toEqual([]);
      });

      it('has a title and text for every rule, and every {{value}} is supplied', () => {
        const and = locale.help.page.and;
        const broken: string[] = [];
        for (const id of ids) {
          const entry = locale.help?.rules?.[id];
          if (!entry?.title?.trim() || !entry?.text?.trim()) {
            broken.push(`${id} (missing)`);
            continue;
          }
          const values = ruleParams(id, and);
          for (const field of ['title', 'text']) {
            for (const [, value] of (entry[field] as string).matchAll(/\{\{(\w+)\}\}/g)) {
              if (values[value!] === undefined) broken.push(`${id}.${field}: {{${value}}}`);
            }
          }
        }
        expect(broken).toEqual([]);
      });

      it('lists the long streaks with its own "and"', () => {
        expect(ruleParams('long', locale.help.page.and).days).toMatch(
          new RegExp(`, \\d+ ${locale.help.page.and} \\d+$`)
        );
      });
    });
  }
});
