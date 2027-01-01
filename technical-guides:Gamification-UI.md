# 🎨 SelfRise V2 - Gamification UI & Modal System

**🎭 CO TOHLE OBSAHUJE:**
- **Level-up modaly a celebrations** - jak zobrazovat level-up modaly správně
- **Odznak úrovně a jiskry XP** - jak appka ukazuje získané XP (od E7)
- **Modal priority systém** - jak koordinovat více modalů najednou
- **UI komponenty a hooks** - jak propojit gamifikaci s UI

**🖥️ KDY TOHLE POUŽÍVAT:**
- Implementuješ novou celebration modal
- Upravuješ odznak úrovně, jiskry XP nebo okno nové kapitoly
- Řešíš problémy s více modaly najednou
- Propojuješ gamifikaci s React komponentami

---

## 🏆 Level Overview - Home Screen Display

**Levely zobrazované na Home screenu s jejich barvami a XP požadavky:**

### ⚪ Grey (Beginner) - Levels 1-10
```
1 - Novice I - 100 XP - Grey
2 - Novice II - 250 XP - Grey  
3 - Novice III - 400 XP - Grey
4 - Novice IV - 580 XP - Grey
5 - Novice V - 800 XP - Grey
6 - Beginner I - 1,060 XP - Grey
7 - Beginner II - 1,370 XP - Grey
8 - Beginner III - 1,740 XP - Grey
9 - Beginner IV - 2,180 XP - Grey
10 - Beginner V [MILESTONE] - 2,700 XP - Gold-Orange
```

### 🟢 Green (Growing) - Levels 11-20
```
11 - Learner I - 3,300 XP - Green
12 - Learner II - 3,980 XP - Green  
13 - Learner III - 4,750 XP - Green
14 - Learner IV - 5,620 XP - Green
15 - Learner V - 6,620 XP - Green
16 - Apprentice I - 7,750 XP - Green
17 - Apprentice II - 9,020 XP - Green
18 - Apprentice III - 10,460 XP - Green
19 - Apprentice IV - 12,100 XP - Green
20 - Apprentice V - 13,970 XP - Green
```

### 🔵 Blue (Rare) - Levels 21-40
```
21 - Adept I - 16,100 XP - Blue
22 - Adept II - 18,530 XP - Blue
23 - Adept III - 21,300 XP - Blue
24 - Adept IV - 24,450 XP - Blue
25 - Adept V [MILESTONE] - 28,040 XP - Gold-Orange
26 - Seeker I - 32,100 XP - Blue
27 - Seeker II - 36,770 XP - Blue
28 - Seeker III - 42,120 XP - Blue
29 - Seeker IV - 48,220 XP - Blue
30 - Seeker V - 55,150 XP - Blue
31 - Adventurer I - 63,000 XP - Blue
32 - Adventurer II - 72,000 XP - Blue
33 - Adventurer III - 82,000 XP - Blue
34 - Adventurer IV - 93,500 XP - Blue
35 - Adventurer V - 106,000 XP - Blue
36 - Practitioner I - 120,000 XP - Blue
37 - Practitioner II - 135,000 XP - Blue
38 - Practitioner III - 152,000 XP - Blue
39 - Practitioner IV - 170,000 XP - Blue
40 - Practitioner V - 190,000 XP - Blue
```

### 🟣 Purple (Epic) - Levels 41-60
```
41 - Pathfinder I - 212,000 XP - Purple
42 - Pathfinder II - 236,000 XP - Purple
43 - Pathfinder III - 262,000 XP - Purple
44 - Pathfinder IV - 290,000 XP - Purple
45 - Pathfinder V - 320,000 XP - Purple
46 - Specialist I - 352,000 XP - Purple
47 - Specialist II - 387,000 XP - Purple
48 - Specialist III - 425,000 XP - Purple
49 - Specialist IV - 466,000 XP - Purple
50 - Specialist V [MILESTONE] - 510,000 XP - Gold-Orange
51 - Veteran I - 558,000 XP - Purple
52 - Veteran II - 610,000 XP - Purple
53 - Veteran III - 666,000 XP - Purple
54 - Veteran IV - 726,000 XP - Purple
55 - Veteran V - 791,000 XP - Purple
56 - Expert I - 861,000 XP - Purple
57 - Expert II - 937,000 XP - Purple
58 - Expert III - 1,018,000 XP - Purple
59 - Expert IV - 1,106,000 XP - Purple
60 - Expert V - 1,200,000 XP - Purple
```

### 🟡 Gold (Legendary) - Levels 61-80
```
61 - Guardian I - 1,302,000 XP - Gold
62 - Guardian II - 1,412,000 XP - Gold
63 - Guardian III - 1,530,000 XP - Gold
64 - Guardian IV - 1,657,000 XP - Gold
65 - Guardian V - 1,794,000 XP - Gold
66 - Warden I - 1,941,000 XP - Gold
67 - Warden II - 2,099,000 XP - Gold
68 - Warden III - 2,268,000 XP - Gold
69 - Warden IV - 2,449,000 XP - Gold
70 - Warden V - 2,643,000 XP - Gold
71 - Challenger I - 2,850,000 XP - Gold
72 - Challenger II - 3,071,000 XP - Gold
73 - Challenger III - 3,307,000 XP - Gold
74 - Challenger IV - 3,559,000 XP - Gold
75 - Challenger V [MILESTONE] - 3,828,000 XP - Gold-Orange
76 - Master I - 4,115,000 XP - Gold
77 - Master II - 4,421,000 XP - Gold
78 - Master III - 4,748,000 XP - Gold
79 - Master IV - 5,096,000 XP - Gold
80 - Master V - 5,467,000 XP - Gold
```

### 🔴 Red (Mythic/Exotic) - Levels 81-100
```
81 - Elite I - 5,862,000 XP - Red
82 - Elite II - 6,283,000 XP - Red
83 - Elite III - 6,732,000 XP - Red
84 - Elite IV - 7,211,000 XP - Red
85 - Elite V - 7,722,000 XP - Red
86 - Champion I - 8,267,000 XP - Red
87 - Champion II - 8,848,000 XP - Red
88 - Champion III - 9,467,000 XP - Red
89 - Champion IV - 10,126,000 XP - Red
90 - Champion V - 10,827,000 XP - Red
91 - Grandmaster I - 11,573,000 XP - Red
92 - Grandmaster II - 12,367,000 XP - Red
93 - Grandmaster III - 13,213,000 XP - Red
94 - Grandmaster IV - 14,113,000 XP - Red
95 - Grandmaster V - 15,071,000 XP - Red
96 - Mythic I - 16,091,000 XP - Red
97 - Mythic II - 17,176,000 XP - Red
98 - Mythic III - 18,330,000 XP - Red
99 - Mythic IV - 19,557,000 XP - Red
100 - Mythic V [ULTIMATE MILESTONE] - 20,861,000 XP - Gold-Orange
```

### 🎨 Color System - 6-Tier Motivational Progression
- **Grey (Beginner)**: #9E9E9E-#757575 (levels 1-10)
- **Green (Growing)**: #4CAF50-#66BB6A (levels 11-20) ✨ **NEW**
- **Blue (Rare)**: #2196F3-#00BCD4 (levels 21-40)  
- **Purple (Epic)**: #9C27B0-#673AB7 (levels 41-60)
- **Gold (Legendary)**: #FFD700-#FFC107 (levels 61-80)
- **Red (Mythic/Exotic)**: #F44336-#E91E63 (levels 81-100)
- **Gold-Orange (Milestones)**: #FFD700-#FFA500 (MILESTONE levels: 10, 25, 50, 75, 100)

### 🔧 Components That Change Color Based on Level
**All these UI elements dynamically adapt their colors based on the user's current level:**

Úroveň dnes ukazují **odznak úrovně** (`src/components/xp/XpDisplay.tsx`, sekce „Odznak úrovně a jiskry XP“
níže) a **Přehled úrovní** (`LevelsJourneyScreen`, pás šesti barev kapitol). Barvy kapitol berou z tokenů
designu, ne z hex hodnot v komponentě (technical-guides:Design-System.md). Starý pruh XP
`OptimizedXpProgressBar` s barvami rarity smazal E26 (2026-12-10).

### 🚨 KRITICKÉ PRAVIDLO: milník úrovně neslibuje nic, co appka nedělá

Milníkové úrovně (10, 25, 50, 75, 100) mají slavnostnější okno a zlatý odznak. **Žádný seznam „New Rewards“.**
Jediná skutečná odměna jsou trofeje z katalogu: úroveň 10 „Level Up“, 25 „SelfRise Expert“, 50 „SelfRise
Master“, 100 tajná „Ultimate SelfRise Legend“ (úroveň 75 nemá nic) – a ty se oznamují jako trofeje.

```typescript
// ✅ CORRECT – okno nové úrovně ukáže úroveň, název a případně „milník“
levelUpInfo = { newLevelTitle, newLevelDescription, isMilestone };

// ❌ WRONG – texty odměn bez funkce za nimi
levelInfo.rewards = ['Custom Color Theme Unlock', 'Prestige System Access'];
```

**Proč:** do 2026-11-11 okno slibovalo „Custom Color Theme“, „Prestige System“, „Mentor Mode“, „Hall of Fame“…
Nic z toho neexistovalo. Pole `rewards`, funkce `getMilestoneRewards` i texty `gamification.milestoneRewards`
jsou odstraněné; hlídá to `src/services/__tests__/levelMilestonePromises.test.ts`.

### 🌱 Motivational Design Logic
- **Grey (1-10)**: First steps, learning basics
- **Green (11-20)**: Growth phase, building momentum - users see progress faster!
- **Blue (21-40)**: Established user, consistent progress
- **Purple (41-60)**: Advanced user, mastering systems
- **Gold (61-80)**: Expert level, exceptional dedication
- **Red (81-100)**: Master level, ultimate achievement

**⚠️ NOTE**: XP values jsou přibližné kalkulace. Milestone levely VŽDY používají Gold-Orange efekt bez ohledu na jejich barevnou fázi.

---

## Centralized Modal Queue System (ModalQueueContext)

**Okna oslav v novém vzhledu (E10, 2026-11-25)** – `src/components/moments/MomentWindows.tsx`, `View` ve vrstvě oken:
- **Nová kapitola** (`level_up`) jen při vstupu do nového stupně (`tierEntered`: 11/21/41/61/81) – ostatní úrovně okno
  nemají (odznak + štítek LEVEL UP). **Úroveň, která otevře kapitolu, štítek ani jeho zvuk nemá** (`tagKey`, `tierEntered`):
  odznak jen blýskne a řekne to okno – jedna akce, jeden moment (R-29). **Přeskočí-li jedna odměna víc úrovní** (měsíční
  výzva, 16 → 23), mají **jedno slovo dohromady**: štítek s tou poslední (dokud letí jiskry, které přinesou další, odznak
  mlčí: `ringXp`), nebo okno kapitoly. Dokud to okno čeká ve frontě, mlčí odznak taky (`queued`). ❌ Štítek za každou
  úroveň: ukázal by číslo té poslední a přehrál zvuk, ačkoliv totéž říká okno.
- **Okno kapitoly jmenuje úroveň, kterou ukazuje odznak** (`windowLevel` ve `windowXp.ts`), a ptá se jednou, při otevření.
  Úroveň z události platí, jen když odznak na stránce není nebo ještě nedošel do téže kapitoly. Okno s trofejemi uvnitř říká
  tu z události (jeho XP teprve poletí), ale nikdy míň než odznak: splněný měsíc z téhož ťuknutí má okno dřív a posune ho. **Proč:** mezi zařazením a otevřením přiletí další XP; okno hlásilo 21 a odznak 23.
- **Spojení s trofejemi (L-8):** když XP dávky trofejí otevře kapitolu
  (`chapterOfAction`), `AchievementContext` zařadí JEDNO okno kapitoly s trofejemi uvnitř. Kapitolu si **zabírá**
  podle její **vstupní úrovně** (`claimChapter` v `chapterShown.ts` – události `levelUp` chodí po jedné úrovni, skok
  10 → 12 otevírá kapitolu na 11); posluchač `levelUp` v `XpAnimationContext` čeká 1,6 s (`CHAPTER_WAIT_MS`: jiskry doletí do odznaku za 1,3–1,6 s, okno se otevře na jeho záblesk) a pak si ji zkusí zabrat
  taky. **Kdo dřív, ten ukáže, druhý ustoupí:** pozdní trofeje se ukážou běžnou cestou (oznámení / okno trofeje),
  pozdní `levelUp` neukáže nic. Zábor platí 15 s (`CHAPTER_CLAIM_MS`), pak tatáž kapitola po ztrátě XP znovu ukáže okno.
  *(Audit 7.1.0: dřív jednosměrná značka – trofeje pozdější než 700 ms = kapitola dvakrát a značka zůstala viset, takže
  spolkla příští skutečnou kapitolu.)*
  Potlačení během úvodu zůstává.
- **Série deníku:** okno jen pro 7/30/100/365/1000 dní (`streakMomentSize`), ostatní délky tiché oznámení s titulkem
  (journal → `showPlainNote`). Texty `getJournalStreakMilestoneTexts`, emoji z nadpisů pryč.
- **Násobič harmonie** – nové okno (čísla z `XP_MULTIPLIERS`, žádná dlaždice bonusu); násobič výzvy dál staré okno do E18.
- **Splněný cíl** a **⭐🔥👑** – jedno okno, XP po „Continue“.
- Okno s přidrženým XP zaregistruje bod svého tlačítka (`registerMomentOrigin`), XP odtud vyletí; `level_up` uvolňuje
  přidržené XP trofejí (`heldMoments`), **jen když je má uvnitř**. Kapitola bez trofejí nepouští nic: odletělo by XP trofeje,
  jejíž okno teprve přijde.
- **Každá trofej pošle přesně to, co hlásí** (`payers`, 2027-01-01). Dávka trofejí (`AchievementContext`) si k částce pamatuje,
  čí platby to jsou (`sourceId` z `xpGained`, i bonus za sbírku), a okno nebo oznámení pustí jen je. Spojená oznámení mají
  čísla všech. ❌ Pustit všechna přidržená XP trofejí: okno řeklo +200, odletělo 300 a oznámení s +100 už nemělo co poslat.

**Vrstva oken (E8, 2026-11-24):** frontu kreslí `<ModalQueueOutlet/>` v `app/_layout.tsx` (vrstva 4 – nad úvodem,
pod jiskrami XP), ne sám `ModalQueueProvider`. Okno trofeje je `View` (`TrophyWindow`); ostatní okna jsou zatím RN
`<Modal>` a převádí je E10. Kontext navíc vydává `queuedTypes` (typy ve frontě) pro přidržení XP momentů.
Zátěžový test fronty: `src/contexts/__tests__/momentQueueStress.test.ts`.
**🚨 Vrstva oken musí být NAD úvodem i podle zIndexu:** React Native řadí sourozence podle `zIndex` (iOS) /
`elevation` (Android), ne podle pořadí. Úvod má 9999, `ModalQueueOutlet` obaluje okno vrstvou `WINDOW_LAYER_Z`
(`src/contexts/windowLayer.ts`, 10000). Jinak by okno první trofeje bylo pod úvodem a úvod by 2 min čekal na jeho
zavření. Hlídá `windowLayerAboveOnboarding.test.ts` (projde všechny zIndexy v `src/components/onboarding`).
**Tiché oznámení končí právě jednou** – i když zmizí dřív, než doběhne animace (ťuk → Síň trofejí, sheet, okno):
jinak by zůstalo ve frontě, XP přidržené, srovnání pozastavené a později by se přehrálo znovu.

### 🚨 Okno se zařadí hned, otevře se, až je na řadě (2026-12-29, `stage.ts`, `useWindowTurn.ts`)
Jedno ťuknutí umí rozsvítit dílek, dokončit den a přinést okno. Pořadí je vždycky stejné: **ťuknutí → světlo dopadne a je
vidět, co rozsvítilo → východ slunce → okno.** A jdou-li okna dvě za sebou: **okno → jeho XP doletí do odznaku (a štítek
LEVEL UP jde přečíst) → druhé okno.**
```typescript
// ✅ CORRECT – zařadit hned; ModalQueueOutlet ho otevře, až nikdo jiný z téhož ťuknutí nemá obrazovku
enqueue({ type: 'celebration_streak_milestone', … });

// ❌ WRONG – čekat před zařazením
await slunceDohraje(); enqueue(…);   // XP bez okna ve frontě za 2 s vyletí samo a okno trofeje zatím slunce utne
```
**Proč:** poslední návyk dne, který dokončil i měsíční výzvu, otevřel okno do půlky východu slunce a slunce zmizelo.

- Čeká se na dopad světla (`xpWait()`) a na slunce, od zavolání `celebrateDay` do konce (`sunriseHolds()`). Okno s vlastním
  `opening` (cíl, ⭐🔥👑) ví o svém světle samo. Nejdéle `SUNRISE_OVER_BY_MS` (5,1 s): okno přijde vždycky.
- **Na XP zavřeného okna čeká i to další** (`badgePlays()` / `badgeLeft()`): 1,4–1,9 s podle počtu jisker, a přinesou-li
  úroveň, ještě 1,5 s od ní, aby šel přečíst její štítek. Řekne to vrstva XP (`XpDisplay`), jen když je odznak vidět;
  s omezeným pohybem jiskry neletí a čeká se jen na štítek. ❌ Otevřít další hned po „Pokračovat“: 25 200 XP za měsíc letělo
  schovaných za novou kapitolou, odznak přeskočil sedm úrovní pod zatmavením a štítek zakrylo další okno dřív, než vyjel.
- **Nová úroveň má své slovo, až ho je vidět** (`tellLevel`, `tellOwed` v `XpDisplay`, 2027-01-01). Dosáhne-li jí odznak pod
  otevřeným oknem, tichým oznámením nebo sheetem, štítek i zvuk počkají, až zmizí. Přinese-li XP zavřeného okna ještě vyšší,
  řekne se jen ta; čeká-li za ním okno kapitoly, řekne ji ono. Vzatá zpět mezitím nemá nic. ❌ Přehrát ji hned: návyk, který
  dokončil měsíc a svými 25 XP přešel přes úroveň, zahrál fanfáru pod oknem měsíce a štítek nikdo neviděl.
- **Tiché oznámení čeká na štítek** (`useNoteTurn`): vyjíždí ze stejného místa a zakrylo by ho. Pořadí u odznaku je
  **okno → jeho XP → štítek → oznámení**. Panel úrovně jde zatím otevřít a oznámení počká i na něj. Po oznámení se dlužný
  štítek ozve až za 0,3 s (`tellAfterNote`): zmizelo-li, protože se otvírá sheet nebo stránka, počká na návrat odznaku.
- **Okno při otevření zavře klávesnici.** Než na něj přišla řada, mohl uživatel začít psát a klávesy by stály přes jeho
  tlačítko. Okno, které ještě čeká na své světlo (cíl, ⭐🔥👑), ji zavře podruhé, až když opravdu přijde (`useMomentWindow`).
- **Otevřené okno už nic nezavře.** Na každé se ptá jednou.
- **`windowOpen` = okno je vidět, `windowUp` = je vidět, nebo čeká.** Na „zakrývá něco obrazovku?“ (slunce, krystal na Home)
  odpovídá první, na „přijde okno?“ (tichá oznámení, zlato krystalu) druhé.
- **Hlava fronty se během čekání nemění.** XP pozná zavřené okno podle toho, že se hlava vyměnila (`releasedKind`).
- Testy: `stage.test.ts`, `modalQueueOutlet.test.tsx`, `dayDoneSunrise.test.tsx`, `xpDisplayLevels.test.tsx` (kdy XP letí,
  jedno slovo za víc úrovní, štítek až po okně, dvě trofeje), `useNoteTurn.test.ts`, `badgeNotes.test.tsx`, `trophyPayers.test.tsx`, `trophyWindowXp.test.tsx`, `chapterWindow.test.tsx` a `windowXp.test.ts` (úroveň v okně kapitoly).

### 🎯 FUNDAMENTAL PRINCIPLE
**Centralizovaná fronta s prioritou: Pouze JEDEN `<Modal visible={true}>` v jakýkoli moment. Fronta automaticky řadí podle priority.**

### 🚫 ANTI-CONCURRENT MODAL RULE
**NIKDY se nezobrazují 2 modaly současně! ModalQueueContext to garantuje architektonicky.**

### Priority Hierarchy (ModalPriority enum)
```typescript
enum ModalPriority {
  ACTIVITY_CELEBRATION = 1,  // Journal daily_complete, streak_milestone, bonus_milestone
  GOAL_COMPLETION = 2,       // Goal reaches 100%
  MONTHLY_CHALLENGE = 3,     // Monthly challenge completion, milestone 25/50/75%
  STAR_LEVEL_CHANGE = 4,     // Star promotion/demotion
  MULTIPLIER_ACTIVATION = 5, // XP multiplier activated
  ACHIEVEMENT = 6,           // Achievement unlocked
  LEVEL_UP = 7,              // Level-up celebration (lowest priority)
}
```

### How It Works
1. Component calls `enqueueModal({ type, priority, props })`
2. Queue sorts by priority (lower number = shown first), stable sort by timestamp
3. `ModalRenderer` renders first item as `visible={true}`
4. User closes modal → `closeCurrentModal()` → next in queue shows
5. No flags, no setTimeout race conditions, no iOS freeze

### Usage Example
```typescript
import { useModalQueue, ModalPriority } from '@/src/contexts/ModalQueueContext';

const { enqueue: enqueueModal } = useModalQueue();

// Any component can enqueue
enqueueModal({
  type: 'celebration_bonus_milestone',
  priority: ModalPriority.ACTIVITY_CELEBRATION,
  props: { bonusCount: 5, xpAmount: 50 },
});
```

### User Experience Flow Example
```
Uživatel napíše 10. zápis dne (👑) → XP otevře novou kapitolu úrovní a odemkne epickou trofej:

1. 👑 okno milníku deníku (ACTIVITY_CELEBRATION) → zavře, jeho XP doletí do odznaku
2. JEDNO okno kapitoly s trofejí uvnitř (L-8) → zavře
   – posluchač levelUp tutéž kapitolu podruhé neotevře (`claimChapter`, kdo dřív, ten ukáže)

Bez nové kapitoly: trofej common/rare = tiché oznámení, epic/legendary = okno trofeje; úroveň = odznak + LEVEL UP.
Nikdy dvě okna současně, jedna akce = jeden moment trofejí (`technical-guides:Achievements.md`, Oslava).
```

### Architecture
- **Provider**: `ModalQueueProvider` in `RootProvider.tsx`
- **State**: Single `useState<QueuedModal[]>` sorted by priority
- **Renderer**: `ModalRenderer` switch-case renders correct component
- **Event Bridge**: `closeCurrentModal()` emits `achievementCelebrationClosed`
- **8 modal types** managed: celebration_streak_milestone, celebration_bonus_milestone, goal_completion, monthly_challenge_completion, monthly_challenge_failure, multiplier_activation, achievement, level_up
- **Měsíční výzva (E18):** `monthly_challenge_completion` → `ChallengeDoneWindow`, `monthly_challenge_failure` → `MonthRecapWindow` (`src/components/challenges/ChallengeMoments.tsx`); řadí je jen `ChallengeMomentsLayer` v kořeni appky. Milník výzvy není okno, ale tiché oznámení. Změna hvězd (`star_level_changed`) ani 1,5× výzvy (`weekly_challenge`) vlastní okno nemají – jsou řádkem v okně výzvy (podrobně `technical-guides:Monthly-Challenges.md`, „Momenty výzvy – okna a vrstva“).

### Anti-Pattern Prevention

#### ❌ FORBIDDEN: Duplicitní Level-up Detection
```typescript
// NIKDY nedělat v screen-specific komponentách:
if (newXP > levelThreshold) {
  enqueueModal({ type: 'level_up', ... }); // ❌ WRONG - causes duplicate modals
}

// Level-up detection POUZE v GamificationService → DeviceEventEmitter → XpAnimationContext.handleLevelUp!
```

#### ❌ FORBIDDEN: Přímé renderování celebration modalů
```typescript
// NIKDY nedělat:
<CelebrationModal visible={showCelebration} /> // ❌ WRONG - bypasses queue

// VŽDY použít:
enqueueModal({ type: '...', priority: ModalPriority.X, props: {} }); // ✅ CORRECT
```

---

## XP bubliny a souhrnná lišta — HISTORIE (odpojeno v E7, smazáno v E26)

Plovoucí bubliny „+25 XP“ (`XpPopupAnimation`, časová osa `xpPopupTimeline`) a lišta nahoře
„2 habits completed +50 XP“ (`XpNotification`, počítání `xpNotificationBatching`) nahradil v E7
odznak úrovně s jiskrami (sekce níže). E26 (2026-12-10) smazal jejich kód, testy i háky
`useXpAnimation` / `useXpPopup` / `useXpNotification`. Pravidla, která pro ně platila (jedna
časová osa bez skoků do JS, posuny mimo `scale`, počítat entity a ne ťuknutí, věta v překladu),
přešla do pravidel odznaku a jisker. Původní kód: `git show fccad56:<cesta>`.

## Odznak úrovně a jiskry XP (migrace E7, R-10 – od 2026-11-24)

**Kód:** `src/components/xp/XpDisplay.tsx` (`XpDisplayProvider`, `LevelBadgeLayer`, `LevelBadge`),
čisté účetnictví `src/services/xpDisplay/xpLedger.ts`, bod původu `xpOriginRegistry.ts`, okna →
přidržené XP `heldMoments.ts` (vše s testy). Zapojení v `app/_layout.tsx`: odznak je vrstva nad `Stack`em
(nad levým polem `TopRow`), jiskry poslední – nad vším kromě starých RN `<Modal>` oken (do E8/E10).
**Souhrnná lišta a staré bubliny jsou pryč** (`XpAnimationContainer` kreslí jen děti,
`XpAnimationContext` poslouchá už jen `levelUp`); E26 smazal jejich soubory i testy.

### 🚨 KRITICKÁ PRAVIDLA
**1. Odznak jen ZOBRAZUJE – skutečné XP zůstává v `GamificationService`.**
```typescript
// ✅ CORRECT: shown + ve vzduchu + přidržené = skutečný součet (xpLedger)
ledger = receiveGain(ledger, gain, now, hasOrigin);
// ❌ WRONG: připisovat nebo přepočítávat XP v UI
```
**Proč:** denní limity, násobiče a výzvy počítá úložiště; UI smí jen dohánět zobrazení.

**2. Odznak je vždy poctivý: v klidu se srovná s úložištěm.** Nic neletí a nic není přidržené →
2,5 s po posledním zisku se porovná zobrazené se `getTotalXP()` a rozdíl se dorovná (kladný doletí ze středu,
záporný jen ubere kroužek). Tak se ukáže i XP připsané bez události (trofeje dávkové kontroly `skipNotification`).
```typescript
// ✅ CORRECT: srovnání v klidu (XpDisplay.reconcile)
// ❌ WRONG: kvůli odznaku přidávat `xpGained` do dalších míst – poslouchá ho i počítání měsíční výzvy
```

**3. Bod původu registruje obrazovka TĚSNĚ před akcí** (`registerXpOrigin({source, sourceId}, střed)`) – dnes
zaškrtávátko návyku. Bez bodu jiskry letí ze středu obrazovky. Měřit přesně ovládací prvek, ne řádek (P12).

**4. XP momentu se přidrží a rozletí, až se zavře jeho okno** (trofej, dokončená výzva i s milníkem, který přešel týž
zápis, dokončený cíl i se zápisem, který ho dokončil, série deníku, celý záznam ⭐🔥👑 – `xpLedger.holdKindOf`); není-li
okno do 2 s ve frontě (`queuedTypes`), rozletí se ze středu. Okno, které teprve čeká, až přijde na řadu (oddíl fronty výš),
ve frontě je. Nic nezůstane přidržené navždy.
```typescript
// ✅ CORRECT – okno cíle řekne, čí XP pouští (useMomentWindow, payers = goal.id)
registerMomentOrigin('goal', button, goal.id);   // → releaseHeld(ledger, 'goal', goal.id)
// ❌ WRONG – pustit všechno přidržené téhož druhu
releaseHeld(ledger, 'goal');
```
**Proč:** dva cíle dokončené do vteřiny po sobě: z prvního okna by odletělo XP obou a druhé by o svém mluvilo naprázdno.

**5. Když odznak není vidět, nic neletí – lety počkají.** Odznak je jen na pěti záložkách, ne během úvodu a ne pod
otevřeným sheetem nebo detailem (`useOverlayCovered`). **XP z úvodu už neletí** (2026-12-27): závěr úvodu je ukázal a rozsvítil
jimi krystal, odznak si je s událostí `introLeaving` jen převezme. Jiskry by je vyprávěly podruhé přes krystal, který zlátne.
Snížený pohyb: žádný let, kroužek se posune a odznak jednou pulzne; nová úroveň se ozve i tak, jakmile je odznak vidět.

**Zvuk okna přistane s obrazem:** nová kapitola začne hrát dřív (`CHAPTER_FEEL_MS`), aby **poslední tón potkal záblesk** dorostlého
krystalu (`CHAPTER_FLASH_MS`, `lastNote` ve `feel.ts`); se zábleskem se rozsvítí i její díl cesty pod krystalem. Trofej hraje s dopadem
medaile; přeskočení ho přehraje hned, zavření před dopadem ho zruší.

**6. Odebrané XP je vidět, ale tiše (2026-11-29, Petr: „abych viděl, že jsem přišel o XP a nemohu farmit“).**
Zisk je oslava, ztráta jen pravdivá zpráva – žádné jiskry, žádná červená, žádný zvuk ani vibrace navíc:
- **Číslo jen jednou (Petr 2026-11-29, stejně jako zisk):** u místa ztráty (bod původu – zaškrtávátko návyku,
  tlačítko „Undo“ u cíle) tlumené „−N XP“ (`XpPop` se záporem: šedé, stoupá a mizí). Vedle odznaku už ne –
  odznak odpovídá pohybem (níže);
- jen ztráta **bez** bodu původu (nic se neťuklo) dostane „−N XP“ vpravo od odznaku (`LOSS_NOTE_GAP` – pod
  odznakem by přejelo datum stránky); takové ztráty do 1,2 s od sebe (`LOSS_MERGE_MS`) se sečtou do jedné;
- kroužek **odteče**: zlatý oblouk se hned stáhne (600 ms, `Easing.inOut(cubic)`), odebraný kus zůstane jako šedý
  „duch“ (`ghost`, `c.textFaint`), který po 260 ms doteče za ním (700 ms) a vybledne; odznak se jednou lehce
  přikrčí (0,92 → pružina).
- Pokles úrovně: duch se nekreslí (kroužek začíná znovu), jen přikrčení a přerolování čísla.
- Snížený pohyb: kroužek se srovná hned, bez ducha a přikrčení; „−N XP“ zůstane (je to informace, ne pohyb).
- Ztráta během letu jisker: kroužek se jen zaúčtuje (`ringXp`, viz NEBEZPEČNÉ ZÓNY), „−N XP“ se ukáže hned.

**7. Co se hýbe během letu, běží na vlákně UI – nikdy na časovači nebo zpětném volání v JS (2026-11-29).**
Petr: „při klikání na všechny návyky se animace začaly trhat“. Změřeno (simulátor, vývojový režim): každé odškrtnutí
zablokuje JS 2–4× na 150–580 ms (překreslení všech připojených záložek – skrytá Home 45–137 ms, uložení, XP, kontrola
trofejí, výzva). Co tehdy čekalo na JS, přišlo pozdě: start vlny po „+N XP“ (`setTimeout`) a náraz do odznaku
(`scheduleOnRN` → RN Animated). Teď:
- vlna se připojí hned s „+N XP“ a na start čeká na vlákně UI (`Wave.delay`, `withDelay` v `SparkWave`; jiskra je
  v čase 0 skrytá);
- dopad jiskry (odskok `bodyX/bodyY`, zhoupnutí `bodyScale`, záblesk, puls, kroužek) je celý ve workletu `onHit`;
  do JS jde jen nová úroveň (`creditLevelUp` – stav Reactu a vibrace);
- přikrčení při ztrátě je také sdílená hodnota.
```typescript
// ✅ CORRECT: bodyScale.value = withSequence(withTiming(1.18, …), withSpring(1, …))  // ve workletu onHit
// ❌ WRONG:  scheduleOnRN(credit) → RNAnimated.timing(bodyScale, …).start()       // čeká na volné JS
```
**Proč:** lety jisker vždy běžely na vlákně UI, ale „okraje“ animace ne – a právě ty se při rychlém klikání
trhaly. Práce v JS při odškrtnutí se tím nezmenší (to je samostatné téma – viz NEBEZPEČNÉ ZÓNY), jen ji animace
přestane cítit.

**8. Celá vlna jisker je JEDEN obrázek z JEDNÉ hodnoty času (E33b, 2026-12-24).** Každá jiskra měla 11 vlastních
odvozených hodnot (60–130 na vlnu): všechny se stavěly ve chvíli ťuknutí a běžely v každém snímku; rychlá ťuknutí
vlny vrství. `SparkWave` teď v jednom `useDerivedValue` nakreslí všechny jiskry (`createPicture`, štětce hotové
předem) a jedna `useAnimatedReaction` ohlásí dopady. Nový efekt jiskry = řádek kreslení, ne nový uzel Skia.
- `shownXp` má vlastní kontext (`useShownXp`) a `LevelBadge` je `memo` – číslo XP čte jen otevřený panel, stránka
  úrovní a krystal s řádkem úrovně na Home; jinak se plátno odznaku stavělo znovu 2–3× na každé ťuknutí.
  `useKnownXp()` vrací `null`, dokud XP po startu není načtené (`useShownXp()` v té chvíli 0).
- XP se píše jen celé (`wholeXp` v `levelsJourney.ts`, test). Součet umí mít půlky: násobič 2,5× × 25 XP = 62,5. Čísla
  momentů (okna, oznámení, záznam měsíce) jdou přes `creditedXp(připsáno, podlePravidel)` tamtéž: s 1,5× by hvězda hlásila
  „+37.5 XP“.
- Odznak mizí a vrací se **prolnutím na nativním ovladači** (`Animated` z React Native), i při omezeném pohybu. Přes
  Reanimated se mu dvakrát ztratil konec: s omezeným pohybem po návratu z Trofejí chyběl (2026-12-24) a nad stránkou
  úrovní zůstal stát napůl průhledný, protože se stránka ještě stavěla, když prolnutí končilo (2026-12-28). Proč:
  `technical-guides:Design-System.md`, pravidlo 2. Hlídá `xp/__tests__/levelBadgeLayer.test.tsx`.

**Štítek „±N XP“ (Petr 2026-11-29):** číslo se ukáže **jednou, tam kde uživatel jednal** – ale **nad prstem**, ne pod
ním, a vždy celé na obrazovce (`src/services/xpDisplay/popPlacement.ts`, test): střed 34 b nad ovládacím prvkem,
u okraje posunutý dovnitř (zaškrtávátko návyku je u pravého okraje). Podklad **plný** (`c.surface`) se stínem
`shadows.note` a zlatým okrajem – čitelný na kartě, která se právě zbarvila (měkký zlatý tón je v tmavém režimu
průsvitný). Zisk se zlatou jiskřičkou, ztráta šedě bez ikony. Jiskry vylétají z téhož místa. Délka beze změny
(Petr: delší by při rychlém klikání dělala chaos). Odznak druhé číslo nedostává – odpovídá pohybem.
```typescript
// ✅ CORRECT: const at = popPlacement({ x: origin.x - ox, y: origin.y - oy }, width)
// ❌ WRONG:  pop přímo v bodě původu – pod palcem a na zbarvené kartě nečitelný
```

**Čeká na dopad světla (2026-12-29, `xpWait.ts`):** pošle-li stránka světlo (nový zápis v Deníku, zápis cíle přes milník),
„+N XP“ vyskočí, až je vidět, co rozsvítilo (950 ms od ťuknutí). `pump()` se zeptá `xpWait()` a zkusí to znovu. Vzít zpět
jde i zisk, který ještě nevyletěl: kniha ho zruší, místo aby se ukázalo „−N XP“ a pak „+N XP“ (`receiveGain`, `waiting`).
Celé pravidlo: `technical-guides:Design-System.md`, „Dopad má obrazovku pro sebe“.

**🚨 Přijde-li po kroku okno, všechno XP kroku čeká na jeho tlačítko (2026-12-29, `windowXp.ts`).** Dokončený cíl, záznam
⭐ 🔥 👑, výročí série: XP drží kniha (`holdKindOf`) a číslo v okně je přesně to, co po „Pokračovat“ odletí. Totéž číslo
má okno splněné výzvy (`technical-guides:Monthly-Challenges.md`, „Čísla v okně splnění“).
```typescript
// ✅ CORRECT – jednou, při otevření: co je pro okno opravdu připsané (běžící 2×, denní stropy)
const [xp] = useState(() => windowXp('bonusEntry', byRules));
// ❌ WRONG – konstanta z pravidel: s 2× okno hlásilo „+25 XP“ a připsalo se 50
const xp = journalMilestoneXp(count);
```
**Proč:** „+70 XP“ s jiskrami vyletělo ve chvíli, kdy světlo teprve běželo po pruhu a okno se otevíralo: zakrylo štítek
„Splněno“ a dolétlo pod zatmavením. Jeden krok = jedno číslo. Zeptat se znovu nejde: při zavírání už XP letí a kniha
nedrží nic.

**Vzhled:** „+N XP“ u místa zisku (`achievements.card.xpReward`, záporné `gamification.xp.amountLost`), po 420 ms
se rozpadne v 5–12 jisker (podle částky) po obloucích do kroužku; každý zásah = záblesk v místě dopadu, puls,
odskok. Nová úroveň = kroužek se uzavře, záblesk, číslo se přeroluje, štítek `gamification.badge.levelUpTag`
(DE „LEVEL UP“, ES „NUEVO NIVEL“). Staré okno nové úrovně (fronta) zatím zůstává – sloučí ho E8/E10.
**S omezeným pohybem se štítek i „−N XP“ prolnou** (`fadesInAndOut`, `ReduceMotion.Never`). **Proč:** sled
`withSequence(withDelay(…))` skočí s omezeným pohybem rovnou na konec, takže ani jedno nebylo nikdy vidět.
Hlídá `levelBadgeLayer.test.tsx`.

**Krystal úrovně (E33, 2026-12-23; živý od 2026-12-24):** motiv loga uvnitř appky. Šest kapitol úrovní = šest krystalů,
každá kapitola v něm nechá úlomky své barvy; uvnitř kapitoly s každou úrovní povyroste (`crystalStage.ts`, test).
- **Živý** (`src/components/crystal/FloatingCrystal.tsx`): na Home pod obloukem, v okně nové kapitoly
  (`ChapterCrystal`), nahoře na stránce úrovní (`JourneyHero`) a na konci úvodu (`technical-guides:Tutorial.md`, „Závěr“).
  Vyroste úlomek po úlomku, s novou úrovní se rozzáří a jednou otočí. Jak se hýbe a kreslí:
  `technical-guides:Home.md`, pravidla 6 a 7.
- **Obrázek** (`LevelCrystal`, `src/components/ui/Crystal.tsx`): v panelu úrovně a v řádcích stránky úrovní – seznam musí
  jet plynule, plátno na každém řádku ne. Obrázky `assets/crystal/stage-*.png` kreslí **týž kód jako živý krystal**
  (`node scripts/crystal-float/stills.mjs`, čekající kapitoly s `unlit`); po změně krystalu překresli **obojí**.
- **Cesta je jedna** (`src/components/crystal/RoadPart.tsx`): šest malých krystalů nad svými díly cesty stojí na stránce
  úrovní i v okně nové kapitoly, stejnou modrou jako oblouk dne. ❌ Druhá kresba cesty jinými barvami – uživatel by ji
  nepoznal. V okně kapitoly s trofejemi zůstane jen cesta bez krystalů, aby se vešlo na malý telefon.
- **Okno kapitoly jednou větou řekne, co se stalo** (`gamification.chapter.line`), a neopakuje rozsah úrovní.
- **Kapitola, která teprve čeká, je celá a jen nesvítí** (`unlit`): slib, ne mlha. Ve tmě je ztlumená, na bílé kartě
  z čirého ledu – tmavá by tam byla nejtěžší věc na stránce a přebila by krystaly, které uživatel už má.
- Prsteny epických a legendárních trofejí (`CrystalRing`) kreslí `scripts/render-crystal.py`.
- Je to ozdoba bez popisku pro čtečku – úroveň říká text vedle.

**Panel úrovně (E9, 2026-11-24):** `src/components/xp/LevelPanel.tsx` – ťuk na odznak, na krystal nebo řádek s úrovní na
Home (událost `openLevelPanel`; jen otevírá, `pageTapOpens`; pravidla `levelPanelLogic.ts`, test): odznak se zvětší do kroužku panelu (tentýž odznak, ne kopie – XP dál dopadá), karta roste z jeho středu, jedna
hodnota `progress` (RN Animated, nativní driver) řídí ztmavení, kartu i odznak; zavírá ťuk vedle, ťuk na kroužek, zpět,
přepnutí záložky a tažení (lze pustit v půli). Jen na záložkách, ne pod sheetem, ne během momentu (moment ho schová).
**Čísla pod ukazatelem patří ukazateli (2027-01-01):** „57 of 250 XP“ je tahle úroveň, celkový součet má vlastní řádek
„In total“ (dřív pod ukazatelem stál součet a neseděl s ním). Běžící násobič říká, za co je (`multiplierReason`).
**Ztmavení končí nad lištou; reklama se po dobu otevření nekreslí** (`useHoldBannerOff`, 2026-12-23 – místo pro ni
bez reklamy svítilo a dělalo hranu). Obsah: hodnost (`rankTitle`, přeložená), XP odznaku, zbytek do další
úrovně, „Dnes“ = `getTodayXP()` (stejný zdroj jako čip Home), násobič (`useMultiplierState` – běží / připraven se zlatým
tlačítkem / sbírá se se sedmi dílky a dnešními třemi), tiché „i“ (téma `multiplier`, okno nápovědy hostí vrstva odznaku
až po zavření panelu), „All levels“ → `/levels-overview`. Ťuk na odznak během tichého oznámení = ťuk na oznámení.

**Přehled úrovní (E9 bod 3, 2026-11-25):** trasa `/levels-overview` → `src/screens/levels/LevelsJourneyScreen.tsx`
(staré `LevelsOverviewScreen` smazal E26). Cesta šesti kapitolami (`levelsJourney.ts`, test): hrdina
(`JourneyHero.tsx`, 2026-12-27) s velkým živým krystalem, „Level N of 100“, přeloženou hodností (`rankTitle`), XP do další
úrovně a dalším milníkem. Pod krystalem stojí celá cesta: šest krystalů, každý nad svým dílem naplněným po uživatele;
ťuknutí promění velký krystal v tu kapitolu (dosažená svítí, čekající ne, slova řeknou „Zbývá N úrovní“) a ťuknutí na
vlastní ho vrátí. **Zpátky vede i věta**: u cizí kapitoly stojí na místě milníku „← Back to Novice II“
(`gamification.levels.journey.back`), protože že je vlastní krystal tlačítko, nikdo neuhodne. Zvolenou kapitolu a dosažení
čte i čtečka (`gemLabel`). V seznamu níž je vlastní kapitola v ohnisku (zlatý kroužek „You are here“), ostatní na ťuk;
kdo teprve začíná (nemá za sebou v kapitole nic), má ji rozbalenou celou a ťuk ji zavře (`startsOpen`). Jména kapitol,
které teprve čekají, jsou tišší (`textMuted`). **Milník jmenuje jen skutečnou trofej z katalogu**
(`CORE_ACHIEVEMENTS`, podmínka `level`), tajnou nikdy (75 a 100 = „Milestone · Level N“). Stránka se otevře nahoře na krystalu a **sama
nikam neodjíždí** (do 2026-12-27 se posouvala k uživateli a krystal tím hned schovala); krystal odpočívá, když stránka jede
nebo je mimo obrazovku. Za stavovým řádkem drží pruh v barvě stránky.

**Oznámení násobiče (E9 2c/2d, 2026-11-24)** – vrstva odznaku (`LevelBadgeLayer`) převzala, co dělala sekce Home
`XpMultiplierSection` (z Home i s odpočtem `MultiplierCountdownTimer` odstraněna; E26 smazal i soubory):
- **„připraveno“** = tiché oznámení s akcí „Switch on“ **jednou na připravení** (`shouldAnnounceReady`, klíč = začátek
  série harmonie v AsyncStorage `xp_multiplier_ready_announced`, D-9). Ťuk na oznámení zapne násobič (okno zapnutí z
  fronty), ťuk na odznak oznámení jen pustí. Tečka na odznaku a tlačítko v panelu zůstávají.
- **návrat po pauze** (`inactive_user_return`) = tiché oznámení „Welcome back“ + 2× na 48 h + 25 XP; služba posílá
  `xpMultiplierActivated` a vrstva to ověřuje i při připojení (bonus se zapíná při startu, dřív než vrstva poslouchá);
  ohlásí se jednou na zapnutí (`xp_multiplier_comeback_announced`). 2× a 48 h jsou v `XP_MULTIPLIERS.COMEBACK_*`.
- **každý jiný zdroj** (dnes výzva – `weekly_challenge`) dál řadí okno zapnutí, stejně jako stará sekce – do E18, kdy řádek přejde do okna výzvy. Jen `harmony_streak`, `achievement` a `inactive_user_return` se oznamují jinde (`ANNOUNCED_ELSEWHERE`).
- **kombo trofejí** jede v momentu trofeje (E8); **harmonie** se zapíná z panelu / oznámení.

**Značka násobiče (6a):** `src/components/xp/useBadgeMark.ts` – zlatý štítek s faktorem, který opravdu běží
(`getActiveMultiplier`), tichá tečka, když je násobič harmonie připravený (`calculateHarmonyStreak().canActivateMultiplier`
bez běžícího); čtečka `gamification.badge.levelWithMark`. Znovu se čte po zisku XP, po zapnutí násobiče, po návratu
do appky a když běžící násobič skončí.

### ⚠️ NEBEZPEČNÉ ZÓNY
- Přidat `xpGained` do nového místa → zdvojí se počítání měsíční výzvy (`monthlyProgressIntegration`).
- Měřit odznak jinde než jeho 48 × 48 → jiskry minou kroužek (P12); souřadnice vždy přepočítat do vrstvy jisker (P13).
- Testovat na demo datech: mají vyčerpaný denní limit 1500 XP → žádný zisk, nic neletí (to není chyba).
- Hýbat kroužkem, zatímco letí jiskry → jiskry ho přepíšou hodnotami spočtenými při startu. Odebrané XP během letu se
  jen zaúčtuje (`ringXp`) a kroužek i úroveň se srovnají s knihou, až dopadne poslední jiskra (`showDirect`).
- `registerBadge` / `setBadgeVisible` musí mít stálou identitu (nejnovější `pump` přes ref) – jinak úklid efektu
  odznak odregistruje (změna velikosti okna na tabletu / split screen) a lety čekají navždy.
- Časovače z doby před `sync()` (návrat z pozadí) se ignorují (`generation`) – nesmí sahat na novou knihu.
- Dát kotvě štítku (`popPin`) rozměr 0 × 0 → iOS takový pohled nepřekreslí a z recyklovaného svítí ¼ s obrys toho,
  čím byl předtím (Petr 2026-12-24: „blikne barevná čárka“ – byla to spojnice náhrady z karty návyku). Kotva je
  1 bod vysoká a `POP_ROOM` široká (úzká by z bublinky vymáčkla text); rozměr 0 × 0 hlídá `ratchet.test.ts` (pravidlo „zero-size view“).
- Přidat do letu kus, který se spouští z JS (`setTimeout`, `scheduleOnRN` → RN Animated, `setState` v půli letu) →
  při rychlém odškrtávání se trhá (bod 7). JS je v té chvíli zablokované stovky ms.
- Měřit plynulost jen na simulátoru Macu bez zátěže nic neprokáže; zaseknutí JS se dá změřit dočasným hlídačem
  (`setInterval` 16 ms, log zpoždění) a `React.Profiler`. Vývojový režim je navíc pomalejší než ostrý build (logy
  ostrý build odstraňuje – `babel.config.js`).

## Kdo poslouchá události gamifikace

Služby oznamují změny přes `DeviceEventEmitter`. Kdo na úroveň a XP reaguje (úplný seznam událostí:
technical-guides:Gamification-Events.md):

| Událost | Posluchač | Co udělá |
|---|---|---|
| `levelUp` | `XpAnimationProvider` (`src/contexts/XpAnimationContext.tsx`) | okno nové kapitoly – jen při vstupu do nové kapitoly (11/21/41/61/81), ne během průvodce prvního dne, ne, pokud ho už ukázaly trofeje téže akce (`claimChapter`) |
| `levelUp` | `XpDisplay` | srovná odznak s uloženým stavem (`reconcile`) |
| `xpGained` | `XpDisplay` | jiskry a číslo odznaku |
| `xpGained` | `AchievementContext` | sečte XP vyplacené za trofeje (`ACHIEVEMENT_UNLOCK`), aby okno trofejí ukázalo jedno číslo za celou dávku |
| `xpGained` | Domů, seznam Návyků, panel úrovně, stav násobiče | znovu načtou svá čísla |


**Pravidla:**
- ✅ Okno kapitoly řadí **jediné místo** (`XpAnimationProvider`). ❌ Druhý posluchač `levelUp`,
  který taky řadí okno → dvě okna za sebou. **Proč:** dvě detekce = dvě okna nad sebou
  (viz „Anti-Pattern Prevention“ výše).
- ✅ Každý `addListener` má `remove()` v úklidu efektu. ❌ Posluchač bez úklidu → po každém novém připojení
  se okno řadí znovu. **Proč:** posluchač přežije komponentu a reaguje dvakrát.
- Okno se řadí přes `ModalQueueContext` (`enqueue`), nikdy se nekreslí přímo.

**Test:** `src/contexts/__tests__/levelUpChapter.test.tsx` (nová kapitola ano, běžná úroveň ne, průvodce ne,
podruhé ne, úroveň po skoku přes víc úrovní, úklid posluchače); co okno jmenuje: `moments/__tests__/chapterWindow.test.tsx`.

---

## Error Recovery & Graceful Degradation

### 🚨 FUNDAMENTAL ERROR PRINCIPLE
**Gamification system failures MUST NOT break core app functionality. All XP operations MUST fail gracefully with proper error isolation.**

### Error Isolation Patterns
```typescript
// MANDATORY ERROR BOUNDARY for gamification operations
const performXPOperation = async (operation: () => Promise<void>) => {
  try {
    await operation();
  } catch (error) {
    // 1. Log error for debugging
    console.error('XP operation failed:', error);
    
    // 2. Continue app functionality (DO NOT THROW)
    // User can still use habits, journal, goals without XP
    
    // 3. Optional: Show user-friendly message
    // showErrorMessage('XP tracking temporarily unavailable');
  }
};
```

### Graceful Degradation Standards
```typescript
// FALLBACK BEHAVIOR when gamification fails:
const GamificationComponent = () => {
  const [isXPSystemHealthy, setIsXPSystemHealthy] = useState(true);
  
  useEffect(() => {
    // Monitor XP system health
    const healthCheck = async () => {
      try {
        await GamificationService.getCurrentXP(); // Test operation
        setIsXPSystemHealthy(true);
      } catch (error) {
        setIsXPSystemHealthy(false);
        console.warn('XP system unhealthy, showing degraded UI');
      }
    };
    
    healthCheck();
    const interval = setInterval(healthCheck, 30000); // Check every 30s
    
    return () => clearInterval(interval);
  }, []);
  
  // CONDITIONAL RENDERING based on system health
  return (
    <View>
      {isXPSystemHealthy ? (
        <FullGamificationUI />  // Normal XP, levels, animations
      ) : (
        <MinimalUI />           // Basic functionality without XP features
      )}
    </View>
  );
};
```

---

## Production Readiness - Memory & Performance

### Memory Optimization & Performance
```typescript
// AUTOMATIC MEMORY MANAGEMENT:
1. Startup Cleanup: cleanupDuplicateLevelUpRecords() runs on app initialization
2. Transaction Limits: Maximum 1000 transactions stored (automatic trimming)
3. Duplicate Detection: Group by date + XP range, keep most recent only
4. Performance Metrics: Memory freed estimation and logging

// MEMORY OPTIMIZATION RESULTS:
- Removes duplicate level-up records from storage
- Maintains chronological order of remaining transactions  
- Estimates memory freed (~0.5KB per removed transaction)
- Non-blocking: Failures don't affect app startup
- Self-healing: Retries on next app launch if cleanup fails
```

### System Health Monitoring
```typescript
// HEALTH CHECK INTEGRATION:
const healthCheck = async () => {
  try {
    await GamificationService.getCurrentXP();     // XP system operational
    // Modal system: enqueueModal() via ModalQueueContext
    return { healthy: true, systems: ['XP', 'Modals'] };
  } catch (error) {
    return { healthy: false, error: error.message };
  }
};

// GRACEFUL DEGRADATION when systems are unhealthy:
if (!isXPSystemHealthy) {
  return <MinimalUI />; // Core functionality without XP features
}
```

---

**UI GOLDEN RULE**: *"One modal at a time, immediate animations, graceful degradation"*