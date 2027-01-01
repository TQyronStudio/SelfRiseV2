/**
 * Every help text the app opens must resolve — in all three languages.
 *
 * WHY THE OTHER TESTS DO NOT COVER THIS: localeParity checks that DE and ES
 * mirror EN, so a key misspelt identically everywhere, or a rule id pointing at
 * something that was never written, passes it happily. TypeScript does not help
 * either: the ids live in constants and the lookup is a plain string. The failure
 * only shows up at runtime as a raw key or a raw "{{days}}" on screen.
 *
 * (Until E26 this file also checked the old `helpKey=` bubbles; the bubble and
 * its last hosts are gone, help lives in the help sheets and the rules page.)
 */
import en from '../en';
import de from '../de';
import es from '../es';
import { RULE_SECTIONS, HELP_TOPICS, allRuleIds, parseRuleSection } from '../../constants/helpTopics';
import { ruleParams } from '../../constants/helpRuleParams';

/**
 * "How SelfRise works" (E22) and the help sheets show the same `help.rules.*`
 * texts, built from RULE_SECTIONS / HELP_TOPICS. A key renamed in the locales, a
 * section without its heading, or a {{value}} the text asks for but ruleParams
 * never supplies shows up as a raw key or a raw "{{days}}" on screen — and
 * nothing else notices.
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
          const values = ruleParams(id, and, locale.common.locale);
          for (const field of ['title', 'text']) {
            for (const [, value] of (entry[field] as string).matchAll(/\{\{(\w+)\}\}/g)) {
              if (values[value!] === undefined) broken.push(`${id}.${field}: {{${value}}}`);
            }
          }
        }
        expect(broken).toEqual([]);
      });

      it('writes the factor and the levels of a new crystal its own way', () => {
        const { and } = locale.help.page;
        const tag = locale.common.locale;
        expect(ruleParams('combo', and, tag).factor).toBe(name === 'en' ? '2.5×' : '2,5×');
        expect(ruleParams('crystal', and, tag).levels).toBe(`11, 21, 41, 61 ${and} 81`);
      });

      it('lists the long streaks with its own "and"', () => {
        expect(ruleParams('long', locale.help.page.and, locale.common.locale).days).toMatch(
          new RegExp(`, \\d+ ${locale.help.page.and} \\d+$`)
        );
      });
    });
  }
});
