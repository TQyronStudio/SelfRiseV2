# SelfRise V2 - Nápověda (tiché „i“ a stránka pravidel)

## Overview

Nápověda má **dvě podoby a jediný zdroj textu** — pravidlo žije jednou pod
`help.rules.<id>.{title,text}` (E22a, 2026-12-07):

| Podoba | Kde | Odpovídá na |
|---|---|---|
| **Tiché „i“** (`HelpLink` → spodní okno) | u místa, kde pravidlo působí | „co je *tohle*?" — 1–2 pravidla |
| **Stránka „Jak SelfRise funguje"** | `app/how-it-works.tsx` → `src/screens/help/HowItWorksScreen.tsx` | „jak to celé funguje?" — všech 18 pravidel |

🚨 **Text se NIKDY nekopíruje.** Stránka i okno „i“ renderují ty samé klíče
`help.rules.*` (seznam v `src/constants/helpTopics.ts`). Duplikát by znamenal
dvě místa k úpravě a žádný způsob, jak poznat, že se změnilo jen jedno.

🚨 **Číslo se NIKDY nepíše do textu.** Každé číslo v pravidle je interpolace
`{{…}}` z konstanty appky (`src/constants/helpRuleParams.ts` → `ruleParams(id, and)`).
Změní-li se odměna v kódu, změní se i věta — stránka nemůže lhát o tom, co appka platí.

---

## Obrazovka „Jak SelfRise funguje"

**Proč existuje:** okno „i“ se otevírá po jednom, u prvku, na který se člověk
zrovna dívá. Na otázku „jak to celé funguje?" neodpovídá — a uživatel, který
si to chce nastudovat předem, neměl kam jít. Správná odpověď je **dobrovolná
hloubka**, ne delší povinný úvod (25krokový tutoriál umřel přesně na tomhle).

**Kudy se tam dostane:**
1. Nastavení → „Jak SelfRise funguje"
2. Závěr úvodu → tichý odkaz (`OnboardingFlow`)
3. „Všechna pravidla" v okně „i“ → stránka otevřená na oddílu tématu (E22b, 2026-12-08)

**Nikdy se nikomu nevnucuje.** V závěru úvodu je to **druhotný odkaz, ne
rozcestník** — hlavní akce zůstává jeho tlačítko.

### Vzhled (z laboratoře `HowItWorksConcept.tsx`, kolo 47)

- Plátno, horní řádek s křížkem (`router.back()`), nadpis, úvodní věta, sedm oddílů
  jako `Surface` s ikonou v barvě oblasti, pravidla oddělená `Divider`, tichá patička.
- **Čtyři tiché obrázky** (týden s nahrazeným dnem, cesta bonusů deníku, sedm dní
  harmonie, šest krystalů) — skryté pro čtečku obrazovky, větu nese text.
- Žádný vlastní `StatusBar` — stránka je na plátně, kořenový stavový řádek podle
  režimu sedí (dřív trasa vnucovala světlý → bílé hodiny na světlé stránce).
- Jen barvy z tokenů (`useDesign()`); krystaly jsou `LevelCrystal` v plné velikosti své kapitoly.
- **První oddíl jsou úrovně a krystal** (2027-01-01): na stránku se chodí z konce úvodu, kde se krystal právě zrodil,
  a dřív tu o něm nebylo slovo. Zlatý krystal hotového dne se **záměrně nevysvětluje** (Petr: krásný bonus).

### `?section=<oddíl>` (D-10)

```tsx
// ✅ CORRECT – neznámá hodnota otevře stránku nahoře
router.push(`/how-it-works?section=${HELP_TOPICS[topic].section}`);
const focus = parseRuleSection(useLocalSearchParams().section); // RuleSectionId | null
// ❌ WRONG – přetypovat parametr a doufat
const focus = params.section as RuleSectionId;
```
**Proč:** odkaz může přijít zvenku (deep link `selfrisev2://how-it-works?section=…`);
`parseRuleSection` pustí jen známý oddíl. Stránka si pamatuje polohu každého oddílu
(`onLayout`) a odroluje, kdykoli se cílový oddíl změní — i když je už otevřená a přijde
odkaz s jiným oddílem (E22d). Poprvé až po 320 ms (stránka dojede), potom hned; při
omezeném pohybu bez animace. Nadpis přistane pod stavovým řádkem (`insets.top`).

### Tiché „i“ (`HelpLink`) otevírá sheet na úrovni STRÁNKY (`HelpHost`, E12 2026-11-25)

```tsx
// ✅ CORRECT – stránka obalí obsah, každé „i“ uvnitř otevře JEDEN sheet přes celou stránku
<HelpHost bottomInset={bottomInset}>…obsah stránky…</HelpHost>
// ❌ WRONG – „i“ uvnitř karty bez hostitele: sheet se rozloží do malého rámečku vedle tlačítka
```
**Proč:** `BottomSheet` není portál – kreslí se přes svého rodiče. Bez hostitele byl sheet nápovědy
v kartě Dnes oříznutý a nešel zavřít (revize E12). Hostitele mají Deník (`JournalPage`) a detail návyku
(`HabitDetail`); panel úrovně používá vlastní `onOpen`. Bez hostitele kreslí `HelpLink` sheet sám (jen
tam, kde je jeho rodičem celá stránka).

### Okno „i“ (`HelpSheet`, E22b 2026-12-08)

Pravidla tématu (`HELP_TOPICS[topic].rules`) oddělená `Divider`, pod každým jeho obrázek
(`RulePicture` ze `src/components/ui/rulePictures.tsx` — tentýž, jaký kreslí stránka), dole
„Všechna pravidla →".

```tsx
// ✅ CORRECT – okno se nejdřív zavře, pak se otevře stránka
onPress={() => dismiss(() => router.push(`/how-it-works?section=${section}`))}
// ❌ WRONG – otevřít stránku pod ještě otevřeným oknem
onPress={() => router.push(`/how-it-works?section=${section}`)}
```
**Proč:** jedna věc naráz — okno by zůstalo viset pod novou stránkou a po návratu by se
ukázalo znovu (stejné pravidlo jako u panelu úrovně, který se zavře před oknem nápovědy).

🚨 **`rulePictures.tsx` importuje díly `ui` po souborech, ne přes `@/src/components/ui`.**
`help.tsx` ho importuje a index `ui` re-exportuje `help.tsx` — import přes index by uzavřel
kruh. Ze stejného důvodu žije vzhled dne kalendáře v `habits/detail/dayLook.ts`, ne v
`HabitDetail.tsx` (ten importuje `ui`).

### Co na stránku smí — vstupní test

> **„Když to uživatel neví, stojí ho to něco?"**

Jen to, co se děje mimo dohled: XP, nahrazené dny, zmrzlá série, násobič, hvězdy
výzvy, vzácnost trofejí… Co obrazovka sama ukazuje, se neopakuje. Stránky „jak to
funguje" bobtnají, dokud je nikdo nečte.

### Struktura

`src/constants/helpTopics.ts` drží **jen id**, žádný text, a je **bez importů**
(test ho čte bez theme, i18n a navigace):

```typescript
RULE_SECTIONS = [            // krystal první, pak v pořadí, v jakém je uživatel potká
  { id: 'levels',     rules: ['crystal', 'badge'] },
  { id: 'habits',     rules: ['makeUp', 'habitXp'] },
  { id: 'journal',    rules: ['three', 'bonus', 'frozen', 'long'] },
  { id: 'goals',      rules: ['goalXp', 'goalMilestones', 'pace'] },
  { id: 'multiplier', rules: ['harmony', 'combo'] },
  { id: 'challenge',  rules: ['made', 'stars', 'warmUp', 'challengeXp'] },
  { id: 'trophies',   rules: ['rarity'] },
]
HELP_TOPICS = {              // témata „i“ (plán 7.10) → pravidla okna + oddíl stránky
  makeUp:     { rules: ['makeUp'],          section: 'habits' },
  multiplier: { rules: ['harmony', 'combo'], section: 'multiplier' },
  journalDay: { rules: ['three', 'bonus'],  section: 'journal' },
  frozen:     { rules: ['frozen'],          section: 'journal' },
  pace:       { rules: ['pace'],            section: 'goals' },
  stars:      { rules: ['stars', 'warmUp'], section: 'challenge' },
}
```

Texty: `help.page.{title,intro,footer,and,sections.<oddíl>}` a
`help.rules.<id>.{title,text}`. `help.page.and` je spojka seznamu („7, 21 a 365")
v jazyce uživatele; násobek píše `ruleParams(id, and, locale)` po jejím způsobu (2.5× / 2,5×).

### Testování

`src/locales/__tests__/helpRuleKeys.test.ts` hlídá:

```
✅ 7 oddílů, aspoň 17 pravidel, žádné pravidlo dvakrát
✅ každé pravidlo tématu „i“ leží v oddílu, který „Všechna pravidla" otevře
✅ parseRuleSection pustí jen známý oddíl
✅ v každém jazyce: nadpis, úvod, patička, spojka, nadpis každého oddílu
✅ v každém jazyce: title + text každého pravidla, a každé {{…}} dodá ruleParams
✅ seznam dlouhých sérií používá spojku jazyka
```

⚠️ **Parity test tohle nechytí.** `localeParity` hlídá jen symetrii EN↔DE/ES —
chybějící parametr ve všech třech jazycích mu projde a uživatel by četl syrové `{{value}}`.

### ⚠️ Nebezpečné zóny

- **Dlouhá stránka na iOS (3×):** odstavec, jehož rámeček překročí y = 2048, ztrácel
  poslední řádek (slova natlačená a uříznutá vpravo, pod nimi prázdno) — chyba React
  Native #58970. Řeší ji `typeStyle` (výška řádku těsně nad mřížkou pixelů,
  `src/design/textGrid.ts`). **Text mimo `AppText`/`typeStyle` s ručně psanou celou
  výškou řádku ji tu znovu otevře.**
- **Nové pravidlo** = id v `RuleId` + v `RULE_SECTIONS` + texty ve 3 jazycích + případná
  čísla v `ruleParams`. Test ohlásí, co chybí.

## Psaní textu pravidla

- **Nadpis = věta, kterou si uživatel odnese** („Three entries keep your streak“), ne název funkce
  („Habit Scheduling Configuration“).
- **Text = jak to funguje, jednou dvěma větami**, bez technických slov a bez povzbuzování navíc.
- **Žádná emoji.** Odměny kreslí naše ikony (E24, hlídá `noRewardEmoji.test.ts`); text je čistý.
- **Čísla jen přes `{{…}}`** (viz výše) — nikdy ručně do věty.

## Historie: bubliny `HelpTooltip` (do E26)

Do E22b nápovědu nesly bubliny `HelpTooltip` (texty `help.habits.*`, `help.journal.*`, `help.goals.*`,
`help.home.*`, `help.challenges.starDifficulty`) s klíčem v propu `helpKey=`. E22b převedl všech 6 témat
na tiché „i“ (`HelpLink`); E26 (2026-12-10) smazal komponentu, kód, který ji ještě obsahoval, i její
texty, a test se přejmenoval na `helpRuleKeys.test.ts` (kontrola `helpKey=` odešla s bublinou).
`help.challenges.templates.*` NEJSOU nápověda (názvy výzev) a zůstávají. **Nevracej bubliny** — nové
vysvětlení = pravidlo `help.rules.<id>` + tiché „i“.
