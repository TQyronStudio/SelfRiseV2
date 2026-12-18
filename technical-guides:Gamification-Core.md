# 🎯 SelfRise V2 - Gamification Core System

**🎲 CO TOHLE OBSAHUJE:**
- **XP body, odměny a zdroje** - kolik XP dát za jakou akci
- **Denní limity a anti-spam** - aby lidé nemohli podvádět  
- **XP multipliery** - double XP a boosty pro neaktivní uživatele
- **Reversal logic** - jak správně odebírat XP při deletování

**🔧 KDY TOHLE POUŽÍVAT:**
- Implementuješ novou XP akci (habit, journal, goal)
- Upravuješ XP hodnoty nebo denní limity
- Řešíš problémy s XP spamováním
- Implementuješ multiplier systém

---

## Gamification Architecture

### 🚨 FUNDAMENTAL PRINCIPLE
**Only GamificationService.addXP()/subtractXP() may handle XP operations. All other systems are FORBIDDEN from containing XP logic.**

### Core Services
- **GamificationService**: Central XP management and level progression (FASÁDA — viz níže)
- **XPMultiplierService**: Multiplier management (Harmony Streak, Inactive User Boost, etc.)
- **AchievementService**: Achievement unlocking and XP rewards
- **UserActivityTracker**: Analytics and user behavior tracking

### 🏗️ N28 — Postupné rozdělení GamificationService (od července 2026)

`gamificationService.ts` je god-object (~3 400 ř.), který se postupně rozděluje do
modulů v **`src/services/gamification/`**. GamificationService zůstává **fasádou**:
veřejné statické API se NEMĚNÍ (žádný konzument se nepřepisuje), metody delegují
do modulů přes `require('./gamification/<modul>') as typeof import(...)`.

**Hotové moduly:**
| Modul | Obsah | Poznámka |
|---|---|---|
| `gamification/xpLimits.ts` | Denní limity, anti-spam, multiplier škálování limitů | **PURE** — žádné I/O, data se injektují parametry; 15 unit testů (`xpLimits.test.ts`) vč. rate-limitingu, který byl v god-objectu netestovatelný |
| `gamification/levelUpEvents.ts` | Level-up event store (ukládání, historie, shown tracking, failed fallback) | Věrný port; ⚠️ dokumentovaný latentní nesoulad: zápis SQLite / čtení AsyncStorage — dnes bez konzumenta, sjednotit před přidáním konzumenta (kandidát N27) |

**Pravidla pro extrakci dalších modulů (závazný recept):**
1. Najdi sekci podle `// ===== HLAVIČKA =====` komentářů a `grep`em ověř, že její
   metody nevolá nic mimo sekci (kromě fasádních vstupů)
2. Preferuj **pure design**: modul dostává data parametry (viz xpLimits) —
   I/O zůstává ve fasádě; kde to nejde, přenes I/O věrně (viz levelUpEvents)
3. Modul NIKDY neimportuje gamificationService (cyklus!) — ani nic, co ho importuje
4. Fasádní metoda = stejná signatura, tělo = require modulu + delegace
5. Po KAŽDÉM modulu: `npx tsc --noEmit` (0) + celá test suita (aktuálně 339) —
   jeden modul = jeden commit
6. Nikdy neměň chování během extrakce — nalezené bugy dokumentuj a řeš zvlášť

**Zbývající kandidáti (pořadí dle izolovanosti, řádky ±):**
1. `PRODUCTION MONITORING` (~75 ř.) — malý, izolovaný, snadný
2. `NOTIFICATION & ANIMATION` (~60 ř.) — malý
3. `TRANSACTION MANAGEMENT` (~300 ř.) — read/rollback cesty, pozor na sdílené cache
4. `TRACKING & ANALYTICS` (~290 ř.) — POZOR: `getDailyXPData` používá mnoho sekcí,
   extrahovat až naposledy spolu s cache
5. `ENHANCED XP REWARD ENGINE` + helpers (~600 ř.) — největší, dělit dál

---

## XP Rewards & Sources

### Habit System XP
```typescript
// Scheduled vs Bonus completion
XPSourceType.HABIT_COMPLETION: 25 XP    // Scheduled day completion
XPSourceType.HABIT_BONUS: 15 XP         // Non-scheduled day completion

```

> ⚠️ **Série návyku XP NEDÁVÁ.** V konstantách leží nepoužité hodnoty `XP_REWARDS.HABIT.STREAK_*`
> (75/100/150/200/300 XP za 7/14/30/50/100 dní) a zdroj `HABIT_STREAK_MILESTONE`, ale žádný kód je nikdy
> nevyplácel. **Rozhodnutí Petra 2026-11-16: nevyplácet** („to jsem původně nezamýšlel“). Nikde to
> neslibovat ani nekreslit; konstanty se smažou při úklidu (`design-migration-plan.md`, E26).
> Série **deníku** XP dává – viz níže.

### Journal System XP (Position-Based)
```typescript
// Position-based rewards with anti-spam protection
Position 1: 20 XP (XPSourceType.JOURNAL_ENTRY)
Position 2: 20 XP (XPSourceType.JOURNAL_ENTRY) 
Position 3: 20 XP (XPSourceType.JOURNAL_ENTRY)
Position 4-13: 8 XP each (XPSourceType.JOURNAL_BONUS)
Position 14+: 0 XP (ANTI-SPAM RULE)

// XP dnes (jen čtení, pro zobrazení): GamificationService.getTodayXP()
// – čistý součet dnešního XP, nikdy záporný; čte stejný denní záznam jako limity

// Bonus milestones (on top of entry XP)
Entry #4 (first bonus): +25 XP (⭐ First Bonus Milestone)
Entry #8 (fifth bonus): +50 XP (🔥 Fifth Bonus Milestone)  
Entry #13 (tenth bonus): +100 XP (👑 Tenth Bonus Milestone)

// Streak milestones (XPSourceType.JOURNAL_STREAK_MILESTONE) — vyplácí se od 14. 11. 2026
7 days: 75 XP, 21 days: 100 XP, 30 days: 150 XP, 100 days: 250 XP, 365 days: 500 XP
```

**🚨 KRITICKÉ PRAVIDLO: odměna za sérii deníku se vyplácí jednou za běh série a značka se zapisuje až po XP.**

```typescript
// ✅ CORRECT – SQLiteGratitudeStorage.awardStreakReward(), voláno na konci calculateAndUpdateStreak()
const result = await GamificationService.addXP(xp, { source: XPSourceType.JOURNAL_STREAK_MILESTONE, … });
if (result?.success) await db.runAsync('INSERT OR REPLACE INTO journal_streak_rewards …');

// ❌ WRONG – značka před XP (při selhání je odměna navždy ztracená) nebo výplata z obrazovky
await db.runAsync('INSERT INTO journal_streak_rewards …');
await GamificationService.addXP(xp, …);
```

**Proč:** hodnoty `XP_REWARDS.JOURNAL.STREAK_*` ležely v konstantách od prvního návrhu, ale **nic je
nevyplácelo** (zjištěno 14. 11. 2026, rozhodnutí Petra: vyplácet). Pravidla:
- platí se, když série **je** přesně 7/21/30/100/365 dní a tahle délka ještě v tomto běhu zaplacená nebyla
  (ne „když série právě vzrostla“ – selže-li XP, další přepočet to zkusí znovu);
- „tento běh“ = poslední výplata téže délky je mladší než ta délka ve dnech (dosáhnout 7 dní znovu trvá
  nejméně 7 dní) → smazání a nové napsání záznamu nikdy neplatí dvakrát;
- zdroj je **vyňatý z denních limitů i z rate limitu** (`getSourceDailyLimit` → `null`,
  `SYSTEM_GRANTED_REWARDS`): 500 XP by denní strop deníku (315) ořízl a odměna přichází pár ms po XP za
  záznam, který den dokončil;
- při smazání záznamu se odměna nevrací; znovu ji v témže běhu získat nejde;
- zpětně se nedoplácí. Kdo má při aktualizaci sérii přesně na placené délce, dostane ji při prvním přepočtu.
Test: `src/services/storage/__tests__/sqliteGratitudeStorage.streakRewards.test.ts`.

### Goal System XP  
```typescript
XPSourceType.GOAL_PROGRESS: 35 XP       // Adding progress (max 3x per goal per day)
XPSourceType.GOAL_MILESTONE:
- 25% completion: 50 XP
- 50% completion: 75 XP  
- 75% completion: 100 XP
- 100% completion: 200 XP

XPSourceType.GOAL_COMPLETION: 250 XP     // Goal completed (no XP limits; own guards: goal ≥ 7 days old, max 3 bonuses/day – technical-guides:Goals.md)
XPSourceType.GOAL_COMPLETION: 350 XP     // BIG goal completed (targetValue ≥ 10000)
```

### System XP
```typescript
XPSourceType.ACHIEVEMENT_UNLOCK: Variable // Based on rarity (50-500 XP)
```

---

## Level Progression Model

**Jediný zdroj pravdy**: `src/services/levelCalculation.ts` —
`getXPRequiredForLevel()`, `getCurrentLevel()`, `getXPProgress()`,
`getLevelInfo()`. **Žádná komponenta si NESMÍ počítat level vlastním
vzorcem** — vždy import z levelCalculation (ověřeno auditem F1: platí).
Testy: `MathematicalModel.test.ts`, `levelProgressDisplay.test.ts`.

**Vzorec (rebalance 2026-07-16, nález N-1.7b)**: levely 1–10 historická
lineární řada (beze změny); levely 11+ mocninná křivka
`cum(L) = cum(10) × (L/10)^2.66` (`LEVEL_PROGRESSION.PROGRESSION_EXPONENT`).
Kalibrace: level 100 ≈ 2,0 M XP → max. uživatel (1200 XP/den) ho dosáhne
za ~4,6 roku (cíl Petra: „level 100 cca za 5 let").
`validateProgressionTimeline()` vrací `isValid: true` — při jakékoliv změně
exponentu ji znovu spusť a tabulku níže přegeneruj.

*Tabulka vygenerována z `generateLevelPreview(100)` — 2026-07-16, po
rebalanci křivky.*

### Fáze a milníky

| Fáze | Levely | Tituly |
|---|---|---|
| beginner | 1–10 | Novice, Beginner |
| intermediate | 11–25 | Learner, Apprentice, Adept |
| advanced | 26–50 | Seeker, Adventurer, Practitioner, Pathfinder, Specialist |
| master | 51–100 | Veteran, Expert, Guardian, Warden, Challenger, Master, Elite, Champion, Grandmaster, Mythic |

Milníkové levely (⭐ `isLevelMilestone`): **10, 25, 50, 75, 100**.

### Vybrané hodnoty (kumulativní XP potřebné pro level)

| Level | XP celkem | XP od předchozího | Titul |
|---|---|---|---|
| 1 | 100 | 100 | Novice I |
| 2 | 250 | 150 | Novice II |
| 3 | 500 | 250 | Novice III |
| 5 | 1 160 | 360 | Novice V |
| 10 ⭐ | 4 374 | 896 | Beginner V |
| 11 | 5 637 | 1 263 | Learner I |
| 15 | 12 863 | 2 157 | Learner V |
| 20 | 27 649 | 3 526 | Apprentice V |
| 25 ⭐ | 50 058 | 5 151 | Adept V |
| 30 | 81 301 | 7 011 | Seeker V |
| 40 | 174 757 | 11 382 | Practitioner V |
| 50 ⭐ | 316 384 | 16 553 | Specialist V |
| 51 | 333 497 | 17 113 | Veteran I |
| 75 ⭐ | 930 289 | 32 630 | Challenger V |
| 100 ⭐ | 1 999 656 | 52 751 | Mythic V |

### Očekávané dosahy podle typu uživatele (z `validateProgressionTimeline()`)

| Uživatel | XP/den | Level po 1 roce | Po 5 letech | Level 100 za |
|---|---|---|---|---|
| Casual | 150 | 25 | 47 | ~36 let |
| Regular | 400 | 37 | 68 | ~14 let |
| Power | 800 | 48 | 88 | ~7 let |
| Super | 1 200 | 56 | 103 | **~4,6 roku** |

### Vlastnosti křivky (po rebalanci 2026-07-16)

1. Per-level přírůstek je **hladce rostoucí** v celém rozsahu — žádný skok
   na hranici 10→11 ani propad na 50→51 (obojí byly artefakty staré
   fázové mašinerie, odstraněné spolu s ní).
2. Prahy jsou ostře rostoucí celočíselné hodnoty (ověřeno do L150).
3. Historie: do 2026-07-16 rostla křivka fázovými vzorci až k 612,5 M XP
   za level 100 (≈ 1 400 let i pro max. uživatele — nedosažitelné);
   rebalance na mocninnou křivku byla rozhodnutím Petra (audit F1,
   N-1.7b). Existujícím uživatelům se level jednorázově tiše zvýší
   (XP zůstává, prahy klesly) — před ostrým vydáním bez dopadu
   (jen TestFlight testeři).

---

## Daily Limits & Anti-Spam

### Maximum Daily Limits  
```typescript
TOTAL_DAILY_MAX: 1500 XP                // Absolute daily maximum
HABITS_MAX_DAILY: 500 XP                // From all habit activities
JOURNAL_MAX_DAILY: 415 XP               // From all journal activities  
GOALS_MAX_DAILY: 400 XP                 // From goal progress & milestones (GOAL_COMPLETION outside, guarded by goalCompletionGuard)
ENGAGEMENT_MAX_DAILY: 200 XP            // From launches, recommendations
```

### Transaction Limits
```typescript
// Goals: Maximum 3 XP transactions per goal per day (PROGRESS and MILESTONE only)
MAX_GOAL_TRANSACTIONS_PER_DAY = 3
// 🚨 CRITICAL: GOAL_COMPLETION excluded from transaction limit
//    - Goal completion is milestone achievement, not spammable progress
//    - Users get 250 XP for completion regardless of daily progress count
//    - Its own guards (audit 7.1.0): goal ≥ 7 days old on completion, max 3 paid
//      completions a day — goalCompletionGuard.ts, see technical-guides:Goals.md

// Journal: Entry position 14+ = 0 XP (spam prevention)
// Habits: No transaction limit (natural daily scheduling)
```

### Limit Distribution Rules
- **Multiplier scaling**: All limits scale proportionally with active XP multipliers
- ~~Pravidla „min. 20 % na sekci" a „max. 80 % z jednoho zdroje"~~ **ZRUŠENA**
  (rozhodnutí 2026-07-16, audit F1 nález N-1.6a): nikdy nebyla implementovaná,
  pro limitované zdroje jsou matematicky redundantní (per-source stropy ≤ 500
  < 80 % z 1500) a pro neomezené zdroje — trofeje apod. — platit nemají.

---

## XP Multiplier System

### 🚨 PRODUCTION FIX (červenec 2026): Aktivace multiplierů byla tichý no-op

**Problém 1 — split-brain zápis/čtení**: všechny 4 aktivační cesty (Harmony, Inactive
Boost, Achievement Combo, Challenge Completion) zapisovaly aktivní multiplier POUZE do AsyncStorage, ale
`getActiveMultiplier()` při `USE_SQLITE_GAMIFICATION=true` čte SQLite tabulku
`xp_multipliers` — do které zapisovala jen jednorázová migrace. Uživatel si vydřel
7denní Harmony Streak, aktivoval 2×, viděl oslavu, dostal aktivační bonus, ZAPLATIL
7denní cooldown… a žádné XP se nikdy nenásobilo, countdown se nezobrazil.
**Fix**: `storeActiveMultiplier()` / `clearActiveMultiplierStorage()` — zápis podle
feature flagu tam, kde probíhá čtení. **Pravidlo: aktivní multiplier se ukládá VÝHRADNĚ
přes tyto helpery.**

**Problém 2 — kotvení Harmony streaku na dnešku**: nedokončený dnešek (= každé ráno)
nuloval celý streak — po plném 7denním běhu končícím včera se ráno zobrazovalo 0 a
aktivace nešla. **Fix**: nedokončený DNEŠEK běh nepřerušuje (kotva na včerejšku, stejný
vzor jako journal/bonus streaky); přerušit ho může jen zmeškaný MINULÝ den.

**Problém 3 — case-mismatch zdroje**: Inactive Boost posílal `source:
'XP_MULTIPLIER_BONUS'` (UPPERCASE string ≠ enum `'xp_multiplier_bonus'`) → limity a
denní sumáře pro tento zdroj tiše selhávaly.

**Regresní testy**: `src/services/__tests__/xpMultiplier.loyalty.test.ts` (12 testů —
write→read konzistence, expirace, E2E aktivace, kotvení streaku, loyalty milestones).

### 🚨 PRODUCTION FIX (26. 7. 2026): Rate limit tiše zahazoval odměny za trofeje

**Problém**: pravidlo 5 ve `validateXPAddition` (`xpLimits.ts`) se jmenuje
`MIN_TIME_BETWEEN_IDENTICAL_GAINS` a komentář slibuje „allow fast habit toggling",
ale porovnává proti `dailyData.lastTransactionTime` = času **poslední transakce
z JAKÉHOKOLI zdroje**. Je to tedy **plošná 100ms závora na veškeré XP**, ne
ochrana proti opakování téže akce.

Dopadalo to na **systémové odměny**, protože ty jsou důsledkem akce, která právě
zaplatila, a přijdou pár milisekund po ní:

| Odměna | Kde | Následek |
|---|---|---|
| XP za trofej | `achievementService` — 3 místa | prokázáno device testem: `persistence-pays` +200 XP **zahozeno** |
| XP za milník cíle (25/50/75 %) | `SQLiteGoalStorage` — `addXP(PROGRESS_ENTRY)` a hned `addXP(milestone.xp)` | oprava N-5.1 z Fáze 5 se **v praxi nikdy neuděl(ov)ala** |
| XP za měsíční výzvu | `monthlyProgressTracker` | stejný tvar |

**Ztráta byla TRVALÁ**, protože značka „uděleno" se zapisuje PŘED pokusem o XP
(`storeUnlockEvent` → `addXP`; `INSERT INTO goal_milestones` → `addXP`) a výsledek
`addXP` nikdo nekontroloval. Odměna zůstala navždy označená jako vyplacená.

**Pravidlo: rate limit brzdí OPAKOVATELNÉ UŽIVATELSKÉ AKCE, ne odměny, které
appka uděluje sama.** Vyňaté zdroje (`SYSTEM_GRANTED_REWARDS`):
`GOAL_COMPLETION` (bylo už dřív), `ACHIEVEMENT_UNLOCK`, `GOAL_MILESTONE`,
`MONTHLY_CHALLENGE`, od 14. 11. 2026 i `JOURNAL_STREAK_MILESTONE` (pojistka: tabulka
`journal_streak_rewards`). Farmit je nelze — každý má vlastní pojistku u zdroje
(trofej se odemkne jednou, milníky cílů hlídá tabulka `goal_milestones`, výzva je
jednou za měsíc). Návyky, deník a progress cílů zůstávají brzděné.

**Doplněno 7. 10. 2026 — `XP_MULTIPLIER_BONUS`**: Achievement Combo se aktivuje
pár ms po XP za trofej, která ho spustila → aktivační bonus (+60 XP) narazil na
100ms závoru a **zahodil se, zatímco multiplier se zapnul** (device log:
`Validating XP addition: 60 from xp_multiplier_bonus` → „Too many transactions").
Stejně ohrožená je aktivace po dokončení výzvy. Pojistka u zdroje: každá
aktivační cesta odmítne, když už multiplier běží, a pak nastaví vlastní cooldown.

**Druhé pravidlo: hlas uživateli jen to, co DORAZILO.** Všechna 3 místa udělení
XP za trofej teď čtou `xpResult.success ? xpResult.xpGained : 0` a tuhle částku
používají pro modal, `xpGained` event i návratovou hodnotu. Dřív modal hlásil
„+200 XP" a XP bar animoval přírůstek, který se nestal.

**Navazující pravidlo: ZAPLAŤ NEJDŘÍV, ZAPIŠ POTOM.** Značka „odměna udělena" se
smí zapsat až po tom, co `addXP` ohlásí úspěch. Jinak jakékoliv budoucí zpřísnění
limitů začne tiše požírat odměny — přesně jako tady.

U milníků cílů to nestačilo: počítají se do `MAX_GOAL_TRANSACTIONS_PER_DAY`
(3 kladné transakce na cíl a den, sdílené s progressem), takže malý cíl splněný
naráz — progress + tři překročené prahy = 4 transakce — **vždycky** přišel
o odměnu za 75 %. Řešeno dvěma změnami v `SQLiteGoalStorage.addProgress`:

1. řádek do `goal_milestones` se zapíše až po úspěšném `addXP`; při odmítnutí
   zůstane milník **nevyřízený** místo falešně vyplaceného;
2. spouštěč je **„jsem nad prahem a ještě nemám"** místo „právě jsem překročil",
   takže nevyřízený milník se zkusí znovu při dalším přidání progressu — to už
   je denní rozpočet transakcí zpravidla obnovený. Proti dvojímu vyplacení
   chrání dál jen tabulka `goal_milestones`, stejně jako předtím.

⚠️ **Limity u `GOAL_MILESTONE` se ZÁMĚRNĚ neruší.** Dát mu `null` jako trofejím
by otevřelo farmu: smazání cíle maže i řádky v `goal_milestones` a XP nevrací
(`SQLiteGoalStorage:248`), takže by šlo donekonečna zakládat cíl → jeden progress
→ 260 XP → smazat. Trofej se odemkne jednou za život, cíl si uživatel založí
kdykoliv — proto u cílů limity zůstávají a řeší se jen ztráta odměny.

⚠️ **Testy tuhle třídu chyb NEODHALÍ**: `performXPAdditionInternal` přeskakuje
celou validaci, když běží pod Jestem (`isTestEnvironment`). Proto se odmítnutí
v testech musí **injektovat mockem** (viz `sqliteGoalStorage.progressXP.test.ts`
§ „refused milestone XP"). Tohle je důvod, proč chyba přežila všech 13 fází auditu.

**Regresní testy**: `xpLimits.test.ts` (5 vyňatých zdrojů projde
1 ms po předchozí transakci, 4 uživatelské akce jsou dál blokované). Negativní
kontrola: se starou podmínkou padají 3.

### 🚨 PRODUCTION FIX (24. 9. 2026): Transakce „z budoucnosti“ zablokovala veškeré XP

**Problém**: rate limit počítá `now − lastTransactionTime`. Leží-li poslední
transakce v budoucnosti, rozdíl je záporný → vždy „< 100 ms“ → **každý** zisk
z návyku, deníku i progressu cíle byl odmítnut, dokud hodiny budoucnost nedohnaly.
Odebírání (`subtractXP`) validací neprochází, takže odškrtnutí XP dál bralo.
Nalezeno device testem po načtení marketingových demo dat (dnešní XP řádek měl
čas 20:29, demo se načetlo ve 20:06). Stejně dopadne skutečný uživatel, kterému
se **posunou hodiny v telefonu dozadu** (ručně, nebo korekcí podle sítě).
Časová pásma to NEzpůsobují — timestampy jsou absolutní (epoch ms).

**Pravidlo**: záporný odstup = žádná nedávná transakce (`timeSinceLastTransaction >= 0`
v `xpLimits.ts`). Po dobu posunu hodin tak rate limit nebrzdí; denní stropy,
limit transakcí na cíl a symetrické vracení XP platí dál.

**Regresní testy**: `xpLimits.test.ts` § „a last transaction in the future does
not block“ (3 testy). Negativní kontrola: bez podmínky padají všechny 3.

### 🚨 PRODUCTION FIX (26. 7. 2026): Vracení XP ignorovalo multiplier → farmení

**Problém**: `performXPAdditionInternal()` násobí odměnu aktivním multiplierem
(`finalAmount = amount * multiplier`) a uloží ji **už znásobenou**. `subtractXP()`
ale odečítal ZÁKLADNÍ odměnu, kterou mu poslal volající — ten o multiplieru neví.

S aktivním 2× Harmony Streakem tak bylo vracení nesymetrické a **zaškrtávátko
u návyku se stalo nekonečným zdrojem XP**: splnění dalo +50, odškrtnutí vzalo jen
−25, každý cyklus tedy čistý +25. Nalezeno device testem (Petr se naklikal
z levelu 7 na 8 během několika sekund jediným návykem).

**Pravidlo (závazné): VRACENÍ MUSÍ ODEČÍST PŘESNĚ TO, CO BYLO PŘIDĚLENO.**

Přepočítávat z AKTUÁLNÍHO multiplieru je špatně v obou směrech:
- multiplier mezitím vypršel → odečetlo by se méně, než se dalo (zbytek zdarma);
- multiplier se mezitím zapnul → odečetlo by se víc, než uživatel kdy dostal.

**Implementace**: `GamificationService.findGrantedXPToReverse(source, sourceId, date)`
dohledá poslední **pozitivní** transakci pro danou entitu **v daném dni** a
`subtractXP()` odečte její skutečnou částku. Když se nic nenajde, použije se
základní odměna (chování před opravou — nikdy neodečte víc, než uživatel získal).
Denní filtr je právě ta pojistka proti přeodečtení: volání u cílů `metadata.date`
neposílají, takže se defaultuje na dnešek a mazání staršího záznamu spadne do
fallbacku.

**Volající zná přesnou částku** (`metadata.exactAmount: true`, od 2026-11-25): zápis
pokroku cíle si pamatuje své skutečné XP (`goal_progress.xp_awarded`), mazání ho pošle
s `exactAmount` a `subtractXP()` dohledání přeskočí — „poslední dnešní grant cíle“ může
patřit jinému zápisu téhož cíle. Viz `technical-guides:Goals.md` („Zpět vrací přesně“).

**Přesné vrácení odečtu** (`addXP` s `metadata.exactAmount: true` + `skipLimits`): násobič se znovu
nepoužije – vrací se částka, kterou odečet skutečně vzal.

**Denní strop cílů** (3 transakce na cíl) v SQLite počítá `goal_progress` + `goal_milestone` granty
**minus** jejich vrácení (záporné řádky), nejméně 0 – vrácený zápis místo uvolní, jako vždy dělala
cesta přes AsyncStorage. Test `src/services/__tests__/goalXpCapCounter.test.ts`.

**Když přidáváš nový zdroj XP, který lze vzít zpět**: `subtractXP()` **musí**
dostat `sourceId` — bez něj se dohledání nespustí a asymetrie se vrátí.

**Regresní testy**: `src/services/__tests__/xpReversalMultiplier.test.ts`
(10 testů — symetrie pod 2×, farmení v cyklu, expirace multiplieru mezi
přidělením a vrácením, aktivace multiplieru až po přidělení, cíle bez data,
fallback). Ověřeno negativní kontrolou: bez opravy 4 z nich padají.

### 🚨 Odečet je ve frontě a zapisuje relativně (audit vydání 7.1.0)

- **`subtractXP()` běží ve stejné `operationQueue` jako `addXP()`.** Obě otevírají transakci na
  jediném spojení k databázi; bez fronty odškrtnutí A souběžně se zaškrtnutím B jednu z nich
  shodilo („cannot start a transaction within a transaction“).
- **Celkový stav se v SQLite mění jen relativně** – `total_xp = total_xp + ?` při přičtení,
  `total_xp = MAX(0, total_xp - ?)` při odečtu. Nikdy ne absolutní číslo spočítané z dřívějšího čtení.
- **Co zapisuje z přečtené hodnoty, čte přes `readTotalXPOrThrow()`**, ne `getTotalXP()`.
  `getTotalXP()` při chybě čtení vrací 0 – pro zobrazení v pořádku, ale odečet spočítaný z té
  nuly by uživateli smazal všechno XP. Selhané čtení teď odečet zastaví (`success: false`),
  uložené XP zůstane.

```typescript
// ✅ CORRECT – zápis z přečtené hodnoty
const current = await this.readTotalXPOrThrow();   // chyba čtení = operace selže
await db.runAsync('UPDATE xp_state SET total_xp = MAX(0, total_xp - ?) ...', [amount]);

// ❌ WRONG – chyba čtení = 0, zápis 0 smaže celé XP
const current = await this.getTotalXP();
await db.runAsync('UPDATE xp_state SET total_xp = ? ...', [Math.max(0, current - amount)]);
```

Testy: `src/services/__tests__/xpAddSubtractRace.test.ts` (souběh v obou pořadích + chyba čtení
při odečtu). Negativní kontrola: se starým kódem padají.

### Multiplier Types & Rewards
```typescript
// Harmony Streak Multiplier (Primary System)
HARMONY_STREAK_MULTIPLIER: 2.0x XP      // Double XP for 24 hours
HARMONY_STREAK_DURATION: 24 hours        // Full day of 2x XP
HARMONY_STREAK_COOLDOWN: 168 hours       // 7 day cooldown

// Challenge Completion Multiplier  
CHALLENGE_COMPLETION_MULTIPLIER: 1.5x XP // After monthly challenge
CHALLENGE_COMPLETION_DURATION: 12 hours  // Half day of 1.5x XP
CHALLENGE_COMPLETION_COOLDOWN: 168 hours // 7 day cooldown

// Achievement Combo Multiplier (Rare)
ACHIEVEMENT_COMBO_MULTIPLIER: 2.5x XP    // 3 achievements in 24h
ACHIEVEMENT_COMBO_DURATION: 6 hours      // Short burst of 2.5x XP  
ACHIEVEMENT_COMBO_COOLDOWN: 72 hours     // 3 day cooldown

// Inactive User Return Multiplier (New System)
INACTIVE_USER_MULTIPLIER: 2.0x XP        // Double XP for comeback
INACTIVE_USER_DURATION: 48 hours         // 2 days of 2x XP
INACTIVE_USER_TRIGGER: 4+ days away      // Auto-activates on return
```

⚠️ **UI nesmí násobek ani délku psát natvrdo.** Multiplierů jsou 4 druhy s různou
hodnotou (2× / 2,5× / 1,5×) i délkou. Do 7. 10. 2026 měl Home text
`'2x XP Active!'` a „All XP gains are doubled", takže při Achievement Combo hlásil
2× a uživatel dostával 25 × 2,5 = 62,5 XP. Aktivační modal (`MultiplierActivationModal`)
navíc u každého zdroje ukazoval počet dní Harmony Streaku, „24h" a Harmony příběh.
**Pravidlo**: násobek a délka se berou z `ActiveMultiplierInfo`
(`multiplier`, `activatedAt`/`expiresAt`). Harmony-specifické prvky (streak, příběh
„3 funkce 7 dní") jen při `source === 'harmony_streak'`. Event
`xpMultiplierActivated` nese `xpBonusAwarded`, jinak modal ukáže „+0".

### Harmony Streak Activation Requirements
```typescript
// User must achieve ALL 3 categories daily for 7 consecutive days:
Daily Requirements for Harmony Streak:
- ✅ At least 1 habit completion (scheduled or bonus)
- ✅ At least 3 journal entries (meeting daily minimum) 
- ✅ At least 1 goal progress update

// Streak Calculation:
HARMONY_STREAK_DAYS_REQUIRED: 7          // Must maintain for 7 days
Consecutive days only - missing any requirement breaks streak

// Activation Bonus: NONE (Petr 2026-11-21, O-10)
// Switching the harmony multiplier on pays no XP — the reward is the 2× itself.
// The old +240 (24 h × 10) was added after the multiplier was stored, so it
// silently doubled to 480 and no screen mentioned it. Guard test:
// xpMultiplier.loyalty.test.ts → "switching the harmony multiplier on pays no XP".
// Achievement combo and challenge completion: no activation bonus either
// (Petr 2026-11-21, O-16). The comeback boost keeps its COMEBACK_BONUS, but it is
// credited BEFORE the 2× is stored, so it is never doubled; a failed bonus does
// not cancel the boost. Guard tests in xpMultiplier.loyalty.test.ts (O-16).
// Rule for any future multiplier: an XP bonus that belongs to switching a
// multiplier on is credited before storeActiveMultiplier(), never after.
```

### Daily Limits Scale with Multipliers
```typescript
// CRITICAL: When multiplier is active, ALL daily limits scale
Base Limits (1x):                      With 2x Multiplier:
TOTAL_DAILY_MAX: 1500 XP         →      3000 XP
HABITS_MAX_DAILY: 500 XP         →      1000 XP  
JOURNAL_MAX_DAILY: 415 XP        →      830 XP
GOALS_MAX_DAILY: 400 XP          →      800 XP (GOAL_COMPLETION outside limits; own guards: age + 3/day)
ENGAGEMENT_MAX_DAILY: 200 XP     →      400 XP

// Transaction limits DO NOT scale (fairness)
Goal transactions: Still 3 per goal per day
Journal anti-spam: Still entry 14+ = 0 XP
```

---

## Inactive User Re-engagement System

### ✅ COMPLETE IMPLEMENTATION
Automatically re-engage users who become inactive with 2x XP boost system that activates upon return.

### System Architecture
```typescript
// Inactive User Detection
XPMultiplierService.checkInactiveUserStatus(): {
  isInactive: boolean;           // 4+ days without app opening
  daysSinceLastActivity: number; // Exact days count
  shouldActivateBoost: boolean;  // Ready for boost activation
  lastActivityDate: string;      // Last recorded activity
}

// Auto-Activation on App Launch
AppInitializationService.initializeGamificationService() {
  const boostResult = await XPMultiplierService.checkAndActivateInactiveUserBoost();
  // Seamless activation without user interaction
}
```

### Boost Configuration
```typescript
// Inactive User Boost Settings
INACTIVE_THRESHOLD: 4 days              // Minimum inactive period
BOOST_MULTIPLIER: 2.0x XP               // Double all XP rewards
BOOST_DURATION: 48 hours                // 2 full days of boost
AUTO_ACTIVATION: true                   // Activates automatically on return
COMEBACK_BONUS: 25 XP                   // Welcome back bonus XP
```

---

## Reversal Logic (Minus XP)

### Core Principle
Every action must be fully reversible without exploitation opportunities.

### Reversal Patterns
```typescript
// Pattern 1: Delete 'add' operation → Subtract XP
User adds goal progress +5 → +35 XP ✅
User deletes that progress → -35 XP ✅  
Net result: 0 XP (fair)

// Pattern 2: Delete 'subtract' operation → Add XP back  
User adds goal regress -3 → -35 XP ❌ (penalized)
User deletes that regress → +35 XP ✅ (penalty reversed)
Net result: 0 XP (fair)

// Pattern 3: Transaction limit recovery
User has 3/3 goal transactions → Daily limit reached
User deletes 1 transaction → 2/3 transactions → Can add new progress
```

### Daily Limit Impact of Minus XP
```typescript
// CRITICAL: Minus XP operations affect daily limits
Example Goal Progress Flow:
1. Add progress +2 → +35 XP, transactions: 1/3 ✅
2. Add progress +3 → +35 XP, transactions: 2/3 ✅  
3. Add progress +1 → +35 XP, transactions: 3/3 ✅ (LIMIT REACHED)
4. Try add progress +2 → BLOCKED (limit reached) ❌

5. Delete progress from step 2 → -35 XP, transactions: 2/3 ✅
6. Add new progress +4 → +35 XP, transactions: 3/3 ✅ (SLOT RECOVERED)
```

---

## Journal XP Tracking & Anti-Spam System

### 🚨 FUNDAMENTAL PRINCIPLE
Journal XP calculation relies on accurate `journalEntryCount` tracking that MUST synchronize with actual entry creation/deletion operations.

### Position-Based XP Calculation Rules
```typescript
// Position-based calculation (NOT historical position)
Position 1: 20 XP  // First daily entry
Position 2: 20 XP  // Second daily entry  
Position 3: 20 XP  // Third daily entry
Position 4-13: 8 XP // Bonus entries (limited)
Position 14+: 0 XP  // ANTI-SPAM: No XP for excessive entries
```

### Daily Counter Tracking System
```typescript
// Two-Level Tracking Architecture
// Level 1: Storage Layer (gratitudeStorage.ts)  
const dayGratitudes = gratitudes.filter(g => g.date === input.date);
const totalCount = dayGratitudes.length + 1; // Real count of existing entries

// Level 2: Anti-Spam Layer (GamificationService.ts)
interface DailyXPData {
  journalEntryCount: number; // Daily counter for anti-spam protection
}
```

### Synchronization Requirements
```typescript
// ✅ CREATE Operation (gratitudeStorage.create)
1. Create entry in storage
2. Award XP via GamificationService.addXP()
3. GamificationService increments journalEntryCount

// ✅ DELETE Operation (gratitudeStorage.delete) 
1. Delete entry from storage
2. Subtract XP via GamificationService.subtractXP()
3. GamificationService decrements journalEntryCount

// 🚨 CRITICAL: Both operations MUST happen or counter desynchronization occurs
```

---

## Journal Bonus Milestone System

### ✅ FULLY IMPLEMENTED
**STATUS**: Bonus milestone rewards are awarded correctly in both SQLiteGratitudeStorage and gratitudeStorage

### Bonus Milestone XP Awards
```typescript
// Additional XP on top of basic entry XP - IMPLEMENTED
Entry #4 (4th journal entry): +8 XP (basic) + 25 XP (⭐ milestone) = 33 XP total
Entry #8 (8th journal entry): +8 XP (basic) + 50 XP (🔥 milestone) = 58 XP total
Entry #13 (13th journal entry): +8 XP (basic) + 100 XP (👑 milestone) = 108 XP total
```

### Implementation Locations
- **SQLiteGratitudeStorage.create()**: Lines 250-301 - Combines base XP + milestone XP in single transaction
- **gratitudeStorage.create()**: Lines 50-90 - Same logic for AsyncStorage fallback

### Implementation Details
```typescript
// In SQLiteGratitudeStorage.create() - IMPLEMENTED
// Calculate milestone XP for bonuses (⭐🔥👑)
let milestoneXpAmount = 0;
if (isBonus) {
  if (order === 4) milestoneXpAmount = XP_REWARDS.JOURNAL.FIRST_BONUS_MILESTONE;  // 25 XP
  else if (order === 8) milestoneXpAmount = XP_REWARDS.JOURNAL.FIFTH_BONUS_MILESTONE;  // 50 XP
  else if (order === 13) milestoneXpAmount = XP_REWARDS.JOURNAL.TENTH_BONUS_MILESTONE; // 100 XP
}

// Combine base XP + milestone XP for single transaction
const totalXpAmount = baseXpAmount + milestoneXpAmount;
await GamificationService.addXP(totalXpAmount, {
  source: milestoneXpAmount > 0 ? XPSourceType.JOURNAL_BONUS_MILESTONE : xpSource,
  // ...
});

// Update milestone counters (starCount, flameCount, crownCount)
if (milestoneXpAmount > 0) {
  if (order === 4) updatedStreak.starCount += 1;
  else if (order === 8) updatedStreak.flameCount += 1;
  else if (order === 13) updatedStreak.crownCount += 1;
}
```

---

## Architecture Enforcement

### Single Source of Truth
```typescript
// ✅ CORRECT: Only GamificationService handles XP
await habitStorage.createCompletion(habitId, date, isBonus)
await GamificationService.addXP(25, { source: XPSourceType.HABIT_COMPLETION })

// ❌ FORBIDDEN: Storage layers with XP logic
await habitStorage.createCompletionWithXP() // NEVER DO THIS
```

### Storage Layer Rules
```typescript
// Storage layers MUST be XP-free
habitStorage.ts   // ✅ Creates completion + calls GamificationService.addXP()
gratitudeStorage.ts // ✅ Creates entry + calls GamificationService.addXP()  
goalStorage.ts    // ✅ Creates progress + calls GamificationService.addXP()

// Storage layers MUST handle deletion XP reversal
habitStorage.deleteCompletion()     // ✅ MUST call GamificationService.subtractXP()
gratitudeStorage.delete()          // ✅ MUST call GamificationService.subtractXP()
goalStorage.deleteProgress()       // ✅ MUST call GamificationService.subtractXP()
```

---

## Performance Requirements

### 60fps Guarantee
```typescript
// Every XP operation must complete in <16.67ms
Operation speed: <16.67ms per XP operation
Caching: 100ms cache validity for smooth animations
Optimistic updates: Real-time UI with background sync
```

---

## Testing & Validation

### Mandatory Validation
```typescript  
// All XP operations MUST validate:
- Amount > 0 (for addXP)
- Valid XPSourceType
- Daily limits not exceeded
- Anti-spam rules respected
- Source ID provided when required

// All XP operations MUST handle errors gracefully
try {
  await GamificationService.addXP(amount, options)
} catch (error) {
  // XP failure MUST NOT break core functionality
  console.error('XP operation failed:', error)
}
```

### Integration with Achievements
```typescript
// Achievements NEVER add XP directly
// They ONLY call GamificationService.addXP()

await GamificationService.addXP(xpAmount, { 
  source: XPSourceType.ACHIEVEMENT_UNLOCK,
  sourceId: achievement.id,
  description: achievement.title
})

// XP amounts by rarity:
Common: 50 XP, Rare: 100 XP, Epic: 200 XP, Legendary: 500 XP
```

---

**GOLDEN RULE**: *"One gamification system, clear rules, zero exceptions, full reversibility"*

---

## Oznámení „násobič připraven“ – jednou na připravení (D-9, migrace E9, 2026-11-24)
Klíč jednoho připravení = `calculateHarmonyStreak().streakStartDate`. Uložený v AsyncStorage
`xp_multiplier_ready_announced`; oznámení se ukáže, jen když `shouldAnnounceReady(status, klíč, uložený)`
(`src/services/xpDisplay/multiplierDisplay.ts`, test). Nová série = nový klíč = nové oznámení. Přehlédnuté oznámení
nic nebere: tečka na odznaku a zlaté tlačítko v panelu úrovně zůstávají (P73).
