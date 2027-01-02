# Monthly Challenges - Kompletní technická dokumentace

*Sofistikovaný systém měsíčních personalizovaných výzev s inteligentní 5-hvězdičkovou obtížností*

## ⚠️ **KRITICKÉ PRINCIPY PRO DEBUGGING & DEVELOPMENT**

### 🚨 **Interface Compatibility**
- **VŽDY ověř interface shodu** mezi GamificationService ↔ MonthlyProgressIntegration  
- **BatchedXPEvent format** se může změnit - testuj s real daty, ne mock objekty
- **Console.log skutečná event data** při debugging interface issues

### 🔄 **XP Direction Handling** 
- **Pozor na záporné XP** (-10 XP při undo návyků) - `calculateProgressIncrement` musí respektovat znaménko
- **NIKDY jen `if (amount > 0)`** - use `if (amount !== 0)` pro processing pozitivních i negativních hodnot
- **Math.max(0, value)** - progress nikdy nesmí jít pod 0

### 📡 **Real-time Updates**
- **UI komponenty MUSÍ** poslouchat `DeviceEventEmitter.addListener('monthly_progress_updated')`
- **Event cleanup** v useEffect return function - prevent memory leaks
- **Challenge ID filtering** - update pouze relevantní challenge

### 🌐 **i18n Coverage**  
- **Každý nový XPSourceType** → přidat do `src/locales/en/index.ts`
- **Testuj missing key warnings** v console.log - často přehlédnuto
- **Texty výzvy se PŘEKLÁDAJÍ PŘI GENEROVÁNÍ a UKLÁDAJÍ** (title, description,
  requirements). Do generování se proto musí předat SKUTEČNÉ `t` — nikdy mock
  `(key) => key`. Do 10. 10. 2026 ho předával `MonthlyChallengeLifecycleManager.getTranslationFunction()`
  (cesta při startu a na přelomu měsíce) → výzvy měly v DB surové klíče a modal
  milníku/neúspěchu ukazoval `help.challenges.templates.….title`. Regresní test:
  `monthlyChallengeLifecycle.translation.test.ts`.
- **Každé místo, které zobrazuje název/popis/požadavek výzvy, jde přes
  `src/services/challengeDisplayText.ts`** (`getChallengeTitle`,
  `getChallengeDescription`, `getRequirementDescription`) — karta, detail,
  sekce na Home, dokončení, milník, neúspěch. Texty se skládají ze šablony
  podle `templateId` v **AKTUÁLNÍM jazyce**, takže přepnutí jazyka uprostřed
  měsíce přeloží i běžící výzvu (uložený text je v jazyce generování).
  Požadavky se párují přes `trackingKey`, popis `journal_consistency_writer`
  se skládá s počtem podle hvězd, záložní výzva má `templateId =
  'fallback:<id>'` a čte se jako běžná výzva té šablony (od E32 bez předpony
  a dovětku – mluvily k vývojářům). Text Hloubky doplní `{{length}}` z požadavku. Bez šablony (marketing
  demo, staré řádky) → uložený text přes `translateIfKey` (léčí surové klíče).
  Události milníku a neúspěchu proto nesou i `challengeTemplateId`.

### 🔍 **Debug Logging Strategy**
- **Comprehensive logging** v MonthlyProgressTracker klíčové pro diagnostiku
- **Log real values**: amount, direction, challenge IDs, progress changes
- **Structured debug tags**: `🔍 [DEBUG]`, `❌ [DEBUG]`, `✅ [DEBUG]` pro easy filtering

### 💀 **Dead Modal Syndrome**
- **Detail výzvy (od E17 `ChallengeDetail`, dřív modal) MUSÍ** mít vlastní DeviceEventEmitter listeners pro real-time updates
- **Static data loading** = mrtvé UI - data se načtou při otevření a nikdy neaktualizují
- **Daily snapshots** se musí vytvářet a ukládat pro calendar/weekly views
- **Weekly progress calculation** musí být based on real daily data, ne odhady

### 🗑️ **UI Content Restrictions**
- **NIKDY nezobrazovat baseline values** nebo scaling multipliers uživateli  
- **VYMAZAT "beginner-friendly" labels** a podobné condescending texty
- **DUBLOVANÉ progress indikátory** - od E17 karta na Home ukazuje jen pruh + „46 z 62“ + den měsíce; milníky, tempo a kalendář jsou jen v detailu
- **Developer info nesmí leak** do user-facing UI (scaling, baselines, atd.)

### 🔢 **Čísla, která obrazovka slibuje = čísla, která appka platí (E17, 2026-12-06)**

```typescript
// ✅ CORRECT – jedna konstanta, služba i obrazovka ji čtou
import { CHALLENGE_MILESTONES, KEEP_LEVEL_SHARE } from '@/src/constants/gamification';
// ❌ WRONG – kopie čísla v komponentě nebo v textu („75 % = +150 XP“ napsané rukou)
```

- `src/constants/gamification.ts`: `KEEP_LEVEL_SHARE` (0,7 – hvězda zůstává; `StarRatingService`
  `partialThreshold`/`failureThreshold`), `CHALLENGE_MILESTONES` (25/50/75 % → 50/100/150 XP;
  `MonthlyProgressTracker.calculateMilestoneXPBonus`), `WARMUPS_FOR_STEP_DOWN` (3 zahřívací po sobě →
  snížení), `WARM_UP_ACTIVE_DAYS` (< 20 aktivních dní → zahřívací; `UserActivityTracker`).
- Odměna za splnění = `monthReward(base, months)` v `monthlyStreak.ts` – tracker ji vyplácí, detail ji
  ukazuje předem.
- Pravidla obrazovek (podíl, tempo, druh požadavku, den kalendáře, stav karty) jsou v
  `src/services/monthlyChallengeRules.ts` bez závislosti na úložišti; seznam odvozených klíčů
  `DERIVED_TRACKING_KEYS` je tamtéž a tracker ho reexportuje jako `COMPLEX_TRACKING_KEYS_LIST`.
- Hlídají to `src/services/__tests__/monthlyChallengeRules.test.ts` a `monthlyStreak.test.ts`
  („the challenge detail promises what the services do“).

**Proč:** detail výzvy jmenuje částky a hranice předem („50 % · +100 XP“, „ještě 7 a hvězda ti zůstane“).
Kdyby obrazovka měla vlastní kopii, stačí změnit službu a appka začne lhát.

### 🧾 **Hodnoty ze skutečných dat a audit výzev (E32, 2026-12-20)**

Audit všech 14 výzev našel chyby, které uživatel uviděl jako „appka mi vzala den" nebo
„cíl je nesplnitelný". Pravidla, která z toho plynou:

#### 1. Hodnota z uložených dat, ne z denních pojistek v paměti

```typescript
// ✅ CORRECT – hodnota se spočítá z toho, co je uložené
//    (MonthlyProgressTracker.deriveStoredValues → challengeMetrics.ts)
value = currentRun(new Set(completedDates), from, today);
// ❌ WRONG – „+1 při první události dne, −1 při undo" v paměti
if (direction < 0) { this.currentStreakDays -= 1; this.streakCompletedToday = false; }
```

`STORAGE_DERIVED_KEYS`: `scheduled_habit_completions`, `bonus_habit_completions` (`is_bonus`),
`habit_streak_days`, `daily_journal_streak`, `unique_weekly_habits`,
`daily_goal_progress`, `quality_journal_entries`, `deep_journal_entries`,
`total_journal_entries_with_bonus`, `goal_completions`, `triple_feature_days`, `perfect_days`. Na konci
`recalculateComplexTrackingKeys` je `deriveStoredValues` přečte SQL dotazem z
`habit_completions` / `journal_entries` / `goal_progress` / cílů v okně
`challengeFrom(startDate, createdAt)` … `min(dnes, konec měsíce)`. Při chybě zůstanou
inkrementální hodnoty (update se nikdy nerozbije). Jen SQLite cesta.

**Proč:** každé undo muselo hádat. Odškrtnutí JEDNOHO ze dvou návyků vzalo Serii celý den,
překliknutý návyk ztratil slot Pestrosti, undo + redo první den série rozbilo další den,
smazání zápisu jiného cíle vzalo den Šampionovi pokroku, úprava textu zápisu se do
Hloubky nikdy nepromítla. Z uložených dat se undo spletit nemůže.

- **Okno výzvy** = `challengeFrom`: pozdější z prvního dne měsíce a dne vzniku výzvy.
  Aktivita před vznikem výzvy se nepočítá; tempo v detailu měří VLASTNÍ dny výzvy
  (výzva z 10. není první den o třetinu pozadu). Kalendář dál ukazuje celý měsíc.
- **Změny bez XP** pošlou trackeru přepočet přes `refreshChallengeSoon(source)`
  (`src/services/challengeRefresh.ts`): `updateMonthlyProgress(source, 0)` po 800 ms,
  sloučené za zdroj (po dávce XP událostí 500 ms). Volá se z: zápis vytvořen / upraven /
  smazán (`SQLiteGratitudeStorage` – zápis nad placené dává 0 XP), záznam cíle přidán /
  upraven / smazán, cíl smazán, dokončení bez bonusu a jeho zrušení (`SQLiteGoalStorage`),
  návyk smazán (`SQLiteHabitStorage.delete` – zdroje `HABIT_COMPLETION` i `HABIT_BONUS`),
  návyk splněn (`SQLiteHabitStorage.createCompletion` – splnění nad denní strop XP událost nepošle).
  Přepočet s 0 XP nepřidá dnešek mezi aktivní dny.
- **Plánované a bonusové splnění** (2. revize): dřív jediné návykové klíče počítané z XP
  událostí. Splnění, jehož XP spolkl denní strop nebo 100ms limit, žádnou událost neposlalo a
  nikdy se nezapočítalo, ale jeho undo vždy jedno vzalo. Teď počet řádků `habit_completions`.
- **Přelom dne:** Home při změně dne volá `MonthlyProgressTracker.recountStoredFacts(challenge)`
  – série přerušená přes noc se přepočítá bez čekání na další akci.
- **Trojitý / dokonalý den** (E32 revize): příznaky dne se do SQLite nikdy neukládaly a po
  načtení se skládaly ze sloupců, které výzvy Triple/Perfect nevyplňují → hodnota i kalendář
  byly vždy 0. Hodnota se teď počítá z uložených dat (návyk + zápis + krok cíle stejný den;
  návyk + 3 zápisy) a snímek ukládá příznaky do sloupců `is_triple_day` / `is_perfect_day`
  (NULL = starý řádek → staré pravidlo).
- **Dny Triple/Perfect** se počítají z XP dne **netto** (`dayFeatures`): zaškrtnout a
  odškrtnout návyk není „den s návykem".

#### 2. Milníky jsou západka, dokončení se zaokrouhluje DOLŮ

```typescript
// ✅ CORRECT
const percent = completionPercent(requirements);      // Math.floor(+1e-9)
reached: latched(i) || percent >= 25                  // uložené milestoneStatuses
// ❌ WRONG
Math.round(share * 100) >= 100                        // 99,5 % = „hotovo" o zápis dřív
reached: percent >= 25                                // pokles a návrat = milník zaplacen znovu
```

`saveProgressState` ukládá `milestoneStatuses` ke každému požadavku, `getChallengeProgress`
je čte zpět. Karta, detail i tracker berou procento z `completionPercent`
(`monthlyChallengeRules.ts`).

#### 3. Cíle podle dnů, které opravdu zbývají (`fitRequirementsToDaysLeft`)

Výzva vzniká při prvním spuštění ve dnech 1–10 (pozdní zahřívací i později), ale cíle
byly na celý měsíc – Serie z 10. mohla chtít 31 dní v řadě. Po `generateChallengeParameters`
i u zahřívací výzvy:
- `count` a `days` → × zbývající dny / dny měsíce (zaokrouhleno nahoru); `dailyTarget` a
  `weeklyTarget` se přepočítají a kalendář detailu dělí cíl VLASTNÍMI dny výzvy,
- `inARow` a `days` → nejvýš ~90 % zbývajících dní, `level` (průměr, skóre) beze změny,
- strukturální stropy (každý přes `fairCeiling`, viz 3a): kvalitní a dlouhé zápisy ≤ 3 × dny; **Consistency Master ≤
  naplánované sloty** aktivních návyků ve zbývajících dnech; **Bonus Hunter ≤ volné sloty**
  (návyk × den, kdy není naplánovaný). Cíl, na který vlastní návyky nestačí, není výzva.
- Výzva na pozdější měsíc (preview) má celý měsíc.
- Sloty počítá `MonthlyChallengeService.habitSlotsLeft(month, today)` → `{ habits, scheduled, free }`.
  **Bonus Hunter bez jediného volného slotu** (každý návyk naplánovaný na každý den) je
  nesplnitelný – do losu se vůbec nedostane: `generateMonthlyChallenge` předá jeho klíč
  `selectTemplateForCategory` v `impossibleKeys`. Nikdy ne výměnou AŽ PO losu: ta neznala
  úroveň uživatele (mohla dát šablonu nad ní) a nemusela žádnou náhradu najít.

#### 3a. Cíl na 100 % možného jen na 5★ – `fairCeiling` (Petr 2026-12-23)

```typescript
// ✅ CORRECT – monthlyChallengeRules.ts, MAX_TARGET_SHARE = 0.9
target = Math.min(target, fairCeiling(daysInMonth, starLevel)); // 1–4★: 31 dní → 28, 30 → 27, 28 → 25
fairCeiling(3 * 31, 4)                               // 93 zápisů → 84
fairCeiling(31, 5)                                   // 5★ → 31, smí chtít každý den
// ❌ WRONG
target = Math.min(target, daysInMonth);              // 4★ a 31 z 31: jeden vynechaný den = konec
```

Každý strop (dny měsíce, 3 zápisy × dny, naplánované a volné sloty, pestrost, XP) jde přes
`fairCeiling`: ~90 % možného a **vždy aspoň o jedno míň**, než je možné. **Výjimka: 5★**
(`FULL_TARGET_STAR_LEVEL`) smí chtít všechno, úplně každý den. Nový strop přidávej jen přes něj. Rovnováha má vlastní 0.95 i na 5★.

**Proč:** cíl na 100 % vycházel právě nejvěrnějším uživatelům a první vynechaný den jim sebral
výzvu i odměnu. **Meze pravidla:** u řady dní (`inARow`) dá strop rezervu jen na začátku
měsíce – po vynechání uprostřed se řada 28 dní už nestihne, to je povaha řady.
Běžící výzvy mají cíl zmrazený, pravidlo platí pro nově vytvořené.

#### 3b. Nulová výchozí hodnota → minimum šablony (2. revize, 2026-12-20)

```typescript
// ✅ CORRECT – calculateTargetFromBaseline
if (baselineValue <= 0) { baselineValue = 0; calculationMethod = 'minimum'; } // → tabulka minim klíče
// ❌ WRONG – obecný záložní počet podle typu (návyky 25, deník 45, cíle 15, konzistence 20)
if (baselineValue <= 0) baselineValue = fallbackValue;
```

**Proč:** kdo za poslední měsíc nedokončil žádný cíl, dostal 18–21 dokončených cílů; kdo
neměl bonusový návyk, 30+ bonusů; kdo neměl sérii, 29 dní v řadě. Nic se nezměřilo → jen
minimum pro danou hvězdu (`getMinimumTargetForTemplate`).

**Výchozí hodnoty měří stejně jako výzva** (`UserActivityTracker.gatherDailyActivitySummaries`):
- trojitý den = návyk + **jakýkoli** zápis + krok cíle (dřív 3+ zápisy → kdo píše 1–2 denně,
  měl vždy 0),
- den s krokem cíle (Šampion pokroku, Triple) = řádek `goal_progress` (`add` > 0 nebo `set`),
  ne XP transakce (zrušený záznam nebo odečet ji tam nechal); bez úložiště staré čtení z XP,
- nejdelší série návyků (Streak Builder) počítá i bonusové splnění (`hasAnyHabit`),
- Consistency Writer staví na **nejdelší řadě** dní s 3+ zápisy (`longestJournalStreak`), ne na
  počtu roztroušených dní – cíl je řada (dřív 21–25 dní v řadě u nejlepší řady 9).

#### 4. R1 – nový uživatel po 10. dni dostane krátkou zahřívací výzvu (Petr 2026-12-20)

`runMonthTransition`: den > `gracePeriodDays` (10) **a** `MonthlyChallengeService.hasAnyStoredChallenge()`
je false **a zbývá aspoň `LATE_START_MIN_DAYS_LEFT` (7) dní** (výzva z 30. by se splnila
prvním ťuknutím) → `generateChallengeFromPreview(null, { lateStart: true })` →
`generateChallengeForCurrentMonth(..., { lateStart: true })` = vždy zahřívací (`isFirstMonth`).
Cíle podle zbývajících dní, hvězdy nezvedá. Vracející se uživatel, který dny 1–10 vynechal,
dál čeká na další měsíc (`AWAITING_MONTH_START`).

**Zahřívací XP šampion** (2. revize): cíl = minimum klíče pro 1⭐ (500 XP), ne obecný
konzistenční počet × 0,7 – to bylo „získej 14 XP", tedy jedno ťuknutí.

**Proč:** kdo si appku nainstaloval 15., viděl až tři týdny „Tvoje výzva je na cestě" –
nejhorší možný první dojem.

#### 5. R2 – Hloubkový průzkumník: obvyklý počet zápisů, každý delší než vlastní průměr

Viz šablona níže. Délková laťka (`minEntryLength`) se zmrazí při vzniku výzvy a cestuje
v JSON `generation_context` (vlastní sloupec nemá); `rowToChallengeWithRequirements` ji
vrátí na požadavek `deep_journal_entries`. Text požadavku ji vkládá přes `{{length}}`
v `getRequirementDescription`.

#### 6. R3 – Rovnováha počítá až od 7 aktivních dní

`BALANCE_MIN_ACTIVE_DAYS = 7` (aktivní den = snapshot s `xpEarnedToday > 0` v okně výzvy,
`activeDaysSince`). Do té doby je skóre 0 a obrazovka ukazuje „měřím" (karta: „Měřím
rovnováhu…", detail: kolik aktivních dní zbývá – `useBalanceMeasuring`). Skóre se zobrazuje
jako **body ze 100, bez %** (vedle procenta prstence by dvě procenta mátla). Dokud hook
neví (`undefined`), karta i detail mlčí – žádné problesknutí „0 z 70".

**Proč:** z jednoho dne skóre nic neříká – jeden návyk první den byl „dokonale nevyvážený",
jedna věc od každého „dokonale vyvážená".

#### 7. XP šampion a výchozí hodnoty počítají jen vydělané XP

`earnedXP` / `CHALLENGE_EXCLUDED_XP_SOURCES`: netto, **bez** `MONTHLY_CHALLENGE` a
`ACHIEVEMENT_UNLOCK`. Platí pro tracker (`calculateTotalXPForDate`) i baseline
(`UserActivityTracker`, `earnedXP` dne). Baseline `goalsCompleted` se počítá z uložených cílů
(dokončené v okně, týden staré – `isGoalOldEnoughForTrophies`), ne z transakcí (reverze se
dřív počítala jako dokončení). Baseline `balanceScore` používá STEJNOU škálu jako tracker.

**Proč:** odměna 12 000 XP za minulou výzvu zvedla příští cíl mimo dosah.

#### 8. Obrazovka

- Čísla s oddělovačem tisíců jazyka: `formatRequirementValue(key, value, locale)`
  („9.800 von 15.000").
- Věta o tempu mluví o hvězdách jen tehdy, když o ně jde: ne u zahřívací, ne u 1⭐ a ne,
  když oblast minulou výzvu nezmeškala (`StarRatingService.getConsecutiveFailures` – první
  nesplnění úroveň drží). Jinak „Každý přidaný den se počítá".
- Dlouhé německé názvy: `wordFit` na titulku karty i detailu (Android jinak láme uprostřed
  slova „Beständigkeits-Meiste|r").
- Karta na Home se znovu načte při změně dne (`useToday`) – 1. v měsíci přejde na novou
  výzvu bez restartu.
- Záložní výzva (`fallback:<id>`) se čte jako každá jiná – žádné „🔧 Fallback" ani
  „generation issues".
- `init.ts`: tabulka `challenge_lifecycle_state` se přestavuje jen, když její CHECK ještě
  nezná některý z novějších stavů (dřív záloha + drop + obnova při každém startu).
- Skóre rovnováhy se zobrazuje zaokrouhlené **dolů** (`Math.floor(v·100 + 1e-6)`), jako
  dokončení – 0,696 při cíli 0,70 nesmí ukázat „70 ze 70" bez splnění.
- Hvězdy čte čtečka obrazovky jako „3 z 5 hvězd" (`monthlyChallenge.starsLabel`), ne „3 lomeno 5".
- Texty požadavků říkají jednotku a pravidlo: „Dny v řadě s …", „první 3 zápisy dne",
  „cíl se počítá, když je týden starý".

#### 9. Životní cyklus: obnova po chybě a uzavření měsíce (2. revize, 2026-12-20)

```typescript
// ✅ CORRECT – performErrorRecovery
case 'month_transition': await this.runMonthTransition(metadata.newMonth, retryAttempt);
// ❌ WRONG – vrátí TENTÝŽ běžící přechod, který se právě obnovuje → čeká sám na sebe
case 'month_transition': await this.handleMonthTransition(metadata.newMonth);
```

- **Počet pokusů cestuje dál** (`runMonthTransition(month, retryAttempt)`,
  `generateChallengeFromPreview(preview, options, retryAttempt)`) a s ním i `options` –
  opakovaná R1 výzva zůstane zahřívací. Dřív každý pokus začínal od 0 → nekonečná smyčka
  po 5 s.
- `handleError` uloží chybu (`systemHealth`) **před** opakováním / `setState(ERROR)` – starší
  kopie uložená potom vracela předchozí stav.
- **Záložní výzva se uloží**: když generování spadne, `generateMonthlyChallenge` nejdřív vrátí
  existující výzvu měsíce (`alreadyExisted`), jinak záložní výzvu upraví na zbývající dny a
  **uloží** (`saveGeneratedChallenge`). Dřív se vrátila neuložená → po restartu nic.
- **Splněná, ale otevřená výzva** (`progress.isCompleted` při uzavření – zápis mezi výplatou a
  archivací selhal) se archivuje jako `completed` se 100 % a svými XP
  (`archiveFinishedLeftOpen`), nic se nevyplácí ani nehodnotí znovu. Dřív zůstala `active` navždy
  a přerušila řadu měsíců.
- **Další měsíc** = `monthAfter(date)` (kalendářní), ne `dnes + 31 dní` – z 31. ledna to byl březen.
- Konec měsíce = `${month}-${getDaysInMonth(month)}` (místní), ne `toISOString` (UTC).

Testy: **`monthlyChallenge.fullMonth.test.ts`** (celý měsíc všech 14 šablon přes skutečná úložiště, XP,
tracker a uzavření; každý den se hodnota srovná s nezávislým deníkem – měníš-li počítání kterékoli
výzvy, pusť ho první), `challengeMetrics.test.ts`, `challengeRefresh.test.ts`, `monthlyChallenge.e32.test.ts` (skutečná SQLite,
vč. 2. revize), `monthlyChallengeLifecycle.recovery.test.ts` (obnova, uzavření, 31.),
`monthlyChallengeLifecycle.closure.test.ts`,
`monthlyChallenge.lateStart.test.ts`, `monthlyChallengeRules.test.ts`,
`monthlyProgressTracker.trackingKeys.test.ts` (Rovnováha „měřím").

### 📱 **Karta na Home a detail na jedné stránce (E17, 2026-12-06)**

Starou kartu, souhrnnou kartu, mřížku hvězd a modal se třemi záložkami (Overview / Calendar / Tips)
nahradila **jedna karta** (`src/components/challenges/ChallengeCard.tsx`) a **jeden detail**
(`ChallengeDetail.tsx`), který z karty vyroste (DetailFrame – stejný vzor jako detail návyku).
`MonthlyChallengeDetailModal`, `MonthlyProgressCalendar` a `MonthlyChallengeCard` jsou smazané.
Texty karty i detailu jdou přes `challengeWords.ts` → `challengeDisplayText.ts` (i18n Coverage výše).

```typescript
// ✅ CORRECT – stav karty rozhoduje pravidlo; známá data vždy vyhrají
const state = challengeCardState({ hasChallenge: !!challenge && !!progress, loading, failed });
// ❌ WRONG – při každém obnovení vynulovat výzvu a ukázat kostru (karta bliká, Home skáče)
setChallenge(null); setLoading(true);
```

**Proč:** `MonthlyChallengeSection` načítá znovu po každé události; kdyby se karta při tom vyprázdnila,
Home by poskočil při každém splněném návyku.

**Karta říká, CO se počítá (2027-01-01):** pod názvem stojí požadavek (`words.onCard()`, „Days with progress on a
goal“), ne obecný popis – „0 of 11“ bez něj nedávalo smysl. Popis zůstává v detailu. Warm-up na kartě nemá hvězdy:
žádnou nedává a jedna z pěti vypadala jako špatné hodnocení. Výzva na delší zápisy říká na kartě „about 7 words or more“
(`monthlyChallenge.card.fullEntries`); přesných „33+ characters“ je jen v detailu. Změní-li se hranice znaků, přepiš i tuhle větu.

**Karta (Home):** měsíc v nadpisku, hvězdy, název (zahřívací s předponou), popis na 2 řádky, pruh
(`challengeShare`), „46 of 62“ / Done a „Day 6 of 31“ (`challengeDay`). Stavy bez výzvy drží tvar
karty (`ChallengeCardPlaceholder`):
- **loading** – tichá kostra až po `SKELETON_DELAY_MS` (250 ms; rychlé načtení nic neblikne, žádný shimmer),
- **preparing** – co se děje a že se karta naplní sama (bez tlačítka),
- **error** – co se nestalo, že pokrok je v bezpečí, JEDNO tlačítko „Try again“ (při opakování zůstane
  tvar a tlačítko ukáže „Loading…“); nikdy surový text chyby. Čtečce se oznámí nadpis.
- Výzva, na kterou karta VIDITELNĚ čekala (kostra, preparing, error – `onShown`), se prolne (`FadeIn`);
  při běžném startu je prostě tam.

**Detail (shora dolů):** nadpisek, název, popis → prstenec s podílem, hvězdy, jméno úrovně, čip „zbývá
N dní“ / Done → **věta o tempu** (`challengePace`: done / onTrack / behind / out / outSafe / outFar /
inARow / level) → požadavky s pruhy a **milníky** 25/50/75 % (`CHALLENGE_MILESTONES`; dosažený =
`milestonesReached` nebo zaokrouhlený podíl ≥ hranice) → **kalendář měsíce** (pondělí první,
`calendarDayLevel` = 1:1 port starého barvení, 4 odstíny, legenda Less/More, dnešek v kroužku) →
**odměna** (`monthReward(baseXPReward, monthsBefore + 1)`, řádek série nebo nápověda, věta pod tím:
zahřívací / povýšení hvězdy / nejvyšší úroveň / „úroveň stoupne na N hvězd“) → **úrovně oblastí**
(`StarRatingService`) s odkazem na nápovědu `stars`.

**Dokončená výzva zůstává do konce měsíce („Done“).** Dokončení ji hned archivuje jako `completed`, a
`getActiveChallenges()` (SQLite) vrací jen `active`. Proto čtení TOHOTO měsíce jdou mimo ten seznam:
`MonthlyChallengeService.getChallengeForMonthIncludingCompleted` → `SQLiteChallengeStorage.getChallengeForMonthIncludingCompleted`
(podle sloupce `month`, aktivní přednostně), `MonthlyProgressTracker.getChallengeProgress` sáhne po
`getChallengeById`, když výzva není aktivní, a `getChallengeSnapshots` čte `getDailySnapshots(id)` přímo.
Do 6. 12. 2026 karta po restartu tvrdila „výzva je na cestě“ a kalendář dokončené výzvy byl prázdný.
Hlídá `src/services/__tests__/monthlyChallenge.finished.test.ts`. Měsíc se bere MÍSTNÍ (`today()`), ne UTC.

**Souběžná načtení:** `MonthlyChallengeSection.loadMonthlyChallenge` čísluje požadavky (`loadSeq`) – zapisovat
smí jen nejnovější, takže pomalé starší „zatím nic“ nikdy nesmaže známou kartu.

**Čtečka obrazovky:** karta je jedno tlačítko s popiskem „měsíc. název. 46 z 62. den 6 z 31“ – ne jen název.
Detail ukáže řádek série a větu o úrovni až po načtení jejich čísel (žádná věta, která se za chvíli otočí).

**Živé údaje:** `useLiveChallenge` v detailu znovu načte pokrok, snímky dní
(`monthlyProgressTracker.getChallengeSnapshots(challenge)` – jen dny této výzvy v jejím rozsahu),
úrovně hvězd a počet měsíců série při `monthly_progress_updated` (jen se shodným `challengeId`),
`monthly_challenge_completed` a `star_level_changed`. Listenery se uklízejí v návratu `useEffect`.

**Nápověda `stars`** (`help.tsx`, `HELP_TOPIC_RULES.stars = ['stars', 'warmUp']`): čísla v textu
(`keepPercent`, `activeDays`, `inRow`) dosazuje `ruleParams` z konstant výše – nikdy je nepiš do překladu.

**Úklid E17d:** šablony už nenesou `bonusXPConditions` ani texty `help.challenges.templates.*.bonus1–3` –
slibovaly „bonusy“ (+20 %, víkendový bonus), které appka nikdy nevyplácela. Sloupec `bonus_xp_conditions`
v SQLite zůstává (zapisuje se `[]`). Smazané jsou i texty starého modalu (`monthlyChallenge.detailModal.*`
včetně tipů, `calendar.*`, staré stavové texty). Nový „slib“ na obrazovce = jen to, co platí konstanta.

**Testy:** `src/locales/__tests__/challengeCopy.test.ts` – všechny texty karty, detailu a nápovědy se
vykreslí ve 3 jazycích bez závorek, emoji a „baseline/beginner“, jednotné číslo u 1 dne/hvězdy,
němčina říká Routinen, nikde slib „příští měsíc N hvězd“.

### 🎬 **Momenty výzvy – co nesou události (E18a, 2026-12-06)**

```typescript
// ✅ CORRECT – okno říká, co udělala služba hvězd
const stars = doneWindowStars({ category, starLevel, warmUp }, event.starOutcome);
// ❌ WRONG – oldStarLevel/newStarLevel brát jako úroveň oblasti výzvy
```

**Proč:** při třetí zahřívací výzvě po sobě `StarRatingService` sníží NEJVYŠŠÍ oblast (`warmup_penalty`) –
jinou, než je výzva. `oldStarLevel`/`newStarLevel` v událostech pak patří té jiné oblasti a staré okno
ukazovalo její změnu jako změnu oblasti výzvy.

- `monthly_challenge_completed` nese navíc `challenge`, `starOutcome` (`ChallengeStarOutcome`: oblast, před,
  po, důvod) a `multiplierActivated` – 1,5× se zapnulo PRÁVĚ tímto splněním (`completionMultiplierSince`:
  aktivní, zdroj `weekly_challenge`, zapnuto po začátku aktualizace hvězd). Když běží jiný násobič nebo
  ochranná lhůta, nezapne se a okno o něm mlčí.
- `monthly_milestone_reached` nese `completionPercentage` po zápisu. Milníky jednoho zápisu skládá
  `foldMilestones` do jednoho oznámení; dosáhl-li zápis 100 %, oznámení není (mluví okno splnění).
- **Milník, který přešel týž zápis, co měsíc dokončil** (malý cíl skočí z 50 % rovnou na konec), má v okně vlastní řádek:
  `monthly_challenge_completed` nese `milestonesNow` a XP milníku má `metadata.finishesChallenge`, takže čeká na tlačítko
  okna s odměnou (`xpLedger.holdKindOf`) a počítá se do součtu i do záznamu měsíce. Dřív jeho XP letělo pod otevírajícím se
  oknem a nikdo neřekl, za co je. Slova `milestoneWords` (`challengeWords.ts`) jsou táž jako v oznámení.
- `monthly_challenge_failed` nese `challenge`, `progressValues`, `starOutcome` a **před odesláním se uloží**
  (`monthRecapStore.ts`, klíč `pending_month_recap`): uzavření měsíce běží při startu appky, kdy UI ještě
  nemusí poslouchat. Vrstva momentů ho ukáže z události nebo z úložiště, co přijde dřív; z úložiště
  zmizí až **zavřením okna** (`clearMonthRecap(challengeId)` – jen ta se stejným id). Starý
  `pending_star_demotion` se jen maže – ztracenou hvězdu říká okno měsíce.
- Pravidla oken: `doneWindowStars`, `recapWindowStars` v `monthlyChallengeRules.ts` (testy v
  `monthlyChallengeRules.test.ts`, obsah událostí v `monthlyStreak.test.ts` a `monthlyChallengeLifecycle.closure.test.ts`).

### 🎬 **Momenty výzvy – okna a vrstva (E18b, 2026-12-06)**

```typescript
// ✅ CORRECT – momenty poslouchá jedna vrstva v kořeni appky
<ChallengeMomentsLayer />   // app/_layout.tsx, uvnitř XP displeje a fronty momentů
// ❌ WRONG – posluchače momentů na Home (MonthlyChallengeSection)
```

**Proč:** Home je skrytý tab a je zmrazený (`freezeOnBlur`) – posluchač na něm moment buď nezachytí, nebo ho
pustí až po návratu. Moment není věc jedné obrazovky.

Tři momenty:
| Moment | Kdy | Jak |
|---|---|---|
| Milník 25/50/75 % | `monthly_milestone_reached` | tiché oznámení u odznaku; události do 250 ms se složí (`foldMilestones`) do jednoho se součtem XP; nadpis „<Měsíc> challenge“, text jen podíl („50 % and 75 % of the way“) – poznámka má jeden řádek, název výzvy by se usekl |
| Výzva splněna | `monthly_challenge_completed` | scéna `monthly_challenge_completion` → `ChallengeDoneWindow`: zrod kamene měsíce a gratulace (viz níže), hvězdy (`doneWindowStars`), odměna (viz „Čísla v okně splnění“), řádek 1,5× jen při `multiplierActivated`; XP je držené jako `'challenge'` a letí z tlačítka Continue |
| Konec měsíce bez splnění | `monthly_challenge_failed` / `pending_month_recap` | okno `monthly_challenge_failure` → `MonthRecapWindow` (viz „Month-End Challenge Closure“) |

**Čísla v okně splnění (2026-12-29):** „Celkem“ je to, co se **opravdu připsalo** a odletí z tlačítka
(`windowXp('challenge', …)`). Běží-li při splnění násobič, má v tabulce vlastní řádek („2× XP  +5 000 XP“,
`monthBoost` v `monthlyStreak.ts`), takže řádky dají dohromady součet.
```typescript
// ✅ CORRECT
const [credited] = useState(() => windowXp('challenge', reward.total + crossedXp));   // crossed = milníky téhož zápisu
// ❌ WRONG – odměna podle pravidel jako součet: s 2× okno hlásilo 5 000 XP a připsalo se 10 000
<AppText>{xp(monthReward(base, months).total)}</AppText>
```
**Proč:** pravidlo odměny o běžícím násobiči neví, `addXP` ho započítá. Totéž číslo má proto i záznam měsíce
(`progress.xpEarned` → `challenge_history.xp_earned` → polička měsíců v Trofejích) a oznámení milníku (`xpAwarded` v
`monthly_milestone_reached`): obojí bere výsledek `addXP` přes `creditedXp()` (`levelsJourney.ts`), pravidlo jen když ho
nikdo neřekne. Detail výzvy dál slibuje odměnu podle pravidla – co poběží na konci měsíce, dopředu nikdo neví.
Testy: `ChallengeDoneWindow.test.tsx`, `monthlyStreak.test.ts`.

- 1,5× výzvy (`weekly_challenge`) **nemá vlastní okno násobiče** – je v `ANNOUNCED_ELSEWHERE` v `XpDisplay.tsx`.
- Rekapitulaci hlídá množina už ukázaných `challengeId` – událost i úložiště ji neukážou dvakrát.
- `previousStreak` (řádek „série začíná znovu“) počítá uzavření z uložených měsíců
  (`getCompletedMonthsInRowBefore`) jako výplata při splnění – `progress.currentStreak` nesplněný měsíc nikdy nenastaví.
- `MonthlyChallengeSection` poslouchá splnění už jen kvůli obnovení karty.
- **Zkouška bez čekání na měsíc (D-6):** Nastavení → „Challenge moments (developer)“ (jen `__DEV__`,
  `src/utils/devChallengeMoments.ts`). Posílá stejné události jako služby, postavené z aktuální výzvy, a
  **nic nemění** (XP, hvězdy, data). Rekapitulace má zkušební id, takže jde pustit opakovaně.

**Nebezpečné zóny (momenty):**
- Okna nesmí importovat frontu (`ModalQueueContext` importuje okna) – proto je vrstva v samostatném
  souboru `ChallengeMomentsLayer.tsx`.
- Nový zdroj násobiče, který má svůj řádek v jiném okně, patří do `ANNOUNCED_ELSEWHERE`, jinak se oznámí dvakrát.
- Nevracej `oldStarLevel`/`newStarLevel` do oken – viz E18a.

**Testování:** pravidla v `monthlyChallengeRules.test.ts`, texty a jednotné/množné číslo v
`challengeCopy.test.ts`, fronta v `momentQueueStress.test.ts`, držené XP v `heldMoments.test.ts`.
Na zařízení: osm ladicích řádků (milník, dva milníky, splnění s 1,5×, totéž s 1★ a s 5★, třetí zahřívací, měsíc 75 %,
měsíc 40 %).

### 💎 **Kámen měsíce a jeho zrod (premium 11.16, 2027-01-02)**

Každá splněná výzva má vlastní kámen. Do prosince 2026 to byl pokaždé tentýž fialový krystal; po třech letech by jich
bylo 36 stejných a nebylo je kde vidět.

```typescript
// ✅ CORRECT – kámen dává MĚSÍC, bohatost HVĚZDY výzvy; zlato patří hotovému dni, led úrovni
const { name, hue, mirrored } = monthStone(challenge.startDate);     // crystalHue.ts
<MonthStill month={item.month} stars={item.challenge.starLevel} size={72} unlit={item.state !== 'done'} />
<MonthCrystal birth={birth} month={challenge.startDate} stars={challenge.starLevel} scale={scale} />
// ❌ WRONG – kámen vybraný náhodně, podle hvězd PO splnění, nebo jeho barvy napsané v komponentě
```

**Proč:** kámen musí jít poznat i za rok: únor je vždycky ametyst. Hvězdy říkají, jak těžký měsíc byl. Obojí jde
spočítat z měsíce a výzvy, takže se nikam neukládá a staré měsíce dostaly své kameny samy.

- **Kameny** leden–prosinec: granát, ametyst, akvamarín, diamant, smaragd, měsíční kámen, rubín, peridot, safír, opál,
  topaz, tyrkys. Barvy a jejich světlo `stoneColours.ts`, výbrus `crystal/stones/<kámen>.ts` (každý vlastní soubor,
  načte se až při prvním zobrazení), malé obrázky `assets/crystal/months/` přes `ui/stonePictures.ts`. **Všechno je
  generované** ze `scripts/crystal-float/months/` (README tam), ručně se needituje.
- **Hvězdy → tvar** (`monthStage`): 1–5★ = kapitoly 1, 2, 3, 6 a 5. Každá hvězda musí být na první pohled bohatší.
- **Rok → podoba:** lichý rok ukazuje kámen s prohozenými druhy střepů (`-other`), každé dva roky se obrázek překlopí.
  Tentýž obrázek se vrátí až po čtyřech letech.
- **Jméno kamene** je v `achievements.room.stones`; uvnitř věty `inSentence()` (malé písmeno kromě němčiny).

#### 🎇 **Zrod kamene (`ChallengeDoneWindow.tsx`)**

Splněná výzva = scéna přes celou obrazovku, jednou za měsíc (Petr 2027-01-02: „velkolepá animace … krásný zrod krystalu
a gratulace“). Dřív to byla karta, kde tabulka XP i tlačítko stály od první vteřiny a gratulace chyběla.

```typescript
// ✅ CORRECT – jeden krystal po celou dobu, jen se posune nahoru; scéna má barvy tmavého režimu i ve světlém
<DarkScene>…<MonthCrystal scale={big} …/>…</DarkScene>
// ❌ WRONG – velký krystal vyměnit za malý (střih), tabulka a tlačítko před vzplanutím, jméno kamene před vzplanutím
```

**Proč:** nejdřív kámen, pak gratulace, pak odměna. Co stojí na obrazovce dřív, to chvíli prozradí nebo rozmělní.

| Co | Kdy |
|---|---|
| setmí se, uprostřed jen malý žhnoucí zárodek, pod ním hvězdy výzvy | 0 s (`GROW_AFTER_MS`, `SEED`) |
| hvězdy do něj vlétají jedna po druhé, **každá vytlačí další kusy krystalu** a přidá světlo; vibrace sílí | `MONTH_PACE`, `STARS_GROW` (`MonthCrystal.tsx`) |
| nádech: světlo i barva okolo se stáhnou, kámen klesne | `CHARGE_S` před vzplanutím, `BREATH_LIGHT` |
| vzplanutí: kámen, prstenec přes obrazovku, druhý po zemi, jiskry, otočka, `challengeDone` (zvuk `birth`, poslední tón a nejtěžší náraz na vzplanutí) | `birth.born` |
| chvíle jen pro kámen, potom gratulace a „Tvůj <kámen> …“ | `CONGRATS_AFTER`, `NAME_AFTER` |
| kámen vyjede nahoru, pod něj jedno po druhém výzva, hvězdy, XP (součet se natočí) a tlačítko; nová hvězda až potom | `REWARD_AFTER`, `NEXT_MS`, `STAR_AFTER` |

- **Růst po hvězdách** (`growTo` u `FloatingCrystal`): krystal neroste sám podle hodin, ale kolik dostal. Kusy vylézají
  rychleji, než to číslo roste (při 0,6 jsou venku všechny), proto čtvrtá hvězda z pěti musí zůstat pod 0,5 – jinak by
  poslední hvězdy těžkého měsíce nic nepřidaly. Takový krystal se rozsvítí hned a světlo stáhne během nádechu (`light`
  v `crystalMotion.ts`); krystal na Home se rozsvěcí dál pomalu.
- **Před vzplanutím musí být tma.** Kdyby kámen zářil už od hvězd, nebylo by z čeho vzplanout.
- **Velikost na scéně podle hvězd** (`SCENE_SCALE`): 1★ je nejmenší tvar, proto se ukazuje největší.
- **Zahřívací výzva** má vlastní větu (`warmUpDone`); ta z detailu („nezvýší tvou úroveň“) by pod gratulací výhru brala zpět.

- **Nikdo nečeká:** ťuknutí kamkoli rozsvítí všechny hvězdy naráz (`birth.hurry`, platí i v první třetině vteřiny, kdy
  ještě nic nezačalo), další přinese odměnu. Android zpět zavře rovnou a nic už nezazní (`birth.leave`). Tlačítko jde
  stisknout, až když je vidět: Android mačká i to, co je průhledné.
- **Omezený pohyb:** hotová obrazovka hned, se zvukem; žádný prstenec ani jiskry.
- **Světlo za kamenem** (`StoneLight.tsx`) je jedno plátno a jeden obrázek; kde co je, počítá `stoneBurst.ts` čistě z času
  od vzplanutí. **Barvy a tvary se vyrábějí jednou**, ve snímku se jen posouvají – nové objekty v každém snímku by zůstaly
  v paměti (viz `crystalPainter.ts`).
- **Velikost** kamene nad odměnou se počítá z místa, které zbývá (`monthCrystalScale`, 0,62–1,35): na malém telefonu
  ustoupí kámen, ne slova. Co se nevejde ani tak (velké písmo), posouvá se nad tlačítkem a barva za kamenem jede s ním.
  Gratulace se na scéně zvětšují jen tak, aby se slovo vešlo na šířku obrazovky.

#### 🏛️ **Police a místnost „Your months“**

- **Police** v Síni trofejí (`MonthShelf.tsx`): posledních 6 měsíců, nejnovější vlevo. `done` svítí, `running` (štítek
  „Now“) a `unfinished` jsou bez světla a **bez výčitky** („You made it 74% of the way.“). „See all“ vede do místnosti.
- **Místnost** (`/months`, `MonthsPage.tsx`): karta na rok, nejnovější rok nahoře, v něm leden první (`monthYears`).
  Běžící řádek doplňují malé bledé kameny, které teprve přijdou. Měsíce před první výzvou tam nejsou: nikdo je nezmeškal.
- **Příchod kamene** (`monthArrival.ts`, `MonthArrival.tsx`): při první návštěvě po splněném měsíci je jeho místo ještě
  tmavé, stránka k němu dojede, rozsvítí se a jeho barva oběhne roční kartu. Jednou: poslední ukázaný měsíc si pamatuje
  telefon (`@months_last_arrived`). S omezeným pohybem prostě svítí.
- Ťuknutí otevře list měsíce s živým kamenem.
- Data: `MonthlyChallengeService.getMonths` → `SQLiteChallengeStorage.getMonths` – **bez limitu**, místnost ukazuje všechny
  roky. Měsíc se dvěma výzvami (před D-9) ukáže tu splněnou; minulý měsíc, který se teprve uzavírá, neříká nic.
- V detailu splněné výzvy kámen není: odměnu ukázala scéna a trvalé místo má v místnosti.

**Testování:** `crystalHue.test.ts` (kámen, barvy, výbrus a obrázky všech dvanácti), `MonthCrystal.test.tsx` (pořadí,
odchod), `ChallengeDoneWindow.test.tsx` (součet, gratulace, ťuknutí), `stoneBurst.test.ts`, `monthShelf.test.ts` (roky,
příchod), `sqliteChallengeStorage.months.test.ts`, řádky 1★ a 5★ v Nastavení.

**Nebezpečné zóny:**
- Detail se vykresluje v kořeni obrazovky Home **před bannerem**; původ animace = `measureInWindow` karty
  mínus poloha kořene. Přesunout ho dovnitř scrollu = rozbitá animace i překrývání.
- Karta je při otevřeném detailu průhledná (`opacity: 0`), aby nebyla vidět dvakrát; zavření ji vrátí.
- Kalendář barví podle `calendarDailyTarget` primárního požadavku – nepřepisuj na vlastní prahy.

---

## 🔧 **PRODUCTION FIXES & IMPLEMENTATION HISTORY**

### 🚨 **0. Tracking Key Repair — 7 of 14 templates never progressed (July 2026)**

**Problem**: Seven challenge templates collected ZERO progress in production — the user
completed activities, but the challenge stayed at 0% and ended in a failure modal with
star demotion. Three independent root causes in `monthlyProgressTracker.ts`:

1. **Missing filter cases**: `habit_streak_days` (Streak Builder) and `avg_entry_length`
   (Depth Explorer) had no case in `getRelevantRequirements` → events were discarded
   before any calculation ran.
2. **Increment-0 trap**: complex/derived keys (`triple_feature_days`, `perfect_days`,
   `monthly_xp_total`, `balance_score`, `avg_entry_length`) return per-event increment 0
   by design — but the whole update pipeline (snapshot + `recalculateComplexTrackingKeys`
   + save + emit) was gated on `progressUpdated`, which only turns true on a non-zero
   increment. Chicken-and-egg: the recalculation that produces their values never ran.
   All 4 consistency templates were dead.
3. **Dropped sourceId**: `unique_weekly_habits` (Variety Champion) reads
   `metadata.sourceId`, but XP events carry `sourceId` as a separate top-level field and
   habit storage sends no metadata → variety never counted.

**Fixes**:
- Added the two missing `getRelevantRequirements` cases (habit sources / journal sources).
- Pipeline now also runs when a matched requirement is complex (`hasComplexRelevant`);
  completion % is recomputed AFTER the recalc; save/emit only fire when a requirement
  value or active-days actually changed (no churn).
- `updateMonthlyProgress` merges top-level `sourceId` into metadata before processing.
- Bonus: all `new Date().toISOString().split('T')[0]` (UTC!) date keys in the tracker
  replaced with local `today()` — active days / streak dates no longer shift after
  local evening for users west of UTC.

**Regression guard**: `src/services/__tests__/monthlyProgressTracker.trackingKeys.test.ts`
drives one real event pipeline per template tracking key and asserts progress > 0.
**If any of these 16 tests fails, a whole challenge type is dead — release blocker.**

### 🚨 **0b. Audit Fixes N-3.1/3.4/3.5/3.6/3.7 (July 2026, super audit Fáze 3)**

1. **Milestone zápisy počítány (N-3.1)**: Zápis deníku nesoucí milestone (#4/#8/#13 dne)
   odchází jako JEDNA XP transakce se source `JOURNAL_BONUS_MILESTONE`. Tracker ho dřív
   nematchoval → Gratitude Guru ztrácel až 3 zápisy/den a 5⭐ Consistency Writer reálně
   vyžadoval 6 zápisů. Nyní `JOURNAL_BONUS_MILESTONE` matchují klíče
   `total_journal_entries_with_bonus`, `daily_journal_streak`, `avg_entry_length`
   i denní čítač zápisů. (`quality_journal_entries` záměrně ne — quality jsou jen zápisy #1-3.)
2. **Anti-repeat ožil (N-3.4)**: Challenge nese `templateId` (id šablony); historie ho
   ukládá i vrací → 6měsíční filtr a -40 penalizace ve výběru šablon KONEČNĚ fungují
   (dřív se porovnávala UUID, která se nikdy netrefila).
3. **Streak = skutečná série (N-3.5)**: `habit_streak_days` / `daily_journal_streak`
   hodnota v progressu je AKTUÁLNÍ po sobě jdoucí série — při přerušení se resetuje na 1
   (dřív kumulovala +1 za každý aktivní den bez resetu). Výzva se dokončí v okamžiku,
   kdy série dosáhne targetu.
4. **Day-guard stav přežívá restart (N-3.5 / NÁLEZ 4 z 11.7.)**: všechny denní/týdenní
   guardy trackeru (streak stavy, denní čítač zápisů, goal-day guard, variety set) se
   perzistují v AsyncStorage (`monthly_tracker_day_guard_state`) — restart appky už
   nezpůsobí double-count dne ani ztrátu série. Device ověření = položka 3e auditu.
5. **Undo funguje (N-3.6)**: smazání zápisu/completion posílá metadata
   (`entryLength`, `date`) a tracker reverzuje progress: quality dekrement, uvolnění
   dnešního streak dne (u journalu přesně přes čítač), uvolnění variety slotu.
6. **Lokalizovaný dynamický popis (N-3.7)**: star-based popis Consistency Writer jde
   přes i18n klíč `descriptionDynamic` (plurály, EN/DE/ES) — dřív hardcoded angličtina.

**Regression guard**: `monthlyProgressTracker.trackingKeys.test.ts` rozšířen 16 → 23 testů
(milestone counting, streak reset, restart survival, undo scénáře).

7. **Generování targetů opraveno (N-3.2 + N-3.3, schváleno a provedeno 2026-07-18)**:
   - **Hvězdy = lineární mapování do range šablony** (N-3.3): `multiplier(hvězda) =
     min + (hvězda−1)/4 × (max−min)` — např. range [1.20, 1.40] dává 1.20/1.25/1.30/1.35/1.40.
     Každá hvězda je reálně těžší (dřívější clamp dělal z hvězd 1-4 stejný cíl).
   - **Srovnané škály baseline metrik** (N-3.2): Bonus Hunter → `monthlyBonusHabits`
     (denní průměr × 30), Variety Champion → `monthlyHabitVariety` (denní pestrost × 4),
     Gratitude Guru → `totalJournalEntries` (přímý měsíční počet), Reflection Expert →
     nová metrika `qualityJournalEntries` (non-bonus zápisy ≥33 znaků za 30 dní).
   - **Minima per tracking klíč** (místo per kategorie): streak klíče [5,7,10,14,18] dní,
     `unique_weekly_habits` [8,10,12,16,20], `bonus_habit_completions` [5,8,12,16,20],
     `quality_journal_entries` [20,30,40,50,60], `avg_entry_length` [25,30,35,40,45] znaků;
     session #8 doplnila `goal_completions` [2,2,3,3,4], `monthly_xp_total`
     [500,750,1000,1250,1500] a zlomkové `balance_score` [0.40,0.45,0.50,0.60,0.70]
     (N-3.12; + XP Champion baseline `totalMonthlyXP`, Balance Expert bez ceil + strop 0.95).
     `daily_goal_progress` a denní consistency klíče drží kategorová minima (jednotka dny ✓).
   - **Stropy**: streak/denní klíče ≤ dní v měsíci (stávající); quality ≤ 3×dny v měsíci;
     variety ≤ počet aktivních návyků × počet týdnů měsíce.
   - Platí pro nově generované výzvy; běžící výzva se nemění.
7b. **Variety týdny + sezónnost cílového měsíce (N-3.10 + N-3.11, schváleno 2026-07-19)**:
   Variety Champion počítá týdny PONDĚLNĚ (shodně s kalendářem v UI; přelom měsíce
   restartuje počítání pro novou výzvu); dny s aktivitou nezčernají v kalendáři;
   sezónní bonus výběru šablon se vyhodnocuje pro CÍLOVÝ měsíc výzvy (preview
   generovaná koncem prosince pro leden dostane novoroční boost — dřív se ptala
   „je prosinec sezónní?").
8. **Kalibrace Consistency výzev (N-3.15, schváleno 2026-07-19)**: minima
   `triple_feature_days` + `perfect_days` zjemněna na [8,10,12,15,18] dní;
   perfektní den uznává i den jen s BONUSOVÝMI návyky (tracker i baseline —
   dobrovolná aktivita navíc není méně perfektní).
8b. **Balance score + denní XP opraveny (N-3.13 + N-3.14, schváleno 2026-07-19)**:
   bucketování balance skóre používá skutečné `XPSourceType` hodnoty (achievementy
   a milestony už nepadají do 'other'); `xpEarnedToday` je čistý součet s podlahou 0
   (undo snižuje denní XP → monthly_xp_total nejde nafouknout cyklem přidat+smazat).
9. **Mrtvá scaling API smazána (N-3.9, schváleno 2026-07-18)**:
   `MonthlyChallengeService.applyStarScaling`, `UserActivityTracker.applyStarScaling` /
   `getStarScaling` a `StarRatingService.calculateDifficulty` nevolal žádný produkční
   kód a počítaly JINAK než reálná generace — testy je přesto zeleně validovaly.
   Testy přesměrovány na skutečnou cestu `calculateTargetFromBaseline`.

Detail: `docs/audits/super-audit-2026-07/faze-3-nalezy.md`.

### 🚀 **1. MonthlyProgressIntegration Auto-Initialization Fix (August 2025)**

**Problem**: Unreliable auto-initialization causing system non-functionality
```typescript
// ❌ BEFORE: Unreliable auto-init
MonthlyProgressIntegration.initialize(); // Sometimes failed silently

// ✅ AFTER: Explicit initialization in HomeScreen
useEffect(() => {
  const initializeMonthlyProgress = async () => {
    try {
      await MonthlyProgressIntegration.initialize();
      console.log('✅ MonthlyProgressIntegration initialized successfully!');
    } catch (error) {
      console.error('❌ Failed to initialize MonthlyProgressIntegration:', error);
    }
  };
  initializeMonthlyProgress();
}, []); // Run once on mount
```

**Root Cause**: Auto-initialization timing issues and silent failures
**Solution**: Explicit initialization with proper error handling in app startup
**Result**: 100% reliable Monthly Challenge system startup

### 📊 **2. Active Days Tracking - Storage Consistency Fix (August 2025)**

**Problem**: Active days remained 0 despite completed habits
**Root Cause**: Inconsistent storage strategy between save and read operations

```typescript
// ❌ BEFORE: Inconsistent storage
saveDailySnapshot() {
  // Saved individual daily keys: "monthly_daily_snapshot_2025-08-09_challenge_123"
  AsyncStorage.setItem(`monthly_daily_snapshot_${date}_${challengeId}`, data);
}

recalculateActiveDays() {
  // Expected centralized array storage
  const snapshots = await AsyncStorage.getItem('monthly_snapshots_array');
  // MISMATCH! → Always returned 0 active days
}

// ✅ AFTER: Unified centralized array storage
saveDailySnapshot() {
  // Both save and read use same centralized array
  const existingSnapshots = await this.getAllSnapshots();
  const updatedSnapshots = [...existingSnapshots, newSnapshot];
  await AsyncStorage.setItem(STORAGE_KEYS.MONTHLY_SNAPSHOTS, JSON.stringify(updatedSnapshots));
}
```

**Solution**: Unified storage strategy using centralized array for both operations
**Result**: Real-time active days updates work correctly

### ⚡ **3. Performance Optimization - getWeeklySnapshots() (August 2025)**

**Problem**: 7x redundant AsyncStorage calls causing performance bottleneck

```typescript
// ❌ BEFORE: Multiple individual calls
getWeeklySnapshots(challengeId, dates) {
  const snapshots = [];
  for (const date of dates) { // 7 iterations
    const snapshot = await AsyncStorage.getItem(`snapshot_${date}_${challengeId}`); // 7 calls!
    snapshots.push(snapshot);
  }
  return snapshots;
}

// ✅ AFTER: Single load + filtering + caching
private static snapshotCache: { data: any[]; timestamp: number } | null = null;
private static CACHE_TTL = 10 * 1000; // 10 seconds

getWeeklySnapshots(challengeId, dates) {
  // Single load with caching
  const allSnapshots = await this.getAllSnapshots(); // 1 call only!
  return allSnapshots.filter(s => 
    s.challengeId === challengeId && dates.includes(s.date)
  );
}
```

**Solution**: Single array load + in-memory filtering + 10s TTL caching
**Result**: Dramatic performance improvement for weekly data loading

### 🎨 **4. Calendar Color Adaptation System - Complete Overhaul (August 2025)**

> *Historie. Prahy žijí dál v `calendarDayLevel` (`monthlyChallengeRules.ts`), kalendář je od E17 v `ChallengeDetail`.*

**Problem**: Fixed color logic didn't reflect challenge intensity
- 18 habits/month challenge: 1 habit = same color as 90 habits/month challenge: 1 habit
- Used fake `weeklyData / 7` estimates instead of real daily snapshots

```typescript
// ❌ BEFORE: Fixed logic regardless of challenge
if (hasAnyActivity) return 'perfect'; // Any activity = perfect (wrong!)
const dailyEstimate = weeklyData / 7; // Fake data!

// ✅ AFTER: Challenge-adaptive coloring
const dailyTarget = calculateDailyTarget(challenge.requirements);
const completionPercentage = actualProgress / dailyTarget;

// Adaptive thresholds based on actual daily targets
if (completionPercentage >= 0.91) return 'perfect'; // 91%+ = Perfect Day
if (completionPercentage >= 0.51) return 'good';   // 51-90% = Good Progress  
if (completionPercentage >= 0.10) return 'some';   // 10-50% = Some Activity
return 'none'; // <10% = No meaningful activity
```

**Key Changes**:
- Real daily snapshots from MonthlyProgressTracker instead of fake estimates
- Daily target calculation based on challenge requirements
- Adaptive intensity mapping using completion percentages
- User-optimized thresholds (10%/51%/91% instead of 25%/75%/100%)

**Result**: Calendar accurately reflects challenge difficulty and user progress

### 📅 **5. Weekly Breakdown Enhancement (August 2025)**

> *Historie. Týdenní přehled zmizel s modalem v E17 – kalendář a věta o tempu říkají totéž srozumitelněji.*

**Problem**: % calculation based only on "active days count" was misleading

```typescript
// ❌ BEFORE: Misleading percentage calculation
const weekProgress = (weekDaysWithActivity / totalPossibleDays) * 100;
// Week with 7 "some" days = 100%
// Week with 7 "perfect" days = 100% (SAME!)

// ✅ AFTER: Real progress calculation
const monthlyTarget = challenge.requirements.reduce((total, req) => total + req.target, 0);
const weeklyTarget = (monthlyTarget * weekDays) / monthTotalDays;
const weekActualProgress = week.reduce((sum, day) => {
  return sum + Object.values(day.contributions).reduce((a, b) => a + b, 0);
}, 0);
const weekProgress = Math.round((weekActualProgress / weeklyTarget) * 100); // No 100% cap!
```

**Enhancements**:
- Added "some" category display for complete intensity breakdown
- Intelligent weekly target distribution based on month structure
- Real progress percentage reflecting actual goal completion
- Removed 100% cap - can show 200%+ for overachievers
- Proper handling of partial weeks (proportional targets)

**Display Format**: `"5/7 active | 2 some | 2 good | 1 perfect | 119%"`

### 🏗️ **6. Modal UI Structure Cleanup (August 2025)**

> *Historie. Modal se záložkami nahradil v E17 detail na jedné stránce (viz „Karta na Home a detail“ nahoře).*

**Problem**: UI duplication and poor information hierarchy

**Changes**:
- **Removed**: Duplicated "Progress" tab (contained duplicate Weekly Breakdown)
- **Reorganized**: Requirements Progress moved from Progress tab → Overview tab
- **Streamlined**: 4 tabs → 3 tabs (Overview, Calendar, Tips)
- **Eliminated**: UI duplication between tabs

**Design Principles Applied**:
- Each feature appears in only one logical location
- Similar functionality consolidated, not duplicated
- Clear information hierarchy: Overview → Calendar → Tips

### 🔄 **7. Real-time Updates Implementation (August 2025)**

**Implementation**:
```typescript
// Modal components now have real-time listeners
useEffect(() => {
  const progressListener = DeviceEventEmitter.addListener(
    'monthly_progress_updated',
    async (eventData) => {
      if (eventData.challengeId === selectedChallenge.id) {
        const updatedProgress = await MonthlyProgressTracker.getChallengeProgress(challengeId);
        setSelectedChallengeProgress(updatedProgress);
      }
    }
  );

  return () => {
    progressListener.remove(); // Prevent memory leaks
  };
}, [selectedChallenge?.id]);
```

**Features**:
- DeviceEventEmitter listeners for real-time UI updates
- Challenge ID filtering for relevant updates only
- Proper event cleanup to prevent memory leaks
- Modal components receive live progress updates

**Result**: UI stays synchronized with user actions in real-time

### 📚 **8. Technical Documentation Centralization (August 2025)**

**Created**: Comprehensive `technical-guides:Monthly-Challenges.md` with:
- Complete debugging principles and troubleshooting guide
- All adaptive systems documentation (calendar colors, weekly breakdown)
- Technical implementation details with code examples
- Visual mapping and threshold explanations
- Production fixes and implementation history

**Organized**: All Monthly Challenge knowledge centralized in one location

---

## 📋 **PŘEHLED VŠECH TYPŮ VÝZEV**

### 🎯 **HABITS KATEGORIE (4 typy výzev)**

#### **1. Consistency Master** 
*"Dokončuj své plánované návyky konzistentně celý měsíc"*

Baseline: `totalHabitCompletions` (počet scheduled completions za 30 dní). Range [1.05, 1.25]
→ hvězdy +5/+10/+15/+20/+25 %. Minima 20/25/30/35/40. **Strop (E32)**: ~90 % naplánovaných slotů
aktivních návyků ve zbývajících dnech měsíce.

**Příklad (baseline 40):**
- **1⭐**: 42 návyků *(+5 %)* | **2⭐**: 44 *(+10 %)* | **3⭐**: 46 *(+15 %)* | **4⭐**: 48 *(+20 %)* | **5⭐**: 50 *(+25 %)*


#### **2. Variety Champion**
*"Dokončuj různé návyky každý týden pro pestrost"* (trackingKey: `unique_weekly_habits`)

Počítá **unikátní návyky za týden** (stejný návyk 2× týdně = 1), sčítá se přes týdny
měsíce – z uložených splnění (E32: překliknutý a odškrtnutý návyk slot nebere). Týden = **pondělí–neděle** (N-3.10, 2026-07-19 — stejně, jak týdny láme
kalendář v UI; týden přes přelom měsíce restartuje počítání pro novou měsíční výzvu).
Kalendář: den s aktivitou, která nepřidala nový unikát, svítí slabě ('some'), ne šedě.
Baseline: `monthlyHabitVariety` = denní pestrost × 4 (N-3.2). Range [1.10, 1.30].
Minima 8/10/12/16/20. **Strop**: ~90 % z (počet aktivních návyků × počet týdnů měsíce) — target
nikdy nechce víc pestrosti, než kolik návyků reálně máš.

**Příklad (denní pestrost 3 → baseline 12):** 1⭐ 14 | 2⭐ 14 | 3⭐ 15 | 4⭐ 16 | 5⭐ 20 *(minima)*

#### **3. Streak Builder**
*"Udržuj konzistentní streaky návyků po celý měsíc"*

Hodnota v progressu = **aktuální po sobě jdoucí série** z uložených splnění (den = aspoň
jeden návyk; dnešek bez splnění sérii ještě nebere – E32); výzva se splní v okamžiku
dosažení targetu. Baseline: `longestHabitStreak`.
Range [1.15, 1.35]. Minima 5/7/10/14/18 dní.

**📅 MĚSÍČNÍ LIMIT**: nejvýš ~90 % dní měsíce (25–28 dní), na 5★ všechny (`fairCeiling`)

**Příklad (baseline 10):** 1⭐ 12 dní | 2⭐ 12 | 3⭐ 13 | 4⭐ 14 | 5⭐ 18 *(minimum)*

#### **4. Bonus Hunter**
*"Překračuj své plánované návyky bonus dokončeními"*

Baseline: `monthlyBonusHabits` = denní průměr bonusů × 30 (N-3.2). Range [1.20, 1.40]
→ hvězdy +20/+25/+30/+35/+40 %. Minima 5/8/12/16/20. **Strop (E32)**: ~90 % volných slotů
(návyk × den, kdy není naplánovaný) ve zbývajících dnech.

**Příklad (0,3 bonusu denně → baseline 9):** 1⭐ 11 | 2⭐ 12 | 3⭐ 12 | 4⭐ 16 | 5⭐ 20 *(minima)*

---

### 📝 **JOURNAL KATEGORIE (4 typy výzev)**

#### **1. Reflection Expert**
*"Piš zápisy se skutečnou myšlenkou – 33+ znaků, počítají se až 3 denně"*

**Měření kvality**: Jako "detailní" se počítají POUZE zápisy #1-3 dne (non-bonus)
s 33+ znaky. Baseline: `qualityJournalEntries` (stejná definice, za 30 dní — N-3.2).
Range [1.05, 1.25]. Minima 20/30/40/50/60. **Strop**: ~90 % z 3 × počet dní měsíce
(víc než 3 denně se započítat nedá, všechny se nechtějí – `fairCeiling`).

**Příklad (baseline 80, 31denní měsíc):** 1⭐–4⭐ 84 *(strop 84)* | 5⭐ 93 *(strop 93)*; baseline 60: 63 | 66 | 69 | 72 | 75

#### **2. Gratitude Guru**
*"Napiš co nejvíc zápisů, bonusové se počítají taky"* (text dřív sliboval „tematické
zápisy o vděčnosti" – počítají se ale všechny)

Počítá VŠECHNY zápisy (běžné + bonusové, včetně milestone zápisů #4/#8/#13 — N-3.1).
Baseline: `totalJournalEntries` (měsíční počet všech zápisů — N-3.2). Range [1.10, 1.30]
→ hvězdy +10/+15/+20/+25/+30 %. Minima 30/40/50/60/70.

**Příklad (baseline 100):** 1⭐ 110 | 2⭐ 115 | 3⭐ 120 | 4⭐ 125 | 5⭐ 130

#### **3. Consistency Writer**
*"Piš v deníku každý jednotlivý den pro neprolomitelný návyk"*

**🆕 STAR-BASED ENTRY REQUIREMENTS (September 2025)**
- **1⭐ Level**: 1 entry per day required for streak
- **2⭐ Level**: 2 entries per day required for streak  
- **3⭐ Level**: 3 entries per day required for streak
- **4⭐ Level**: 4 entries per day required for streak
- **5⭐ Level**: 5 entries per day required for streak

**📅 MĚSÍČNÍ LIMIT**: nejvýš ~90 % dní měsíce (25–28 dní), na 5★ všechny (`fairCeiling`)

Hodnota v progressu = **aktuální po sobě jdoucí série dní** splňujících star požadavek
(reset při přerušení — N-3.5); milestone zápisy #4/#8/#13 se do denního počtu počítají
(N-3.1). Baseline: `longestJournalStreak` (**nejdelší řada** dní s 3+ zápisy za 30 dní – od
2. revize E32; počet roztroušených dní chtěl řadu, jakou uživatel nikdy neudělal).
Range [1.15, 1.35]. Minima 5/7/10/14/18 dní.

**Příklad (nejdelší řada 9):** 3⭐ 11 dní *(3/den)* | 4⭐ 12 *(4/den)* | 5⭐ 18 *(5/den, minimum)*

#### **4. Depth Explorer**
*"Piš delší zápisy, než je u tebe obvyklé"* (trackingKey: `deep_journal_entries`, od E32)

**R2 (Petr 2026-12-20):** počítají se zápisy **delší než vlastní průměr × hvězdný krok**,
nejvýš **3 za den** (`DEEP_ENTRIES_PER_DAY`).
- **Počet** = uživatelův obvyklý měsíční počet běžných zápisů (#1–3 dne,
  baseline `regularJournalEntries`) – **bez hvězdného navýšení** (počty zvedá už Reflection
  Expert; tady hvězdy zvedají délku). Minima 10/12/15/18/20, strop ~90 % z 3 × dny.
- **Délková laťka** `minEntryLength` = `deepEntryMinLength(avgEntryLength, krok)`:
  krok z range [1.20, 1.40], zaokrouhleno na 5, **40–250 znaků**, bez průměru 60
  (`DEEP_ENTRY_LENGTH`). Zmrazí se při vzniku výzvy (`generation_context`).
- Hodnota se čte z uložených zápisů (úprava textu se přepočítá).

**Příklad (obvykle 45 zápisů, průměr 80 znaků):** 3⭐ → 45 zápisů po 105+ znacích.

**Proč:** starý průměr délky (`avg_entry_length`) splnil jeden dlouhý zápis první den a
text sliboval „200+ znaků", které nikdo neměřil. Běžící výzvy s `avg_entry_length`
dojedou do konce měsíce po staru.

---

### 🏆 **GOALS KATEGORIE (2 typy výzev)**

#### **1. Progress Champion**
*"Dělej konzistentní denní pokrok směrem k cílům"*

**📅 MĚSÍČNÍ LIMIT**: nejvýš ~90 % dní měsíce (25–28 dní), na 5★ všechny (`fairCeiling`)

**Příklady obtížnosti:**
- **1⭐ Snadná**: 21 dnů s pokrokem na cílech *(baseline 20 → +5%)*
- **2⭐ Střední**: 22 dnů s pokrokem na cílech *(baseline 20 → +10%)*
- **3⭐ Těžká**: 23 dnů s pokrokem na cílech *(baseline 20 → +15%)*
- **4⭐ Expert**: 24 dnů s pokrokem na cílech *(baseline 20 → +20%)*
- **5⭐ Mistr**: 25 dnů s pokrokem na cílech *(baseline 20 → +25%)*

#### **2. Goal Finisher** (`goals_completion_master`; do 2026-12-29 „Achievement Unlocked“ – totéž jméno má trofej a pod
nerozsvíceným krystalem měsíce říkalo opak)
*"Dokončí více cílů během měsíce"* (interní ID šablony: `goals_completion_master`)

Hodnota i baseline se od E32 čtou z uložených cílů: dokončené v okně a **týden staré** v den
dokončení (`isGoalOldEnoughForTrophies` – stejné pravidlo jako bonus za dokončení).
Dokončení zablokované denním limitem bonusu se počítá. Baseline: `goalsCompleted`. Range [1.15, 1.35]
→ hvězdy +15/+20/+25/+30/+35 %. Minima 2/2/3/3/4 (N-3.12a — dřívější kategorová
minima ve dnech chtěla 12+ dokončených cílů).

**Příklad (baseline 2):** 1⭐ 3 | 2⭐ 3 | 3⭐ 3 | 4⭐ 3 | 5⭐ 4 *(minimum)*



---

### ⚡ **CONSISTENCY KATEGORIE (4 typy výzev)**

#### **1. Triple Master**
*"Návyk, zápis a pokrok na cíli ve stejný den – co nejvíc dní"* (text dřív sliboval
„každý den", target je ale počet dní)

**📅 MĚSÍČNÍ LIMIT**: nejvýš ~90 % dní měsíce (25–28 dní), na 5★ všechny (`fairCeiling`)

Hodnota z uložených dat (E32 – dřív v SQLite vždy 0, viz výše). Baseline: `tripleFeatureDays`. Range [1.05, 1.25]. Minima 8/10/12/15/18 dní
(N-3.15a, zjemněno 2026-07-19 — personalizace má slovo i u slabších uživatelů).
Den se počítá při JAKÉKOLIV návykové aktivitě (scheduled i bonus) + deník + cíl.

**Příklad (baseline 15):** 1⭐ 16 | 2⭐ 17 | 3⭐ 18 | 4⭐ 18 | 5⭐ 19

#### **2. Perfect Month**
*"Dosáhni denních minim (1+ návyk, 3+ záznamy) konzistentně"*

**📅 MĚSÍČNÍ LIMIT**: nejvýš ~90 % dní měsíce (25–28 dní), na 5★ všechny (`fairCeiling`)

Hodnota z uložených dat (E32 – dřív v SQLite vždy 0). Baseline: `perfectDays`. Range [1.15, 1.35] → hvězdy +15/+20/+25/+30/+35 %.
Minima 8/10/12/15/18 dní (N-3.15a). Perfektní den = **1+ návyk (scheduled NEBO
bonus — N-3.15b, 2026-07-19)** a 3+ zápisy; cíle volitelné.

**Příklad (baseline 20):** 1⭐ 23 | 2⭐ 24 | 3⭐ 25 | 4⭐ 26 | 5⭐ 27

> ℹ️ **Pozn. (červenec 2026)**: Dřívější výzva „Engagement King" (`daily_engagement_streak`)
> NEMÁ v kódu šablonu — tracking klíč existuje jen jako podpora v trackeru. Nezapočítávat
> do počtu výzev, dokud šablona nevznikne.

#### **3. XP Champion**
*"Získej XP návyky, deníkem a cíli (odměny se nepočítají)"*

Baseline: `totalMonthlyXP` (celkové XP za 30denní okno — N-3.12b: dřívější `avgDailyXP`
generoval ~58 XP měsíční target = okamžitá výhra). Range [1.15, 1.35]. Minima
500/750/1000/1250/1500 XP.

**Příklady obtížnosti (baseline 1400):**
- **1⭐ Snadná**: 1610 celkového XP za měsíc *(+15 %)*
- **2⭐ Střední**: 1680 celkového XP za měsíc *(+20 %)*
- **3⭐ Těžká**: 1750 celkového XP za měsíc *(+25 %)*
- **4⭐ Expert**: 1820 celkového XP za měsíc *(+30 %)*
- **5⭐ Mistr**: 1890 celkového XP za měsíc *(+35 %)*

**🎯 VYDĚLANÉ XP (E32)**: netto habits, journal, goals včetně jejich bonusů a milníků –
**bez** odměn za výzvu a trofeje (`CHALLENGE_EXCLUDED_XP_SOURCES`), v trackeru i v baseline
**⚡ DAILY XP LIMITS**: Respektuje denní XP limity - 5⭐ targets automaticky omezeny na dosažitelné

#### **5. Balance Expert** 🚨 **EXPERT ONLY (4⭐+ Required)**
*"Rozlož XP mezi návyky, deník a cíle – nejvýš, když žádná oblast nepřinese víc než polovinu"*

**R3 (E32):** skóre se počítá až od 7 aktivních dní, do té doby „měřím". Zobrazuje se
jako body ze 100 (0,81 → „81"), bez %.

**⚠️ POKROČILÁ VÝZVA**: Vyžaduje minimálně **4⭐ consistency rating** pro unlock!

Target je ZLOMEK 0-1 (N-3.12c: dřívější celočíselný ceil + kategorové minimum 25 dělaly
výzvu nesplnitelnou). Range [1.20, 1.40], minima 0.60 (4⭐) / 0.70 (5⭐), **strop 0.95**
(perfektní balance se nikdy nevyžaduje).

**Příklady obtížnosti (baseline 0.60):**
- **4⭐ Expert**: Balance score 0.81+ *(+35 %)*
- **5⭐ Mistr**: Balance score 0.84+ *(+40 %)*

**🔒 OMEZENÍ PŘÍSTUPU**: 1⭐-3⭐ uživatelé tuto výzvu nevidí - systém ji automaticky filtruje podle star ratingu

---

## 🎯 **CELKOVÉ PRINCIPY SYSTÉMU**

### **📊 Baseline-Driven Personalization Process**

**Klíčový princip**: Systém **NESPOUŠTÍ** výzvy okamžitě po registraci, ale nejprve **30 dní sleduje** uživatelovu aktivitu a teprve poté navrhuje personalizované výzvy.

#### **🔍 30-denní analytický proces**
1. **UserActivityTracker** sleduje každodenní aktivitu za posledních 30 dní
2. **Počítá baseline metriky** pro všechny kategorie:
   ```typescript
   // Příklad baseline výpočtu
   avgDailyHabitCompletions: 0.67 návyků/den = 20 návyků/měsíc
   avgDailyJournalEntries: 3.2 záznamy/den = 96 záznamy/měsíc  
   totalGoalProgressDays: 18 dnů s pokrokem = 18 dnů/měsíc
   tripleFeatureDays: 12 dnů se všemi funkcemi = 12 dnů/měsíc
   ```

3. **Určuje kvalitu dat** podle activity thresholds:
   ```typescript
   QUALITY_THRESHOLDS = {
     MINIMAL: 5,   // < 5 aktivních dnů
     PARTIAL: 15,  // 5-15 aktivních dnů  
     COMPLETE: 20  // 20+ aktivních dnů
   }
   ```

#### **🎲 Challenge Generation Logic**
```typescript
if (totalActiveDays < 20) {
  // 🌱 WARM-UP TREATMENT (< 20 aktivních dní)
  category = randomFrom([HABITS, JOURNAL])  // Náhodná variabilita; GOALS až po warm-upech
  template = randomFrom(templates.filter(t => t.minLevel === 1))
  title = "🌱 Warm-Up: " + template.title
  target = fixedBeginnerTarget * 0.7  // Extra konzervativní (70 % — N-3.8: guide dřív tvrdil 80 %)
  starLevel = 1                       // Vždy nejlehčí
  generationReason = 'warm_up'        // ❌ Nedává hvězdu!

} else if (dataQuality === 'partial') {
  // ČÁSTEČNÁ PERSONALIZACE (kolem prahu — dataQuality 'partial')
  category = weightedCategorySelection()
  template = weightedRandomTemplate()
  target = baseline * lightScaling    // Lehká personalizace
  starLevel = 1-3                     // Omezený rozsah
  generationReason = 'scheduled'      // ✅ Dává hvězdu

} else {
  // PLNÁ PERSONALIZACE (20+ aktivních dní)
  category = weightedCategorySelection()
  template = weightedRandomTemplate()
  target = baseline * starMultiplier  // Plně personalizované
  starLevel = 1-5                     // Celý rozsah hvězdičkové obtížnosti
  xpReward = 5000-25000               // 10x XP systém!
  generationReason = 'scheduled'      // ✅ Dává hvězdu
}
```

#### **📅 Praktický příklad uživatelského journey**
```
Den 1-19:  Uživatel je nový, má < 20 aktivních dní
           → 🌱 Warm-Up: Náhodná kategorie, 1⭐, bez hvězdičky

Den 20:    Uživatel dosáhne 20 aktivních dní - přechod na Full!
           → ⭐ Full Challenge: Personalizované, dává hvězdičky

Měsíc 1:   🌱 Warm-Up: Journal → Gratitude Guru (1⭐) - 8 aktivních dní
           → XP: 500 (Warm-Up hodnota), bez hvězdičky
Měsíc 2:   🌱 Warm-Up: Habits → Streak Builder (1⭐) - 12 aktivních dní
           → XP: 500 (Warm-Up hodnota), bez hvězdičky
Měsíc 3:   ⭐ Full: Habits → Consistency Master (2⭐) - 22 aktivních dní
           → XP: 7,500 (Full 10x!), první hvězda! Target: +10% nad baseline
Měsíc 4:   ⭐ Full: Journal → Reflection Expert (3⭐) - 25 aktivních dní
           → XP: 12,000 (Full 10x!), plná personalizace
```

**Výsledek**: Každá výzva je **precizně nastavena** na uživatelovu skutečnou úroveň aktivity, ne na generické hodnoty.

### **🤖 Automatická personalizace**
Na základě 30-denní analýzy systém automaticky vytváří personalizované výzvy přizpůsobené behavioral patterns každého uživatele.

### **⭐ 5-hvězdičková obtížnost + XP odměny**

#### **FULL Challenge XP (10x multiplier pro engagement!)**
Uživatelé s 20+ aktivními dny dostávají plnohodnotné výzvy s vysokými XP odměnami:
- **1⭐ Common** (Novice): **5,000 XP**
- **2⭐ Rare** (Explorer): **7,500 XP**
- **3⭐ Epic** (Challenger): **12,000 XP**
- **4⭐ Legendary** (Expert): **17,500 XP**
- **5⭐ Master** (Master): **25,000 XP**

Procentní navýšení targetu nad baseline určuje `baselineMultiplierRange` ŠABLONY:
hvězdy se mapují lineárně od minima (1⭐) po maximum (5⭐) rozsahu — např. šablona
[1.05, 1.25] dává +5/+10/+15/+20/+25 %, šablona [1.20, 1.40] dává +20/+25/+30/+35/+40 %
(N-3.3, 2026-07-18).

> **💡 Business Logic**: 10x XP motivuje uživatele používat aplikaci celý měsíc aby splnili výzvu. Jedna 5⭐ výzva = více XP než celý měsíc denních aktivit!

#### **Monthly Streak Bonus (milníkový systém)**

> 🚨 **KRITICKÉ PRAVIDLO: série měsíců se počítá z uložených výzev, ne z `progress.currentStreak`.**
>
> ```typescript
> // ✅ CORRECT – skutečná historie: měsíc + výsledný stav každé výzvy
> const monthsBefore = await MonthlyChallengeService.getCompletedMonthsInRowBefore(month);
> const streak = monthsBefore + 1;                      // právě dokončený měsíc se počítá
> const streakBonus = Math.round(base * monthStreakBonusShare(streak));
>
> // ❌ WRONG – pole se zakládá na 0 a nikdo ho nikdy neaktualizoval
> const streak = progress.currentStreak;
> ```
>
> **Proč:** do 12. 11. 2026 se bonus četl z `progress.currentStreak`, které bylo vždy 0. Bonus za sérii
> tak **nikdy nikdo nedostal** a okno splnění hlásilo vždy „1 měsíc“. Série je teď počet kalendářních
> měsíců po sobě se stavem `completed` v tabulce `monthly_challenges` (bez ohledu na kategorii – ta se
> každý měsíc střídá); měsíc bez výzvy nebo s nesplněnou výzvou řadu ukončí. Logika je v
> `src/services/monthlyStreak.ts`, hlídá ji `src/services/__tests__/monthlyStreak.test.ts`.
> Záznamy v `GamificationService` (`updateMonthlyStreak`, po kategoriích) se pro bonus nepoužívají –
> nesplněný měsíc zapisují pod následující měsíc a další splnění ho přepíše.

Bonus za po sobě jdoucí měsíce splněných výzev. Počítá se jako % z base XP:
- **Streak 1**: žádný bonus (první splnění)
- **Streak 2–3**: +5% z base XP
- **Streak 4–5**: +10% z base XP
- **Streak 6–11**: +15% z base XP
- **Streak 12+**: +25% z base XP

> **Příklad**: 3⭐ výzva (12,000 XP) se streakem 5 měsíců = 12,000 + 1,200 (10%) = **13,200 XP**

#### **WARM-UP Challenge XP (původní hodnoty)**
Noví uživatelé (<20 aktivních dní) dostávají Warm-Up výzvy s nižšími XP:
- **1⭐**: 500 XP
- **2⭐**: 750 XP
- **3⭐**: 1,125 XP
- **4⭐**: 1,688 XP
- **5⭐**: 2,532 XP

> **⚠️ Warm-Up omezení**: Nedává hvězdičky, vždy 1⭐ obtížnost, nižší XP = motivace k přechodu na Full challenge

### **📈 Inteligentní progrese**
Star level se upravuje na základě výsledků:
- **Úspěch** (100% splnění): +1 hvězdička
- **Částečný úspěch** (70-99%): stejná úroveň
- **Neúspěch** (<70%): po 2 neúspěších po sobě -1 hvězdička
- **Ochrana**: nikdy neklesne pod 1⭐ (vždy splnitelné)

### **🔄 Kategoriální rotace**
Systém zajišťuje rozmanitost výzev:
- **Vyhýbá se opakování** stejné kategorie 2 měsíce po sobě
- **Preferuje nevyužité kategorie** pro pestrost
- **Respektuje user engagement** v jednotlivých oblastech
- **Sezónní preference** (leden = novoroční habits, září = back-to-school)

### **🎲 Weighted Random Template Selection (Tahání karet z balíčku)**

**Klíčový princip**: Systém používá **váhovanou náhodnost** pro výběr výzev, ne deterministický výběr nejvyšší priority.

#### **Jak funguje "tahání karet z balíčku":**

```typescript
// Každý template dostane váhový skór (weight)
const weightedTemplates = templates.map(template => {
  let weight = template.priority; // Base: 65-100 bodů

  // Seasonal bonus: +15 bodů pro sezónní výzvy (N-3.16: sníženo z +30 —
  // bonus nad rozptylem variance ±20 dělal ze sezónních měsíců monopol)
  if (isSeasonal) weight += 15;

  // Anti-repeat penalty: -40 bodů pro nedávno použité výzvy
  if (wasRecentlyUsed) weight -= 40;

  // Random variance: ±20 bodů náhodné variace
  const randomVariance = (Math.random() - 0.5) * 40;
  weight += randomVariance;

  return { template, weight };
});

// Vyber template s nejvyšším váhovým skórem
const selected = weightedTemplates.sort((a, b) => b.weight - a.weight)[0];
```

#### **📊 Příklad výběru (Habits kategorie v říjnu):**

| Template | Base Priority | Seasonal Bonus | Anti-repeat | Random | Final Weight | Probability |
|----------|--------------|----------------|-------------|--------|--------------|-------------|
| **Consistency Master** | 100 | +15 (říjen) | 0 | +15 | **130** | ~90 % |
| **Streak Builder** | 90 | 0 | 0 | +8 | **98** | ~7 % |
| **Variety Champion** | 85 | 0 | -40 (used) | -12 | **33** | ~0 % |
| **Bonus Hunter** | 75 | 0 | 0 | +18 | **93** | ~2 % |

**Výsledek**: sezónní šablona je silně zvýhodněná, ale už nemůže vyhrát matematicky vždy — a anti-repeat ji po výhře na 6 měsíců vyřadí (naměřeno 3f testem, seed 42).

#### **🎯 Výhody weighted random systému:**

✅ **Pestrost** - Každý měsíc může přijít jiná výzva, i v rámci stejné kategorie
✅ **Respektuje prioritu** - Templates s vyšší prioritou mají stále větší šanci
✅ **Anti-repeat ochrana** - Nedávno použité výzvy mají -40 bodů penalty
✅ **Sezónní preference** - Relevantní výzvy dostanou +15 bodů boost
✅ **Překvapení** - Random variance (±20) zajišťuje nepředvídatelnost

#### **🔒 Anti-repeat systém:**

- **-40 bodů penalty** pro templates použité v posledních 6 měsících
- **Silný discount** který výrazně snižuje šanci opakování
- **Ale ne absolute ban** - v krajním případě (všechny templates použity) může projít

#### **🎄 Sezónní bonusy:**

Templates s `seasonality` field dostanou **+15 bodů** v relevantních měsících (N-3.16):

```typescript
// Příklad sezónnosti
{
  id: 'habits_consistency_master',
  seasonality: ['01', '02', '09', '10'], // Leden, Únor, Září, Říjen
  // +15 bodů bonus v těchto měsících
}
```

**Sezónní templates:**
- **Leden/Únor**: Novoroční návyky (Consistency Master)
- **Září/Říjen**: Back-to-school návyky (Consistency Master)
- Ostatní měsíce nemají sezónní preference

#### **📈 Pravděpodobnostní analýza:**

**Consistency Master v říjnu (se sezónním bonusem):**
- Base priority: 100
- Seasonal bonus: +15 (N-3.16)
- Random variance: -20 až +20
- **Finální rozsah: 95-135 bodů**
- **Pravděpodobnost výběru: ~90 %** (naměřeno; při starém +30 to bylo matematicky 100 % — konkurenti nemohli dosáhnout přes 110)

**Ostatní templates:**
- Base priority: 75-90
- Random variance: -20 až +20
- **Finální rozsah: 55-110 bodů**
- **Pravděpodobnost výběru: ~10 % CELKEM** (v sezónním měsíci; mimo sezónu ~40 %)

**Výsledek**: I v sezónních měsících existuje reálná šance na výběr jiné výzvy —
a hlavně: výhra sezónní šablony ji přes anti-repeat na 6 měsíců vyřadí, takže se
neopakuje měsíc po měsíci.

---

## 🛠️ **TECHNICKÁ ARCHITEKTURA**

### **📊 Baseline Calculation System**
```typescript
// UserActivityTracker analyzuje 30 dní aktivity
interface UserActivityBaseline {
  // Habit metrics
  avgDailyHabitCompletions: number;
  totalHabitCompletions: number;
  longestHabitStreak: number;
  
  // Journal metrics  
  avgDailyJournalEntries: number;
  totalJournalEntries: number;
  avgEntryLength: number;
  
  // Goal metrics
  totalGoalProgressDays: number;
  goalsCompleted: number;
  avgGoalTargetValue: number;
  
  // Consistency metrics
  tripleFeatureDays: number;
  perfectDays: number;
  balanceScore: number;
}
```

### **🎲 Challenge Generation Engine**
```typescript
// MonthlyChallengeService - hlavní logika generování
class MonthlyChallengeService {
  // 14 předpřipravených templates rozdělených do 4 kategorií
  static HABITS_TEMPLATES: MonthlyChallengeTemplate[] = [4 typy];
  static JOURNAL_TEMPLATES: MonthlyChallengeTemplate[] = [4 typy];
  static GOALS_TEMPLATES: MonthlyChallengeTemplate[] = [2 typy];
  static CONSISTENCY_TEMPLATES: MonthlyChallengeTemplate[] = [4 typy];
  
  // Star-based scaling system (Full challenge XP / Warm-Up XP)
  static MONTHLY_XP_REWARDS = {
    1: 5000, 2: 7500, 3: 12000, 4: 17500, 5: 25000
  };
  static WARM_UP_XP_REWARDS = {
    1: 500, 2: 750, 3: 1125, 4: 1688, 5: 2532
  };

  // Star scaling (N-3.3): lineární mapování hvězd dovnitř range šablony
  // multiplier(hvězda) = min + (hvězda − 1) / 4 × (max − min)
  // kde [min, max] = template.baselineMultiplierRange
}
```

### **⭐ Star Rating Progression**
```typescript
// StarRatingService - správa hvězdičkové obtížnosti
class StarRatingService {
  static PROGRESSION_RULES = {
    successThreshold: 100,        // 100% = +1 star
    partialThreshold: 70,         // 70-99% = same star  
    failureThreshold: 70,         // <70% = potential -1 star
    consecutiveFailuresForDemotion: 2, // 2 failures = -1 star
    maxStarLevel: 5,
    minStarLevel: 1
  };
}
```

### **⭐ Změna hvězd na obrazovce (od E18 bez vlastního okna)**

Do E18 měla změna hvězd vlastní okno (`StarLevelChangeModal`, typ fronty `star_level_change`) a sesazení
čekalo v `pending_star_demotion` na další otevření. **Od E18 je obojí pryč:**
- nová hvězda = změna hvězd uvnitř okna „Výzva splněna“ (`ChallengeDoneWindow`),
- ztracená hvězda = řádek v okně konce měsíce (`MonthRecapWindow`),
- snížení po třetí zahřívací výzvě = klidný řádek se šipkou dolů v okně „Výzva splněna“.

Událost `star_level_changed` dál posílá `StarRatingService` (poslouchají ji jiné části appky), ale **nikdy
neřadí okno**. Stupně: 1★ Novice · 2★ Explorer · 3★ Challenger · 4★ Expert · 5★ Master
(`monthlyChallenge.starLevels.*`).

---

### **1️⃣ Jedna výzva na měsíc – i po dokončení (D-9, 2026-12-07)**

Petr: „dvě výzvy měsíční za jeden měsíc je blbost“. Výzva měsíce je JEDNA, ať je aktivní, nebo už dokončená.

```ts
// ✅ CORRECT – "má tenhle měsíc výzvu?" počítá i dokončenou
MonthlyChallengeService.getChallengeForMonthIncludingCompleted(month)
// ❌ WRONG – dokončení výzvu hned archivuje jako 'completed', aktivní seznam ji nevidí
MonthlyChallengeService.getCurrentChallenge() / getChallengeForMonth(month)
```

**Proč:** start appky (`performStartupLifecycleCheck`), pravidelná kontrola (`checkMonthTransition`) i
generátor (`generateChallengeForCurrentMonth`) se ptaly jen na AKTIVNÍ výzvu. Kdo výzvu dokončil do
10. dne (doba, kdy se ještě generuje) a appku restartoval, dostal druhou výzvu téhož měsíce.

- Správce životního cyklu se ptá přes `challengeOfMonth(month)`; existuje-li výzva, stav je `ACTIVE`
  (aktivní), nebo `COMPLETED` (dokončená) – žádný přechod měsíce, žádné generování.
- Generátor vrátí existující výzvu s `alreadyExisted: true`. `generateChallengeFromPreview` pak NIKDY
  nevolá `initializeChallengeProgress` (ten nuluje pokrok) ani neohlásí „vygenerováno“.
- Hlídá `src/services/__tests__/monthlyChallenge.onePerMonth.test.ts` (restart 9. den po dokončení,
  pravidelná kontrola, generátor, pojistka proti vynulování + kontrola, že měsíc bez výzvy ji dostane).


#### Jeden běh najednou (2026-12-12)

```ts
// ✅ CORRECT – souběžný volající se připojí k běhu, který už jede (jako closingPrevious)
MonthlyChallengeLifecycleManager.initialize()          // initializing
performStartupLifecycleCheck()                          // startupCheck
handleMonthTransition(month)                            // transitioning – jediné místo, které generuje
// ❌ WRONG – druhé initialize()/kontrola vedle první, která ještě běží
```
**Proč:** generátor se zeptá „má měsíc výzvu?“ a pak dělá pomalou práci (baseline, historie). Dva běhy
vedle sebe ve dnech 1–10 tak udělaly dvě výzvy v jednom měsíci. Souběh vznikal: (1) `AppInitializationService`
po vypršení limitu (8 s, na pomalém telefonu reálné) bral pomalý start jako chybu a pustil **druhé**
`initialize()` vedle prvního; (2) každé `initialize()` přidalo posluchač „appka je zase aktivní“ a starý
nikdy neodebralo; (3) ten posluchač pouští kontrolu i při startu (zavřený dialog souhlasu / oprávnění).
- `AppInitializationService.initializeService`: překročený limit **není chyba** – zapíše varování a počká
  na TEN SAMÝ běh. Znovu se spouští jen služba, která opravdu selhala.
- `registerAppStateListener` před přidáním odebere předchozí posluchač.
- Hlídá `src/services/__tests__/monthlyChallengeLifecycle.singleRun.test.ts` (start + aktivní + hodinová
  kontrola naráz = jedna výzva; dvojí `initialize` = jeden posluchač; pomalá služba se nespustí podruhé
  a nehlásí se jako chyba; skutečné selhání se dál opakuje). Negativní kontrola: 5 vrácených oprav, každou chytí.

---

### **🔴 Month-End Challenge Closure (Failure Path)**

Když měsíc skončí a výzva nebyla splněna na 100%, systém ji automaticky uzavře při dalším spuštění aplikace.

```ts
// ✅ CORRECT – otevřené výzvy DŘÍVĚJŠÍCH měsíců (seznam aktivních, měsíc < aktuální)
MonthlyChallengeService.getOpenChallengesBefore(currentMonth)
// ❌ WRONG – vrací jen výzvu AKTUÁLNÍHO měsíce, minulou nikdy nenajde
MonthlyChallengeService.getCurrentChallenge()
```

**Proč (D-13, Petr 2026-12-07):** do 7. 12. 2026 uzavření hledalo „předchozí“ výzvu přes
`getCurrentChallenge()` – a v běžné appce se tak **nikdy nespustilo**: nesplněná výzva zůstala navždy
`active`, hvězdy, série ani okno konce měsíce se nezměnily. Starý test to nechytil, protože právě tohle
hledání podvrhoval; dnes jede přes skutečné hledání (podvrhuje jen uložený seznam). Hlídá
`monthlyChallengeLifecycle.closure.test.ts` (minulý měsíc i při existující výzvě tohoto měsíce – start i
pravidelná kontrola, tichý backlog, archiv před hvězdami, druhá výzva splněného měsíce, souběh).

**Kdy se spouští:**
- Na startu (`performStartupLifecycleCheck`) a při pravidelné kontrole (`checkMonthTransition`) –
  **vždy, ještě než se ptá, jestli tenhle měsíc výzvu má.** Kdo už prosincovou výzvu dostal, má listopad
  pořád uzavřít.
- Start i pravidelná kontrola sdílejí jeden běh (`closingPrevious`) – měsíc se nikdy neuzavře dvakrát.

**Co se uzavře a jak:**
- **Minulý měsíc** (`previousMonth(aktuální)`) → plné uzavření (`closeUnfinishedMonth`), viz flow níže.
- **Starší měsíce** (zásoba z doby chyby, nebo měsíce bez otevření appky) → **tiše** (`closeQuietly`):
  archiv `failed` se skutečným % a 0 XP, ale **žádné okno, žádná změna hvězd ani série** – nikdo nepřijde
  naráz o hvězdy za měsíce, na které si nevzpomene (Petr 2026-12-07). Splněná na 100 % zůstane, jak je.
- **Měsíc, kde už je splněná výzva** (druhá výzva z doby před opravou D-9, `hasCompletedChallengeInMonth`)
  → taky jen tiše: za měsíc, který uživatel vyhrál, žádná hvězda dolů.
- Pořadí od nejstaršího, takže jediné ukázané okno je za minulý měsíc.

**Flow plného uzavření (minulý měsíc):**
1. Načíst progress výzvy
2. Pokud `progress.isCompleted === true` → skip (už bylo zpracováno při dosažení 100%)
3. Pokud `isCompleted === false` → failure path:
   - **NEJDŘÍV archiv** (`failed`, skutečné %, 0 XP) – pak už výzva není otevřená, takže když další krok
     selže (posluchač okna, zápis, zabitá appka), příští start měsíc NEuzavře podruhé (hvězdy ani okno
     se nezopakují; chybějící krok je menší zlo než dvojitý trest)
   - `StarRatingService.updateStarRatingForCompletion()` s reálným `completionPercentage` a `isWarmUp`
   - `GamificationService.updateMonthlyStreak(category, false)` → reset streak na 0
   - Uložit rekapitulaci a emit `monthly_challenge_failed` s `MonthlyChallengeFailureResult`
4. Až potom se řeší výzva aktuálního měsíce (jedna na měsíc – viz výše)

**Zahřívací výzva po přečtení z SQLite (D-13):** řádek dřív vždy vracel `generationReason: 'scheduled'`,
takže zahřívací výzva po restartu ztratila označení (karta bez „zahřívací“, splnění i uzavření podle
pravidel plné výzvy). Důvod se dnes ukládá do JSON `generation_context`; starší řádky pozná
`storedGenerationReason` podle pevné odměny zahřívací výzvy (`WARM_UP_BASE_XP` = 400 XP a 1★ – plná
výzva začíná na 5000). Hlídá `src/services/storage/__tests__/sqliteChallengeStorage.warmUp.test.ts`.

**Ověřeno na simulátoru (2026-12-07):** listopadová výzva (74 %) v prosinci → při startu okno „November
challenge · 74 % · level stays“ s prosincovou výzvou, v databázi `failed`; po restartu se okno neukáže znovu.

**Star Impact podle procenta:**
| Procento | Klasifikace | Dopad na hvězdy |
|----------|------------|-----------------|
| 100% | Úspěch | +1★ (zpracováno ihned, ne při přechodu) |
| 70-99% | Partial | Beze změny, ale počítá se jako consecutive failure |
| <70% | Failure | Při 2 po sobě jdoucích failures → -1★ |

**Okno konce měsíce (`MonthRecapWindow`, od E18):**
- Uzavření uloží rekapitulaci (`pending_month_recap`) a pošle `monthly_challenge_failed`; vrstva
  `ChallengeMomentsLayer` ji ukáže jednou – z události, nebo z úložiště při dalším startu.
- Ukazuje: kolik % (kroužek), „X z Y“ hlavního požadavku, hvězdy (zůstává / klesá), že série měsíců začíná
  znovu (jen když nějaká byla), a novou výzvu měsíce s tlačítkem „Start <měsíc>“.
- Lokalizace: EN/DE/ES (`monthlyChallenge.moments.*`).

**Žádné XP při neúspěchu:** Uživatel nedostane žádné XP za nesplněnou výzvu.

---

### **📈 Real-time Progress Tracking**
```typescript
// MonthlyProgressTracker - real-time pokrok
class MonthlyProgressTracker {
  // Performance optimalizace
  private static CACHE_TTL = 5 * 60 * 1000; // 5 minut
  private static BATCH_WINDOW = 500; // 500ms batching
  
  // Event system pro UI updates
  private static EVENTS = {
    PROGRESS_UPDATED: 'monthly_progress_updated',
    MILESTONE_REACHED: 'monthly_milestone_reached',
    WEEK_COMPLETED: 'monthly_week_completed'
  };
}
```

---

## 🎮 **GAMIFICATION & REWARDS**

### **💰 XP Reward Structure**
Co se skutečně vyplácí (`MonthlyProgressTracker.completeMonthlyChallenge`, opraveno 12. 11. 2026):
- **Base XP**: podle hvězd – plná výzva 5 000 / 7 500 / 12 000 / 17 500 / 25 000, zahřívací 500–2 532
- **Streak Bonus**: +5 / 10 / 15 / 25 % z base XP za 2+ / 4+ / 6+ / 12+ měsíců po sobě (viz výše)
- **Milestone Bonuses**: přesně +50 / +100 / +150 XP za 25 % / 50 % / 75 % – vyplácí se hned při dosažení
- **Žádný „Completion Bonus +20 %“** – ten je jen ve starém, nepoužívaném výpočtu
  (`GamificationService.calculateEnhancedXPReward`); na obrazovce se nesmí slibovat
- Po splnění **plné** výzvy appka zapne násobič 1,5× XP na 12 hodin (pokud neběží jiný a není cooldown)

### **🏆 Achievement Integration**
Monthly challenges se propojují s achievement systémem:
- **Challenge completion** → Achievement progress
- **Star level milestones** → Special achievements
- **Category mastery** → Rare achievement unlocks
- **Perfect months** → Legendary achievements

### **🎯 Milestone System**
Každá výzva má 3 mezicíle pro udržení motivace:
- **25% Progress**: +50 XP milestone reward
- **50% Progress**: +100 XP milestone reward
- **75% Progress**: +150 XP milestone reward
- Částky jsou **pevné**. Do 12. 11. 2026 je násobil „bonus za aktivitu“ (×1,1), který porovnával počet
  aktivních DNÍ s PROCENTEM milníku, takže většina lidí dostávala 55 / 110 / 165 XP. Obrazovka částku
  jmenuje předem, proto musí sedět přesně (`calculateMilestoneXPBonus`, test `monthlyStreak.test.ts`).
- **100% Complete**: Base XP + completion bonus

---

## 🔧 **ADVANCED FEATURES**

### **🌱 WARM-UP vs FULL CHALLENGE SYSTEM (December 2025)**

Systém rozlišuje dva typy výzev podle aktivity uživatele:

#### **📊 Rozhodovací logika**

```
┌─────────────────────────────────────────────────────────────┐
│  Uživatel otevře aplikaci 1. den v měsíci                   │
│                         ↓                                    │
│  Systém zkontroluje: Kolik aktivních dní má uživatel?       │
│                         ↓                                    │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  < 20 aktivních dní  │  ≥ 20 aktivních dní          │    │
│  │         ↓            │           ↓                   │    │
│  │   🌱 WARM-UP         │    ⭐ FULL CHALLENGE          │    │
│  │   CHALLENGE          │                               │    │
│  └─────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

#### **🌱 WARM-UP CHALLENGE (< 20 dnů aktivity)**

**Kdy se aktivuje:**
- Uživatel má méně než 20 aktivních dní v historii
- Nový uživatel bez dat
- Uživatel s mezerami v aktivitě

**Charakteristiky:**

| Vlastnost | Warm-Up Challenge |
|-----------|-------------------|
| **Práh** | < 20 aktivních dní |
| **Kategorie** | Náhodně: HABITS nebo JOURNAL (GOALS ne – viz níže) |
| **Šablona** | Náhodně z `minLevel = 1` šablon |
| **Obtížnost** | Vždy 1⭐ (nejlehčí) |
| **Scaling** | 70 % konzervativních fallback cílů (extra konzervativní) |
| **XP odměna** | Standardní XP za dokončení |
| **Hvězdička** | ❌ **NEDÁVÁ hvězdu obtížnosti** |
| **generationReason** | `'warm_up'` |

**Proč nedává hvězdu:**
- Zabraňuje "gamingu" systému
- Uživatel nemůže získat 5⭐ s lehkými výzvami
- První "pravá" hvězda přijde až po 20+ dnech aktivity

**Náhodná variabilita (December 2025):**
```typescript
// Kategorie - náhodný výběr ze 2, které pohne každý nováček každý den
const beginnerCategories = [HABITS, JOURNAL];
const selected = beginnerCategories[Math.random() * 2];

// Šablona - náhodný výběr z lehkých
const beginnerTemplates = templates.filter(t => t.minLevel === 1);
const selected = beginnerTemplates[Math.random() * count];
```

**Proč ne GOALS (2027-01-01):** warm-up cílů chce dny s pokrokem v cíli, ale cíl, který úvod sám nabízí
(„12 knih za rok“), se pohne jednou za měsíc; kdo cíl přeskočil, nemá v čem postupovat vůbec. Cíle přijdou s plnými
výzvami. Test `monthlyChallenge.firstCategory.test.ts`. Už rozběhnutá výzva se nemění.

#### **⭐ FULL CHALLENGE (≥ 20 dnů aktivity)**

**Kdy se aktivuje:**
- Uživatel má 20 nebo více aktivních dní
- Systém má dostatek dat pro personalizaci

**Charakteristiky:**

| Vlastnost | Full Challenge |
|-----------|----------------|
| **Práh** | ≥ 20 aktivních dní |
| **Kategorie** | Inteligentní výběr (váhy, historie, engagement) |
| **Šablona** | Weighted random s priority, seasonal bonus, anti-repeat |
| **Obtížnost** | 1-5⭐ podle star ratingu uživatele |
| **Scaling** | Personalizované: baseline × star multiplier |
| **XP odměna** | Progresivní: 500-2,532 XP podle ⭐ |
| **Hvězdička** | ✅ Dává hvězdu (success = +1⭐, failure = potenciálně -1⭐) |
| **generationReason** | `'scheduled'` nebo `'manual'` |

**Inteligentní výběr kategorie:**
- User engagement multiplier (0.5-1.5×)
- Recent usage penalty (80%/40%/10% pro poslední 3 měsíce)
- Star level bonus (preference kategorií s prostorem pro růst)
- Data quality bonus (preference kategorií s dostatkem dat)

**Weighted random výběr šablony:**
- Base priority: 65-100 bodů
- Seasonal bonus: +30 bodů
- Anti-repeat penalty: -40 bodů
- Random variance: ±20 bodů

#### **📈 Přechod z Warm-Up na Full**

```
Den 1-19:  Uživatel dostává Warm-Up výzvy
           → Žádné hvězdy, variabilní kategorie, lehké cíle

Den 20+:   Uživatel přechází na Full výzvy
           → Plná personalizace, hvězdy, progresivní obtížnost
```

**Praktický příklad:**
```
Měsíc 1 (5 aktivních dní):   🌱 Warm-Up: Habits → Consistency Master (1⭐)
Měsíc 2 (12 aktivních dní):  🌱 Warm-Up: Journal → Gratitude Guru (1⭐)
Měsíc 3 (22 aktivních dní):  ⭐ Full: Habits → Streak Builder (2⭐) ← První hvězda!
Měsíc 4 (25 aktivních dní):  ⭐ Full: Journal → Reflection Expert (3⭐)
```

#### **🔧 Technická implementace**

**Threshold konstanta:**
```typescript
// userActivityTracker.ts
private static readonly WARM_UP_THRESHOLD = 20; // zvýšeno ze 14 (commit d8ca23f)

// Rozhodování
isFirstMonth: context.totalActiveDays < this.WARM_UP_THRESHOLD // < 20 dní = warm-up
```

**Star blocking v starRatingService.ts:**
```typescript
if (isWarmUp) {
  console.log('⚠️ Warm-up challenge - NO star progression');
  return {
    ...historyEntry,
    reason: 'warm_up',
    newStars: previousStars // Beze změny
  };
}
```

**Lokalizace:**
| Jazyk | Prefix |
|-------|--------|
| EN | "Warm-Up" |
| DE | "Aufwärmen" (E32 – dřív „Aufwärm-Challenge" vedle „Herausforderung") |
| ES | "Calentamiento" |

---

### **🎲 Template Selection Algorithm**  
Inteligentní výběr výzev na základě:
- **User engagement** v kategorii (priorita aktivnějších kategorií)
- **Recent usage penalty** (vyhýbání opakování)
- **Star level bonus** (preference kategorií s prostředními stars)
- **Data quality bonus** (preference kategorií s dostatečnými daty)
- **Seasonal preferences** (specifické měsíce roku)

### **⚡ Performance Optimizations**
- **Caching system**: 5-minutový TTL na všechny baseline calculations
- **Batch processing**: 500ms okno pro groupování XP updates
- **Lazy loading**: Challenge generation až při prvním zobrazení
- **Background sync**: Automatické generování 1. den v měsíci

### **🔄 Fallback & Error Handling**
Robustní fallback systém zajišťuje vždy funkční výzvy:
- **Baseline failure**: Fallback na konzervativní default hodnoty
- **Template failure**: Fallback na nejjednodušší habits template
- **Star calculation error**: Fallback na 1⭐ obtížnost
- **Storage errors**: Fallback na in-memory calculations

---

## 💾 **DATA STORAGE ARCHITECTURE**

### **AsyncStorage Structure**
```typescript
// Klíče pro uložení dat
STORAGE_KEYS = {
  MONTHLY_CHALLENGES: 'monthly_challenges',
  USER_STAR_RATINGS: 'user_star_ratings', 
  MONTHLY_BASELINES: 'monthly_baselines',
  CHALLENGE_PROGRESS: 'monthly_challenge_progress',
  CHALLENGE_HISTORY: 'monthly_challenge_history_${userId}'
};
```

### **Data Migration System**
Automatické migrace při updates:
- **Version tracking** pro backward compatibility
- **Safe fallbacks** při corrupted data
- **Data validation** před použitím
- **Cleanup routines** pro old data

---

## 🚀 **DEPLOYMENT & LIFECYCLE**

### **📅 Monthly Generation Schedule**
- **Trigger**: 1. den každého měsíce při prvním otevření aplikace
- **Background check**: Denní kontrola potřeby generování  
- **Manual generation**: Dev/debug možnost force refresh
- **Archive system**: Ukládání completed challenges pro historii

### **📊 Analytics & Monitoring**  
Systém sleduje klíčové metriky:
- **Completion rates** podle star levels
- **Category preferences** uživatelů
- **Difficulty progression** trends
- **XP distribution** analysis
- **User engagement** patterns

### **🛡️ Anti-Abuse Protection**
Ochrana proti zneužití systému:
- **Cooldown periods**: Zabránění spam generování
- **Validation checks**: Realistic target values
- **Progress verification**: Anti-cheat measures
- **Rate limiting**: Ochrana před excessive API calls

---

## ⚙️ **CONFIGURATION & CUSTOMIZATION**

### **🔧 Template Management**
Snadné přidání nových výzev:
```typescript
// Přidání nového template
const NEW_TEMPLATE: MonthlyChallengeTemplate = {
  id: 'unique_template_id',
  category: AchievementCategory.HABITS,
  title: 'Template Title',
  description: 'What user needs to accomplish',
  baselineMetricKey: 'relevant_baseline_metric',
  baselineMultiplierRange: [1.05, 1.25], // Min/max scaling
  // ... requirements and bonuses
};
```

### **⚙️ Difficulty Tuning**
Obtížnost se ladí per šablona přes `baselineMultiplierRange` (N-3.3):
```typescript
// Šablona definuje rozsah; hvězdy se do něj mapují lineárně
baselineMultiplierRange: [1.05, 1.25], // 1⭐ = +5 % … 5⭐ = +25 %
// multiplier(hvězda) = min + (hvězda − 1) / 4 × (max − min)
// Širší/vyšší range = těžší šablona (např. Bonus Hunter [1.20, 1.40])
```
Druhá páka: minima per tracking klíč a stropy (dny v měsíci, 3×dny u quality,
návyky×týdny u variety) v `monthlyChallengeService.ts`.

### **🎯 Category Priority Adjustment**
```typescript
// Úprava preferencí kategorií
const CATEGORY_BASE_WEIGHTS = {
  [HABITS]: 100,        // Highest priority (most fundamental)
  [JOURNAL]: 95,        // Core self-reflection  
  [CONSISTENCY]: 90,    // Multi-feature engagement
  [GOALS]: 85          // Achievement-focused
};
```

---

## 🧪 **TESTING & QUALITY ASSURANCE**

### **📋 Test Coverage Areas**
- **Baseline calculation accuracy**: Všechny metriky správně počítané
- **Star progression logic**: Správná +1/-1 star logika
- **Challenge generation**: Všechny templates funkční
- **Progress tracking**: Real-time updates přesné
- **XP calculations**: Správné odměny a bonusy
- **Edge case handling**: New users, missing data, corrupted storage

### **🎯 Success Metrics**
- **Completion Rate**: 70-85% podle star level
- **User Engagement**: 80%+ users dokončí alespoň 1 výzvu za 3 měsíce  
- **Difficulty Progression**: Smooth progression napříč star levels
- **Category Balance**: Žádná kategorie >40% všech generovaných výzev
- **Performance**: <100ms pro challenge generation, <50ms pro progress updates

---

## 📅 **CALENDAR COLOR ADAPTATION SYSTEM**

### **🎨 Adaptive Visual Feedback (August 9, 2025)**

**Problem Solved**: Calendar colors now adapt to challenge intensity and use real daily data instead of fake estimates.

### **🔧 Technical Implementation**

#### **Challenge-Adaptive Daily Targets**
```typescript
// Calculate daily target based on challenge requirements
const dailyTarget = calculateDailyTarget(challenge.requirements);
const completionPercentage = actualProgress / dailyTarget;

// Adaptive color mapping - Final thresholds (User Optimized)
if (completionPercentage >= 0.91) return 'perfect'; // 91%+ = Perfect Day
if (completionPercentage >= 0.51) return 'good';   // 51-90% = Good Progress  
if (completionPercentage >= 0.10) return 'some';   // 10-50% = Some Activity
return 'none'; // <10% = No meaningful activity
```

### **🎯 Final Percentage Thresholds (User Optimized)**

| Activity Level | Percentage Range | Visual Representation | Star Badge |
|----------------|------------------|----------------------|------------|
| **Perfect Day** | 91%+ | Full category color | ★ Gold star |
| **Good Progress** | 51-90% | Category color + 80% opacity | None |
| **Some Activity** | 10-50% | Category color + 40% opacity | None |
| **No Activity** | <10% | Gray background (#F3F4F6) | None |

### **🎭 Visual Legend Mapping**
```
🟢 Perfect Day (91%+) - Full intensity, star badge ★
🟡 Good Progress (51-90%) - Medium intensity  
🔹 Some Activity (10-50%) - Light intensity
⚫ No Activity (<10%) - Gray background
```

### **📊 Example Challenge Scenarios**

#### **Light Challenge Example**
- **18 habits/30 days = 0.6 habits/day target**
- 1 habit completed = 166% → **Perfect Day ★**
- 0.5 habits = 83% → **Good Progress**
- 0.1 habits = 17% → **Some Activity**

#### **Intense Challenge Example**  
- **90 habits/30 days = 3 habits/day target**
- 3+ habits = 100%+ → **Perfect Day ★**
- 2 habits = 67% → **Good Progress**  
- 1 habit = 33% → **Some Activity**
- 0 habits = 0% → **No Activity**

### **🔄 Real Data Integration**

**Data Source**: Daily snapshots loaded directly from MonthlyProgressTracker instead of fake weekly estimates

```typescript
// Load real daily snapshots (not fake estimates!)
const dailySnapshot = dailySnapshots[dateString];
const dailyContributions = dailySnapshot?.dailyContributions || {};
```

**Benefits**:
- ✅ **Accurate representation** of actual daily progress
- ✅ **Challenge-specific intensity** based on requirements
- ✅ **Real-time calendar updates** when habits completed
- ✅ **User-friendly thresholds** optimized for encouragement

### **🎨 Color System Architecture**

**Category Colors with Adaptive Opacity**:
```typescript
switch (intensity) {
  case 'perfect':  // Full category color (100% opacity)
    backgroundColor = categoryColor;
    break;
  case 'good':     // Medium intensity (80% opacity)  
    backgroundColor = categoryColor + '80';
    break;
  case 'some':     // Light intensity (40% opacity)
    backgroundColor = categoryColor + '40';
    break;
  default:         // No activity (gray)
    backgroundColor = '#F3F4F6';
}
```

**Category Color Mapping**:
- 🟢 **Habits**: #22C55E (Green)
- 🔵 **Journal**: #3B82F6 (Blue)  
- 🟡 **Goals**: #F59E0B (Orange)
- 🟣 **Consistency**: #8B5CF6 (Purple)

### **📊 Weekly Breakdown Progress Calculation**

**Problem Solved**: Weekly progress % now reflects actual goal completion instead of just "active days"

#### **Intelligent Weekly Target Distribution**
```typescript
// Calculate week-specific target based on month structure
const monthTotalDays = getDaysInMonth(challenge.startDate);
const weekDays = week.length; // Usually 7, but first/last week might be partial
const weeklyTarget = (monthlyTarget * weekDays) / monthTotalDays;

// Example: 90 habits/month, 30 days total
// Week 1 (7 days): 90 * 7/30 = 21 habits target  
// Week 2 (7 days): 90 * 7/30 = 21 habits target
// Week 5 (2 days): 90 * 2/30 = 6 habits target (partial week)
```

#### **Real Progress Percentage Calculation**
```typescript
// Sum actual contributions for the week
const weekActualProgress = week.reduce((sum, day) => {
  const dailyContributions = day.contributions || {};
  return sum + Object.values(dailyContributions).reduce((a, b) => a + b, 0);
}, 0);

// Calculate true completion percentage (can exceed 100%)
const weekProgress = Math.round((weekActualProgress / weeklyTarget) * 100);

// Examples with 21 habits weekly target:
// 10 habits completed = 48%
// 21 habits completed = 100% 
// 25 habits completed = 119%
// 84 habits completed = 400% (if completed all month in first week)
```

#### **Enhanced Weekly Breakdown Display**
```
Week 1: 5/7 active | 2 some | 2 good | 1 perfect | 119%
Week 2: 3/7 active | 1 some | 1 good | 1 perfect | 67%  
Week 3: 7/7 active | 1 some | 3 good | 3 perfect | 156%
```

**Display Components**:
- **Active Count**: `{activeDays}/{totalDays} active` - How many days had any activity
- **Intensity Breakdown**: `{some} some | {good} good | {perfect} perfect` - Quality distribution  
- **True Progress**: `{actualProgress}%` - Actual completion vs weekly target (no cap at 100%)

#### **Benefits of New System**:
- ✅ **Accurate progress tracking** - Reflects real goal completion, not just "was I active"
- ✅ **Motivation for overachievers** - Can see 200%+ weeks when exceeding targets
- ✅ **Proper week comparison** - Week with 7 "some" days shows lower % than week with 7 "perfect" days
- ✅ **Partial week handling** - First/last weeks get proportional targets
- ✅ **Visual feedback** - Color-coded intensity breakdown shows effort quality

### **⭐ 9. Consistency Writer Star-Based Entry Requirements (September 2025)**

**Problem**: Consistency Writer had uniform 1-entry-per-day requirement regardless of star level, making difficulty progression too shallow.

**Solution**: Implemented star-based daily entry requirements where star level = entries required per day.

#### **Technical Implementation**

**Real-time Entry Counting System**:
```typescript
// Cache variables for tracking daily entries
private static todayJournalEntriesCount: number = 0;
private static journalCountDate: string = '';

// Increment on each journal entry  
if ((source === XPSourceType.JOURNAL_ENTRY || source === XPSourceType.JOURNAL_BONUS) && amount > 0) {
  this.incrementTodayJournalCount();
}
```

**Star-Based Streak Logic**:
```typescript
// Get challenge star level and calculate required entries
const starLevel = challenge?.starLevel || 1;
const requiredEntriesPerDay = starLevel; // 1⭐=1 entry, 5⭐=5 entries

// Only count streak when daily requirement is met
const todayJournalCount = this.countTodayJournalEntries(todayString);
if (todayJournalCount < requiredEntriesPerDay) {
  return 0; // Not enough entries for star level requirement
}
```

**Dynamic Challenge Description** (localized since July 2026 — N-3.7):
```typescript
// Update description based on star level when generating challenge (i18n, EN/DE/ES)
description: template.id === 'journal_consistency_writer'
  ? t('help.challenges.templates.journal_consistency_writer.descriptionDynamic', { count: starLevel })
  : template.description,
```

**Monthly Limit Safeguard**:
```typescript
// Prevent daily streak targets from exceeding days in month
if (this.isDailyStreakTrackingKey(template.requirementTemplates[0]?.trackingKey)) {
  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  
  const maxDays = fairCeiling(daysInMonth, starLevel); // od 2026-12-23, viz 3a
  if (target > maxDays) {
    target = maxDays;
  }
}
```

#### **User Experience Examples**

**1⭐ Consistency Writer (Beginner)**:
- Target: 26 consecutive days
- Daily requirement: 1 journal entry
- Description: "Journal every single day with 1 entry per day..."

**5⭐ Consistency Writer (Master)**:
- Target: 30 consecutive days  
- Daily requirement: 5 journal entries
- Description: "Journal every single day with 5 entries per day..."

#### **Benefits**

- ✅ **True difficulty progression** - Each star level meaningfully harder
- ✅ **Clear user communication** - Description shows exact requirements
- ✅ **Real-time validation** - System counts entries and validates requirements
- ✅ **Monthly boundary safety** - Cannot exceed calendar month limitations
- ✅ **Cache-optimized** - Synchronous counting for performance

#### **Files Modified**
- `monthlyProgressTracker.ts` - Added star-based streak logic and entry counting
- `monthlyChallengeService.ts` - Added dynamic description and monthly limit safeguard
- `technical-guides:Monthly-Challenges.md` - Documentation update

### **📅 10. Monthly Limit Safeguard System (September 2025)**

**Problem**: Daily tracking challenges could theoretically generate targets exceeding calendar month limitations (e.g., 35 consecutive days in 30-day month).

**Solution**: Implemented comprehensive monthly limit safeguard system with precise date calculation.

### **🎲 11. Weighted Random Template Selection Fix (October 2025)**

**Problem**: Template selection was deterministic (always highest priority), causing same challenges to repeat monthly despite having 12+ different challenge types.

**Root Cause Analysis**:
```typescript
// ❌ BEFORE: Deterministic selection (always same result)
const selectedTemplate = finalTemplatePool.reduce((best, current) =>
  current.priority > best.priority ? current : best
);

// Results in:
// - Consistency Master ALWAYS wins in Habits category (priority: 100)
// - Perfect Month ALWAYS wins in Consistency category (priority: 100)
// - Other templates with lower priority NEVER selected
// - User gets same challenge month after month
```

**Impact**:
- **0% variety** - Same templates dominated their categories
- **User frustration** - "Why do I always get Consistency Master?"
- **Wasted content** - 8 out of 12 challenge types effectively unused
- **Anti-repeat system ineffective** - Even with -40 penalty, deterministic selection ignored it

**Solution**: Implemented weighted random selection with variance

```typescript
// ✅ AFTER: Weighted random selection (variety + respect for priority)
const weightedTemplates = finalTemplatePool.map(template => {
  let weight = template.priority; // Base: 65-100

  // Seasonal bonus: +30 for relevant months
  if (template.seasonality?.includes(currentMonth)) weight += 30;

  // Anti-repeat penalty: -40 for recently used
  if (previousTemplateIds.includes(template.id)) weight -= 40;

  // Random variance: ±20 points
  const randomVariance = (Math.random() - 0.5) * 40;
  weight = Math.max(0, weight + randomVariance);

  return { template, weight };
});

// Select highest weighted (but now with randomness)
const selected = weightedTemplates.sort((a, b) => b.weight - a.weight)[0];
```

**Selection Probability Examples (Habits in October)**:

| Template | Old System | New System |
|----------|-----------|-----------|
| Consistency Master (priority 100, seasonal) | **100%** ✓ | ~40-50% |
| Streak Builder (priority 90) | **0%** ✗ | ~25% |
| Variety Champion (priority 85) | **0%** ✗ | ~15% |
| Bonus Hunter (priority 75) | **0%** ✗ | ~10-20% |

**Key Features**:
- **Priority still matters** - Higher priority = higher chance, but not guaranteed
- **Seasonal boost** - +30 weight for seasonally relevant challenges
- **Anti-repeat protection** - -40 weight penalty for recently used templates
- **Random variance** - ±20 points ensures unpredictability
- **Variety guaranteed** - Even highest priority has only ~50% max chance

**Real-world Example**:
```
User in October 2025:
Before fix: Consistency Master (100% chance)
After fix:  45% Consistency Master, 25% Streak Builder, 15% Variety, 15% Bonus Hunter
```

**Benefits**:
- ✅ **True variety** - Users experience all 12 challenge types over time
- ✅ **Respects design** - Priority still influences selection (weighted)
- ✅ **Seasonal relevance** - October still favors back-to-school challenges
- ✅ **Anti-repeat works** - Recently used templates effectively discouraged
- ✅ **User engagement** - Fresh challenges maintain interest

**Files Modified**:
- `monthlyChallengeService.ts` - Replaced deterministic reduce with weighted random
- `technical-guides:Monthly-Challenges.md` - Added "Weighted Random Template Selection" section

**Debug Logging Added**:
```typescript
console.log('🎲 Template selection weights:', weightedTemplates.map(w => ({
  id: w.template.id,
  priority: w.template.priority,
  finalWeight: Math.round(w.weight),
  seasonal: w.isSeasonal,
  recent: w.wasRecentlyUsed
})));
```

#### **Technical Implementation**

**Target Month Awareness**:
```typescript
// Pass target month through the entire chain
generateChallengeParameters(template, userBaseline, starLevel, isFirstMonth, targetMonth)
  → createPersonalizedRequirements(template, userBaseline, starLevel, targetMonth)  
    → calculateTargetFromBaseline(template, userBaseline, starLevel, fallback, targetMonth)
```

**Precise Monthly Calculation**:
```typescript
// Support for February and leap years
if (targetMonth) {
  const [year, month] = targetMonth.split('-').map(Number);
  daysInMonth = new Date(year, month, 0).getDate(); // Accurate for all months
} else {
  // Fallback to current month
  const currentDate = new Date();
  daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
}

if (target > daysInMonth) {
  warnings.push(`Daily streak target ${target} exceeds days in ${monthName} (${daysInMonth}), capping at ${daysInMonth}`);
  target = daysInMonth;
}
```

**Protected Tracking Keys**:
- `daily_journal_streak` (Consistency Writer)
- `habit_streak_days` (Streak Builder)  
- `daily_goal_progress` (Progress Champion)
- `daily_engagement_streak` (Engagement King)
- `triple_feature_days` (Triple Master)
- `perfect_days` (Perfect Month)

#### **Monthly Limits by Calendar**
- **February (non-leap)**: Max 28 days
- **February (leap year)**: Max 29 days  
- **April, June, September, November**: Max 30 days
- **January, March, May, July, August, October, December**: Max 31 days

#### **Benefits**
- ✅ **Calendar compliance** - Never exceeds actual month duration
- ✅ **Leap year support** - Correctly handles February 29th
- ✅ **Automatic capping** - Targets reduced with warnings
- ✅ **Cross-timezone safe** - Uses target month, not current date
- ✅ **Challenge validity** - All daily challenges remain achievable

#### **Files Modified**
- `monthlyChallengeService.ts` - Added monthly limit logic and target month threading
- `technical-guides:Monthly-Challenges.md` - Documentation with monthly limits marked

---

### **📊 Balance Score - Algoritmus a vysvětlení**

Balance Score měří, jak rovnoměrně uživatel využívá všechny funkce aplikace. Používá se jako požadavek ve výzvě "Balance Expert" (kategorie Consistency, min. 4⭐).

**Jak se počítá (E32):**
1. Do 7 aktivních dní výzvy (`BALANCE_MIN_ACTIVE_DAYS`) je skóre 0 a obrazovka ukazuje „měřím" (R3)
2. Načtou se XP transakce od začátku výzvy (`challengeFrom`) do dneška
3. XP se seskupí **netto** do tří oblastí: habits, journal, goals (bonusy a milníky ke své
   oblasti, undo odečítá, oblast nikdy pod 0). Odměny za výzvy a trofeje se ignorují.
4. Zjistí se, která oblast má nejvyšší % podíl, a skóre podle tabulky (nic nevydělaného = 0):

| Max. oblast (% celku) | Balance Score |
|---|---|
| ≤ 50% | 1.0 (perfektní) |
| 50-60% | 1.0 → 0.75 (lineární pokles) |
| 60-100% | 0.75 → 0.0 (strmější pokles) |

**Příklady:**
- Habits 40%, Journal 35%, Goals 25% → max 40% → Score: 1.0
- Habits 55%, Journal 25%, Goals 20% → max 55% → Score: ~0.875
- Habits 80%, Journal 10%, Goals 10% → max 80% → Score: ~0.375

Baseline (`UserActivityTracker.calculateBalanceScore`) používá od E32 TUTÉŽ funkci
(`challengeMetrics.balanceScore(xpByArea(...))`) – dřív měla vlastní vzorec (odchylka od 1/3),
takže cíl a pokrok mluvily jinými čísly. Na obrazovce body ze 100, bez %.

**Soubory:** `challengeMetrics.ts` → `xpByArea()`, `balanceScore()`, `activeDaysSince()`; `monthlyProgressTracker.ts` → `calculateBalanceScore()`

---

*Tato dokumentace je living document - aktualizuje se s rozšiřováním Monthly Challenge systému*