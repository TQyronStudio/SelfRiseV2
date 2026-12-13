# SelfRise V2 Achievements System - Complete Guide

*Úplný průvodce systémem odznáčků pro majitele i vývojáře*

---

## 🚨 PRODUCTION FIX 0 — Mrtvé evaluátory: 35+ podmínek nikdy nesplnitelných (červenec 2026)

**Problém**: ~polovina achievementů se NIKDY nemohla odemknout — jejich podmínky trvale
vyhodnocovaly 0, přestože data existovala:

1. **⭐🔥👑 milestone countery** (`journal_star_count`, `journal_flame_count`,
   `journal_crown_count` — 21 podmínek: First Star, Flame Collector, Crown Royalty…)
   neměly case v `getCountValueForAchievement` → default → 0. Data přitom celou dobu
   žila ve streak_state (starCount/flameCount/crownCount).
2. **Streak podmínky** v katalogu používají AKTIVITNÍ sources (`habit_completion`,
   `journal_entry`, `goal_progress_consecutive_days`, `journal_bonus_streak`,
   `journal_golden_bonus_streak`), ale `getStreakValueForAchievement` matchoval jen
   `habit_streak`/`journal_streak` — názvy, které katalog nikde nepoužívá → 12 streak
   achievementů mrtvých (Streak Champion, Century Streak, Eternal Gratitude, Bonus Week…).
3. **`getPercentageValue`** byl `return 0` placeholder → Balanced Life mrtvý.
4. Pro Bonus Week / Golden Bonus Streak kalkulátor vůbec neexistoval — přidán
   `getBonusJournalDayStreak(minBonusPerDay)` (po sobě jdoucí dny s ≥N bonus záznamy;
   běh může končit dneškem nebo včerejškem).

**Opravy**: nové case v obou dispatch switchích (aktivitní názvy mapované na streak
kalkulátory, legacy názvy zachovány jako aliasy), countery čtené ze streak state,
percentage → `getHabitXPRatio` (0–100). `await import()` v achievementService nahrazeno
`require()` (projektová konvence „for Jest compatibility").

**Regresní síť**: `src/services/__tests__/achievementEvaluation.test.ts` — **jeden test
na každý achievement v katalogu** prohání skutečnou podmínku z katalogu přes reálné dispatch
switche (data mocky nenulové). Podmínka, která spadne do mrtvého defaultu, shodí test
pojmenovaný přímo po achievementu. **Pravidlo pro nové achievementy: přidáš-li nový
`source`, MUSÍ dostat handler — jinak tenhle test neprojde. To je záměr.**

---

## 🚨 PRODUCTION FIX 1 — Počítání dokončení ze stavu storage, ne z XP transakcí (audit F2, 2026-07-16)

**Problém (nález N-2.1)**: count podmínky s XP zdrojem (`habit_completion`,
`goal_completion`) počítaly KLADNÉ XP transakce — reverze (odškrtnutí návyku,
vrácení cíle) zapisují záporné transakce, které count nikdy nesnížil.
U cílů (GOAL_COMPLETION je záměrně exempt z limitů i rate-limitu) šlo
legendary „Achievement Unlocked" (10 dokončení) vytočit togglováním
JEDNOHO cíle.

**Fix**: `evaluateCondition` count větev směruje `goal_completion` →
`getCompletedGoalsCount()` (stav `status === 'completed'` ze storage)
a `habit_completion` → `getHabitCompletionsCount()` (reálné completion
řádky, včetně bonusových; smazání completionu počítadlo sníží).
**Rozšíření (audit F2c, N-2.6)**: `journal_entry` → `getTotalJournalEntries()`
— VŠECHNY zápisy ze storage; transakční count viděl jen zápisy 1-3 každého
dne (pozice 4-13 nesou source `journal_bonus`/`journal_bonus_milestone`,
14+ transakci vůbec nevytvoří) a smazané zápisy neodečítal.

**Související sémantika (N-2.2)**: `habit_creation` count je KUMULATIVNÍ
(„vytvořeno celkem") — `countCreatedTotal()` počítá i soft-smazané návyky
(`is_archived = 1`). Habit Builder tak nefunguje jako duplikát Seven
Wonder (7 současně aktivních).

**Regresní testy**: Group C v `achievementEvaluation.test.ts` — toggle
scénář (10 kladných transakcí + 1 dokončený cíl ⇒ count 1), pokles countu
po reverzi, kumulativní creation count.

---

## 🏆 Sbírky trofejí a jejich bonus (říjen 2026)

**Co bylo špatně**: 4 z 8 sbírek (`habits-master`, `journal-sage`, `epic-hunter`, `time-master`)
čekaly na trofeje smazané z katalogu, takže nešly dokončit (Time Master pak E29 zrušila úplně), a bonus XP se jen ukazoval —
žádný kód ho nevyplácel. Obrazovka tak slibovala 1 775 XP, které nikdo nikdy nedostal.

**Jediný zdroj pravdy**: `src/constants/trophyCollections.ts` (obrazovka i výplata).

**Výplata**: `TrophyCollectionService.payCompletedCollections()`, volaná z
`AchievementService.updateUserAchievements` — tudy projdou všechny tři cesty odemčení.
Kdo sbírku dokončil dávno, dostane bonus při další kontrole achievementů.

```typescript
// ✅ CORRECT: vyplaceno = existuje XP transakce se source_id `trophy_collection:<id>`
// ❌ WRONG: zvláštní příznak „vyplaceno“ v AsyncStorage / jiné tabulce
```
**Proč**: transakce JE platba. Zapíše se atomicky s XP a reset dat smaže obojí, takže se
stav „vyplaceno“ nemůže rozejít s XP. `skipLimits: true`, protože jde o slíbenou jednorázovou
částku. Trofeje se neodebírají, takže se bonus nikdy nevrací.

**Regresní testy**: `src/services/__tests__/trophyCollections.test.ts` (proti skutečné SQLite
a skutečnému `addXP`): každé id sbírky musí být v katalogu, výplata jen jednou i při souběhu,
opakování po odmítnutí, napojení na `updateUserAchievements`, společný limit velikosti cíle
v onboardingu a formuláři. (Mega Dreamer a Million Achiever E29 vyřadila.) Negativní kontrola: 7 záměrných chyb, každá test shodí.

---

## 🏛️ Síň trofejí – jedna místnost (migrace E19, 2026-12-06)

Obrazovka `/achievements` = `TrophyRoomPage` (`src/components/achievements/`). Shora: počet a vzácnosti,
Nedávné, Blíží se, Sbírky (list sbírky), Věrnostní cesta, zeď všech trofejí s hledáním a filtry, list trofeje.
Pravidla: `src/services/achievements/trophyRoom.ts` (test `__tests__/trophyRoom.test.ts`), data: `useTrophyRoom`.

```typescript
// ✅ CORRECT – tajná trofej je tajná všude, dokud není odemčená
const name = isHiddenTrophy(x) ? t('achievements.room.secret') : t(x.achievement.nameKey);
// ❌ WRONG – skutečné jméno v hledání, v popisku pro čtečku nebo na věrnostní cestě
```
**Proč:** kouzlo tajné trofeje je překvapení. Revize E19 našla únik právě tam, kde ho nikdo nečeká –
`loyalty-master` je tajná a věrnostní cesta četla její jméno i cíl 1000 dní. Teď `loyaltyRoad` vrací `hidden`
a `nextHidden` a cesta ukazuje „?“.

```typescript
// ✅ CORRECT – počet z katalogu, průběh hromadně
roomCount(all).total            // = CORE_ACHIEVEMENTS.length (51 od E29)
AchievementService.calculateAllProgressRealTime()   // jednou pro celou místnost
// ❌ WRONG – „/51“ napsané v kódu; průběh počítaný v každé kartě
```

- **Datum odemčení** = první událost odemčení (`getUnlockEvents`). Trofej odemčená dřív, než appka data
  ukládala, je odemčená bez data (v Nedávných na konci, v listu jen „Unlocked“).
- **„Kdy“:** dnes / včera / 2–6 dní / týdny (7–34 dní) / starší = datum (`whenUnlocked`).
- **Blíží se** = jen zamčené s průběhem > 0, nikdy tajná; bez nich sekce není.
- **Věrnostní cesta:** číslo = `LoyaltyService.getLoyaltyData().totalActiveDays` (stejné, jaké počítají věrnostní
  trofeje); dosažená zastávka = odemčená trofej.
- **Sbírky:** `collectionStates` z `trophyCollections.ts`; bonus vyplácí `TrophyCollectionService`, obrazovka ho jen ukazuje.
- **Obnova:** při návratu na obrazovku a po `achievementUnlocked`; otevřený list drží id, takže ukáže čerstvý stav.
- **Splněná, ale zamčená (E29d, 2026-12-12):** `dueForUnlock(trophies)` = zamčené s průběhem ≥ 100 %.
  `useTrophyRoom` je po načtení pošle do `runBatchAchievementCheck({ achievementIds, forceUpdate: true })`
  (bez čekání); odemknou se se svou běžnou oslavou a `achievementUnlocked` místnost obnoví. Vzniká to, když
  laťka klesne pod to, co uživatel už má (E29: Balance Master 10 → 9), nebo když se splní podmínka bez akce,
  která trofeje kontroluje (stáří cíle E29c, věrnostní dny). Kontroluje se jen tahle hrstka id a jen když
  nějaká je; podmínka, která ve skutečnosti splněná není, zůstane zamčená (žádná smyčka – bez odemčení
  žádná událost). Ověřeno na emulátoru: smazaný Balance Master → otevření místnosti → 19/51, „Today“.
- Texty: `achievements.room.*` (EN/DE/ES, test `trophyRoomCopy.test.ts`); názvy vzácností zůstávají anglicky.

**⚠️ Nebezpečné zóny:**
- Hlavička zdi je **prvek** v `ListHeaderComponent`, ne komponenta – komponenta by se při každém písmenu
  znovu připojila a hledání by ztratilo kurzor.
- Buňka zdi má přesnou šířku čtvrtiny (ne `flex` + `gap`) – jinak se neúplná poslední řada rozjede z mřížky.
- Na zdi se nic neanimuje po buňkách (slabší Android).
- `calculateAllProgressRealTime` chyby polyká a vrací `{}` – místnost pak ukáže 0 % a skryje „Blíží se“.

**Testování na zařízení:** hledání (kurzor zůstává; tajnou nenajdeš jejím jménem), filtry + řazení, list trofeje
(zamčená s průběhem, odemčená s datem, tajná „?“), list sbírky, konec věrnostní cesty („?“), tmavý režim.

---

## 🏛️ Katalog 51 trofejí (E29, 2026-12-12)

Schválený katalog: `achievements-rework-plan.md` (Petr 2026-10-31). Plán a stav: karta E29 v `design-migration-plan.md`.
Z 75 trofejí zbylo 51; 24 bylo vyřazeno (duplicity, nedosažitelné, trofeje za „velké číslo" v cíli).

```typescript
// ✅ CORRECT – XP vždy z vzácnosti
xpReward: ACHIEVEMENT_XP_REWARDS[AchievementRarity.EPIC], // 200 XP
// ❌ WRONG – vlastní částka u jedné trofeje (dřív 75/125/750/1500/2000 XP)
xpReward: 750,
```
**Proč:** vzácnost je jediná řeč, kterou uživatel vidí (barva, oslava). Když dvě epické trofeje platí jinak,
vzácnost lže. Hlídá `src/constants/__tests__/achievementCatalog.test.ts` (počty 8/15/14/14, XP, texty v EN/DE/ES).

```typescript
// ✅ CORRECT – věrnostní milníky se odvozují z katalogu
LoyaltyService.LOYALTY_MILESTONES   // = trofeje se source 'loyalty_total_active_days', seřazené podle dnů
// ❌ WRONG – druhý ručně psaný seznam milníků s vlastními XP a názvy
```
**Proč:** dřív žily dva seznamy vedle sebe (katalog + `LOYALTY_MILESTONES` s jinými XP). Vyřazení trofeje
v jednom by ve druhém nechalo milník, který nic neodemkne.

```typescript
// ✅ CORRECT – vyřazené id je v RETIRED_TROPHY_IDS a nikdy se nevrátí
// ❌ WRONG – „oživit" vyřazené id s novým významem
```
**Proč:** uložená data starších verzí to id mohou pořád mít (úklid E29b). Staré id s novým významem by
odemklo trofej, kterou uživatel nezískal.

- **Sbírky** (`trophyCollections.ts`): Time Master zrušena; Epic Hunter má `loyalty-century-user` místo `dedicated-user`.
  Kdo sbírku už dostal, bonus mu zůstává (je to XP transakce).
- **Texty** vyřazených trofejí jsou smazané ze všech jazyků; test hlídá, že se nevrátí.
- **Handlery** zdrojů, které používaly jen vyřazené trofeje (`daily_habit_variety`, `app_usage_days`,
  `goal_target_value`…), zůstávají – jsou to obecné čtečky dat, nic neodemykají.

### Stáří cíle (E29c)

```typescript
// ✅ CORRECT – splněný cíl se do trofejí počítá, až je od založení starý aspoň 7 dní (kalendářních, místně)
AchievementIntegration.getCompletedGoalsCount()   // → isGoalOldEnoughForTrophies(goal.createdAt, today())
// ❌ WRONG – počítat každý splněný cíl / měřit stáří v okamžiku splnění
```
**Proč:** bez toho jde „splnit“ cíl o hodnotě 1 za pár vteřin a vybrat Goal Getter až Achievement Unlocked
během minuty (Petr 2026-10-31). Stáří se měří **dnes**, ne při splnění: cíl splněný 2. den se započítá v den,
kdy mu je 7 dní (Petr 2026-12-12). Týká se jen `goal_completion` (Goal Getter 1, Goal Achiever 3,
Goal Champion 5, Achievement Unlocked 10); First Vision (založení) a Progress Tracker (série) ne. **XP se
nemění** – `getCompletedGoalsCount` čtou jen trofeje.
- Cíl bez čitelného data založení se počítá (jen stará data; pravidlo brání novým zkratkám).
- Trofej se odemkne při nejbližší kontrole trofejí (akce uživatele) od 7. dne – appka v tu chvíli sama nekontroluje.
- Popisy 4 trofejí to říkají („…each at least a week old“) v EN/DE/ES.
- Pravidlo: `src/services/achievements/goalAge.ts` (`GOAL_TROPHY_MIN_AGE_DAYS = 7`), test
  `src/services/achievements/__tests__/goalAge.test.ts` (3 negativní zkoušky chycené).

### Série návyků pro trofeje (oprava z E29e, 2026-12-13)

```typescript
// ✅ CORRECT – nejlepší série v NAPLÁNOVANÝCH dnech, stejná jako „Best streak“ v detailu návyku
AchievementIntegration.getMaxHabitStreak()
//   → applySmartBonusConversion (utils/smartBonusConversion.ts) → dayStatuses → planStreaks(...).best
// ❌ WRONG – vlastní počítání po kalendářních dnech v trofejích
```
**Proč:** starý výpočet porovnával rozdíl dnů s rostoucí sérií a zároveň posouval kotvu, takže **nikdy
nepřesáhl 2** – Weekly Warrior (7), Streak Champion (21), Monthly Master (30), Hundred Days (100) a návyková
část Triple Crown (14) nešly získat (všechny `streak` + `habit_completion`). Našla to simulace níže. Kalendářní
dny by navíc návyku Po/St/Pá nikdy nedovolily 7; uživatel vidí série v plánovaných dnech (Habits.md, E6).
- Zachráněný den (nahrazení bonusem) sérii drží, pauza a dny mimo plán ji nepřeruší, vynechaný plánovaný den ji ukončí.
- Bere se **nejlepší** série, ne aktuální: trofej odměňuje, že jsi tam došel; postup v Síni po přerušení neklesá.
- Stávající uživatelé, kteří takovou sérii už mají, trofej dostanou při nejbližší kontrole (akce nebo otevření
  Síně – `dueForUnlock`); víc trofejí z jedné akce = jedna oslava (E8).
- Výpočet je čistá funkce nad daty návyku: `smartBonusConversion.ts` je pravidlo přesunuté beze změny
  z `useHabitsData`, `dayStatuses`/`planStreaks` z `screens/habits/habitListLogic.ts`.

### Simulace tří uživatelů (E29e)

`src/services/__tests__/trophySimulation.test.ts` – běžný, aktivní a přehnaně aktivní uživatel (typy
z `achievements-rework-plan.md`) žijí 30 dní přes **skutečná úložiště** (platí i skutečné XP), věrnostní
dny a `runBatchAchievementCheck` nad skutečnou SQLite; mění se jen datum. Hlídá:
- první den jen běžné trofeje (přehnaně aktivní: 6 – First Steps, Habit Builder, First Reflection,
  Deep Thinker, First Star, First Vision – stejně jako model z října);
- žádný den víc než 6 trofejí ani víc než 3 neběžné; žádná legendární v prvním měsíci;
- trofej za cíl splněný 1. den přijde 8. den (E29c);
- série: denní návyk → Weekly Warrior 7. den, Streak Champion 21., Monthly Master 30.; Po/St/Pá návyk
  počítá v plánovaných dnech včetně záchrany.

Výsledek (30 dní): běžný 8 trofejí (první vzácná 17. den), aktivní 12, přehnaně aktivní 24 (první epická
18. den – Golden Bonus Streak). Negativní kontrola: série omezená na 2 → spadne test sérií; vypnuté stáří
cíle → spadnou 3 testy.

### Uložené trofeje po vyřazení (E29b)

```typescript
// ✅ CORRECT – počítá se jen to, co katalog zná; vzácnost a kategorie z katalogu
AchievementStorage.getUserAchievements()   // → onlyKnownTrophies(): přeskočí neznámá id, rarityCount/categoryProgress spočítá
AchievementStorage.getUnlockEvents()       // → jen události trofejí z katalogu
// ❌ WRONG – délka uloženého seznamu nebo by_rarity z achievement_stats_cache
```
**Proč:** E29 změnila vzácnosti (Century Club byla epická, teď je vzácná), takže každý uložený počet podle
vzácnosti je u stávajících uživatelů zastaralý. A vyřazené id se může vrátit (selhaný úklid, budoucí obnova
ze staré zálohy) – pak by počítadlo trofejí, Trophy Collector i sbírky počítaly něco, co uživatel nevidí.
`achievement_stats_cache` se teď jen zapisuje, nikdo z něj nečte.

- **Úklid:** `removeRetiredTrophies()` v `src/services/database/init.ts`, volaný z inicializace databáze při
  **každém** startu (ne jednou za verzi): smaže řádky `RETIRED_TROPHY_IDS` z `achievement_progress`
  a `achievement_unlock_events` v jedné transakci a zahodí `achievement_stats_cache`. Je idempotentní, stojí pár
  dotazů přes primární klíč a chytí i vyřazená id, která se vrátí později. Selhání start nezastaví (ochrana při čtení platí dál).
- **XP se nemění:** co vyřazená trofej vyplatila, zůstává v `xp_transactions`; stejně tak bonusy sbírek (i Time Master).
- **Zvednutá laťka:** kdo má Trophy Collector z doby, kdy stačilo 10 trofejí, má ji dál (Petr 2026-12-12).
- **AsyncStorage větev** (`USE_SQLITE_GAMIFICATION: false`) se v ostré appce nepoužívá; ochrana při čtení je
  i v ní, data se tam nemažou.
- **Jest a `await import()`:** v `achievementStorage.ts` a `getAchievementsUnlockedCount` je `require(...) as
  typeof import(...)` – dynamický import v Jestu padá, chyba se spolkne a test pak tiše dostane prázdná data.

**Testy:** `src/services/__tests__/retiredTrophies.test.ts` – data ve tvaru staré verze nad skutečnou SQLite:
úklid, XP beze změny, opakované spuštění, spuštění při startu databáze, ochrana při čtení bez úklidu, zastaralá
mezipaměť vzácností, Trophy Collector se zvednutou laťkou. Negativní kontrola: 6 záměrných chyb, každá test shodí.

---

# 📋 PŘEHLED VŠECH TROFEJÍ – PRO MAJITELE

*51 trofejí od E29 (2026-12-12). Vygenerováno z `src/constants/achievementCatalog.ts` a anglických textů –
při změně katalogu přegenerovat, ne ručně opravovat. 🔒 = tajná, dokud není odemčená.*

## Common – první kroky (8 × 50 XP)

| | Trofej | id | Co musí udělat |
|---|---|---|---|
| 🌱 | **First Steps** | `first-habit` | Create your very first habit and begin your journey to self-improvement |
| 🏗️ | **Habit Builder** | `habit-builder` | Create 5 different habits to diversify your personal development journey |
| 📝 | **First Reflection** | `first-journal` | Write your first gratitude journal entry and start practicing mindfulness |
| 🤔 | **Deep Thinker** | `deep-thinker` | Write a journal entry with at least 200 characters - show your thoughtfulness |
| 🎯 | **First Vision** | `first-goal` | Set your first goal and define where you want your journey to lead |
| ⚔️ | **Weekly Warrior** | `weekly-warrior` | Maintain a 7-day streak in any habit - prove your dedication |
| 🌱 | **First Week** | `loyalty-first-week` | 7 active days total - beginning of your loyalty journey |
| ⭐ | **First Star** | `first-star` | Get your first star (first bonus entry of the day) - discovering expanded gratitude |

## Rare – týdny (15 × 100 XP)

| | Trofej | id | Co musí udělat |
|---|---|---|---|
| 💯 | **Century Club** | `century-club` | Complete 100 habit tasks - join the elite ranks of consistent achievers |
| 🏆 | **Habit Streak Champion** | `streak-champion` | Achieve a 21-day streak with any single habit - building lasting change |
| 💝 | **Grateful Heart** | `grateful-heart` | Maintain a 10-day journal writing streak - consistency builds gratitude |
| ✅ | **Goal Getter** | `goal-getter` | Complete a goal that is at least a week old - you turn dreams into reality |
| 📈 | **Progress Tracker** | `progress-tracker` | Make progress on goals for 12 consecutive days - consistency leads to success |
| 📖 | **Gratitude Guardian** | `journal-streaker` | Write in your journal for 25 consecutive days |
| ⬆️ | **Level Up** | `level-up` | Reach level 10 "Beginner V" - you are growing stronger |
| ⚖️ | **Balance Master** | `balance-master` | Use all 3 features (habits, journal, goals) in a single day 9 times |
| 🏆 | **Trophy Collector** | `trophy-collector-basic` | Unlock 15 achievements - you are building an impressive collection |
| 💪 | **Persistence Pays** | `persistence-pays` | Resume activity after a 3+ day break and complete 7 activities - comeback champion |
| 💪 | **Two Weeks Strong** | `loyalty-two-weeks-strong` | 14 active days total - your dedication grows |
| 🗺️ | **Month Explorer** | `loyalty-month-explorer` | 30 active days total - exploring your potential |
| 🔥 | **Flame Achiever** | `flame-achiever` | Earn 3 flames (days with 5+ bonuses) - days of intensive gratitude and reflection |
| ⭐ | **Star Collector** | `star-collector` | Get stars 25 times total - regular expander of gratitude practice |
| 👑 | **Crown Achiever** | `crown-achiever` | Get crowns 3 times total - achieve royal reflection days |

## Epic – měsíce (14 × 200 XP)

| | Trofej | id | Co musí udělat |
|---|---|---|---|
| 📖 | **Journal Enthusiast** | `journal-enthusiast` | Write 200 journal entries - you are building a beautiful habit of reflection |
| 🧘‍♀️ | **Gratitude Guru** | `gratitude-guru` | Achieve a 45-day journal writing streak - you are a master of daily reflection |
| 🏆 | **Goal Champion** | `goal-champion` | Complete 5 goals, each at least a week old - you are becoming a master of achievement |
| 👑 | **Monthly Master** | `monthly-master` | Achieve a 30-day streak - you are truly building lasting habits |
| 🌟 | **Dream Fulfiller** | `goal-achiever` | Complete 3 goals, each at least a week old - you turn dreams into reality |
| 🌟 | **Perfect Month** | `perfect-month` | Complete activities in all 3 areas (habits, journal, goals) for 28+ days in any month |
| 👑 | **Triple Crown** 🔒 | `triple-crown` | Maintain 14+ day streaks in habits, journal, and goals simultaneously |
| 🏆 | **Trophy Master** | `trophy-collector-master` | Unlock 30 achievements - your trophy room is legendary |
| ⚔️ | **Two Month Veteran** | `loyalty-two-month-veteran` | 60 active days total - experienced in personal growth |
| 💯 | **Century User** | `loyalty-century-user` | 100 active days total - among the elite users |
| ⭐ | **Golden Bonus Streak** | `golden-bonus-streak` | At least 3 bonuses every day for 18 days in a row - weeks of deep and expanded reflection |
| ⭐ | **Star Champion** | `star-champion` | Get stars 100 times total - champion of long-term expanded practice |
| 🔥 | **Flame Accumulator** | `flame-accumulator` | Get flames 10 times total - collector of exceptional gratitude days |
| 👑 | **Crown Master** | `crown-master` | Get crowns 10 times total - master of royal-level reflection |

## Legendary – dlouhá cesta (14 × 500 XP)

| | Trofej | id | Co musí udělat |
|---|---|---|---|
| 👑 | **Consistency King** | `consistency-king` | Complete 1000 habit tasks - you are the master of consistency |
| 🌟 | **Eternal Gratitude** | `eternal-gratitude` | Maintain a 150-day journal streak - your gratitude practice is legendary |
| 🎖️ | **Achievement Unlocked** | `achievement-unlocked` | Complete 10 goals, each at least a week old - you are a legendary goal achiever |
| 🏛️ | **Centurion** | `hundred-days` | Reach 100 days of consistency - join the elite ranks of habit masters |
| 🎓 | **SelfRise Expert** | `selfrise-expert` | Reach level 25 "Adept V" - you have mastered the fundamentals |
| 🏅 | **SelfRise Master** | `selfrise-master` | Reach level 50 "Specialist V" - you are a true master of self-improvement |
| 🌟 | **Ultimate SelfRise Legend** 🔒 | `ultimate-selfrise-legend` | Reach level 100 "Mythic V" - you have achieved the ultimate mastery of self-improvement |
| 🏆 | **SelfRise Legend** 🔒 | `legendary-master` | Achieve mastery in all areas: 10 goals completed, 500 habits done, 365 journal entries |
| 🦸‍♀️ | **Half Year Hero** | `loyalty-half-year-hero` | 183 active days total - your commitment is legendary |
| 👑 | **Year Legend** | `loyalty-year-legend` | 365 active days total - you have reached legendary status |
| 🏆 | **Loyalty Master** 🔒 | `loyalty-master` | 1000 active days total - you have achieved ultimate loyalty |
| ⭐ | **Star Legend** | `star-legend` | Get stars 200 times total - legendary master of bonus experiences |
| 🔥 | **Flame Champion** | `flame-champion` | Get flames 50 times total - champion of deep daily reflection |
| 👑 | **Crown Champion** | `crown-champion` | Get crowns 25 times total - champion of royal gratitude days |

## 📊 Souhrn

- **Celkem**: 51 trofejí  11 700 XP (bez bonusů sbírek)
- **Vzácnost = XP**: Common 50 · Rare 100 · Epic 200 · Legendary 500 (`ACHIEVEMENT_XP_REWARDS`), bez výjimek
- **Vyřazeno v E29**: 24 trofejí (`RETIRED_TROPHY_IDS`) – nesmí se vrátit

---

# 🛠️ TECHNICKÁ DOKUMENTACE - PRO VÝVOJÁŘE

*Kompletní technické specifikace a implementační guidelines*

## Table of Contents

1. [Achievement System Architecture](#achievement-system-architecture)
2. [Achievement ID Standards](#achievement-id-standards)
3. [Implementation Requirements](#implementation-requirements)
4. [Preview System Integration](#preview-system-integration)
5. [Celebration System](#celebration-system)
6. [Testing & Validation](#testing--validation)

---

## Achievement System Architecture

### 🚨 FUNDAMENTAL PRINCIPLE
**Only GamificationService.addXP()/subtractXP() may handle XP operations. All other systems are FORBIDDEN from containing XP logic.**

### Core Services
- **GamificationService**: Central XP management and level progression
- **XPMultiplierService**: Multiplier management (Harmony Streak, Inactive User Boost, etc.)
- **AchievementService**: Achievement unlocking and XP rewards
- **UserActivityTracker**: Analytics and user behavior tracking

### Complete Achievement System Overview

The SelfRise V2 achievement system consists of **51 trophies** (E29, 2026-12-12) — full list in
„PŘEHLED VŠECH TROFEJÍ" above, rules in „Katalog 51 trofejí (E29)".

#### **System Breakdown**
- **Rarity**: 8 common / 15 rare / 14 epic / 14 legendary
- **Loyalty**: 8 trophies (`loyalty_total_active_days`)
- **Total Possible XP**: 11 700 XP from trophies (+ collection bonuses)

#### **User Experience Types**
```typescript
// Different achievement styles serve different users:
Perfectionists → Streak achievements (Weekly Warrior, Eternal Gratitude)
Accumulators → Count achievements (Century Club, Journal Enthusiast)  
Explorers → Level achievements (SelfRise Expert, Ultimate Legend)
Loyalists → Time achievements (Century User, Year Legend)
Collectors → Meta achievements (Trophy Collector, Trophy Master)
```

#### **Engagement Strategy**
- **Early Wins**: Common achievements for first-time users
- **Medium Goals**: Rare and Epic achievements for regular users
- **Elite Status**: Legendary achievements for dedicated users  
- **Secret Rewards**: Hidden achievements for discovery motivation
- **Long-term Recognition**: Loyalty achievements for sustained commitment

---

## Achievement ID Standards 🏷️

### 🎯 Core Principle
**ALL achievement IDs MUST follow the unified kebab-case format without exception. Every achievement in the system uses consistent, descriptive, and standardized identifiers.**

### Mandatory ID Format Standards

#### **Format: kebab-case (REQUIRED)**
```typescript
// ✅ CORRECT: All IDs use kebab-case format
'first-habit'           // lowercase words, hyphens only  
'century-club'          // descriptive, clear meaning
'journal-enthusiast'    // category context included
'selfrise-master'       // compound words hyphenated
'trophy-collector-basic' // progression suffix included

// ❌ FORBIDDEN: Any other format
'firstHabit'           // camelCase - NOT ALLOWED
'first_habit'          // snake_case - NOT ALLOWED  
'FIRST_HABIT'          // SCREAMING_CASE - NOT ALLOWED
'First-Habit'          // PascalCase - NOT ALLOWED
'first habit'          // spaces - NOT ALLOWED
```

#### **ID Pattern Analysis**

Based on analysis of all existing achievements in `achievementCatalog.ts`:

**Basic Achievement IDs (Most Common)**
```typescript
// Single action achievements
'first-habit'          // First + category
'first-journal'        // First + category
'first-goal'           // First + category

// Count-based achievements  
'century-club'         // Milestone name
'habit-builder'        // Action + role
'goal-getter'          // Action + role
'journal-enthusiast'   // Category + personality

// Streak achievements
'streak-champion'      // Type + achievement
'hundred-days'         // Duration + type
'grateful-heart'       // Descriptive + metaphor
'weekly-warrior'       // Duration + metaphor
```

**Compound Achievement IDs (Advanced)**
```typescript
// Level-based achievements
'level-up'             // Simple action
'selfrise-expert'      // Brand + level
'selfrise-master'      // Brand + level  
'ultimate-selfrise-legend' // Intensity + brand + level

// Complex achievements
'trophy-collector-basic' // Role + progression suffix
'trophy-collector-master' // Role + progression suffix
'balance-master'       // Skill + level
```

**Category-Prefixed IDs (Special Categories)**
```typescript
// Loyalty achievement series (8 trophies)
'loyalty-first-week'        // loyalty- prefix + milestone
'loyalty-two-weeks-strong'  // loyalty- prefix + duration + modifier
'loyalty-month-explorer'    // loyalty- prefix + duration + role
'loyalty-year-legend'       // loyalty- prefix + duration + level
'loyalty-master'           // loyalty- prefix + ultimate level
```

### Naming Convention Rules

#### **1. Descriptive Clarity (MANDATORY)**
```typescript
// IDs MUST be self-explanatory
'century-club'         // ✅ Clear: 100 completions milestone
'eternal-gratitude'    // ✅ Clear: long-term journal commitment  
'triple-crown'         // ✅ Clear: three streaks at once
'persistence-pays'     // ✅ Clear: coming back after a break

// Avoid cryptic abbreviations
'cc-100'              // ❌ Unclear: what does 'cc' mean?
'h-str-21'            // ❌ Cryptic: unclear abbreviations
'ach-001'             // ❌ Generic: no semantic meaning
```

#### **2. Category Context (RECOMMENDED)**
```typescript
// Include category context when helpful
'journal-enthusiast'   // ✅ Category clear from name
'habit-builder'        // ✅ Category clear from name
'goal-champion'        // ✅ Category clear from name
'consistency-king'     // ✅ Category clear from name

// Generic names need context
'first-steps' → 'first-habit'     // ✅ Category context added
'champion' → 'streak-champion'     // ✅ Type context added  
'master' → 'selfrise-master'       // ✅ Brand context added
```

#### **3. Progression Suffixes (SYSTEMATIC)**
```typescript
// Use consistent progression suffixes for related achievements
'trophy-collector-basic'    // Entry level
'trophy-collector-master'   // Advanced level

// Alternative progression patterns
'loyalty-first-week'        // Time-based progression
'loyalty-two-weeks-strong'  // Time + modifier
'loyalty-month-explorer'    // Time + role evolution

// Level-based progression  
'selfrise-expert'          // Level 25
'selfrise-master'          // Level 50
'ultimate-selfrise-legend' // Level 100 (ultimate prefix)
```

### ID Validation Rules

#### **Format Validation (AUTOMATED)**
```typescript
// Regex pattern for valid achievement IDs
const ACHIEVEMENT_ID_PATTERN = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

const validateAchievementId = (id: string): boolean => {
  // Required format checks
  if (!ACHIEVEMENT_ID_PATTERN.test(id)) return false;
  if (id.length < 3) return false;        // Minimum 3 characters
  if (id.length > 50) return false;       // Maximum 50 characters
  if (id.startsWith('-')) return false;   // Cannot start with hyphen
  if (id.endsWith('-')) return false;     // Cannot end with hyphen
  if (id.includes('--')) return false;    // No double hyphens
  
  return true;
};

// Examples of validation results:
validateAchievementId('first-habit');           // ✅ true
validateAchievementId('century-club');          // ✅ true  
validateAchievementId('loyalty-master');        // ✅ true
validateAchievementId('ultimate-selfrise-legend'); // ✅ true

validateAchievementId('FirstHabit');            // ❌ false (camelCase)
validateAchievementId('first_habit');           // ❌ false (snake_case)
validateAchievementId('first--habit');          // ❌ false (double hyphen)
validateAchievementId('-first-habit');          // ❌ false (starts with hyphen)
```

#### **Semantic Validation (MANUAL REVIEW)**
```typescript
// Required manual checks for new achievement IDs:
1. ✅ Is the ID descriptive and self-explanatory?
2. ✅ Does it avoid cryptic abbreviations?
3. ✅ Is it consistent with similar achievement naming?
4. ✅ Does it include appropriate category context?
5. ✅ Does it follow progression patterns if part of a series?
6. ✅ Is it unique across the catalog AND not in `RETIRED_TROPHY_IDS`?
7. ✅ Would a new developer understand its purpose?
```

### Implementation Standards

#### **Code References (MANDATORY)**
```typescript
// All achievement references MUST use ID constants
// ✅ CORRECT: Use typed constants
export const ACHIEVEMENT_IDS = {
  FIRST_HABIT: 'first-habit' as const,
  CENTURY_CLUB: 'century-club' as const,
  JOURNAL_ENTHUSIAST: 'journal-enthusiast' as const,
  SELFRISE_MASTER: 'selfrise-master' as const,
  LOYALTY_YEAR_LEGEND: 'loyalty-year-legend' as const
} as const;

// ❌ FORBIDDEN: Hard-coded strings in logic
if (achievementId === 'first-habit') { /* logic */ }           // Bad
if (achievementId === ACHIEVEMENT_IDS.FIRST_HABIT) { /* logic */ } // Good
```

#### **Database/Storage Keys (CONSISTENT)**
```typescript
// Achievement IDs are used directly as storage keys
AsyncStorage.setItem(`achievement_${achievementId}_unlocked`, 'true');
AsyncStorage.setItem(`achievement_first-habit_progress`, '50');

// Consistent with catalog IDs
const achievement = CORE_ACHIEVEMENTS.find(a => a.id === 'first-habit');
```

#### **Documentation Standards (REQUIRED)**
```typescript
// All new achievements MUST include ID documentation
interface Achievement {
  id: string;                    // MUST follow kebab-case format
  name: string;                  // Display name (can use any format)
  description: string;           // User-facing description
  // ... other fields
}

/**
 * Achievement: First Steps
 * ID: 'first-habit' (kebab-case format)
 * Category: Habits
 * Purpose: Onboarding milestone for new users
 * Created: 2025-08-04
 */
```

### Quality Assurance Checklist

#### **Pre-Implementation Review (MANDATORY)**
```typescript
// Before adding any new achievement, verify:
□ ID follows kebab-case format exactly
□ ID is descriptive and self-explanatory  
□ ID is unique across all existing achievements
□ ID includes appropriate category/context
□ ID follows established progression patterns
□ ID passes automated validation regex
□ ID has been manually reviewed by team
□ ID documentation is complete
□ ID constants are added to ACHIEVEMENT_IDS
□ Tests include new achievement ID validation
```

#### **Existing Achievement Compliance (VERIFIED)**
```typescript
// ALL catalog achievements verified as compliant:
✅ Habits Category (8 achievements): All kebab-case
✅ Journal Category (8 achievements): All kebab-case  
✅ Goals Category (7 achievements): All kebab-case
✅ Consistency Category (8 achievements): All kebab-case
✅ Mastery Category (8 achievements): All kebab-case
✅ Special Category (14 achievements): All kebab-case

// No exceptions, no legacy formats - 100% compliance achieved
```

---

## Implementation Requirements

### Data Storage & Persistence
- **Storage Method**: AsyncStorage with dedicated achievement data keys
- **Backup Strategy**: Include in existing gamification data export/import
- **Migration**: Graceful handling for existing users

### Performance Optimization
- **Achievement Check**: Single operation per achievement evaluation
- **Lazy Loading**: Achievement sections load independently
- **Minimal Impact**: <50ms addition to achievement operations
- **Memory Usage**: <2KB additional storage per user

### Integration Points
```typescript
// Required integrations:
1. GamificationService.addXP() - for XP rewards
2. AchievementService.unlockAchievement() - for achievement unlocks
3. AppInitializationService - for achievement evaluation
4. TrophyRoomPage (Síň trofejí, E19) - for achievement display
5. Achievement notification system - for celebrations
```

### Error Handling
```typescript
// Graceful fallbacks:
- Missing achievement data → Initialize with safe defaults
- Achievement evaluation errors → Log error, continue normal operation  
- Achievement unlock failures → Retry mechanism
- Storage failures → Log error, continue normal operation
```

---

## Preview System Integration

### Achievement Preview System Requirements

**ALL achievements MUST implement:**
- ✅ **Progress Hints**: Clear progress indicators for locked achievements  
- ✅ **Completion Requirements**: Detailed requirements for unlocking
- ✅ **Smart Tooltips**: Context-aware tips and motivation
- ✅ **Visual Progress**: Progress bars showing current advancement
- ✅ **Next Milestone**: Clear indication of next achievable goal

### Implementation Checklist for New Achievements

When adding new achievement, MUST complete ALL steps:

1. **[ ] achievementCatalog.ts**: Add with kebab-case ID
2. **[ ] Progress**: Síň trofejí bere postup dávkou z `AchievementService.calculateAllProgressRealTime()`
   (`useTrophyRoom.ts` → `buildTrophyStates`) — nová trofej musí mít v tomhle výpočtu svou podmínku,
   jinak ukáže 0 %. (Starý `achievementPreviewUtils.ts` s ručními texty nápověd smazal E26.)
3. **[ ] technical-guides:Achievements.md**: Document progress examples
4. **[ ] Testing**: Verify the progress shows correctly in the Trophy Room

### Quality Standards - Preview System
- **Progress text**: Must show current/target format `"(75/100)"`
- **Requirement text**: Must be user-friendly, no technical jargon
- **Action hints**: Must provide specific guidance
- **Estimated time**: Must calculate realistic completion estimates

---

## Celebration System

### 🚨 Jedna akce = jedna oslava (migrace E8, R-29 – od 2026-11-24)
Služba hlásí trofeje po jedné (`achievementUnlocked` za každou, k tomu `multipleAchievementsUnlocked`) a XP za
celou dávku platí jedním `addXP`. **`AchievementContext` sbírá události jednoho okamžiku (400 ms) do dávky** a
`routeTrophyBatch` (`src/services/moments/trophyBatch.ts`, test) z ní udělá **jeden moment**:
- epic / legendary v dávce → **jedno okno** (fronta, typ `achievement`) pro nejvzácnější, ostatní uvnitř
  („Also unlocked“), jedno číslo XP;
- jen common / rare → **tiché oznámení** vedle odznaku úrovně (`XpDisplay` → `NoteHost`; z kontextu tam jde přes
  `noteBus.ts`, kontexty nesdílí větev stromu). Ukáže se jen bez otevřeného okna, drží 2,6 s (rare 3,4 s),
  ťuknutí otevře Síň trofejí; čekající oznámení se slučují. Při odchodu vyletí XP z jeho čísla do odznaku a
  zazní `achievementCelebrationClosed`.
- **Úvod:** jen `first-habit` a `first-goal`, a **vždy jako okno** (úvod čeká na jeho zavření a odznak je při úvodu skrytý).
- **Číslo XP = skutečně připsané** (událost `xpGained` zdroje `ACHIEVEMENT_UNLOCK` přichází těsně PŘED trofejemi –
  sběrač ji drží 1,5 s), jinak součet katalogu.
- **Kombo trofejí** (`xpMultiplierActivated`, zdroj `achievement`) jede uvnitř momentu (`boost`: štítek v oznámení,
  řádek v okně); **vlastní okno `multiplier_activation` se pro kombo neřadí**.
- `multipleAchievementsUnlocked` už nic neřadí – dřív každou trofej ukázal podruhé.
- **Velké okno = `TrophyWindow`** (`src/components/achievements/TrophyWindow.tsx`, od 2026-11-24): `View` ve vrstvě
  oken, ne RN `<Modal>` – nemůže se poprat s nativním dialogem (příčina dřívějšího zamrzání) a jiskry XP létají nad
  ním. Pořád jedno okno fronty `ModalQueueContext`. Po „Continue“ zaregistruje bod tlačítka
  (`registerMomentOrigin('trophy', …)`) a přidržené XP vyletí odtud do odznaku. Staré `AchievementCelebrationModal`
  smazal E26.

### Achievement Celebration Requirements

**ALL achievement celebrations MUST include:**
- ✅ **Rarity-based color theming** - Every modal styled by achievement rarity
- ✅ **Achievement information** - Icon, name, description, XP reward
- ✅ **Completion details** - What the user accomplished to unlock it
- ✅ **Haptic feedback** - Rarity-appropriate vibration intensity
- ✅ **Sound effects** - Audio celebration matching rarity level
- ✅ **Queue system** - Multiple achievements display sequentially

### Rarity-Based XP & Theming
```typescript
// XP Rewards by Rarity
COMMON: 50 XP      // Gray theme
RARE: 100 XP       // Blue theme  
EPIC: 200 XP       // Purple theme
LEGENDARY: 500 XP  // Gold theme

// Since E29 there are no exceptions — loyalty trophies pay by rarity too.
// xpReward in the catalog = ACHIEVEMENT_XP_REWARDS[rarity] (guarded by achievementCatalog.test.ts)
```

---

## Testing & Validation

### Critical Test Scenarios
```typescript
describe('Achievement System Complete Testing', () => {
  describe('Achievement ID Compliance', () => {
    it('should validate all achievement IDs follow kebab-case', () => {
      // Test ID format compliance
    });
  });

  describe('Preview System Integration', () => {
    it('should show progress hints for all locked achievements', () => {
      // Test progress hint generation for all achievements
    });
    
    it('should display completion requirements clearly', () => {
      // Test requirement text accuracy for all categories
    });
  });
  
  describe('Achievement Unlocking', () => {
    it('should unlock achievements with correct XP rewards', () => {
      // Test XP reward consistency with catalog
    });
    
    it('should trigger appropriate celebrations', () => {
      // Test rarity-based celebration system
    });
  });
})
```

### Edge Cases Validation
```typescript
// Critical edge cases to test:
1. New user with 0 progress → First achievement previews work
2. Long-term user with mixed progress → Accurate progress calculation
3. Achievement unlock edge cases → Proper celebration and XP award
4. Multiple simultaneous unlocks → Queue system works correctly
5. Data corruption scenarios → Graceful recovery
```

---

## Success Metrics & Analytics

### Engagement Metrics
- **Achievement Interaction**: 40% increase in achievement card taps
- **Preview Usage**: 60% of users engage with preview tooltips
- **Next Achievement Focus**: 25% increase in targeted achievement pursuit
- **Celebration Satisfaction**: 95% positive feedback on celebration experience

### Technical Performance
- **Preview Load Time**: <100ms for tooltip display
- **Achievement Evaluation**: <200ms for achievement check
- **Celebration Display**: <200ms from trigger to modal
- **Memory Usage**: <2MB additional memory footprint

---

## Achievement Display Priority System

### 🚨 CRITICAL: Achievement Display Order (Multiple Simultaneous Unlocks)

**CRESCENDO PSYCHOLOGY PRINCIPLE**: Best achievements displayed LAST for maximum emotional impact

```typescript
// ACHIEVEMENT DISPLAY PRIORITY ORDER - Crescendo Effect:
1. COMMON (50 XP) 🤍 - Warm-up celebration, builds excitement
2. RARE (100-125 XP) 💙 - Escalating achievement, momentum building  
3. EPIC (150-300 XP) 💜 - Major milestone, tension peaks
4. LEGENDARY (500-2000 XP) 🏆 - ULTIMATE CLIMAX! Maximum celebration!

PSYCHOLOGY RATIONALE:
- Users experience ESCALATING JOY (crescendo effect)
- Each achievement builds anticipation for the next
- Legendary achievements become EPIC FINALE celebrations
- Creates "achievement high" with sustained dopamine release
```

### Implementation Algorithm
```typescript
const sortAchievementsForDisplay = (achievements: Achievement[]): Achievement[] => {
  return achievements.sort((a, b) => {
    // 1. RARITY FIRST: Lower rarity displayed first (CRESCENDO EFFECT)
    const rarityOrder = { 'common': 1, 'rare': 2, 'epic': 3, 'legendary': 4 };
    if (a.rarity !== b.rarity) {
      return rarityOrder[a.rarity] - rarityOrder[b.rarity];
    }
    
    // 2. CATEGORY IMPORTANCE: Strategic category ordering
    const categoryOrder = { 
      'special': 1,      // Special achievements first (setup)
      'journal': 2,      // Personal growth (foundation)
      'habits': 3,       // Daily consistency (building)  
      'goals': 4,        // Concrete achievements (momentum)
      'consistency': 5,  // Long-term dedication (climax)
      'mastery': 6       // Ultimate mastery (finale)
    };
    if (a.category !== b.category) {
      return categoryOrder[a.category] - categoryOrder[b.category];
    }
    
    // 3. XP VALUE: Higher XP within same rarity = later display
    return a.xpReward - b.xpReward;
  });
};
```

### Display Rules
- **Sequential Display**: Each achievement modal waits for previous to close
- **Celebration Intensity**: Scales with rarity (Common: subtle → Legendary: explosive)
- **Timing Control**: 2-second minimum between achievement celebrations
- **User Control**: Allow "Skip All" for experienced users who want to continue

### Practical Example
```typescript
// User simultaneously unlocks:
const simultaneousAchievements = [
  { id: 'selfrise-master', rarity: 'legendary', xp: 500 },     // 🏆
  { id: 'first-habit', rarity: 'common', xp: 50 },            // 🤍  
  { id: 'journal-enthusiast', rarity: 'epic', xp: 200 },      // 💜
  { id: 'goal-getter', rarity: 'rare', xp: 100 }              // 💙
];

// DISPLAY ORDER (crescendo effect):
// 1st: "First Habit" (COMMON, 50 XP) - Nice start! 🤍
// 2nd: "Goal Getter" (RARE, 100 XP) - Getting better! 💙  
// 3rd: "Journal Enthusiast" (EPIC, 200 XP) - Wow, amazing! 💜
// 4th: "SelfRise Master" (LEGENDARY, 500 XP) - INCREDIBLE FINALE! 🏆🎉
```

---

## Modal Priority Coordination System

### 🚨 CRITICAL: 3-Tier Modal Priority System
```typescript
// 3-TIER MODAL PRIORITY SYSTEM - Prevents Application Freezing:
1. ACTIVITY MODALS (1st Priority - Immediate User Actions): OKAMŽITÁ PRIORITA
   - Journal: Daily complete, bonus milestones (⭐🔥👑), streak milestones
   - Habit: Completion celebrations, streak achievements  
   - Goal: Milestone celebrations, completion rewards
   - Progress: Direct user action results (add/delete progress, complete/uncomplete habits)

2. ACHIEVEMENT MODALS (2nd Priority - Achievement Unlocks): DRUHÁ PRIORITA
   - Achievement unlocks triggered by user activities
   - Rarity-based celebrations (Common, Rare, Epic, Legendary)
   - Achievement milestone rewards
   - THIS IS WHERE ACHIEVEMENT CELEBRATION MODALS BELONG

3. LEVEL-UP MODALS (3rd Priority - System Celebrations): TŘETÍ PRIORITA
   - Level-up celebrations (XP způsobí level-up)
   - XP multiplier activations

COORDINATION RULES:
- SEQUENCE: Activity → Achievement → Level-up → Next queued item
- NO CONCURRENT MODALS: Each tier waits for higher priority to complete
- ERROR ISOLATION: Each tier has independent error handling to prevent app freeze
```

### Achievement Modal Integration
Trofeje se řadí jen přes `ModalQueueContext` (`enqueue`, typ `achievement`) — viz „Jedna akce = jedna oslava“.
Staré `notifySecondaryModalStarted/Ended` z `useXpAnimation` neexistují (háky smazal E26).

---

## Modal Architecture Standards

### Achievement Modal Design Principles

**Modal Architecture Choice:**
- **Detail Modals**: Use `presentationStyle="pageSheet"` with `SafeAreaView` for professional slide-up experience
- **Celebration Modals**: Use `transparent` overlay with fade animation for quick notifications
- **Form Modals**: Use full-screen slide-up pattern consistent with system apps

**ScrollView Guidelines:**
- **Full-screen modals**: `flex: 1` is acceptable and recommended in `SafeAreaView`
- **Overlay modals**: Use `flexGrow` with constraints to prevent rendering conflicts
- **Always test**: Verify content visibility across different screen sizes and orientations

**Consistency Rules:**
- **Detail trofeje (od E19)**: `TrophySheet` v `TrophyRoomPage.tsx` – spodní list (`BottomSheet` z `src/components/ui`), ne modal. `AchievementDetailModal` byl smazán.
- **User Experience**: Maintain consistent modal behavior across similar functionality types

### Slide Animation Architecture Issue & Solution

*Historie (2025): týká se smazaného `AchievementDetailModal`. Od E19 je detail trofeje spodní list (`BottomSheet`).*

**🚨 CRITICAL MODAL ANIMATION BUG & FIX**

**Problem Identified (2025-09-01):**
- AchievementDetailModal displayed as "small ugly popup" instead of sliding up from bottom
- After converting to slide-up architecture, modal closed instantly instead of sliding down smoothly  
- HabitModal with identical configuration worked correctly

**Root Cause Analysis:**
```typescript
// ❌ PROBLEM: Component re-rendering during slide animation
export const AchievementDetailModal = ({ visible, achievement, ... }) => {
  // Complex useEffect hooks that run on visible change
  useEffect(() => {
    if (!visible) {
      // ⚠️ STATE RESETS CAUSE RE-RENDERS DURING ANIMATION
      setProgressHint(null);
      setUserStats(null);
    }
  }, [visible]);
  
  // Component always renders, even when not visible
  return <Modal visible={visible}...>
}

// When user closes modal:
// 1. visible changes to false
// 2. useEffect hooks trigger immediately
// 3. Component re-renders during native slide animation  
// 4. Animation timing is disrupted → instant disappearance
```

**Final Solution Applied:**
```typescript
// ✅ SOLUTION: Guard clause pattern (same as working AchievementShareModal)
export const AchievementDetailModal = ({ visible, achievement, ... }) => {
  // Guard clause prevents rendering when not visible
  if (!visible) {
    return null; // Component unmounts → automatic state cleanup → no animation interference
  }
  
  // Simplified useEffect hooks - no visible dependency needed
  useEffect(() => {
    setUserStats(batchUserStats || null);
  }, [batchUserStats]);
  
  useEffect(() => {
    if (!isUnlocked) {
      setProgressHint({ /* progress data */ });
    }
  }, [isUnlocked, progress]);
  
  return <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
}
```

**Architecture Comparison:**
```typescript
// ✅ WORKING: AchievementShareModal pattern
if (!visible) return null;
return <Modal visible={visible}...>

// ❌ BROKEN: Always-rendering pattern  
return <Modal visible={visible}...> // Re-renders during animation

// ✅ FIXED: AchievementDetailModal now uses working pattern
if (!visible) return null; 
return <Modal visible={visible}...>
```

**Key Architecture Principles:**
1. **Guard clause pattern** - prevent component rendering when not visible
2. **Component unmounting** - automatic state cleanup without animation interference
3. **Pattern consistency** - follow working modal implementations (AchievementShareModal)
4. **No complex cleanup logic** - let React handle component lifecycle naturally

**Prevention Guidelines:**
- Always use guard clause `if (!visible) return null` for slide-up modals
- Compare new modals with working reference implementations
- Test slide animations on physical devices for accurate timing
- Avoid complex useEffect cleanup during modal transitions

---

**GOLDEN RULE**: *"Every achievement tells a story - show the journey, celebrate the victory, inspire the next step"*

---

*This complete achievement system provides comprehensive recognition for all user types while maintaining motivation for continued engagement across multiple commitment styles and usage patterns. The integration of all 51 trophies creates a robust ecosystem designed for sustained user engagement.*