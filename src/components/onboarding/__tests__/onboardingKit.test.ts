/**
 * Stage C — the shared onboarding building blocks.
 *
 * Rendering these would mean standing up the theme, i18n, safe-area and
 * tutorial providers to assert data shape, so the part worth protecting is
 * tested directly instead:
 *   - the goal template data, which stage A moved out of GoalTemplatesModal —
 *     the source guard below is what stops the hardcoded English units from
 *     creeping back in
 */
import { readFileSync } from 'fs';
import { join } from 'path';

describe('goal template data', () => {
  const source = readFileSync(
    join(__dirname, '../../../constants/goalTemplates.ts'),
    'utf8'
  );

  it('still holds all 11 templates after the extraction', () => {
    expect(source.match(/^\s{6}id: '/gm)?.length).toBe(11);
  });

  it('resolves every unit through i18n, never a hardcoded string', () => {
    // The bug this guards: units were plain English literals, so a German user
    // got "12 books" and saved money in dollars.
    // Only the template entries (indented six spaces) — not the `unit: string`
    // field on the interface, nor `unit: template.unit` in the converter.
    const units = source.match(/^ {6}unit: .+$/gm) ?? [];
    expect(units.length).toBe(11);
    for (const unit of units) {
      expect(unit.trim()).toMatch(/^unit: t\('goals\.units\.\w+'\),$/);
    }
  });

  it('uses the locale-aware currency key for money goals', () => {
    expect(source).toContain("unit: t('goals.units.currency')");
  });
});
