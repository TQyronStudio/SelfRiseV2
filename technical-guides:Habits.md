# 🎯 SelfRise V2 - Habits System Technical Guide

**🏃 CO TOHLE OBSAHUJE:**
- **Smart Bonus Conversion** - jak bonusové dny napravují propásnuté návyky
- **XP Integration** - přesné hodnoty XP odměn a gamifikace
- **Completion Rate Calculation** - unified algoritmus pro výpočet úspěšnosti
- **Performance Optimization** - cache systém a Android optimalizace
- **UI Components** - statistiky, kalendáře a grafy návyků

**🔧 KDY TOHLE POUŽÍVAT:**
- Implementuješ nové funkce v Habits systému
- Upravuješ logiku completion rate nebo streak výpočtů
- Řešíš problémy s performance u návyků
- Implementuješ nové UI komponenty pro habits
- Upravuješ Smart Bonus Conversion logiku

---

## Habits System Architecture

### 🚨 FUNDAMENTAL PRINCIPLE
**Habits system respektuje creation date a time context ve všech výpočtech. Nikdy nepočítá s dny před vytvořením návyku.**

### 🚨 SCHEDULED DAYS IMMUTABILITY PRINCIPLE
**"MINULOST SE NEMĚNÍ" - Změny v scheduled days se aplikují pouze od dne změny dále, nikdy zpětně.**

#### Historical Data Preservation Rules

**Fundamental Rule**: Jakákoliv změna v `habit.scheduledDays` ovlivňuje pouze budoucí dny od okamžiku změny. Veškerá historická data, výpočty a UI zobrazení zůstávají v původním stavu.

**Datová vrstva (od 2026-07-19, super audit N-4.1)**: `SQLiteHabitStorage`
při změně rozvrhu zapisuje do tabulky `habit_schedule_history` — při PRVNÍ
změně navíc zapíše i PŮVODNÍ rozvrh s platností od vytvoření návyku (druhá
změna v tentýž den denní záznam přepíše, datumy se nedublují; datum změny je
LOKÁLNÍ přes `formatDateToString`). `getAll()`/`getById()` timeline načítají
a připojují jako `habit.scheduleHistory` — bez toho by celý immutability
systém běžel ve fallbacku na aktuální rozvrh (přesně to byl nález N-4.1).
End-to-end kryto testy `sqliteHabitStorage.scheduleHistory.test.ts`.

**Remove Scheduled Day Principle:**
```typescript
// Example: Odebírám pondělí ze scheduled days ve středu
// ✅ CORRECT: Všechny pondělky v minulosti zůstávají scheduled days
// ✅ CORRECT: Červená pole za minulé pondělky zůstávají červená
// ✅ CORRECT: Zelené completions za minulé pondělky zůstávají zelené
// ✅ CORRECT: Smart Bonus Conversions zůstávají zmražené v původním stavu
// ✅ CORRECT: Completion rate procenta reflektují historical schedule
```

**Add Scheduled Day Principle:**
```typescript
// Example: Přidávám sobotu do scheduled days ve středu
// ✅ CORRECT: Sobota se stává scheduled day od této soboty dále
// ✅ CORRECT: Minulé soboty zůstávají non-scheduled (bonus days)
// ✅ CORRECT: Completion rate počítá sobotu jako scheduled jen pro budoucnost
```

#### Completion Rate Calculation Principle

**Time-Segmented Approach**: Completion rate respektuje kdy byly které dny scheduled, ne současný stav `habit.scheduledDays`.

```typescript
// ✅ CORRECT: Počítá completion rate s historical schedule awareness
function calculateCompletionRate(habit: Habit, completions: HabitCompletion[]): number {
  // Pro každý completion se používá schedule platný v ten den
  // Ne současný habit.scheduledDays
}

// ❌ WRONG: Používá současný habit.scheduledDays pro všechnu historii
function calculateCompletionRate(habit: Habit, completions: HabitCompletion[]): number {
  const scheduledDaysCount = habit.scheduledDays.length; // Zpětné přepočítávání!
}
```

#### Smart Bonus Conversion Immutability

**Conversion State Freezing**: Bonus conversions se počítají v okamžiku jejich vzniku a následně se nemění.

```typescript
// ✅ PRINCIPLE: Conversion remains immutable
// Bonus completion z úterý which covered missed pondělí:
// - Zůstává green (makeup completion) i když odeberu pondělí ze scheduled
// - Nevrací se na gold (bonus) status
// - Zachovává historical context kdy byla conversion vytvořena
```

#### Cache Invalidation Principle

**Reference-Based Invalidation** (od 2026-07-19, super audit N-4.7): Reducer
v HabitsContext nahrazuje pole `habits`/`completions` NOVOU instancí při každé
mutaci — porovnání referencí je proto přesný a O(1) detektor jakékoliv změny
(včetně editace obsahu). Navíc se cache invaliduje při změně kalendářního dne,
protože výsledek konverze závisí na "dnešku".

```typescript
// ✅ CORRECT: reference + day comparison (skutečná implementace v useHabitsData)
if (state.habits !== lastHabitsRef.current ||
    state.completions !== lastCompletionsRef.current ||
    todayStr !== lastDayRef.current) {
  conversionCacheRef.current.clear();
}

// ❌ WRONG: count-based hash — výměna completion (smazat + přidat jiný den)
// vrátí délku na původní hodnotu a cache se neinvaliduje
const cacheKey = `${habits.length}-${completions.length}`;
```

### ⏸️ PAUZA NÁVYKU — pozastavený den NIKDY není vynechaný den (říjen 2026)

Uživatel si návyk ručně pozastaví (dovolená, nemoc…) a až chce, zase ho
aktivuje. Žádné plánování od–do (rozhodnutí Petra 2026-10-08). **Za dny pauzy
nesmí být nikde penalizace.**

**Problém před opravou**: pauza byla jen příznak `is_active` bez dat. Po
aktivaci se proto každý naplánovaný den pauzy vrátil jako vynechaný: červená
pole v kalendáři, nižší úspěšnost, propad grafů na Home a bonusová splnění po
návratu se spotřebovala jako „make-up“ za dovolenou. Během pauzy navíc Home
filtroval podle `isActive`, takže návyk zmizel i s celou MINULOSTÍ.

**Datový model**: tabulka `habit_pause_periods` (`habit_id`, `start_date`,
`end_date` NULL = stále pozastaveno) → `habit.pausePeriods` (připojuje
`SQLiteHabitStorage.getAll/getById`). Období pokrývá **[start, end)**:

| Akce | Zápis (`SQLiteHabitStorage.recordPauseChange`) |
|---|---|
| Pozastavit | `start = dnes`; byl-li návyk **dnes už splněný** → `start = zítra` (dnešek zůstane naplánované splnění) |
| Aktivovat | `end = dnes` → den aktivace je normální naplánovaný den |
| Pozastavit + aktivovat týž den | období se smaže (nepokrylo žádný den) |
| Pozastavit už pozastavený | nic (žádné druhé otevřené období) |

**Jediný centrální bod**: `wasScheduledOnDate()` vrací pro den pauzy `false`
(`isHabitPausedOnDate`). Tím se pauza propíše všude, kde se počítá „měl se
návyk ten den dělat“: kalendář, úspěšnost, Smart Bonus Conversion, grafy na
Home, doporučení.

```typescript
// ✅ CORRECT: date-based pohled filtruje podle dne
habits.filter(h => isHabitActiveOnDate(h, date))

// ❌ WRONG: isActive říká jen, jestli je pozastavený TEĎ —
// smaže minulost pozastaveného návyku a po aktivaci vrátí pauzu jako „vynecháno“
habits.filter(h => h.isActive)
```

`habit.isActive` patří jen na pohledy „TEĎ“: dnešní seznam, počet aktivních
návyků, notifikace, žebříček nejlepší/nejslabší návyk.

**Žebříčky a průměry**: návyk, který měl v období samé dny pauzy, nemá co
hodnotit → **přeskočit, ne počítat 0 %** (trend po týdnech, roční výkon,
nejslabší návyk). Doporučení „uprav rozvrh“ se pro týden obsahující pauzu
nevyhodnocuje.

**Kalendář**: dny pauzy (do dneška včetně) jsou **šedé s ikonou ⏸**, v legendě
„Pozastaveno“, aby uživatel časem nepřemýšlel, proč tam nic není. Budoucí dny
otevřené pauzy zůstávají prázdné. Splnění má přednost před šedou.

**Pauzy z doby před opravou**: data o nich neexistují. Návyk pozastavený
v okamžiku aktualizace dostane při startu otevřené období od své poslední
úpravy (`backfillHabitPausePeriods` v `database/init.ts`, idempotentní).
Backfill je **best-effort v try/catch** — jeho chyba se jen zaloguje a start
pokračuje (selhání `createTables()` by nechalo DB neinicializovanou a appka by
nenaběhla); příště se zkusí znovu.
Starší, už ukončené pauzy zpětně opravit nejde. Pojistka v kódu:
`isHabitPausedOnDate` bere pozastavený návyk bez otevřeného období jako
pozastavený od `updatedAt` (stejné pravidlo jako backfill).

**Testy**: `sqliteHabitStorage.pausePeriods.test.ts` (reálné úložiště: zápis
pauzy/aktivace, hranice období, backfill) a `__tests__/hooks/useHabitsData.pause.test.tsx`
(úspěšnost bez penalizace, bonus po návratu se nespotřebuje na dovolenou,
data pro Home před/během/po pauze). Negativní kontrola: bez kontroly pauzy
ve `wasScheduledOnDate` padají 4 testy, s filtrem `isActive` v
`getHabitsByDate` padají 2.

### 🎨 Ikony návyků — JEDNA sdílená mapa

**`src/constants/habitIcons.ts` → `HABIT_ICON_MAP` je jediný zdroj pravdy.**
Každá obrazovka (výběr ikon, seznamy návyků, statistiky, Home) ji importuje.

```typescript
// ❌ WRONG — vlastní kopie mapy v komponentě
const ICON_MAP = { [HabitIcon.SLEEP]: 'bed-outline', … };
<Ionicons name={ICON_MAP[habit.icon] as any} />

// ❌ WRONG — surová hodnota rovnou do Ionicons
<Ionicons name={habit.icon as any} />   // 'sleep' není název Ionicons → prázdná ikona

// ✅ CORRECT
import { getHabitIonicon } from '@/src/constants/habitIcons';
<Ionicons name={getHabitIonicon(habit.icon)} />
```

**Proč**: tahle mapa byla zkopírovaná v **5 komponentách** a jedna kopie se rozešla —
Home kreslil u „spánku" **postel**, zatímco výběr nabízel **měsíček**. Uživatel si vybral
🌙 a dostal 🛏️. Žádný typ ani test to nechytil, protože každá kopie byla sama o sobě
platná. Se sdílenou mapou je taková neshoda **nevyjádřitelná**.

Pozor i na druhou past: `habit.icon` drží **naše** klíče (`'sleep'`, `'meditation'`…),
a jen 4 ze 15 náhodou existují i jako názvy Ionicons — zbytek se vykreslí prázdný.
Proto vždy přes `getHabitIonicon()` (má i bezpečný fallback pro neznámé uložené hodnoty).

**Přidání ikony** = jeden člen do `HabitIcon` + jedna položka do `HABIT_ICON_MAP`.
Výběr ikon se vykresluje přímo z mapy, takže se objeví sám. Hlídá
`src/constants/__tests__/habitIcons.test.ts` (pokrytí, platnost názvů, unikátnost).

### Chyba akce na stránce Návyků (E22c, 2026-12-08)

Smazání, pozastavení / obnovení, nové pořadí a odškrtnutí, které se neuloží, ukážou klidnou větu
`habits.errors.{deleteFailed,updateFailed,reorderFailed,checkFailed}` v pruhu `ProblemNote` nad lištou —
nikdy `error.message` (ten jde do logu). Odškrtnutí **nemá „Zkusit znovu“**: je to jedno ťuknutí a
opakovat napůl provedené přepnutí by ho vrátilo.

### 🚨 „Dnes“ na obrazovce sleduje hodiny — `useToday()` (audit vydání 7.1.0, 2026-12-17)

✅ CORRECT: `const today = useToday();` v komponentě (nebo `today()` čtené až v obsluze ťuknutí).
❌ WRONG: `const today = today();` v těle komponenty.

**Proč:** záložky zůstávají připojené a po návratu z pozadí je nic nepřekreslí. Hodnota spočítaná
při vykreslení tak ráno pořád říká „včera“ – ťuknutí na návyk pak **odškrtlo včerejšek a vzalo jeho XP**
a zápis v deníku dostal včerejší datum (stejně už ve 7.0.2). `useToday` se obnoví o půlnoci i při návratu
do appky. Hlídá `src/hooks/__tests__/noStaleToday.test.ts` (Návyky, Deník, Domů, statistiky, zápis cíle).

### Core Data Models
```typescript
// Core Habit Entity
interface Habit extends BaseEntity {
  name: string;
  color: HabitColor;
  icon: HabitIcon;                   // → ikona přes HABIT_ICON_MAP (viz výše)
  scheduledDays: DayOfWeek[];        // Kdy má být habit vykonáván (pondělí-neděle)
  isActive: boolean;                 // Pozastaven TEĎ? (pro historii pausePeriods)
  pausePeriods?: HabitPausePeriod[]; // [startDate, endDate) — viz „PAUZA NÁVYKU“
  description?: string;
  order: number;                     // Pořadí v UI pro custom sorting
}

// Habit Completion Record
interface HabitCompletion extends BaseEntity {
  habitId: string;
  date: DateString;                  // YYYY-MM-DD formát
  completed: boolean;
  isBonus: boolean;                  // true = completed on non-scheduled day
  completedAt?: Date;                // timestamp completion
  note?: string;

  // Smart Bonus Conversion fields
  isConverted?: boolean;             // true = bonus converted to makeup completion
  convertedFromDate?: DateString;    // original missed date this covers
  convertedToDate?: DateString;      // bonus date that was converted
  isCovered?: boolean;               // true = missed day covered by makeup
}

// Generated Statistics
interface HabitStats {
  habitId: string;
  currentStreak: number;             // consecutive days with completions
  longestStreak: number;             // best streak ever achieved
  totalCompletions: number;          // all completed days
  completionRate: number;            // percentage with bonus calculation (unlimited)
  lastCompletedDate?: DateString;
}
```

---

## XP Integration & Rewards

### Habit XP Values
```typescript
// Scheduled vs Bonus Completion XP
XPSourceType.HABIT_COMPLETION: 25 XP    // Scheduled day completion
XPSourceType.HABIT_BONUS: 15 XP         // Non-scheduled day completion

// XP is awarded immediately in HabitStorage operations:
await habitStorage.createCompletion(habitId, date, isBonus)
// → Automatically calls GamificationService.addXP() with appropriate amount

// XP is subtracted on deletion:
await habitStorage.deleteCompletion(id)
// → Automatically calls GamificationService.subtractXP() with original amount
```

### Habit Deletion & XP (rozhodnutí Petra, 2026-07-19 — super audit N-4.5)
```typescript
// Smazání celého NÁVYKU (habitStorage.delete):
// - návyk se soft-deletne (is_archived = 1),
// - všechny jeho completions se HARD-smažou (deleteCompletionsByHabitId),
// - XP se NEVRACÍ — veškeré XP vydělané historií návyku uživateli zůstává.
//
// Důvod: smazání návyku nesmí vzít měsíce poctivě vydělaného XP.
// Toto je ZÁMĚRNÉ chování, ne bug. (subtractXP se volá jen při smazání
// JEDNOTLIVÉHO completion, tj. při odškrtnutí.)
```

### Streak Milestone XP (FUTURE FEATURE)
```typescript
// Planned automatic streak milestone rewards
7 days: 75 XP    (XPSourceType.HABIT_STREAK_MILESTONE)
14 days: 100 XP
30 days: 150 XP
50 days: 200 XP
100 days: 300 XP

// TODO: Implement in habitStorage.checkAndAwardStreakMilestones()
```

---

## Smart Bonus Conversion System

### 🚨 CORE ALGORITHM
**Inteligentní systém který páruje bonusové dny s propásnutými scheduled dny v rámci týdne (1:1 ratio).**

### Conversion Logic Steps
```typescript
// 1. WEEKLY GROUPING: Group completions by Monday-Sunday weeks
const weeklyCompletions = groupCompletionsByWeek(completions);

// 2. WEEKLY ANALYSIS: For each week, identify:
const missedScheduledDays = []; // scheduled days without completion
const bonusCompletions = [];   // completed non-scheduled days
const scheduledCompletions = []; // completed scheduled days

// 3. CHRONOLOGICAL PAIRING: Pair missed + bonus chronologically
// ⚠️ Jen MINULÉ dny (date < today) se počítají jako zmeškané pro párování —
// dnešek ještě běží a bonus se nesmí "spotřebovat" na den, který uživatel
// může ještě splnit (rozhodnutí Petra 2026-07-19, super audit N-4.2).
const sortedMissed = missedScheduledDays.sort(); // oldest first
const sortedBonuses = bonusCompletions.sort((a, b) => a.date.localeCompare(b.date));

// 4. CONVERSION APPLICATION: Transform 1:1 pairs
const pairCount = Math.min(sortedMissed.length, sortedBonuses.length);
for (let i = 0; i < pairCount; i++) {
  // Convert bonus completion to makeup completion
  bonusCompletion.isBonus = false;
  bonusCompletion.isConverted = true;
  bonusCompletion.convertedFromDate = missedDate;

  // Mark missed day as covered
  missedCompletion.isCovered = true;
}
```

### Conversion Examples
```typescript
// Example 1: Perfect conversion
Schedule: Mon, Wed, Fri
Completions: Tue (bonus), Wed (scheduled), Thu (bonus)
Missed: Mon, Fri

Conversion Result:
- Tue bonus → covers Mon (makeup completion)
- Thu bonus → covers Fri (makeup completion)
- Wed scheduled → remains unchanged
Final: 3/3 scheduled days completed via conversion

// Example 2: Partial conversion
Schedule: Mon, Tue, Wed, Thu, Fri (daily habit)
Completions: Sat (bonus), Sun (bonus)
Missed: Mon, Tue, Wed, Thu, Fri

Conversion Result:
- Sat bonus → covers Mon (makeup completion)
- Sun bonus → covers Tue (makeup completion)
- Wed, Thu, Fri → remain as missed (no bonus to cover)
Final: 2/5 scheduled days completed via conversion
```

### UI Display Rules

**Nový vzhled – seznam Návyků (migrace E5, 2026-11-23):** stav dne nese **TVAR**, barva je jen identita
návyku (uživatel si může vybrat i žlutou a červenou – R-11):

| Stav | Tvar | Z dat appky |
|---|---|---|
| splněno | ● plná tečka v barvě návyku | záznam `completed`, `!isBonus` |
| den navíc, který zachránil vynechaný den | ● plná tečka + závorka **pod** tečkami k zachráněnému dni | `isConverted` + `convertedFromDate` |
| zachráněný (vynechaný) den | ○ kroužek v barvě návyku + závorka | `isCovered` (pár se dohledá přes `convertedFromDate`) |
| bonus | ★ hvězda (dnešní se jednou zavlní zlatě) | `completed` + `isBonus`, nic nezachránil |
| vynechaný den | × červený křížek (`missed`) | minulý plánovaný den bez záznamu |
| pauza | ━ šedá čárka | `isHabitPausedOnDate()` |
| plánováno / dnes ještě otevřené | tenký neutrální kroužek | `wasScheduledOnDate()` |

- Pravidla jsou čistá funkce `src/screens/habits/habitListLogic.ts` (s testem): **nic nepočítá po svém**,
  jen čte výsledek `getHabitCompletionsWithConversion()` a historii rozvrhu a pauz.
- Překrývající se páry mají každý vlastní dráhu závorek (P22); pod tečkami písmeno dne (P23).
- **Týden a dnešek = jedna karta** (premium 11.12 N1, 2026-12-29, `WeekStrip.tsx`, rozměry `weekStripLogic.ts`, testy).
  Šest malých kroužků = podíl splněného plánu za den (zachráněný den se počítá jako splněný, bonus mimo plán). Dnešek je
  mezi nimi **otevřený**: velký kruh s jedním dílkem za každý plánovaný návyk v jeho barvě, uvnitř počet a „z 5“.
  ```ts
  // ✅ CORRECT – dílky v pořadí, v jakém byly odškrtnuté: co jednou svítí, zůstane na místě i ve své barvě
  ringOrder(sections.planned, completions, today)
  // ❌ WRONG – splněné první v pořadí seznamu: odškrtnutí horního návyku přebarví všechny dílky za ním
  [...planned.filter(isDone), ...planned.filter(h => !isDone(h))]
  ```
  **Proč:** dřív to byly dvě karty pod sebou a slovo „Dnes“ třikrát; nad ohybem se vešel jeden návyk, teď tři.
  - **S posledním návykem se kruh zavře v čistém vzduchu, teprve pak vyjde slunce** (`useDayClose.ts`, test). Mezery se
    zavřou do `RING_CLOSED_MS` (480 ms); že slunce potřebuje 100 ms na první obrázek, ví `celebrateDay` samo.
    ```ts
    // ✅ CORRECT – úsvit leží přes horní část obrazovky, přesně tam, kde je kruh: řekni, kdy je celý
    void celebrateDay('habits', Date.now() + RING_CLOSED_MS);
    // ❌ WRONG – obojí naráz: kruh se zavíral za sluncem a nikdo to neviděl
    void celebrateDay('habits');
    // ❌ WRONG – vlastní časovač: okno téhož ťuknutí o slunci neví a otevře se před ním
    setTimeout(() => void celebrateDay('habits'), RING_CLOSED_MS);
    ```
    Kruh odrolovaný mimo stránku nebo omezený pohyb → slunce hned. Odškrtnutí vzaté zpět ho odvolá (`dayTakenBack`).
  - Při mnoha návycích se dílky zužují a konce řežou rovně (`pieceGap`). Prázdný dílek je tmavší než jiné dráhy
    (12 % barvy textu): dá se spočítat. Návyk odškrtnutý zpátky uprostřed posune ty za ním o místo – jejich barva přejde,
    neskočí (`useTint`). Den bez plánu: tichý prázdný kruh s lístkem, ne „0 z 0“; minulý den bez plánu nemá podíl vůbec.
  - Pod kroužky jeden řádek: kolik zbývá → „One left: Morning run“ (poslední z několika, `onlyLeft`, jeden řádek; „Only Read 10 pages left“ se četlo jako počet stran) → všechno
    hotové / volný den, vpravo „+N XP“. Slova `habits.list.*` (test `habitsListCopy.test.ts`).
  - Všechny kroužky jsou v **jednom** plátně, drží se spodního okraje: písmena nad nimi rostou s písmem telefonu.
  - Čtečka čte každý den celou větou (`weekDayWords`): „pondělí 23. listopadu, 75 %“, „Dnes, 2 z 5 splněno“, den bez plánu
    „den volna“.
  - „z 5“ pod číslem má vlastní podklad v barvě karty se zaoblenými spodními rohy: s větším písmem a dvěma číslicemi
    („von 12“) sahá až ke kruhu, bez podkladu se písmena mísila s dílkem a hranatý roh ho ukousl.
- **„+N XP“ jen za návyky** – `GamificationService.getTodayHabitXP()`
  (denní záznam, zdroje `habit_*`; obnovuje se při `xpGained` a s novým dnem). Číslo drží `XpTodayChip` sám: ve stavu seznamu
  překreslilo po každém odškrtnutí celou stránku podruhé (2026-12-24).
- Sekce: dnešní plánované návyky (**bez nadpisu**, „dnes“ říká karta hned nad nimi), **Bonus** (aktivní, dnes neplánované;
  karta bez štítku „Bonus“ – říká to nadpis sekce), **Pozastavené** („Pozastaveno N dní –
  nikdy se nepočítá jako vynechané“; pauza od dneška = „dnes“; i pozastavený má „⋯“).
- **Série návyku se na kartě nekreslí:** `calculateCurrentStreak` počítá kalendářní dny za sebou, takže
  návyk Po·St·Pá by měl nejvýš 1 a ráno 0 (laboratoř ukazovala jiná čísla; rozhodnuto 2026-11-23).
- „⋯“ (R-4c) nahrazuje čtyři tlačítka řádku: kalendář a statistiky, upravit, pozastavit / obnovit,
  smazat (s potvrzením `ConfirmSheet`). Karta je `React.memo` – odškrtnutí překreslí jen svou kartu.
- Pulz úvodu: obrazovka 3 úvodu, jen pojmenovaný návyk (jinak všechny neodškrtnuté) – stejně jako dřív.
- **Režim řazení (E6 bod 3, 2026-11-24)** – `src/components/habits/list/HabitsReorderView.tsx`: nový vzhled řádků
  (číslo pořadí, které se po puštění přeroluje, ikona, jméno, rozvrh / „Paused“, úchyt). **Pravidla řazení jsou
  dál `ReorderableList`** (oddíl „Řazení“ níže) – beze změny. „Hotovo“ je tlačítko horní řady. Starý
  `HabitListWithCompletion` smazal E26.

**Tvorba a úprava návyku (migrace E6 bod 2, 2026-11-24)** – `src/components/habits/composer/HabitComposer.tsx`:
- **Jeden sheet pro tvorbu i úpravu** (nahradil `HabitModal`; ten i `HabitForm` smazal E26).
  Živý náhled karty, velké pole jména, „Start from an idea“ (`HABIT_PRESETS`, jen u tvorby), barvy, ikony
  jen z `HABIT_ICON_MAP`, dny jako kulaté přepínače + rychlá volba (každý den / pracovní dny / víkend).
- **Pravidla formuláře jsou jedna kopie:** `src/components/habits/habitFormRules.ts` (`habitFormErrors`,
  test) – čte je sheet i krok návyku v úvodu (`onboarding/HabitStep.tsx`). Chyba zatřese polem a řekne proč, žádný dialog.
- Nový návyk začíná **každý den** (jeden ťuk vytvoří, den se snadno ubere).
- Sheet zůstane otevřený, dokud úložiště neodpoví: selhání = řádek `habits.form.errors.submitFailed` a
  zadání zůstane; úspěch = sheet odjede. `HabitsScreen.handleSubmitHabit` proto při chybě **hází** (nezavírá).
- Popis se posílá vždy (i prázdný) – smazaný popis při úpravě musí přepsat starý.

**Detail návyku (migrace E6 bod 1, 2026-11-24)** – `src/components/habits/detail/HabitDetail.tsx`:
- Popis návyku stojí pod názvem (do 2026-12-25 se mimo úpravy neukázal nikde).
- Ťuk na kartu (i „⋯ → Kalendář a statistiky“) **nevede na trasu `habit-stats`**: karta změří svou polohu
  (`measureInWindow`) a detail z ní vyroste (`DetailFrame`); `HabitsScreen` ji přepočte na svůj rámeček.
  Trasa a její soubory (`IndividualHabitStatsScreen`, starý `HabitCalendarView` se „zlatou fajfkou“ a jeho
  nápověda `help.habits.makeupFunction`) smazal E26 (2026-12-10).
- Kalendář měsíce: stavy z `dayStatuses()` (stejné párování jako seznam). Splněno ✓ a nahrazení ↺ v barvě
  návyku, bonus ★ se zlatým lemem, **vynechaný = červený × na neutrální dlaždici bez kroužku**, zachráněný =
  kroužek v barvě návyku, pauza ⏸ – každý stav má symbol, nikdy jen barvu. Čárkovaný oblouček spojí den
  nahrazení se zachráněným dnem; překrývající se páry jdou na druhou stranu řádku.
- Ťuk na den řekne slovy, co se stalo (`habits.dayStatus.*`); čtečka čte totéž u každého dne.
- **Název měsíce** píše všude `monthHeading(month, locale)` (`src/utils/date.ts`, test): velké jen první písmeno, „Enero de
  2027“. ❌ `textTransform: 'capitalize'` zvětší každé slovo („Enero De 2027“); test ho v appce zakazuje. Popisky tří čísel
  nad kalendářem mají `wordFit` („Cumplimien|to“ se na malém telefonu lámalo uprostřed slova).
- **Série v detailu se počítá v NAPLÁNOVANÝCH dnech** (`planStreaks`, rozhodnuto 2026-11-24): splněný nebo
  zachráněný plánovaný den +1, vynechaný ji ukončí; dny mimo plán, pauza a dnešek, dokud běží, ji
  nepřeruší. Úspěšnost = `keptRate` za 30 dní (zachráněný = splněný; bez plánu „–“, nikdy vymyšlených 100 %).
  Stejné číslo (nejlepší série) počítají od 2026-12-13 i trofeje za sérii (`AchievementIntegration.getMaxHabitStreak`,
  viz `Achievements.md` – kritické pravidlo 6). `useHabitsData().getHabitStats().currentStreak` (kalendářní
  dny) má stejnou chybu, jakou měly trofeje (nedojde za 2), a žádná obrazovka ho nečte – nepoužívat.
- Pravidlo nahrazování je tiché „i“ u legendy (`HelpLink`, `src/components/ui/help.tsx`, texty
  `help.rules.makeUp` – jeden zdroj se stránkou „Jak SelfRise funguje“ v E22).

**Staré obrazovky (kalendář a grafy do jejich etapy):** zelená = splněno nebo den navíc (`isConverted`),
zlatá = skutečný bonus, červená = vynechaný den, modrá tečka = zachráněný den (`isCovered`).

---

## Completion Rate Calculation

### 🚨 UNIFIED ALGORITHM
**Single unified approach used across ALL components for consistent results.**

### Simple Intuitive Formula
```typescript
function calculateHabitCompletionRate(habit: Habit, completionData: HabitCompletionData) {
  // SIMPLE INTUITIVE SYSTEM: All completions / scheduled days
  // This includes: scheduled completions + make-up completions + bonus completions
  //
  // IMMUTABILITY PRINCIPLE "MINULOST SE NEMĚNÍ":
  // Input data (scheduledDays, completedScheduled, bonusCompletions) MUST be calculated
  // with historical timeline awareness using wasScheduledOnDate() and Smart Bonus Conversion.
  // This function only does the final math - historical accuracy is preserved in data layer.

  const totalCompletions = completedScheduled + bonusCompletions;
  const totalCompletionRate = scheduledDays > 0 ? (totalCompletions / scheduledDays) * 100 : 0;

  // Calculate individual components for display purposes
  const scheduledRate = scheduledDays > 0 ? (completedScheduled / scheduledDays) * 100 : 0;
  const bonusRate = scheduledDays > 0 ? (bonusCompletions / scheduledDays) * 100 : 0;

  return {
    scheduledRate: Math.round(scheduledRate * 10) / 10,
    bonusRate: Math.round(bonusRate * 10) / 10,
    totalCompletionRate: Math.round(totalCompletionRate * 10) / 10,
    isMaxedOut: totalCompletionRate > 120
  };
}
```

### Simple Calculation Examples
```typescript
// Example 1: Perfect performance with bonus
Scheduled days: 20
Completed scheduled (including make-up): 20
Bonus completions: 3
Result: (20 + 3) / 20 × 100 = 115%

// Example 2: Good performance with some missed days
Scheduled days: 23
Completed scheduled (including make-up): 17
Bonus completions: 4
Result: (17 + 4) / 23 × 100 = 91.3%

// Example 3: Perfect scheduled, no bonus
Scheduled days: 15
Completed scheduled: 15
Bonus completions: 0
Result: (15 + 0) / 15 × 100 = 100%

// Key principle: 100% = perfect adherence, over 100% = exceptional effort
```

---

## Streak Tracking System

### Current Streak Calculation
```typescript
// Counts consecutive days backwards from today
function calculateCurrentStreak(completions: HabitCompletion[]): number {
  const sortedCompletions = completions
    .filter(c => c.completed)
    .sort((a, b) => b.date.localeCompare(a.date)); // newest first

  let streak = 0;
  let currentDate = today();

  // Count backwards day by day
  while (true) {
    const hasCompletion = sortedCompletions.some(c => c.date === currentDate);

    if (hasCompletion) {
      streak++;
      currentDate = previousDay(currentDate);
    } else {
      break; // Streak broken
    }
  }

  return streak;
}
```

### Longest Streak Calculation
```typescript
// Finds the longest consecutive sequence in history
function calculateLongestStreak(completions: HabitCompletion[]): number {
  const sortedDates = completions
    .filter(c => c.completed)
    .map(c => c.date)
    .sort()
    .filter((date, index, array) => array.indexOf(date) === index); // remove duplicates

  let longestStreak = 0;
  let currentStreak = 1;

  for (let i = 1; i < sortedDates.length; i++) {
    const prevDate = new Date(sortedDates[i - 1]);
    const currentDate = new Date(sortedDates[i]);
    const diffDays = Math.floor((currentDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      currentStreak++; // consecutive day
    } else {
      longestStreak = Math.max(longestStreak, currentStreak);
      currentStreak = 1; // reset streak
    }
  }

  return Math.max(longestStreak, currentStreak);
}
```

---

## Performance Optimization

### 🚨 ANDROID CACHE SYSTEM
**Essential optimization for smooth Android performance with large datasets.**

### Cache Implementation
```typescript
// Stable cache that doesn't invalidate on every render (useHabitsData.ts)
const conversionCacheRef = useRef(new Map<string, HabitCompletion[]>());
const lastHabitsRef = useRef<Habit[] | null>(null);
const lastCompletionsRef = useRef<HabitCompletion[] | null>(null);
const lastDayRef = useRef('');

function getHabitCompletionsWithConversion(habitId: string): HabitCompletion[] {
  // Invalidation by reference + calendar day (viz Cache Invalidation Principle)
  const todayStr = formatDateToString(new Date());
  if (state.habits !== lastHabitsRef.current ||
      state.completions !== lastCompletionsRef.current ||
      todayStr !== lastDayRef.current) {
    conversionCacheRef.current.clear();
    lastHabitsRef.current = state.habits;
    lastCompletionsRef.current = state.completions;
    lastDayRef.current = todayStr;
  }

  // Return cached result if available
  if (conversionCacheRef.current.has(habitId)) {
    return conversionCacheRef.current.get(habitId)!;
  }

  // Compute and cache conversion (pure rule: src/utils/smartBonusConversion.ts — the trophy check uses it too;
  // rewritten for speed 2026-12-13, identical output guarded by utils/__tests__/smartBonusConversion.test.ts)
  const convertedCompletions = applySmartBonusConversion(habit, rawCompletions);
  conversionCacheRef.current.set(habitId, convertedCompletions);

  return convertedCompletions;
}
```

### Performance Requirements
```typescript
// Performance benchmarks for smooth operation:
Cache hit rate: >95% for Android scroll performance
Conversion calculation: <50ms per habit
UI render time: <16.67ms (60fps guarantee)
Memory usage: <10MB for 1000+ completions
```

---

## Habit Age-Aware Messaging

### 🚨 CONTEXTUAL USER FEEDBACK
**Different messaging strategy based on habit maturity to provide appropriate encouragement.**

### Age Categories & Messaging
```typescript
// Age calculation respects creation date
function getHabitAgeInfo(habit: Habit): HabitAgeInfo {
  const createdAt = habit.createdAt instanceof Date ? habit.createdAt : new Date(habit.createdAt);
  const daysSinceCreation = Math.floor((Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24));

  return {
    daysSinceCreation,
    isNewHabit: daysSinceCreation < 7,        // 0-6 days
    isEarlyHabit: daysSinceCreation >= 7 && daysSinceCreation < 14,  // 7-13 days
    isEstablishedHabit: daysSinceCreation >= 14,  // 14+ days
    canShowTrends: daysSinceCreation >= 7,
    canShowPerformance: daysSinceCreation >= 1
  };
}
```

### Messaging Strategy
```typescript
// NEW HABITS (0-6 days): Always encouraging
"🌱 Building Momentum - Great start with [habit]! Keep going to establish the pattern."

// EARLY HABITS (7-13 days): Positive reinforcement
"🚀 Excellent Early Progress - 95% completion! You're building a strong foundation."
"📈 Good Early Pattern - 75% completion. You're on the right track!"

// ESTABLISHED HABITS (14+ days): Full analysis
"⭐ Exceptional Performance - [real]% completion rate! Your dedication is extraordinary."
"🏆 Outstanding Performance - 125% completion with bonus effort. Excellent consistency!"
"✅ Strong Consistency - 85% completion rate. Well done maintaining [habit]!"
"💪 Focus Opportunity - 45% completion. Try breaking it into smaller steps."
```

---

## UI Components Architecture

Kalendář a statistiky jednoho návyku jsou v detailu návyku (`HabitDetail`, oddíl „Detail návyku“ výše).
Starý `HabitCalendarView` a `HabitStatsAccordionItem` smazal E26.

### Hotový den v Návycích (2026-12-23)
Zaškrtnutí naplánovaného návyku **v této záložce**, které dokončí den, spustí východ slunce
(`celebrateDay('habits')` v `HabitsListView`, pravidlo `finishedHere` jako na Home). Bonusové návyky ani den
dokončený na Home ho nespustí. Podrobně `technical-guides:Home.md`, pravidlo 3.

### Statistiky návyků na Home (`HabitStatsCard`, od E11d 2026-11-25)
Jedna karta se třemi obdobími (7 dní / 30 dní / Rok) nahradila `HabitStatsDashboard` a jeho tři grafy
(`WeeklyHabitChart`, `Monthly30DayChart`, `YearlyHabitOverview` – smazané). Podrobně v `technical-guides:Home.md`.
- **Počítání dne se nezměnilo:** `countDay` v `src/screens/home/homeChartsLogic.ts` je pravidlo starého
  týdenního grafu přenesené beze změny (Smart Bonus Conversion: náhrada = splněno, bonus navíc, krytý den
  zůstává v plánu). **Jeden třídič pro 7 dní, 30 dní i rok** – starý rok třídil náhrady jinak.
- **Míra** = všechna splnění vč. bonusů / naplánované; z dneška jen splněná část (`daySoFar`) (jednotný vzorec; smí být nad 100 %).
- **Srovnání s obdobím předtím** jen když předchozí období celé leží v datech uživatele (`comparable`) –
  jinak by nový uživatel četl „o 8 bodů lépe“ ze srovnání měsíce s jedním dnem.
- **Rok** = tento měsíc a jedenáct před ním (`yearWindow`), sloupec na měsíc; počítá se až po přepnutí, nabízí se od 31 dní dat.

### Domovské přehledy návyků — čistá pravidla (opraveno 2026-11-24, karta Přehledy od E11e)
Karty `HabitTrendAnalysis` a `HabitPerformanceIndicators` nahradila v E11e jedna karta **Přehledy**
(`src/components/home/InsightsCard.tsx`, podrobně `technical-guides:Home.md`). Pravidla:
- **Celkový trend** (`habitTrendLogic.ts`, data z `weeklyRates` v `src/screens/home/homeInsightsLogic.ts`):
  týdny seřazené **od nejstaršího** (tento týden je poslední); porovnává průměr dvou posledních týdnů
  s dvěma předchozími, práh ±10 bodů. Dřív bral jako „nedávné" dva NEJSTARŠÍ týdny → zlepšení hlásil
  jako zhoršení. Týden bez čeho hodnotit (`null`) se do průměru **nepočítá**. Přehledy ukážou trend
  **jen při růstu** (rozhodnutí E11/5).
- **Rok** (`yearlyOverviewLogic.ts`, `YearMonths.tsx`): **dvanáct kalendářních měsíců**, podrobně `technical-guides:Home.md`.
- Starý **týdenní průměr** karty Performance (`habitPerformanceLogic.ts`) zanikl s kartou (E11e).

---

## Řazení (reorder mode) — platí pro Návyky i Cíle

**Kód**: `src/components/common/ReorderableList.tsx` (`ReorderableList` + `ReorderHandle`),
nastavení a výpočet pořadí `src/components/common/reorderConfig.ts`. Používají ho
`HabitsReorderView`, `GoalsReorderView` a úprava Domů (`HomeCustomizeSheet`) — **jedno chování všude**.
Knihovna: `react-native-sortables` (čistý JS nad Reanimated 4 + gesture-handler, bez nového buildu).

**Proč vznikl (2026-09-24)**: se starou `react-native-draggable-flatlist` nešlo v režimu řazení
scrollovat (iOS i Android, „občas to popojede"). Knihovna obalovala CELÝ seznam pan gestem,
které se zapnulo po 10 bodech svislého pohybu, a my ji vnořovali do ScrollView → dvě gesta
soupeřila o každý tah. Vnoření nepodporovala, neudržovala se a neznala Reanimated 4. Navíc
chyběl autoscroll (stránka se při tažení zamykala).

### 🚨 KRITICKÁ PRAVIDLA

**1. Položku zvedá JEN úchyt.**
```tsx
// ✅ CORRECT
<Sortable.Grid customHandle ... />   // + <ReorderHandle> v kartě
// ❌ WRONG — gesto na celém seznamu / celé kartě
<DraggableFlatList activationDistance={10} ... />   // uvnitř ScrollView
```
**Proč**: všude mimo úchyt patří prst scrollu stránky. Gesto přes celý seznam s ním soupeří
a scroll pak vyhraje jen občas — přesně nahlášená chyba.

**2. Úchyt zvedá okamžitě (`dragActivationDelay: 0`).**
```tsx
// ✅ CORRECT                              // ❌ WRONG — výchozí 200 ms knihovny
dragActivationDelay={0}                    dragActivationDelay={200}
```
**Proč**: úchyt je výslovné místo pro chycení (jako nativní řazení na iOS). Se zpožděním se
chycení zruší, jakmile se prst pohne o 5 bodů dřív, než zpoždění uplyne — úchyt „nechce chytit".

**3. Seznam leží v `Animated.ScrollView` a dostává její `scrollableRef`.**
```tsx
// ✅ CORRECT
const scrollViewRef = useAnimatedRef<Animated.ScrollView>();
<Animated.ScrollView ref={scrollViewRef}> <ReorderableList scrollableRef={scrollViewRef} … />
// ❌ WRONG — obyčejná ScrollView + ruční setNativeProps({ scrollEnabled: false }) při tažení
```
**Proč**: bez reference se stránka u okraje sama neposune — položku by nešlo přenést za
okraj obrazovky jedním tahem. Scroll se při tažení ručně NEzamyká (tak to dělá i oficiální
příklad knihovny); zamykání bylo součástí starého řešení.

**4. Úchyt má dotykovou plochu aspoň 44 × 44 pt.** Viditelná část může být menší; velikost
řádku se drží zápornými okraji (návyk: lišta 60 × 28 přes oba sloupce akcí, karta v režimu
řazení naroste o ~12 pt; cíl: `margin: -4`, výška řádku beze změny).

**5. Režim řazení končí při odchodu z obrazovky** (`useFocusEffect` v `HabitsScreen`
a `GoalsScreen`). **Proč**: knihovna hlásí u gesture-handler 2 na iOS zaseknutí přetahované
položky po odpojení a znovupřipojení obrazovky (opraveno až v gesture-handler 3 = nativní
build). Vypnutý režim tenhle stav vůbec nepřipustí.

**6. Ukládá se jen skutečná změna.** `toOrderUpdates()` vrací `null`, když položka dopadla
na původní místo — ťuknutí na úchyt nezapisuje do databáze.

### Vzhled a haptika
- Chycená karta se zvětší na 1,03 (plná šířka by se při výchozích 1,1 ořízla), ostatní
  zeslábnou na 0,85. **Stín jen ve světlém režimu** (`activeItemShadowOpacity` 0 v tmavém).
- Vibrace: zvednutí, každé prohození, puštění — **jen když má uživatel vibrace zapnuté**
  (`isHapticsEnabled()`); knihovna je spouští přes `expo-haptics`.
- Vstupní/výstupní animace položek vypnuté (`itemEntering/itemExiting = null`) — v režimu
  řazení se položky nepřidávají ani neodebírají, animace by jen rozblikaly karty při zapnutí.

### ⚠️ NEBEZPEČNÉ ZÓNY
- Vrátit `customHandle` na `false` nebo přidat zpoždění → vrací se konflikt se scrollem /
  „nechytá to". Hlídá `reorderConfig.test.ts`.
- `ReorderHandle` mimo `ReorderableList` spadne (`Sortable.Handle` potřebuje kontext mřížky) —
  proto ho karty vykreslují jen s `showReorderHandle`.
- Stará cesta je **smazaná** (2026-09-24, rozhodnutí Petra): knihovna
  `react-native-draggable-flatlist`, obrazovka `reorder-habits`, nepoužívané `HabitList`
  + `HabitItem` a props `onDrag`/`isDragging` na kartách. Nevracet — viz pravidla 1–3.

### Testování
- `src/components/common/__tests__/reorderConfig.test.ts` — nastavení gesta a výpočet pořadí
  (negativní kontrola: se starými hodnotami padají 3 z 5).
- Gesta a scroll **automatické testy neověří** (Jest nahrazuje React Native stubem) →
  device test na iOS i Androidu: scroll přes karty v režimu řazení, chycení za úchyt,
  přenos položky z vrchu na spodek jedním tahem (autoscroll), odchod z obrazovky a návrat.

---

## Storage Layer Integration

### HabitStorage Methods
```typescript
// Core CRUD operations
async getAll(): Promise<Habit[]>
async getById(id: string): Promise<Habit | null>
async create(input: CreateHabitInput): Promise<Habit>
async update(id: string, updates: Partial<Habit>): Promise<Habit>
async delete(id: string): Promise<void>

// Completion operations
async getAllCompletions(): Promise<HabitCompletion[]>
async getCompletionsByHabitId(habitId: string): Promise<HabitCompletion[]>
async createCompletion(habitId: string, date: DateString, isBonus: boolean): Promise<HabitCompletion>
async toggleCompletion(habitId: string, date: DateString, isBonus: boolean): Promise<HabitCompletion | null>
async deleteCompletion(id: string): Promise<void>

// Statistics and analytics
async getHabitStatistics(habitId: string): Promise<HabitStatsResult>
async getHabitCompletionStats(days: number): Promise<CompletionStatsResult>
```

### XP Integration Points
```typescript
// Automatic XP operations in storage layer:

// CREATE completion → Add XP
await habitStorage.createCompletion(habitId, date, isBonus)
// Internally calls: GamificationService.addXP(25 or 15, {...})

// DELETE completion → Subtract XP
await habitStorage.deleteCompletion(id)
// Internally calls: GamificationService.subtractXP(25 or 15, {...})

// TOGGLE completion → Add or subtract XP based on new state
await habitStorage.toggleCompletion(habitId, date, isBonus)
// Internally handles both add and subtract cases
```

---

## Context & Hook Integration

### HabitsContext
```typescript
// Global state management for habits
interface HabitsContextType {
  state: {
    habits: Habit[];
    completions: HabitCompletion[];
    isLoading: boolean; // true už od prvního vykreslení: prázdný seznam před prvním čtením neznamená „žádné návyky“
    error: string | null;
  };
  actions: {
    loadHabits: () => Promise<void>;
    createHabit: (input: CreateHabitInput) => Promise<Habit>;
    updateHabit: (id: string, updates: UpdateHabitInput) => Promise<Habit>;
    deleteHabit: (id: string) => Promise<void>;
    toggleCompletion: (habitId: string, date: DateString, isBonus?: boolean) => Promise<HabitCompletion | null>;
    updateHabitOrder: (habitOrders: Array<{ id: string; order: number }>) => Promise<void>;
  };
}
```

### useHabitsData Hook
```typescript
// Enhanced hook with computed data and Smart Conversion
function useHabitsData() {
  return {
    habits: Habit[];                              // Sorted by order
    activeHabits: Habit[];                        // Only active habits
    completions: HabitCompletion[];               // Raw completions
    getHabitsByDate: (date: DateString) => HabitWithCompletion[];
    getHabitStats: (habitId: string) => HabitStats | null;
    getHabitCompletionsWithConversion: (habitId: string) => HabitCompletion[];  // Smart Conversion applied
    actions: HabitsContextActions;
  };
}
```

---

## Testing & Quality Assurance

### Required Test Coverage
```typescript
// Core functionality tests
✅ Smart Bonus Conversion accuracy
✅ Completion rate calculation precision
✅ Streak calculation correctness
✅ XP integration (add/subtract operations)
✅ Performance benchmarks (cache hit rates)

// Edge case testing
✅ Habit creation date respect
✅ Empty state handling
✅ Large dataset performance (1000+ completions)
✅ Cache invalidation scenarios
✅ Cross-week conversion logic
```

### Performance Benchmarks
```typescript
// Required performance standards:
Conversion calculation: <50ms per habit
Cache hit rate: >95% during normal use
UI responsiveness: 60fps during scroll/navigation
Memory usage: <10MB for 1000+ completion records
XP operation time: <16.67ms for 60fps guarantee
```

---

## Future Enhancement Roadmap

### Planned Features
```typescript
// 1. Automatic Streak Milestone XP
Status: DEFINED, NOT IMPLEMENTED
Location: habitStorage.checkAndAwardStreakMilestones()
Values: 7d=75XP, 14d=100XP, 30d=150XP, 50d=200XP, 100d=300XP

// 2. Habit Templates & Categories
Status: PLANNED
Features: Pre-defined habit templates, categorization system

// 3. Advanced Analytics
Status: PLANNED
Features: Weekly/monthly trends, completion prediction, recommendation engine

// 4. Social Features
Status: PLANNED
Features: Habit sharing, friend challenges, leaderboards
```

### Technical Debt
```typescript
// 1. Habit Reset Utils — SMAZÁNO 2026-07-19 (super audit N-4.9)
// Byla to no-op třída (zapisovala datum, které nikdo nečetl); completions
// jsou per-datum a žádný denní "reset" nepotřebují.

// 2. Cache Optimization
Current: Map-based cache in useHabitsData (reference-based invalidation)
Future: Implement LRU cache with size limits for memory efficiency

// 3. Background Sync
Future: Implement background data sync for offline capability
```

---

**GOLDEN RULE**: *"Respect creation dates, provide contextual feedback, optimize for Android performance, maintain XP integration consistency"*