# SelfRise V2 - Help Tooltip System Technical Guide

## Overview

Nápověda má **dvě podoby a jediný zdroj textu** — pravidlo žije jednou pod
`help.rules.<id>.{title,text}` (E22a, 2026-12-07):

| Podoba | Kde | Odpovídá na |
|---|---|---|
| **Tiché „i“** (`HelpLink` → spodní okno) | u místa, kde pravidlo působí | „co je *tohle*?" — 1–2 pravidla |
| **Stránka „Jak SelfRise funguje"** | `app/how-it-works.tsx` → `src/screens/help/HowItWorksScreen.tsx` | „jak to celé funguje?" — všech 17 pravidel |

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
  harmonie, šest kapitol úrovní) — skryté pro čtečku obrazovky, větu nese text.
- Žádný vlastní `StatusBar` — stránka je na plátně, kořenový stavový řádek podle
  režimu sedí (dřív trasa vnucovala světlý → bílé hodiny na světlé stránce).
- Jen barvy z tokenů (`useDesign()`), kapitoly z `tier` tokenů s odstínem pro režim.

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
RULE_SECTIONS = [            // pořadí, v jakém je uživatel potká
  { id: 'habits',     rules: ['makeUp', 'habitXp'] },
  { id: 'journal',    rules: ['three', 'bonus', 'frozen', 'long'] },
  { id: 'goals',      rules: ['goalXp', 'goalMilestones', 'pace'] },
  { id: 'levels',     rules: ['badge', 'chapters'] },
  { id: 'multiplier', rules: ['harmony'] },
  { id: 'challenge',  rules: ['made', 'stars', 'warmUp', 'challengeXp'] },
  { id: 'trophies',   rules: ['rarity'] },
]
HELP_TOPICS = {              // témata „i“ (plán 7.10) → pravidla okna + oddíl stránky
  makeUp:     { rules: ['makeUp'],          section: 'habits' },
  multiplier: { rules: ['harmony'],         section: 'multiplier' },
  journalDay: { rules: ['three', 'bonus'],  section: 'journal' },
  frozen:     { rules: ['frozen'],          section: 'journal' },
  pace:       { rules: ['pace'],            section: 'goals' },
  stars:      { rules: ['stars', 'warmUp'], section: 'challenge' },
}
```

Texty: `help.page.{title,intro,footer,and,sections.<oddíl>}` a
`help.rules.<id>.{title,text}`. `help.page.and` je spojka seznamu („7, 21 a 365")
v jazyce uživatele.

### Testování

`src/locales/__tests__/helpTooltipKeys.test.ts` hlídá:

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

> ⏳ **Níže je katalog starých bublinek `HelpTooltip` (`help.habits.*`, `help.journal.*`…) — HISTORIE.**
> Od E22b (2026-12-08) je žádná živá obrazovka neukazuje: všech 6 témat plánu 7.10 jede přes
> `HelpLink`, zbylé bubliny sedí jen v kódu, který nic nevolá (`HabitItemWithCompletion`,
> `HabitListWithCompletion`, `HabitModal`/`HabitForm`, `QuickActionButtons`,
> `OptimizedXpProgressBar`) a ve zrušené trase `habit-stats` (O-11). **Nepřidávej nové
> `HelpTooltip`** — E26 smaže komponentu, tyhle soubory i jejich texty naráz.
> `help.challenges.templates.*` NEJSOU nápověda (názvy výzev) a zůstávají.

## Aktuální Implementace Tooltips

### 1. XP Progress System
- **Umístění**: Home screen, v XP progress baru
- **i18n klíč**: `home.xpSystem`
- **Pozice**: Vedle názvu levelu v title header row
- **Typ**: `variant="prominent"`

**Text:**
```
title: "How XP Works"
content: "Complete habits, achieve goals, write in your journal - everything gives you XP! 🎯 As you earn XP, you'll level up and unlock cooler badges and titles. The more you do, the higher you rise! 🚀"
```

### 2. Goals Overview System
- **Umístění**: Goals screen, vedle "Active Goals" heading
- **i18n klíč**: `goals.overview`
- **Pozice**: V GoalListWithDragAndDrop komponentě
- **Typ**: standard

**Text:**
```
title: "Create Any Goal"
content: "You can create absolutely any goal you want! 🎯 Just enter your custom units (books, miles, hours, pages, kilometers, etc.) and set your target amount. That's it - the app will track your progress!"
```

### 3. Journal Streak System
- **Umístění**: My Journal screen, vedle "Longest streak"
- **i18n klíč**: `journal.selfRiseStreak`
- **Pozice**: V JournalHomeSection komponentě
- **Typ**: standard

**Text:**
```
title: "Journal Streak"
content: "Write at least 3 entries to build your streak! 📝✨ Every day you journal, your streak grows. Miss a day? No worries - just start building again tomorrow! Keep going to unlock streak badges!"
```

### 4. Habit Scheduling System
- **Umístění**: Habits screen, v kalendáři pro habit scheduling
- **i18n klíč**: `habits.scheduling`
- **Pozice**: V habit kalendář komponentě
- **Typ**: standard

**Text:**
```
title: "Smart Scheduling"
content: "Plan your habits perfectly! 📅✨ Set which days to do each habit - daily, weekdays, weekends, or custom patterns. The app will track your progress and help you stay consistent!"
```

### 5. Habit Make-up Function
- **Umístění**: Habits screen, v kalendáři pro bonus/make-up funktionalitu
- **i18n klíč**: `habits.makeupFunction`
- **Pozice**: V habit completion kalendář komponentě
- **Typ**: standard

**Text:**
```
title: "Bonus & Make-up Days"
content: "Missed a day? No problem! 💪 Use make-up days to catch up, or go beyond your schedule with bonus completions. Both count toward your streaks and give you XP!"
```

## Pravidla pro Psaní Help Textů

### 1. Ton a Styl
- **Přátelský a motivující**: Používej pozitivní jazyk a motivační fráze
- **Emojis**: Přidávej relevantní emojis pro vizuální atraktivnost
- **Jednoduchý jazyk**: Vyhni se technickým termínům
- **Krátké a jasné**: Maximum 2-3 věty pro content

### 2. Struktura Textu
```typescript
{
  title: "Krátký výstižný název (2-4 slova)",
  content: "Vysvětlení co to dělá + jak to použít + motivace/benefit! 🎯"
}
```

### 3. Příklady Správného Stylu

**✅ Správně:**
```
title: "Smart Scheduling"
content: "Plan your habits perfectly! 📅✨ Set which days to do each habit - daily, weekdays, weekends, or custom patterns. The app will track your progress and help you stay consistent!"
```

**❌ Špatně (příliš technické):**
```
title: "Habit Scheduling Configuration"
content: "This feature allows users to configure scheduling parameters for habit completion tracking based on specified day patterns."
```

### 4. Použití Emojis
- **Habit systém**: 📅✨💪🎯
- **Journal systém**: 📝✨📖💭
- **Goals systém**: 🎯🚀⭐💫
- **XP/Gamifikace**: 🎯🚀⭐💎✨

## Technická Implementace

### 1. i18n Struktura
Všechny help texty jsou v `/src/locales/en/index.ts`:

```typescript
help: {
  home: {
    xpSystem: {
      title: "How XP Works",
      content: "Complete habits, achieve goals..."
    }
  },
  goals: {
    overview: {
      title: "Create Any Goal",
      content: "You can create absolutely any goal..."
    }
  },
  journal: {
    selfRiseStreak: {
      title: "Journal Streak",
      content: "Write at least 3 entries..."
    }
  },
  habits: {
    scheduling: {
      title: "Smart Scheduling",
      content: "Plan your habits perfectly..."
    },
    makeupFunction: {
      title: "Bonus & Make-up Days",
      content: "Missed a day? No problem..."
    }
  }
}
```

### 2. HelpTooltip Komponenta
```typescript
<HelpTooltip
  helpKey="section.feature"  // i18n klíč
  iconSize={16}             // velikost ikony
  maxWidth={300}            // maximální šířka tooltip
  variant="prominent"       // volitelně pro důležité tooltips
/>
```

### 3. Performance Optimalizace
- React.memo implementace
- Deferred analytics calls
- Optimalizované render měření
- Timeout pro analytics: 100ms

## Pravidla pro Přidávání Nových Tooltips

### 1. Kdy PŘIDAT tooltip:
- ✅ Funkcionalita není očividná z UI
- ✅ Nový uživatel by mohl být zmatený
- ✅ Komplexní systém (XP, streaks, scheduling)
- ✅ Custom funkcionalita specifická pro app

### 2. Kdy NEPŘIDÁVAT tooltip:
- ❌ Standardní UI elementy (tlačítka, seznamy)
- ❌ Well-known systémy (achievements, basic navigation)
- ❌ Jednoduchá akce (add, edit, delete)
- ❌ Self-explanatory features

### 3. Umístění Guidelines
- **Vedle relevantního elementu**: Ne ve zvláštní sekci
- **V kontextu použití**: Tam kde uživatel funkcionalitu potřebuje
- **Diskrétně**: Nenarušovat hlavní UI flow

## Údržba a Aktualizace

### 1. Při změnách funkcionalité:
1. Zkontroluj jestli stávající help text je stále přesný
2. Aktualizuj content pokud se změnilo chování
3. Přidej nový tooltip pokud se přidala komplexní funkcionalita

### 2. Při překladu do nových jazyků:
1. Zachovej přátelský a motivující ton
2. Adaptuj emojis pokud jsou kulturně nevhodné
3. Zachovaj stručnost (max 2-3 věty)

### 3. A/B Testing možnosti:
- Různé formulace content textu
- Pozice tooltips
- Variant styling (prominent vs standard)

## Metriky a Sledování

### 1. Analytics Events
- `help_tooltip_shown` - kdy se tooltip zobrazí
- `help_tooltip_dismissed` - kdy uživatel tooltip zavře
- Performance tracking pro render times

### 2. Success Metrics
- Snížení confusion rate u nových uživatelů
- Zvýšení feature adoption rate
- Pozitivní feedback na help systém

---

*Tato dokumentace je živý dokument a měl by být aktualizován při každé změně help tooltip systému.*