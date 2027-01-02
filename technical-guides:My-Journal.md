# SelfRise V2 My Journal System - Technical Guide

*Business logic and non-gamification features for the Journal/Gratitude system*

## Table of Contents

1. [Journal Business Logic](#journal-business-logic)
2. [Daily Requirements](#daily-requirements)
3. [Frozen Streak System](#frozen-streak-system)
4. [UI/UX Guidelines](#uiux-guidelines)
5. [Ad Integration](#ad-integration)
6. [Testing & Validation](#testing--validation)

---

## Journal Business Logic

### Core Concept
My Journal (Gratitude) system allows users to record daily gratitude entries with streak tracking and completion protection mechanisms.

### Key Components
- **gratitudeStorage.ts**: Core storage layer for journal entries
- **GratitudeStreak**: Streak tracking with frozen protection
- **Daily Completion Rules**: 3+ entries requirement for streak maintenance
- **Recovery System**: Ad-based streak protection

### Architecture Separation
```typescript
// ✅ Journal Business Logic (this guide)
- Daily completion requirements (3+ entries)
- Streak tracking and protection
- Ad-based recovery system
- UI/UX behavior for frozen states

// ✅ Gamification Logic (separate guide)
- XP position-based rewards
- Anti-spam XP limits  
- Journal bonus milestones
- Daily XP limits integration
```

---

## Daily Requirements

### 🚨 Datum nového zápisu = `useToday()` (audit vydání 7.1.0, 2026-12-17)

Stránka deníku (i historie a statistiky) bere „dnes“ z `useToday()`, nikdy z `today()` spočítaného
v těle komponenty – jinak zápis ráno po noci na pozadí dostal včerejší datum. Pravidlo a test viz
`technical-guides:Habits.md` → „Dnes“ na obrazovce sleduje hodiny.

### 🚨 Číslování záznamů: VŽDY souvislá řada 1..N (fix 26. 7. 2026)

`gratitude_number` **není jen popisek** — znamená „N-tý záznam toho dne" a všechno
navazující ho tak čte:

| Kde | Jak se pozice používá |
|---|---|
| `mapRowToGratitude` | `isBonus = gratitude_number > 3` |
| `getXPForJournalEntry(position)` | základní XP podle pozice |
| `create()` | milníky ⭐🔥👑 se udělují při pozici přesně **4 / 8 / 13** |

**Pravidlo: po každém smazání se den přečísluje na souvislou řadu 1..N.**
Slouží k tomu `SQLiteGratitudeStorage.renumberDay(date)`, volaná z `delete()`
(zavře mezeru) i z `create()` před výpočtem pozice (uzdraví data rozbitá dřív).

**Co se stalo bez toho** (nalezeno device testem, Petr): `create()` počítalo
pozici jako `COUNT(*) + 1`, ale `delete()` mezeru nechával. Po smazání 2. z 5
záznamů zůstalo 1,3,4,5 — počet 4, takže další záznam dostal **druhou pětku**.
V seznamu bylo `1, 3, 4, 5, 5` a všechny záznamy za mezerou měly špatnou
klasifikaci bonusu.

**Regresní testy**: `src/services/storage/__tests__/sqliteGratitudeStorage.numbering.test.ts`
(8 testů — mezera po smazání, Petrův přesný scénář, 5 cyklů smaž+přidej bez
duplikátu, překlopení `isBonus` po přečíslování, uzdravení starých dat,
respektování explicitně zadané pozice, nezávislost dnů). Ověřeno negativní
kontrolou: bez opravy 6 z 8 padá.

### 🚨 Vracení XP při smazání: VRACÍ SE POSLEDNÍ POZICE (fix 26. 7. 2026)

**Pravidlo: hodnota dne závisí na POČTU záznamů, ne na tom, který uživatel smaže.**
Protože se den po smazání přečísluje, pozice, která reálně zmizí, je **vždy
poslední**. Vrací se tedy `base(N) + milestone(N)`, kde `N` je počet záznamů
**před** smazáním.

Formálně: vrácení = `V(N) − V(N−1)`, což je z konstrukce přesně hodnota poslední
pozice — platí pro každé `N`, není to heuristika. (`V(N)` = hodnota dne s N záznamy.)

**Co bylo špatně**: vracela se pozice smazaného řádku. Petrův příklad — 4 záznamy
= 20+20+20+(8+⭐25) = **93 XP**; po smazání 2. zbydou 3 záznamy, které mají mít
**60 XP**; starý kód vrátil pozici 2 (20 XP) a nechal **73 XP**, tedy o 13 víc.

| Model | Odečte | Zůstane |
|---|---|---|
| starý (pozice smazaného) | 20 | 73 ❌ |
| **nový (poslední pozice)** | 8 + 25 = 33 | **60** ✅ |

**Tím se ZAVŘEL i milníkový únik** (dřív zdokumentovaný jako otevřený): ⭐, které
se udělí znovu při napsání nahrazujícího záznamu, bylo předtím vráceno, takže
cyklus smaž+přidej je čistá nula. Dřív +13 za cyklus.

⚠️ **Proto se NESMÍ přidat pojistka „milník jen jednou za den"** — po legitimním
smazání bylo milníkové XP vráceno, takže je *správné* udělit ho příště znovu.
Pojistka by uživatele okrádala. (Petr tuhle kolizi zachytil dřív, než jsem ji
naimplementoval.)

**Souhra s multiplierem** (viz @technical-guides:Gamification-Core.md): vrací se
částka, která byla za tu pozici **skutečně udělena**, včetně multiplieru.
`delete()` proto posílá `metadata.reverseByPosition: true` a
`GamificationService.findGrantedXPToReverse` dohledá grant podle
`metadata.entryPosition`, **ne** podle `sourceId` — po přečíslování už záznam na
pozici N není ten, komu se za ni platilo.

**Jediný zdroj pravdy pro obě strany**: `getMilestoneXP(position)` a
`getXPSourceForPosition(position)` používá `create()` i `delete()`. Když se
rozcházely, cyklus smaž+přidej razil XP.

**Regresní testy**: `src/services/storage/__tests__/sqliteGratitudeStorage.deletionXP.test.ts`
(8 testů — Petrův příklad, vrácení poslední pozice bez ohledu na smazaný řádek,
mazání až na nulu, milníkový únik = 0, pozice 8 (🔥), pod 2× multiplierem,
multiplier vypršel mezi udělením a smazáním). Negativní kontrola: se starým
modelem padá 7 z 8.

### Streak Completion Rules
```typescript
// Daily completion requirements for streak maintenance
MINIMUM_DAILY_ENTRIES: 3                 // Required for streak continuation
STREAK_PROTECTION_ENABLED: true          // Frozen streak system active
GRACE_PERIOD_HOURS: 24                   // Until midnight for daily completion
AUTO_RESET_PROTECTION: 3 days            // Max debt before auto-reset
```

### Completion States
```typescript
interface DailyCompletionState {
  entriesCount: number;                   // Number of entries today
  isComplete: boolean;                    // 3+ entries = complete day
  streakStatus: 'active' | 'frozen' | 'broken';
  frozenDays: number;                     // 0-3 accumulated debt days
  canRecover: boolean;                    // Ad recovery available
}
```

### Daily Logic Flow
```typescript
// Daily completion check logic
const checkDailyCompletion = (entriesCount: number): DailyCompletionState => {
  const isComplete = entriesCount >= 3;

  if (isComplete) {
    return { streakStatus: 'active', frozenDays: 0 };
  } else {
    // Incomplete day → accumulate debt
    return { streakStatus: 'frozen', frozenDays: currentDebt + 1 };
  }
}
```

> ⚠️ **Upřesnění (červenec 2026)**: `frozenDays: 0` ve větvi `isComplete` znamená
> pouze "dnešek nepřidává NOVÝ dluh". **Dokončení dneška NIKDY nemaže dluh
> z minulých dní** — viz Debt Gate níže.

### 🚧 Debt Gate — závazné pravidlo (produktové rozhodnutí, červenec 2026)

**Když existuje nezaplacený dluh (frozen streak), uživatel NESMÍ psát nové záznamy.**
Má přesně dvě cesty:

1. **Zaplatit dluh** (1 reklama = 1 zmeškaný den) → streak pokračuje tam, kde skončil
   (po zaplacení + dokončení dneška: `streakBeforeFreeze + 1`).
2. **Start Fresh** (bez reklam, explicitní volba v warm-up modalu) → streak začíná od 0,
   `longestStreak` zůstává zachován.

**Implementace řetězu:**
- `GratitudeInput.handleSubmit` — brána: `Math.max(saved.frozenDays, calculateFrozenDays())`
  \> 0 → redirect na Home s `openDebtModal: 'true'` (auto-otevře warm-up modal).
- `calculateFrozenDays()` — **BEZ** "today complete → 0" early returnu. Dluh = nezaplacené
  minulé dny, dnešek na něj nemá vliv. (Starý early return způsoboval tichý wipe:
  frozen + 3 dnešní záznamy → dluh "zmizel" → přepočet přes nezaplacenou mezeru →
  streak 15 → 1, a reklamy už nešly zaplatit.)
- `adsNeededToWarmUp()` — **BEZ** "3+ entries today → 0" early returnu. Dluh je splatný,
  dokud není zaplacen nebo Start Fresh.
- `executeForceResetDebt` (nouzové odpuštění při problémech s reklamami) — používá
  `applySingleWarmUpPayment()` smyčku (platby bez reklam), NE přímý zápis streak stavu.
  (Stará verze zapisovala do AsyncStorage přes BaseStorage — na SQLite tichý no-op.)

**Regresní testy:** `src/services/storage/__tests__/sqliteGratitudeStorage.streakDebt.test.ts`
(20 testů proti reálné in-memory SQLite). Pád kteréhokoliv = tichá destrukce streaků
uživatelů = release blocker.

---

## Frozen Streak System

### ✅ FULLY IMPLEMENTED

### System Overview
Frozen Streak protects user journal streaks from complete loss when they miss daily requirements. Instead of resetting to 0, streaks become "frozen" and can be "warmed up" through ad-watching.

### Basic Rules
```typescript
DAILY_REQUIREMENT: 3+ journal entries = complete day
INCOMPLETE_DAY: 0-2 entries = debt accumulation  
MAX_DEBT_DAYS: 3 days (auto-reset after 3+ days)
RECOVERY_METHOD: 1 ad per missed day
AUTO_RESET_THRESHOLD: 4+ consecutive incomplete days
```

### Debt Tracking System
```typescript
interface GratitudeStreak {
  currentStreak: number;               // Current streak value (preserved when frozen)
  frozenDays: number;                  // 0-3, accumulated missed days
  isFrozen: boolean;                   // true when frozenDays > 0
  canRecoverWithAd: boolean;           // true if frozenDays 1-3
  warmUpPayments: WarmUpPayment[];     // Track ad payments for recovery
  autoResetTimestamp: Date | null;     // Auto-reset protection timestamp
  autoResetReason: string | null;      // Reset reason tracking
  lastCompletionDate: string;          // Last day with 3+ entries
}
```

### State Transitions
```typescript
// Normal → Frozen (when daily requirement not met)
Normal State (3+ entries) → Frozen State (debt accumulates)

// Frozen → Normal (through ad recovery)
Frozen State + Ad Payment → Normal State (debt cleared)

// Frozen → Broken (auto-reset after 3+ days)
Frozen State (4+ days debt) → Auto-Reset → New Streak (starts at 0)
```

### Recovery Mechanism
```typescript
interface WarmUpPayment {
  debtDay: string;                     // Which debt day this payment covers
  paymentTimestamp: Date;              // When ad was watched
  adType: 'rewarded_video';            // Type of ad watched
  isValid: boolean;                    // Payment validation status
}

// Recovery calculation
const calculateRecoveryNeeded = (frozenDays: number): number => {
  return Math.min(frozenDays, 3); // Max 3 ads required
}
```

---

## UI/UX Guidelines

### Visual States

#### Normal Streak State
```typescript
// UI appearance when streak is active
streakNumber: "15" (standard app color)
streakLabel: "days"
status: "🔥 Streak Active"
backgroundColor: normal theme
actionButton: hidden
```

#### Frozen Streak State
```typescript
// UI appearance when streak is frozen
streakNumber: "15" (ice blue color ❄️)
streakLabel: "frozen"
status: "❄️ Streak Frozen: 2 days - Tap to warm up"
warning: "❄️ Streak Frozen: 2 day(s) - Tap to warm up"
backgroundColor: light blue tint
actionButton: "Warm Up Streak" (visible)
```

### Modal Design: "Warm Up Your Streak"
```typescript
// Recovery modal specifications
title: "Warm Up Your Streak"
description: "Watch ads to recover your frozen streak"
debtDisplay: "Frozen for X days"
progressBar: {
  current: adsWatched,
  total: frozenDays,
  color: ice blue theme
}
adButton: "Watch Ad" (per debt day)
successMessage: "🎉 Streak Rescued!"
```

### Home Screen Integration
```typescript
// Display location: Home screen streak section
position: "Next to trophy and reorganizer icons"
scrollBehavior: "Non-scrolling header area"
visibility: "Always visible when frozen"
tapBehavior: "Opens recovery modal"
```

### Daily Inspiration — trvalá karta deníku (od 2026-10-04, rozhodnutí Petra)

`src/components/gratitude/DailyMotivationalQuote.tsx` se vykresluje v `app/(tabs)/journal.tsx`
**pod tlačítky Historie / Statistiky a nad dnešními záznamy — vždy**, i když už den má zápisy.
Přesunuto z Home: sekce `dailyQuote` už v Home ani v jeho přizpůsobení neexistuje
(`defaultHomeComponents`); staré uložené preference ji zahodí samy, protože
`homePreferencesStorage.getPreferences()` staví seznam z výchozích sekcí.

```tsx
// ✅ CORRECT — karta i prázdný stav, každé má svou roli
<DailyMotivationalQuote />          // nálada dne, vždy viditelná
<GratitudeList gratitudes={…} />    // prázdný den → „What went well today?" + popisek
// ❌ WRONG — citát MÍSTO prázdného stavu
```
**Proč**: prázdný stav je jediné místo, které novému uživateli vysvětlí, co do deníku psát
(zrušený tutoriál to dělal ve dvou krocích). Citát místo něj by navíc zmizel s prvním zápisem dne.

---

## Ad Integration

### Testing vs Production

#### Development/Testing Mode
```typescript
// Mock ad system for testing
mockAdWatching: true
adDuration: 1 second (instant)
alwaysSuccessful: true
testingActions: [
  'Simulate ad completion',
  'Test recovery flow',
  'Validate debt clearing'
]
```

#### Production Mode
```typescript
// Real AdMob integration required
adProvider: 'AdMob Rewarded Video'
adDuration: 15-30 seconds
rewardValidation: server-side
errorHandling: retry mechanism
adLoadingStates: loading/ready/failed
```

### Ad Flow Integration
```typescript
// Complete ad recovery flow
1. User taps frozen streak → Opens modal
2. User taps "Watch Ad" → AdMob loads
3. User watches full ad → Reward granted
4. System validates reward → Debt day cleared
5. Update UI → Progress bar advances
6. Repeat until all debt cleared → Streak restored
```

---

## ⚠️ CRITICAL IMPLEMENTATION WARNINGS

### Architecture Pitfalls Prevention

**🚨 DANGER ZONES - Implementation Traps:**

#### 1. autoResetTimestamp Logic Trap
```typescript
// ❌ FATAL: Never block debt calculation for extended periods
if (autoResetTimestamp && hoursSinceReset < 24) return 0; // BREAKS FROZEN STREAK

// ✅ CORRECT: Only short-term phantom debt prevention  
if (autoResetTimestamp && hoursSinceReset < 1) return 0; // Safe window
```

**Rule:** autoResetTimestamp = edge case handler only, NOT main logic controller

#### 2. Exception Handling Data Loss
```typescript
// ❌ FATAL: Resetting user data on calculation errors
catch (error) {
  setStreak({ currentStreak: 0 }); // DESTROYS USER PROGRESS
}

// ✅ CORRECT: Preserve existing data in errors
catch (error) {
  const fallbackData = await getStreak(); // Preserve user streak
  setStreak(fallbackData);
}
```

**Rule:** Exception = preserve data, never default to 0

#### 3. Early Return Logic Pollution
```typescript
// ❌ DANGER: Too many early returns bypass core logic
if (condition1) return 0;
if (condition2) return 0;  
if (condition3) return 0;
// Core frozen streak logic never reached!

// ✅ CORRECT: Minimal early returns, core logic protected
if (todayComplete) return 0; // Only obvious cases
// Core debt calculation always runs
```

#### 4. Dvě změny série naráz (nalezeno 2026-12-28)
```typescript
// ❌ FATAL: výpočet čte v několika krocích a zapisuje až na konci. Každý start spustí dva
// (načtení deníku a karta série na Home). Po 4 vynechaných dnech první sérii ukončil, druhý
// četl půlku před jeho zápisem a půlku po něm a vrátil „24 dní, zmrazeno, 4 reklamy“.
async calculateAndUpdateStreak() { /* číst … číst … */ await this.updateStreak(result); }

// ✅ CORRECT: každá změna série čeká, až ta před ní skončí
calculateAndUpdateStreak() { return this.inTurn(() => this.recalculateStreak()); }
```

**Rule:** kdo mění sérii (výpočet, platba za den, Start Fresh), jde přes `inTurn`
(`SQLiteGratitudeStorage`). **Zevnitř** se volá jen `recalculateStreak()`; veřejná metoda by čekala
sama na sebe. Stejná příčina uměla přepsat Start Fresh a vyplatit odměnu za sérii dvakrát.

### 🧪 Mandatory Pre-Deploy Testing

**These scenarios MUST pass before any deployment:**

```typescript
// CRITICAL: Frozen Streak Functionality Test
describe('CRITICAL: Frozen Streak System', () => {
  it('MUST: User with streak 15 → miss 1 day → shows frozen (NOT 0)', async () => {
    // Setup: User has 15-day streak
    // Action: Miss 1 day (0-2 entries)
    // Expected: currentStreak=15, isFrozen=true, frozenDays=1
    // FATAL IF: currentStreak=0 (indicates broken system)
  });

  it('MUST: Previous reset exists → miss day → still freezes', async () => {
    // Setup: User had auto-reset weeks ago, now has streak 10
    // Action: Miss 1 day
    // Expected: Streak freezes (not resets again)
    // FATAL IF: autoResetTimestamp blocks freezing
  });

  it('MUST: Calculation error → preserves user streak', async () => {
    // Setup: User has streak 20
    // Action: Force calculation error
    // Expected: UI shows streak 20 (from fallback data)
    // FATAL IF: UI shows streak 0
  });
});
```

### 🔍 Code Review Checklist

**Before ANY merge touching frozen streak logic:**

- [ ] **autoResetTimestamp prevention ≤ 1 hour** (never 24h+)
- [ ] **calculateFrozenDays() core logic protected** from early returns  
- [ ] **Exception handlers preserve user data** (no default to 0)
- [ ] **Test: streak 15 + miss 1 day = frozen state** (not 0)
- [ ] **Test: Previous reset + miss day = still freezes** (not permanent 0)
- [ ] **Test: dvě změny série naráz** (`streakDebt.test.ts`, „two changes of the streak at once“) – nová
      metoda, která sérii mění, jde přes `inTurn` a má tam svůj případ

### 🎯 Implementation Principles

1. **Data Preservation First:** User streak values are sacred - never reset without explicit action
2. **Minimal Early Returns:** Core debt calculation must run unless obviously unnecessary  
3. **Edge Case Isolation:** Special cases (autoReset prevention) must not affect normal operation
4. **Fallback Strategy:** Always attempt to preserve existing data during errors
5. **Test-Driven Validation:** Critical user journeys must be tested before deployment

---

## Testing & Validation

### Critical Test Scenarios
```typescript
describe('Journal Business Logic Testing', () => {
  it('should track daily completion correctly', async () => {
    // Test 3+ entries = complete day
    // Test 0-2 entries = incomplete day
  })
  
  it('should accumulate debt properly', async () => {
    // Test debt accumulation for incomplete days
    // Test max 3 debt days before auto-reset
  })
  
  it('should handle frozen streak recovery', async () => {
    // Test ad-based recovery system
    // Test debt clearing per ad watched
  })
  
  it('should auto-reset after max debt', async () => {
    // Test auto-reset protection at 4+ days
    // Test new streak starts from 0
  })
  
  it('should maintain streak value during freeze', async () => {
    // Test streak value preserved when frozen
    // Test restoration to original value after recovery
  })
})
```

### Edge Cases Validation
```typescript
// Critical edge cases to test
1. Exactly 3 entries → should complete day ✅
2. 2 entries → should start freezing ❄️  
3. Multiple incomplete days → should accumulate debt
4. 4+ incomplete days → should auto-reset ♻️
5. Recovery with partial ads → should track progress
6. App closure during recovery → should restore state
```

### Performance Requirements
```typescript
// Business logic operations must be fast
Daily completion check: <10ms
Debt calculation: <20ms
Recovery validation: <50ms
UI state updates: <100ms
```

---

## Integration with Other Systems

### Gamification Integration
```typescript
// Clear separation of concerns
Journal Business Logic → Handles completion rules, streak protection
Gamification System → Handles XP rewards, daily limits, anti-spam

// Shared data points
dailyEntryCount: used by both systems
completionStatus: journal → gamification (for streak milestone XP)
```

**Odměna za sérii (od 14. 11. 2026):** na konci `calculateAndUpdateStreak()` se volá
`awardStreakReward(finalCurrentStreak)` – 75/100/150/250/500 XP za 7/21/30/100/365 dní, jednou za běh
série (tabulka `journal_streak_rewards`). Volá se až **po uložení série** a **nikdy nevyhazuje výjimku**:
chyba odměny nesmí rozbít výpočet série. Cesta automatického resetu (dluh > 3 dny) neplatí nic.
Slavených délek je 17 (`JOURNAL_STREAK_MILESTONES`), platí jen těchto pět (`JOURNAL_STREAK_REWARDS`).
Pravidla výplaty: @technical-guides:Gamification-Core.md → „Journal System XP“.

### Storage Integration
```typescript
// gratitudeStorage.ts responsibilities
- Entry CRUD operations
- Daily count calculation  
- Streak state persistence
- Recovery payment tracking

// NOT responsible for:
- XP calculation (→ GamificationService)
- Daily XP limits (→ GamificationService)
- Milestone bonuses (→ GamificationService)
```

---

## Journal Modal Priority System

### 🚨 CRITICAL: Journal Modals are Tier 1 Priority (Activity Modals)

Journal celebrations represent immediate user actions and MUST have highest priority in the 3-tier modal system:

```typescript
// 3-TIER MODAL PRIORITY SYSTEM for Journal:
1. ACTIVITY MODALS (Tier 1 - HIGHEST Priority - Journal is HERE)
   ✅ Daily completion — IN PLACE on the Today card since E12 (R-13), no window
   ✅ Bonus milestone celebrations (⭐ 4th, 🔥 8th, 👑 13th entries)
   ✅ Streak milestone celebrations (17 days — see below)
   ✅ All Journal-specific celebrations

2. ACHIEVEMENT MODALS (Tier 2 - Wait for Journal modals)
   - Achievement unlocks triggered by journal activities

3. LEVEL-UP MODALS (Tier 3 - Wait for Journal + Achievement modals)
   - Level celebrations caused by journal XP
```

### 📓 Obrazovka Deníku v novém vzhledu (E12, 2026-11-25)
`app/(tabs)/journal.tsx` → `src/components/journal/JournalPage.tsx`. **Pořadí shora:** horní řádek (Historie,
Statistiky – jen tam, P35) → nadpis → karta **Dnes** (`TodayCard`: počet / 3, tři dílky, plamen a série,
bonusová cesta ⭐ 4 · 🔥 8 · 👑 13, nejdelší série, ⭐🔥👑 → statistiky) → dvě **dlaždice zápisu** (co další
záznam přinese) → **citát dne (vždy nad dnešními záznamy)** → dnešní záznamy 1..N s „⋯“ (upravit / smazat).
- **První dny patří jen třem zápisům (2027-01-01, `bonusesOpen` v `journalDayLogic.ts`):** bonusová cesta, řádek ⭐🔥👑
  (i na kartě série na Home) a slib bonusu na dlaždicích se ukážou, až má nejdelší série 3 dny, člověk má aspoň jeden odznak
  nebo sám napíše čtvrtý zápis. ✅ Třetí den se rozevřou s cestou až po slunci (`useHeld`). ❌ Hned první večer: kritik po
  „Today’s three are done“ uviděl cestu o dalších deseti zápisech. Bonusy se **platí** beze změny, jen se neukazují.
- **Dlaždice slibuje, co opravdu přijde:** XP na ní je vynásobené běžícím násobičem (`factor`), půlka bodu se zahodí jako
  v oznámení. „+20“ a pak „+50 XP“ vypadalo jako chyba. **Totéž platí pro list na psaní** (`EntryComposer factor`, od
  2027-01-02; dlaždice slibovala +40 a list, který otevřela, +20).
- **Karta zápisu je klidná (premium 11.7, 2026-12-23):** vede text patkovým písmem (varianta `entry`, stejná
  i v poli pro psaní), nad ním jen barevná ikona typu, čas (ve výsledcích hledání i datum) a „⋯“. Čas píše `useClock()`
  podle hodin telefonu (16:00 / 4:00 PM), ne podle jazyka. Číslo pořadí,
  název typu ani štítek BONUS se nekreslí – počet dne říká karta Dnes; ⭐ 🔥 👑 mají jednu malou ikonu.
  Typ, bonus a milník dál říká `accessibilityLabel`. Pravidlo 1..N v úložišti platí beze změny.
- **Psaní i úprava = jeden sheet** nad klávesnicí (`EntryComposer`): typ, otázka, „+N XP“. **Platný text sheet
  zavře HNED a ukládá se až po dojezdu jeho animace** (Petr 2026-11-25: čekání na databázi, XP a přepočet série
  při otevřeném sheetu bylo „trhavé“). Neúspěšné uložení → sheet se znovu otevře s textem + pruh `ProblemNote`
  (`common.errors.gratitude.failedToSave`). „Přidat“ je cítit lehce hned (`feel('press')`), nový zápis pevně až s dopadem
  svého světla (`feel('saved')`, oddíl níže); třetí a milníkový mají vlastní oslavu.
- **Rozepsaná slova se neztratí (2026-12-25, `entryDraft.ts`, testy):** ťuknutí vedle okna, zpět i odchod ze
  stránky je schovají i s typem a příští okno je vrátí; zahodí je jen uložení nebo Zrušit. Drží se v paměti, ne v úložišti.
  Úprava se porovnává s textem **v úložišti** (`stored`), ne s textem, se kterým se okno po neúspěchu otevřelo.
  Limit je jeden: 500 znaků.
- **XP podle pořadí = jedno pravidlo** `src/utils/journalXp.ts` (úložiště podle něj připisuje i vrací;
  dlaždice a sheet ho jen ukazují). Smazání: úložiště vrátí XP poslední pozice dne, záznamy se přečíslují.
- **R-13:** třetí záznam = oslava na místě (zezelenání, jedno rozzáření, východ slunce `celebrateDay('journal')`, který hraje `dayDone` jednou za den – `technical-guides:Home.md`, pravidlo 3) – jen skutečný
  třetí záznam na viditelné obrazovce (`completedTheDay`, test), nikdy načtení záznamů po startu.
  Se zmrazenými záložkami (Z-1) to platí dál jen proto, že **se do deníku zapisuje jen v Deníku** (rychlé
  akce Home sem jen přepnou). Kdo přidá zápis odjinud, musí oslavu vázat na akci v Deníku jako Home
  (`finishedHere`) – jinak se rozzáří až po návratu. Okno
  `celebration_daily_complete` i `CelebrationModal` zanikly. Okno série a okno ⭐🔥👑 zůstávají (E10).
  Po třetím záznamu stránka **nedoroluje** k novému záznamu (jinak by oslava na kartě Dnes proběhla mimo
  obrazovku – Petr 2026-11-25 „nic nevyskočilo“). Ani po 4., 8. a 13.: posouvala se za oknem a hvězda, kterou
  světlo právě rozsvítilo, po jeho zavření nebyla vidět (2026-12-29).
- **Kam doletělo světlo, tam stránka zůstane stát** (2026-12-29, `cameAsLight` v `JournalPage.tsx`, test), u každého
  záznamu. Dlaždice pro další zápis jsou hned pod kartou. Dřív stránka po prvním zápisu odjela k seznamu: na malém
  telefonu zmizela karta dne i dlaždice a druhý a třetí zápis neměly kam letět. K novému záznamu doroluje jen ten, který
  světlo nemá (omezený pohyb, karta mimo obrazovku), a úprava. Jen ten také v seznamu dvakrát rozzáří svou kartu (`fresh`):
  po světle by zářila pod okrajem obrazovky.
- **Obě dlaždice zápisu jsou stejně vysoké** (`flexGrow` v `JournalBlocks.tsx`): německá nápověda má o řádek víc.
- **Okno ⭐ 🔥 👑 říká, který zápis to byl a co přijde dál** (`journal.bonusMilestone1/5/10_text`: „Hvězda za čtvrtý zápis
  dne. Plamen čeká u osmého.“), neopakuje nadpis. Čísla hlídá `journalCopy.test.ts` podle `nextMilestone`.
- **Jedna krátká věta pod počtem** (`dayStatusKey`): kolik dnes zbývá → „Tvoje série roste“ → od čtvrtého „Zbytek je
  bonus“. Na nejužším telefonu vedle plamene na jeden řádek a jinými slovy než východ slunce nad ní (test
  `journalCopy.test.ts`). **Den zůstává 3/3**, co je navíc, má zlatý odznáček „+1“: „4/3“ není počet. Čtečka čte „3 ze 3 dnes,
  +1“ (`journal.progress.ofDay`).
- Zamrzlá karta Dnes říká, že den čeká na plamen (`journal.progress.waitsForFlame`), ne „chybí 3 zápisy“.
- **Nový zápis letí do dne jako světlo** – samostatný oddíl hned pod tímhle.
- **R-14:** zamrzlá série zamkne dlaždice **dřív, než uživatel začne psát**; zahřátí je přímo v Deníku
  (`WarmUpControls` + `useStreakWarmUp`, stejné jako Home). **Pojistka v ukládání zůstává**
  (`src/screens/journal/journalWritingGate.ts`, beze změny přenesená z `GratitudeInput`): dluh → nic se
  neuloží, pruh `journal.writingLocked`. Přesměrování na Home (`?openDebtModal=true`) zrušeno na obou koncích.
- Reklamní pruh se schová, když je nahoře klávesnice (P30). `?quickAction=addGratitude|addSelfPraise` otevře sheet.
- Nápověda: tiché „i“ `journalDay` (u „Dnes“) a `frozen` (u zamrzlé série); čísla z konstant
  (`XP_REWARDS.JOURNAL`, `MAX_DEBT_DAYS` – limit dluhu, který používá i úložiště).

### 🚨 Nový zápis letí do dne jako světlo (premium 11.12 N3, 2026-12-29)
Po „Přidat“ se sheet zavírá a z tlačítka vyletí světlo v barvě zápisu do jeho místa na kartě Dnes: do jednoho ze
tří dílků, od čtvrtého zápisu na bod bonusové cesty (za 👑 vždy na poslední). Do dílku vpluje zleva a zdola, ve směru, kterým
se dílek plní (`into`); na cestu dopadne už zlaté (`turns`). Dílek se za světlem plní, bod se rozsvítí, poskočí a pošle jednu vlnu.

```ts
// ✅ CORRECT – kolik karta ukáže, říká světlo; oslavu dne spustí jen zápis, který je opravdu uložený
const count = entryLights.shown(stored);
const sure = Math.min(stored, count);
completedTheDay(prev.current, sure);

// ❌ WRONG – počet rovnou z databáze: rychlá databáze ukáže zápis dřív, než světlo doletí, pomalá až dlouho po něm
const count = stored;
setTimeout(() => setCount(stored), FLIGHT_MS);   // a časovač se rozejde s tím, co je vidět
```
**Proč:** zápis má být **vidět, kam patří**. Dřív se okno zavřelo a číslo na kartě se někdy později změnilo samo.

- **Soubory** (`src/components/journal/`): `useEntryLight.ts` (odkud kam, kdy světlo není, co na něj čeká),
  `entryLights.ts` (kolik karta počítá, bez Reactu), `TodayCard.tsx` (`ArrivingFill`, `RoadSpot`). Světlo samo kreslí
  vrstva z Home (`HabitLightLayer`, `technical-guides:Home.md`, pravidlo 8) s vlastností `toTheEnd`: na tenkém dílku
  musí svítit až do konce, krystal ho naopak pohltí.
- **Co čeká na dopad:** pevný dotek a věta pro čtečku („2 ze 3 dnes“, `dayCountWords`; `whenThere`). O `LOOK_MS` (490 ms)
  déle, až je vidět, co světlo rozsvítilo, čeká východ slunce třetího zápisu a okno ⭐ 🔥 👑 (`seenAt()`) a „+N XP“ s jiskrami (`holdXpUntil`,
  `technical-guides:Design-System.md`, „Dopad má obrazovku pro sebe“). Okno je ve
  frontě hned a drží ho jen `opening` (`momentOpening.ts`); `setTimeout(() => enqueue(…))` by pustil trofej před něj.
- **XP hvězdného záznamu čeká celé na okno** a odletí z jeho tlačítka; okno ukazuje celý záznam („+33 XP“, stejně jako
  slíbil sheet), s běžícím 2× skutečně připsaných 66 (`windowXp`, `technical-guides:Gamification-UI.md`).
- **Třetí zápis: jedno po druhém** (`useDayDone.ts`, test): světlo dopadne (lehký dotek `lastPiece`, bez zvuku: ten má
  slunce) → dílek se doplní a s jeho koncem zezelenají i oba před ním → slunce (`celebrateDay('journal', seenAt())`) → když
  taje, poskočí série i nejdelší série → po něm se rozevře bonusová cesta (`Unfold`) a přijde okno série, má-li přijít.
  Slunce nehraje (podruhé za den) → všechno po `LOOK_MS`. Kdo z Deníku odejde, najde po návratu hotový stav.
  - Barva dílku je vlastnost přechodu a mění se v jednom snímku. První dva proto zůstanou modré a přes ně se na hodinách
    světla prolne zelená (`turning`, `TURNS_MS` 240 ms, konec `GREEN_BY_MS`); teprve pod ní se přebarví.
  ```ts
  // ✅ CORRECT – co se drží, platí už ve stejném průchodu, ve kterém přibyl zápis
  // (další zápis čekání nezruší, den pod třemi zápisy ano)
  const waits = done ? 'streak' : count < JOURNAL_DAILY_GOAL ? null : last.waits;
  const card = last.count !== count ? { count, waits } : last;
  // ❌ WRONG – nastavit stav a dál číst starý: série poskočí s dopadem světla, za sluncem, kde ji nikdo nevidí
  if (last.count !== count) setCard({ count, waits }); return { streakWaits: last.waits === 'streak' };
  ```
- 🚨 **Nic nad dílky a cestou nesmí při zápisu změnit výšku.** Světlo letí tam, kde místo stálo, když vyletělo. Věta pod
  počtem si drží výšku nejvyšší z vět dne (`Sentence`), protože s velkým písmem má jedna o řádek víc než druhá.
- **O půlnoci** se světlo i čekání zahodí (`day` v `useEntryLight`): zápis odeslaný včera a uložený dnes by držel včerejší počet.
- **Neuložený zápis místo vrátí** (`entryLights.drop()`), i když ho odmítne pojistka dluhu. Smazaný zápis uvolní místo a
  další ho dostane s novým světlem.
- **Bez světla:** omezený pohyb, nebo je karta odrolovaná mimo stránku. Pak nic nečeká a zápis prostě platí.
- **Let, dopad i všechno, co rozsvítí, visí na jedněch hodinách** (`clock` v `coming()` je `clock` toho světla,
  `lightClock`, `technical-guides:Design-System.md`, „Světlo a jeho dopad“). Karta je natáhne, když světlo vyletí, a
  nikdy je nezastaví: světlo na nich letí taky. Při dopadu má JavaScript plno práce s ukládáním.
  **I číslo dne** se odvalí na nich (`rolling` v `TodayCard.tsx`), jinak by přišlo až po světle. Jen přechod na víc
  číslic (+9 → +10) počká, až zápis karta započítá, a číslo se vymění celé (`canRoll`).
- Výplň dílku čeká kousek za jeho krajem (`OUTSIDE`); přesně na kraji z ní byl vidět jeden bod.
- Testy: `entryLights.test.ts` (rychlá i pomalá databáze, neuložený a smazaný zápis), `useEntryLight.test.tsx` (kam letí, kdy
  ne, co čeká), `TodayCard.test.tsx` (číslo s dopadem světla, drží se výška věty, zelená se světlem, cesta až po slunci),
  `useDayDone.test.tsx` (pořadí po třetím zápisu), `journalPage.test.tsx` (kde stránka zůstane, dotek, co řekne čtečka),
  `EntryComposer.test.tsx` (vyletí z „Přidat“ před uložením, úprava nikdy).

### 📅 Historie deníku jako kalendář (E13, 2026-11-25)
`app/journal-history.tsx` → `src/components/journal/JournalHistoryPage.tsx`, pravidla
`src/screens/journal/journalHistoryLogic.ts` (test). Měsíc ukáže celý rytmus, ťuknutí otevře den.
- **Stav dne tvarem** (čte se v obou režimech i bez barev): plný kruh = splněno (3+), ★ = bonusový den (4+),
  čárkovaný kruh = začato (1–2), led + ❄ = zamrzlý den zachráněný reklamou (`warmUpPayments`, jen `isComplete`),
  samotné číslo = nic. Splněný den zůstane splněný, i když byl zároveň zaplacený.
- **Stuha** spojuje v řádku týdne dny, které nesou sérii (splněné a zaplacené) – je vidět série i den, který ji zlomil.
- Panel dne s ‹ › (jako dřív), záznamy s „⋯“ (stejný sheet úprav a potvrzení jako Deník). Měsíce sahají
  k prvnímu záznamu.
- **Hledání** nahradí kalendář při psaní; shody jsou v textu zvýrazněné (`highlightParts.ts` – malá písmena se
  porovnávají bez změny délky textu, jinak se zvýraznění za tureckým „İ“ posunulo o znak; test). Filtruje záznamy, které drží kontext
  (úložiště hledalo stejně v JavaScriptu) – okamžité a nemůže selhat. Výsledky dál ve `FlatList` (N9). Posunutí
  výsledků i „⋯“ u nálezu klávesnici schovají, jinak by poslední nálezy a okno úprav zůstaly pod ní.
- Chyba úpravy / smazání = pruh `ProblemNote`, nikdy `Alert.alert`. `EditGratitudeModal` a `GratitudeList` smazány.

### 📊 Statistiky deníku (E13, 2026-11-25)
`app/journal-stats.tsx` → `src/components/journal/JournalStatsPage.tsx`, výpočty
`src/screens/journal/journalStatsLogic.ts` (test). Shora: série (plamen, číslo, rekord), čtyři čísla, graf
posledních 30 dní, poměr typů, ⭐🔥👑, povzbuzení.
- **Čísla celkem / aktivní dny / průměr = `state.stats` kontextu, čtená při každém vykreslení** – nikdy místní
  kopie (živá chyba 2026-11-24; hlídá `__tests__/screens/journalStatsLive.test.tsx`).
- Pod sérií: nový rekord → „Osobní rekord!“; jinak „Nejlepší: N dní“; **bez jakékoli série „Začni dnes“**,
  nikdy „Nejlepší: 0 dní“ (rozhodnutí E13/1, `streakNote`).
- **Graf 30 dní** (ten, který zmizel z Home v E11): sloupec na den, splněné v barvě, bonus nahoře zlatě,
  nesplněné šedě, čárkovaná čára denního cíle, měřítko končí na 8 záznamech a vyšší den nese své číslo.
  Ťuknutí / tah ukáže den. Barvy = paleta `chart` v tokenech (vč. `selfPraise` pro poměr typů).

### 🔥 Zahřátí zamrzlé série – jeden hook, záchrana přímo na kartě (E11a + E11c, 2026-11-25)
Logika žije v `src/hooks/useStreakWarmUp.ts` (dřív celá uvnitř staré `GratitudeStreakCard`, smazané v E11c).
**Home i Deník (od E12) používají tentýž hook** – nikdy druhou kopii. Hlídá `src/hooks/__tests__/useStreakWarmUp.test.tsx`.

- **Jedna reklama = jeden zmeškaný den** (`watchAd` → `adService.showRewardedAd` → `applySingleWarmUpPayment`).
  Pojistka proti dvojímu ťuknutí je `ref` (dvě ťuknutí v jednom snímku by ze stavu četla stejné `false`).
- **Po KAŽDÉ platbě `refreshStats()`** – kontext po platbě sám neobnovuje, a Home i Deník čtou jeden stav:
  den zaplacený na Home je hned zaplacený i v Deníku.
- `progress` = zmeškané dny a kolik je zaplacených (`getWarmUpPaymentProgress`): karta kreslí vločku za den,
  která se zaplacením změní ve slunce.
- **Žádná okna úspěchu** (rozhodnutí E11/6): potvrzením je plamen (led → zahřátí → oheň). Technické větve
  (po poslední reklamě zůstal den zamrzlý) se opraví potichu bez reklamy.
- **Chyby jdou do pruhu `ProblemNote`** (`src/components/ui/ProblemNote.tsx`, vrstva 2b): reklama nedoběhla /
  není k dispozici / chyba reklamy (se „Zkusit znovu“), nepovedený reset. Nikdy `error.message`.
- **Akce záchrany v `GratitudeContext` chybu posílají dál** (`applySingleWarmUpPayment`, `resetStreak`,
  `getWarmUpPaymentProgress` – po `setError` ji vyhodí). Dřív ji spolkly: dokoukaná reklama s nepovedeným
  zápisem vypadala jako zaplacená, „Začít znovu“ jako hotové a nepovedené čtení ukázalo „0/1“. Hook pruh
  ukáže jen když akce vyhodí; nepovedené čtení postupu nechá kartě předchozí stav (nebo zamrzlé dny série).
  Test: `src/contexts/__tests__/gratitudeWarmUpErrors.test.tsx` + `useStreakWarmUp.test.tsx`.

**Plamen** (`src/hooks/useJournalFlame.ts`, `flameStateOf` s testem): zamrzlá série = led; `justUnfrozeToday`
a zahřátí dnes ještě nehrálo = zahřátí; jinak oheň. `justUnfrozeToday` platí **celý den** – proto si appka
pamatuje (sdíleně pro všechny plameny a v AsyncStorage `journal_flame_warmed_on` na den), že zahřátí už
přehrála. Jinak by každá návštěva Home led roztála znovu. Přehraje ho jen plamen na viditelné obrazovce.

**Věta zamrzlé série** `journal.warmUp.frozenMessage`: `count` = **zbývající reklamy** (od E11c; dřív dny,
což dávalo „frozen for 2 days. Watch 1 ads“). Dny ukazuje řada vloček. Tvar `_zero` = vše zaplaceno, plamen se zahřívá.

### ⏱️ Okno série se rozhoduje podle série PO dnešním zápisu (2026-11-24)

Okno se zařadí hned; že počká na východ slunce, hlídá fronta (`technical-guides:Gamification-UI.md`, „Okno se zařadí hned,
otevře se, až je na řadě“). Vlastní čekání před zařazením by nechalo XP série bez okna a po 2 s by vyletěly samy.

```typescript
// ✅ CORRECT (app/(tabs)/journal.tsx): refreshStats() vrací čerstvou sérii
const fresh = await actions.refreshStats();
const currentStreak = fresh?.currentStreak || 0;
// ❌ WRONG: callback drží state ze svého renderu — sérii z doby PŘED uložením
await actions.refreshStats();
const currentStreak = state.streakInfo?.currentStreak || 0;
```
**Proč**: se starým čtením se okno 7. dne ukázalo až 8. den (se „7"). Hlídá
`src/contexts/__tests__/gratitudeRefreshStats.test.tsx`.

Stejná třída chyby: **statistiky deníku** (`app/journal-stats.tsx`) čtou `state.stats` přímo
z kontextu — žádnou lokální kopii (ta držela čísla z doby před obnovením a už se neměnila).
Hlídá `__tests__/screens/journalStatsLive.test.tsx`.

### 🏆 Milníky série deníku — JEDNO místo pro dny i texty (říjen 2026)

`src/utils/journalStreakMilestones.ts`: `JOURNAL_STREAK_MILESTONES` (kdy se slaví —
7, 14, 21, 30, 50, 60, 75, 90, 100, 150, 180, 200, 250, 365, 500, 750, 1000)
a `getJournalStreakMilestoneTexts(days)` (jaké texty). Vlastní texty
(`journal.streakMilestone<N>_title/_text`) mají jen 7, 14, 21, 30 (od 2026-11-24), 100, 365, 1000 —
ostatní dny dostanou obecné texty s počtem dní. Rozhoduje `i18next.exists`, takže
doplnění textů pro další den nevyžaduje změnu kódu.

```typescript
// ✅ CORRECT: obrazovka posílá jen počet dní, texty vybírá CelebrationModal
props: { streakDays: currentStreak }

// ❌ WRONG: t() vrací pro chybějící text KLÍČ (truthy) → `||` se nikdy neuplatní
title: t(`journal.streakMilestone${n}_title`) || t('journal.streakMilestone_generic_title')
// ❌ WRONG: locale má {{days}}, ne {days} → „{75}“
t('journal.streakMilestone_generic_text').replace('{days}', String(n))
```

**Proč**: deník slavil 17 dní, `CelebrationModal` znal texty pro 6 → na 75. den
testerka viděla `journal.streakMilestone75_title` (2026-10-19). Hlídá
`src/utils/__tests__/journalStreakMilestones.test.ts` (každý den × EN/DE/ES,
bez fallbacku do EN).


### Journal Modal Coordination (via ModalQueueContext)
```typescript
import { useModalQueue, ModalPriority } from '@/src/contexts/ModalQueueContext';

const { enqueue: enqueueModal } = useModalQueue();

// Journal celebrations enqueued directly (app/(tabs)/journal.tsx, handleAdded):
enqueueModal({
  type: 'celebration_bonus_milestone',            // ⭐ 🔥 👑 at entries 4 / 8 / 13
  priority: ModalPriority.ACTIVITY_CELEBRATION,  // Priority 1 - highest
  // opening = when it may cover the card: the entry's light is there and was seen
  // xpAmount = the whole entry by the rules; the window shows what was credited (windowXp)
  props: { bonusCount, xpAmount, opening: { at: entryLights.seenAt(), off: false } },
});
// R-13 (E12, 2026-11-25): the day's THIRD entry has no window any more — the
// Today card turns green and glows once in place (TodayCard, completedTheDay).

// No notify functions needed - queue handles priority ordering automatically
// No local modal state needed - ModalRenderer in ModalQueueContext renders modals
```

### Modal Flow Priority Rules
```typescript
// SEQUENCE GUARANTEE for Journal actions:
// All modals go through centralized ModalQueueContext
// Queue sorts by priority number (lower = shown first)

User writes journal entry →
1. celebration_bonus_milestone enqueued (priority 1) → shows first
2. achievement enqueued (priority 6) → shows after bonus modal closed
3. level_up enqueued (priority 7) → shows after achievement closed

// ONE modal visible at any time - guaranteed by ModalQueueContext
```

### User Experience Impact
```
Queue guarantees perfect sequential display:
User completes 10th bonus entry → 👑 Bonus modal (priority 1) →
User closes → 🏆 Achievement modal (priority 6) →
User closes → 🎉 Level-up modal (priority 7) →
No concurrent modals, no iOS freeze, no race conditions
```

---

## 🎯 **Frozen Streak Continuation Bug Fix (December 2025)**

### **❌ Original Problem: "Streak Memory Loss After Warm-Up"**

**Bug Scenario:**
```
Day 1: Frozen streak 2 → watch ads → write 3+ entries → streak = 3 ✅
Day 2: Open app → streak = 1 ❌ (CRITICAL BUG!)
```

**Root Cause Analysis:**
1. **Complex Parallel Logic**: Original system used multiple timing-based conditions (`warmUpCompletedOn`, `streakBeforeFreeze`, `preserveCurrentStreak`)
2. **Memory Clearing Too Early**: `streakBeforeFreeze` was cleared immediately after first use, causing "amnesia"
3. **Gap-Blind Normal Calculation**: Normal streak calculation couldn't see paid warm-up gaps, counted them as streak breaks

### **✅ Solution: "Simple Fix + Warm-Up Aware Calculation"**

**Two-Component Fix Architecture:**

#### **Component 1: Simple +1 Logic (First Day After Warm-Up)**
```typescript
// New field in GratitudeStreak interface:
justUnfrozeToday: boolean; // true when unfroze today via warm-up ads

// Logic in calculateAndUpdateStreak():
if (savedStreak.justUnfrozeToday && todayComplete) {
  // User unfroze today and completed entries → +1 to original frozen streak
  finalCurrentStreak = (savedStreak.streakBeforeFreeze || savedStreak.currentStreak) + 1;
  newJustUnfrozeToday = false; // Clear flag after use
} else if (isFrozen) {
  // Still frozen - keep current streak
  finalCurrentStreak = savedStreak.currentStreak;
} else {
  // Smart normal calculation (Component 2)
}
```

#### **Component 2: Warm-Up Aware Normal Calculation (Subsequent Days)**
```typescript
// New utility function in date.ts:
export const calculateStreakWithWarmUp = (
  dates: DateString[],
  currentDate: DateString,
  warmUpPayments: WarmUpPayment[]
): number => {
  // Get paid dates that bridge gaps (don't count as +1, just allow continuation)
  const paidDates = warmUpPayments
    .filter(payment => payment.isComplete)
    .map(payment => payment.missedDate);

  let streak = 1; // Today counts
  let checkDate = subtractDays(currentDate, 1);

  while (true) {
    if (dates.includes(checkDate)) {
      // Real completed day - count it
      streak++;
      checkDate = subtractDays(checkDate, 1);
    } else if (paidDates.includes(checkDate)) {
      // Paid gap - continue but don't count as +1 (just bridges the gap)
      checkDate = subtractDays(checkDate, 1);
    } else {
      // Real gap - streak ends here
      break;
    }
  }

  return streak;
};

// Usage in calculateAndUpdateStreak():
else {
  const smartStreak = calculateStreakWithWarmUp(
    completedDates,
    currentDate,
    savedStreak.warmUpPayments || []
  );
  finalCurrentStreak = smartStreak;
}
```

### **🔧 Implementation Details**

**Flag Setting in warmUpStreakWithAds():**
```typescript
// Set justUnfrozeToday when fully unfrozen
const justUnfrozeNow = newFrozenDays === 0 && currentStreakInfo.frozenDays > 0;

const updatedStreakInfo: GratitudeStreak = {
  ...currentStreakInfo,
  frozenDays: newFrozenDays,
  isFrozen: newFrozenDays > 0,
  justUnfrozeToday: justUnfrozeNow, // 🎯 KEY: Set flag when fully unfrozen
  // ...
};
```

### **📊 Fix Results**

**BEFORE (Buggy):**
```
Day 1: Frozen streak 2 → warm-up → 3+ entries → streak = 3 ✅
Day 2: streak = 1 ❌ (Memory loss bug)
```

**AFTER (Fixed):**
```
Day 1: Frozen streak 2 → warm-up → 3+ entries → streak = 3 ✅ (Simple Fix)
Day 2: streak = 4 ✅ (Warm-Up Aware calculation)
Day 3: streak = 5 ✅ (Continues correctly)
```

### **🎯 Fix Benefits**

**✅ Eliminates Complex Parallel Logic**
- No more `warmUpCompletedOn` timing issues
- No more `preserveCurrentStreak` race conditions
- No more early memory clearing bugs

**✅ Clean Separation of Concerns**
- Simple Fix: Handles immediate post-warm-up day
- Warm-Up Aware: Handles all subsequent days
- Each component has single responsibility

**✅ Data Integrity**
- `completedDates` remains clean (natural entries only)
- `warmUpPayments` provides gap bridging information
- No synthetic data pollution

**✅ Future-Proof Architecture**
- Any changes to normal streak calculation automatically work for frozen streaks
- Extensible to multiple warm-up scenarios
- Backward compatible with existing data

### **🧪 Edge Cases Covered**

- **Multiple Day Gaps**: Works for consecutive paid days
- **Partial Warm-Up**: Handles incomplete debt payments
- **Long Streaks**: Preserves streaks of any length
- **App Restart**: Survives app backgrounding/closing
- **Race Conditions**: Atomic operations prevent corruption

---

**GOLDEN RULE**: *"One journal system, clear completion rules, complete streak protection, separate from XP concerns"*

---

*This technical guide focuses exclusively on Journal business logic, daily requirements, and streak protection. For XP-related journal features, see @technical-guides:Gamification-Core.md*