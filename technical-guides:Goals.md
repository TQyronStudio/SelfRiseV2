# SelfRise V2 Goals System - Complete Technical Guide

*Comprehensive reference for all Goals system mechanics, UI components, validation rules, and user interactions*

## Table of Contents

1. [Goals Architecture](#goals-architecture)
2. [Goal Creation System](#goal-creation-system)
3. [Jedno okno tvorby i úpravy](#-jedno-okno-tvorby-i-úpravy-e15)
4. [Goal Progress Tracking](#goal-progress-tracking)
5. [Goal Templates System](#goal-templates-system)
6. [Goal Analytics & Statistics](#goal-analytics--statistics)
7. [XP Integration](#xp-integration)
8. [Data Storage & Validation](#data-storage--validation)
9. [UI/UX Standards](#uiux-standards)

---

## Goals Architecture

### 🚨 FUNDAMENTAL PRINCIPLE
**Goals represent specific, measurable, time-bound objectives that users want to achieve. Unlike habits (daily recurring actions), goals have defined end points and completion criteria.**

### Core Concepts
- **Goal**: A specific target with measurable progress (e.g., "Lose 10 kg", "Save $5,000")
- **Progress**: Incremental steps toward goal completion
- **Target Date**: Optional deadline for goal completion
- **Target Value**: Numerical goal (e.g., weight loss amount, savings amount)
- **Current Value**: Current progress toward target

### Goal Categories
```typescript
enum GoalCategory {
  HEALTH = 'health',           // Weight loss, fitness targets
  FINANCIAL = 'financial',     // Savings, debt payoff
  LEARNING = 'learning',       // Skills, courses, books
  CAREER = 'career',          // Job applications, networking
  PERSONAL = 'personal',       // Personal development
  OTHER = 'other'             // Custom categories
}
```

### Goal Status Types
```typescript
enum GoalStatus {
  ACTIVE = 'active',          // Currently working toward goal
  COMPLETED = 'completed',    // Target achieved
  PAUSED = 'paused',         // Temporarily suspended
  ARCHIVED = 'archived'       // No longer relevant
}
```

---

## Goal Creation System

### 🚨 Jedno okno tvorby i úpravy (E15)

`src/components/goals/composer/GoalComposer.tsx` – **jeden list** pro nový cíl i úpravu (nahradil
`GoalModal`, `GoalForm`, tříkrokové `TargetDateStepSelectionModal`, potvrzení „bez termínu?“
`TargetDateConfirmationModal` a samostatné `GoalTemplatesModal` – všechny smazány).

Shora: **živý náhled karty** (ikona a barva kategorie, název, „Kategorie · do 31. 12.“, „0 / cíl
jednotka“ – při úpravě skutečná hodnota a vyplněný pruh, věta „To je asi N jednotek za týden“; co ještě nikdo
nenapsal, v čísle chybí (`composerAmount`, test) – „— → — kg“ vypadalo jako chyba; dokud není žádné číslo, stojí tam
bledě příklad z polí i s týdenním tempem, u měřeného cíle 85 → 75 kg, první nápad je zhubnout; řádek s tempem má místo
pořád, s první číslicí by jinak odsunul pole pod tlačítko) →
**název** → **„Začni z nápadu“** (jen nový cíl; `useGoalTemplates()` – vyplní název, jednotku,
kategorii a navrženou hodnotu) → **cílová hodnota + jednotka** (běžné jednotky jako čipy) →
**kategorie** (dává ikonu a barvu, `goalLook`) → **termín** → **popis**. Hlavní tlačítko jede nad
klávesnicí a nad reklamou, pole, do kterého se píše, vyjede nad něj (`useFieldReveal`, stejně formulář návyku a úvod;
pravidla: `technical-guides:Design-System.md`, sekce „Formulář a klávesnice“).

**Termín:** předvolby 1 / 3 / 6 měsíců, konec roku, bez termínu, „Vybrat datum“ = měsíční kalendář
přímo v listu (minulé dny zamčené, ‹ › po měsících, ne do minulosti). Nový cíl začíná na 3 měsících
(tempo je pak čitelné; jedno ťuknutí termín odebere), úprava na stávajícím termínu / „bez termínu“.
Pod volbou řádek „So 28. února 2027 · za 92 dní“.

✅ CORRECT: list posílá **vždy** `description` i `targetDate` (prázdné = smazat) – úložiště dělá
`{...goal, ...updates}`, takže výslovné `undefined` termín při úpravě opravdu smaže.
❌ WRONG: vynechat klíč – „Bez termínu“ by při úpravě nechal starý termín.

✅ CORRECT: list zůstane otevřený, dokud úložiště neodpoví; chyba = věta `goals.errors.saveFailed`
v listu, text uživatele zůstane. ❌ WRONG: zavřít hned a chybu ukázat jinde.

### Validation Rules
Jedno pravidlo `src/components/goals/goalFormRules.ts` (test `__tests__/goalFormRules.test.ts`),
vrací klíče textů:
1. Název: 2–100 znaků po trim.
2. Cílová hodnota: > 0 a ≤ `MAX_GOAL_VALUE` (`src/constants/goals.ts`, 1 bilion – jen pojistka proti
   nesmyslu; sdílí ji i zápis pokroku a cíl z úvodu). **Desetinná čísla platí** (`parseGoalNumber`
   čte „10,5“, „1 000 000“, „10,000“ / „10.000“ = 10 000, „1.000,5“ / „1,000.5“ = 1000,5; jedna značka
   + právě tři číslice = tisíce, ne s nulou na začátku – „0.125“ zůstává 0,125) – starý formulář je přes
   `parseInt` tiše ořezával (10,5 km → 10).
3. Jednotka: 1–20 znaků po trim. Popis: ≤ 300 znaků.
4. Hodnota cíle smí přes 100 % (rozhodnutí Petra 2026-07-19); dolní mez 0 drží datová vrstva.
5. Předvolby termínu: `presetDeadline` – měsíce drží den v měsíci, 31. připadne na poslední den
   kratšího měsíce (`addMonthsClamped`); „konec roku“ méně než 14 dní před 31. 12. = příští rok.
6. Zápis pokroku: > 0 a ≤ `MAX_GOAL_VALUE`, poznámka ≤ 200, datum Dnes / Včera / jiné skutečné datum
   ne v budoucnu (`progressDateError`, panel „Jiné“ na stránce Cílů).

---

## Goal Progress Tracking

### Progress Update System
```typescript
interface ProgressUpdate {
  goalId: string;
  amount: number;           // Progress amount (positive or negative)
  note?: string;           // Optional progress note
  timestamp: Date;         // When progress was recorded
}

// Daily transaction limits (XP integration)
MAX_GOAL_PROGRESS_PER_DAY = 3;  // Maximum 3 XP-earning updates per goal per day
```

### Progress Validation
```typescript
// SKUTEČNÉ CHOVÁNÍ (sladěno s kódem 2026-07-19, super audit N-5.6):
//
// 1. OVERACHIEVEMENT JE POVOLEN — progress smí překročit target value
//    (cíl se dokončí při >= 100 % a klidně pokračuje přes 100 %).
// 2. Pod nulu nelze — datová vrstva clampuje (Math.max(0, ...)).
// 3. Denní XP limit (3 kladné transakce / cíl / den) NEbrání zápisu:
//    zápis se VŽDY uloží, jen XP vrstva (centrální xpLimits.validateXPAddition)
//    tiše vrátí 0 XP. Žádná chybová hláška — záměr (lepší UX než blokace).
//
// ✅ HRANA N-5.9 VYŘEŠENA (Petr 2026-11-25 – s „Zpět“ u rychlého zápisu by
// byla běžná): každý zápis si pamatuje své SKUTEČNÉ XP v goal_progress.xp_awarded
// (0 nad denním stropem, 70 pod 2× násobičem, −35 za odečet, 0 za „nastavit“)
// a smazání vrátí přesně tolik (subtractXP s metadata.exactAmount). Zápisy
// z doby před sloupcem mají NULL → staré chování (odečte 35 / dohledá grant).
```

### Goal Completion Detection
```typescript
const checkGoalCompletion = (goal: Goal): boolean => {
  return goal.currentValue >= goal.targetValue;
};

// Auto-complete goals when target reached
const onProgressUpdate = async (goal: Goal, amount: number) => {
  const updatedGoal = { ...goal, currentValue: goal.currentValue + amount };
  
  if (checkGoalCompletion(updatedGoal) && goal.status === GoalStatus.ACTIVE) {
    updatedGoal.status = GoalStatus.COMPLETED;
    updatedGoal.completedAt = new Date();
    
    // Trigger completion celebration
    showGoalCompletionCelebration(updatedGoal);
  }
  
  await goalStorage.update(updatedGoal);
};
```

---

## 📱 Stránka Cíle v novém vzhledu (E14)

**Soubory:** `src/screens/goals/GoalsScreen.tsx` (data a pravidla), `src/components/goals/page/` –
`GoalsPage` (stránka), `GoalCard` (karta, pruh, čip tempa), `GoalLogSheet` (panel „Jiné“),
`GoalActionsSheet` („⋯“), `GoalsReorderView` (řazení); čistá logika `src/screens/goals/goalsPageLogic.ts`
(test `__tests__/goalsPageLogic.test.ts`). Smazány `GoalItem`, `GoalList`, `GoalListWithDragAndDrop`,
`ProgressModal`, `ProgressEntryForm` (nápověda `goals.overview` zanikla s nimi).

Shora: datum, nadpis, věta → **přehled** (aktivní / v plánu z těch s termínem – bez termínů se neukáže, „0/0“ nic neříká / splněné) s **čárou
termínů** (dnes vlevo, každý aktivní cíl s termínem jako tečka v barvě a ikoně své kategorie; tečky, které
by se dotkly, jdou do další řady; termín po datu sedí na „dnes“; pod čárou nejvýš 6 značek měsíců, leden nese
rok) → **aktivní cíle** (karty) → **splněné** (tiché řádky, ťuk = detail, „⋯“ = smazat). Bez cílů prázdný
stav `goals.noGoals` + `noGoalsHint`. Horní řada: řazení (od 2 cílů), **šablony (dočasně do E15, pak
uvnitř okna tvorby)**, „+“.

**Karta:** ikona a barva kategorie (`goalLook`), název, „Kategorie · do 31. 12. / Bez termínu“, „⋯“; hodnota
„/ cíl jednotka“ a procento (čísla se při otevření neodvalují, P44); **částka s jednotkou vždy přes
`formatGoalAmount` / `withGoalUnit`** (`goalsPageLogic.ts`) – v angličtině jde znak měny před číslo
(„$2,750 / $5,000“, „+$1“, „−$50“; `unitGoesFirst`), jinde a u ostatních jednotek za číslo („5.000 $“,
„12 knih“); platí pro kartu, detail, zápis, splněné, okno splnění, tvorbu (`paceHint` má jen `{{amount}}`)
a šablony v úvodu; pruh (`GoalTrack`) se zářezy 25/50/75 % (rozsvítí je světlo zápisu, oddíl níže –
vyplacení milníku je věc úložiště) a ryskou plánu dnes; čip tempa + „zbývá N dní“
(`paceOf`); rychlé částky (`quickAmounts`) a „Jiné“; po zápisu potvrzení v kartě (níže). Karta je `memo`
a nečte datový kontext (P42).
Na iOS přístupná karta skryje svá tlačítka → částky, „Jiné“ a „⋯“ jsou **akce karty** pro VoiceOver
(stejně jako u návyku). Jednotky, které nabízí appka (`goals.units`), mají jednotné číslo (`ONE_OF`: „1 book“, „+1 book“);
nová jednotka v překladech ho tam musí dostat (hlídá test). Vlastní slovo uživatele skloňovat nejde → v zápisu se u jedničky nepíše („+1“).

### 🚨 Zápis jedním ťuknutím dělá všechno, co dřív formulář
✅ CORRECT: `useGoalActions.log` – stav cíle **před** zápisem z úložiště → `addProgress` (XP, denní strop,
milníky, dokončení – vše úložiště) → stav **po** z úložiště → dokončil-li zápis cíl, okno `goal_completion`
přes frontu + značka `goal_completion_celebrations_shown`.
**Každý** uložený zápis je cítit (`feel('saved')`), i ten, který cíl dokončí: jeho okno přijde až za chvíli. Jediná výjimka je
zápis přes milník: pevně až se světlem (`goalMilestone`, oddíl níže). Dokončení má okno s fakty o cíli (oddíl níže) a větou podle cíle
(`goalMessage.ts`, test). Historie u cíle s pevnou hodnotou píše „Nastaveno na 8 knih“, ne „= 8 books“.
❌ WRONG: porovnat se stavem z objektu karty – dvě rychlá ťuknutí by jedno dokončení oslavila dvakrát.
**Proč:** cíl dokončený jedním ťuknutím se jinak nikdy neoslaví (bod 5 E14) a karta drží starý objekt.

- Zápisy jdou **jeden po druhém v pořadí ťuknutí** (fronta ve stránce) – dvě ťuknutí = dva zápisy.
- **Karta odpoví na ťuknutí hned, úložiště ji dožene** (2026-12-29, `LOG_AHEAD` v `GoalsContext.addProgress`). Dřív číslo
  čekalo na zápis, XP i milníky: „+70 XP“ vyskočilo dřív než to, za co je.
  ```ts
  // ✅ CORRECT – hodnota je vidět hned; stav (dokončeno?) říká jen úložiště a jeho cíl nakonec platí
  if (input.date === today()) dispatch({ type: 'LOG_AHEAD', payload: input });
  const newProgress = await goalStorage.addProgress(input);
  // ❌ WRONG – načíst cíl až po návratu (setTimeout): přepíše číslo druhého rychlého ťuknutí na starší
  ```
  - Neuloží-li se zápis, číslo se vrátí. Zápis za **dřívější den** na úložiště čeká: může nad ním stát novější stav.
  - Od ťuknutí se počítá i světlo, těžší dotek a otevření okna (`cardMoves` v `useGoalActions`), ne od uložení.
  - `useFinishing` proto drží kartu od chvíle, kdy je na konci pruhu, a odpočítává až od uložení. Testy
    `goalsLogAhead.test.tsx`, `useGoalActions.test.tsx`, `useFinishing.test.ts`.
- **Potvrzení je V KARTĚ, ne lišta dole** (2026-12-11, Petr: „bílé okénko dole nepůsobí prémiově“).
  `useGoalActions` vrací `note: GoalLogNote` (klíč, `shownAt`, `goalId`, `mode` + `value`, částka, milník,
  `noXp`, věta, `undo`); `GoalsPage` ho dá **jen kartě jeho cíle** (ostatním `null` – `memo` drží, P42).
  Díly v `src/components/goals/page/GoalLogNote.tsx`:
  - ťuknutá částka se na chvíli změní ve **fajfku** (stejná šířka – řádek se nehne; `mode === 'add'` a
    stejná hodnota; tlačítko „Zapsat stav“ u měřeného cíle po každém zápisu);
  - na konci řádku tlačítek **kulaté „↺“ s ubývajícím kroužkem** (`UndoRing`, `NOTE_MS` = 5 s; kroužek je
    informace, běží i při omezeném pohybu; karta připojená uprostřed doběhne jen zbytek podle `shownAt`). Detail cíle ho má v řádku
    „✓ +5 km zapsáno“ pod tlačítkem zápisu, obsah pod ním se plynule posune;
  - pod tlačítky řádek **jen když je co říct**: milník (jiskry v barvě odměny) / „XP zase zítra“
    (`GoalLogCaption`). Samotné „+1 zapsáno“ se nepíše – říká ho fajfka, číslo a pruh.
  - VoiceOver / TalkBack slyší celou větu (`announceForAccessibility`); „Zpět“ je i **akce karty**.
  - **Čas poznámky hlídá hook, ne kroužek** (`noteTimer`): skončí včas i bez karty na obrazovce (dokončující
    zápis ji přesune do Splněných, řazení odpojí seznam) a nikdy se později nevrátí se starým „Zpět“.
    Konec i „Zpět“ zavřou jen **svou** poznámku (podle klíče) – novější zápis si ji nechá; „Zpět“ jde
    jen jednou (dvojí ťuknutí nesmaže dvakrát). Testy `useGoalActions.test.tsx`.
  ❌ WRONG: vrátit lištu dole (`UndoToast` smazán) – oči jsou na kartě, která se právě pohnula.
  Zápis, který cíl **dokončí**, přesune kartu do Splněných – tam „↺“ není (zápis jde smazat v historii detailu).
  Přesune se ale až za oknem oslavy, do té doby stojí na místě i se „Zpět“ (viz níže).
- **Nejdřív se doplní pruh, teprve pak přijde okno** (premium 11.11 B2, 2026-12-28). Dřív karta při ťuknutí odskočila do
  Splněných a okno překrylo stránku, takže cíl nikdo neviděl dojít do konce.
  ```ts
  // ✅ CORRECT – okno je ve frontě hned, ale otevře se, až je plno
  enqueue({ type: 'goal_completion', …, props: { goal, opening: { at: Date.now() + BAR_FIRST_MS, off: null } } });
  // ❌ WRONG – setTimeout(() => enqueue(…)): trofej ze stejného zápisu by okno předběhla a držené XP by odletělo samo
  ```
  - `BAR_FIRST_MS` = 950 ms od ťuknutí; pruh karty i kroužek detailu se po změně plní 700 ms a začínají **hned**. Zbytek je
    rezerva pro pomalejší telefon, který změnu nakreslí o chvíli později, a pohled na plný pruh. Pomalý rozběh
    (200 + 900 ms) má kroužek jen při otevření stránky (`Ring.tsx`); s ním ho okno zakrylo na 85 % (2026-12-29, test).
  - `useOpened` (`momentOpening.ts`) drží okno zavřené do svého času; „Zpět“ do té doby ho **odvolá**: `opening.off` je
    slib, že se zápis opravdu vzal zpět. Do té doby okno zůstává ve frontě (jinak by jeho XP vyletělo těsně před tím, než se
    odečte), pak z ní odejde bez otevření. Nepovedlo-li se to, nebo je cíl hotový i bez zápisu, okno se otevře.
  - `useFinishing` nechá kartu mezi aktivními, dokud nad stránkou nestojí okno (`FINISHING_MS`). Vrací cíle **tak, jak byly
    před posledním zápisem**, a podle nich stojí i horní karta (počty, nejbližší termín). V detailu drží na místě
    řádky o tempu i tlačítko zápisu: hýbe se jen kroužek a čísla, jinak stránka pod okem dvakrát poskočila.
  - „Zpět“ u staršího zápisu odvolá i okno, které mezitím objednal novější: cíl bez toho zápisu hotový není. Dotek milníku
    přitom odvolá jen svůj, nikdy ne ten od jiného zápisu.
  - Platí pro zápis v kartě, v detailu i pro snížení cílové hodnoty v úpravě.
- **Rám karty se hýbe s kartami pod ní** (2026-12-29, `cardGlide()` v `GoalCard.tsx`, test `GoalCard.test.tsx`). Řádek pod
  tlačítky kartu otevře a zase zavře.
  ```tsx
  // ✅ CORRECT – jeden přechod pro obal, který posouvá karty pod ní, i pro její vlastní rám
  <Animated.View layout={cardGlide()}><GoalCard>…<Surface layout={cardGlide()}>
  // ❌ WRONG – přechod jen na obalu: hrana karty skočí v jednom snímku a mezera pod ní se dohání 220 ms
  <Animated.View layout={cardGlide()}><GoalCard>…<Surface>
  ```
  Slova řádku se ukážou, až je rám otevřený, a zmizí dřív, než k nim hrana dojede (`EDGE_AT_LINE_MS`): karta je neořezává.
- **Milník: světlo doběhne k zářezu** (premium 11.12 N4, 2026-12-29). Zápis, který překročí 25, 50 nebo 75 %, pošle po
  pruhu světlo přes všechno, co už je hotové. Zářez zůstane tmavý, dokud u něj není, pak se rozsvítí, poskočí a pošle
  jednu vlnu; s ním přijde těžší dotek a věta („Polovina je za tebou“, `goals.log.milestone25/50/75` – slovy, číslo stojí
  hned nad ní). Zápis přes víc zářezů rozsvítí jeden po druhém. „+N XP“ počká, až je zářez vidět (`holdXpUntil`,
  `technical-guides:Design-System.md`, „Dopad má obrazovku pro sebe“).
  ```ts
  // ✅ CORRECT – světlo, zářezy i vlna visí na jedněch hodinách (lightClock), zářez ví, kdy k němu světlo dojde
  along(light.clock, [light.at, light.at + 50], [0, 1]);
  // ❌ WRONG – zpoždění hlídá JavaScript a ten zrovna ukládá zápis: zářez odpoví o 150 ms pozdě
  Animated.timing(pop, { toValue: 1, delay: LIGHT_MS, useNativeDriver: true });
  ```
  Když světlo zmizí, zářez je **nový pohled** (`key` v `Notch`, 2027-01-01): na iOS si pohled nechá poslední hodnotu
  z nativní animace a po „Vrátit“ by zůstal svítit. Test `GoalTrack.test.tsx`.
  - Kam a jak dlouho: `lightTarget`, `lightPassesAt`, `LIGHT_MS` v `goalsPageLogic.ts` (testy); kreslí `GoalTrack.tsx` (test).
  - Těžší dotek i věta přijdou se světlem (`cardMoves`, `lightMs` v `GoalLogNote` = kolik z cesty ještě zbývá, když se
    zápis uloží). „Zpět“, novější milník, neuložený zápis i odchod dotek odvolají.
  - Zápis, který cíl **dokončí**, pošle světlo až na konec pruhu; hned po něm se otevře okno. Všechno jeho XP (zápis,
    cestou zaplacené milníky, odměna) čeká na okno a odletí z jeho tlačítka: `addProgress` je značí `finishesGoal`,
    drží je `xpLedger`. Přeskočený milník se nejmenuje.
  - Omezený pohyb: žádné světlo a nic nečeká.
- **V okně „Cíl splněn“ se uzavře kruh** (`GoalRing.tsx`, časy `goalRingLogic.ts`, N2, 2026-12-29). Světlo jednou oběhne
  kruh přes zářezy 25/50/75 %; kde ho uzavře, zářezy zmizí, znak cíle se vyplní barvou, odejde vlna a zazní zvuk.
  Teprve potom naskočí a odvalí se XP. „Pokračovat“ jde celou dobu a zavřené okno už nic nepřehraje.
  - Zvuk začíná o tolik dřív, aby jeho **poslední tón** padl na uzavření (`RING_FEEL_MS`, test).
  - Kruh je z obyčejných vrstev, **ne ze Skie** (test): ta si pro každý nový druh kresby připravuje shader na hlavním
    vlákně, když ho poprvé kreslí. Uprostřed scény proto stálo celé okno (2026-12-29).
  - Světlo jede po kruhu v barvě cíle (28 %), ne prázdnem.
  - Pod názvem stojí, co to stálo: „12 knih · splněno za 66 dní“ a pod tím **„14 kroků, první 24. října“** (`goalMessage.ts`,
    test). Fakt o tomhle jednom cíli je víc než pochvala, která by seděla na každý. Počítají se zápisy cíle kromě odečtů.
    Není-li co říct (jeden zápis, všechno v den splnění, cíl měřený v krocích), stojí tam jedna ze dvou vět pravdivých
    o každém cíli, pro tentýž cíl vždy stejná. Čtečka dostane název, fakta i XP najednou.
- **Úprava cíle i návyku posílá klávesnici pryč zároveň se svým panelem** (`dismiss`, `composerClose.test.ts`); jinak stála
  nad stránkou ještě chvíli po „Uložit“.
- „Zpět“ = existující `deleteProgress` (vrácení XP i přepočet; dokončení se vrátí, milníky zůstanou
  vyplacené) přes akce **nejnovějšího** vykreslení – `deleteProgress` hledá zápis ve stavu svého vykreslení.
- **Denní strop 3 XP transakcí na cíl počítá granty MÍNUS jejich vrácení** (revize E14, 2026-11-25):
  „+1 → Zpět“ místo vrátí (dřív zůstávalo obsazené a skutečný zápis dne pak nedostal nic). Počítají
  se jen `goal_progress` a `goal_milestone` – dokončení cíle místo nebere. `getDailyXPData` (SQLite);
  test `src/services/__tests__/goalXpCapCounter.test.ts`.
- **„Zpět“ běží ve stejné frontě jako zápisy** – rozběhnutý zápis nepřepíše hodnotu cíle po smazání.
- **Smazání odečtu vrací přesně** – `addXP` se `skipLimits` a `metadata.exactAmount` (bez stropu, bez
  násobiče; pod 2× šlo „odečti → Zpět“ vydělávat 70 XP za kolo).
- **Datum „dnes“ sleduje hodiny** (`useToday`: půlnoc a návrat do appky) – rychlý zápis po půlnoci
  nedostane včerejší datum.
- Selhání okna oslavy po uloženém zápisu se nehlásí jako „neuloženo“ (opakování by zapsalo dvakrát).
- **Potvrzení po zápisu říká jen to, co úložiště opravdu udělalo** (E14c): `addProgress` vrací
  `LoggedGoalProgress` – zápis + `xpAwarded` (skutečné XP) + `milestonesPaid` (milníky vyplacené
  **tímto** zápisem) + `milestoneReached` (milník, který hláška jmenuje). Věta: „+1 zapsáno“, k tomu
  „· Polovina je za tebou“, nebo
  „· Uloženo. XP za tenhle cíl zase zítra.“ (přičtení s `xpAwarded === 0` = vyčerpané 3 XP za den;
  `null` = neznámo → nic netvrdí). Pravidlo `logNoteParts` v `goalsPageLogic.ts` (test).
  ❌ WRONG: odvozovat „bez XP“ z toho, že nepřišla událost `xpGained` (P49).
  ❌ WRONG: jmenovat nejvyšší **vyplacený** milník. Skok 0 → 75 % jedním zápisem spotřebuje 3 XP místa dne
  (zápis, 25 %, 50 %), odměna za 75 % počká na další zápis – a hláška tvrdila „50 %“. `milestoneToName()`
  (`goalCalculations.ts`, test `milestoneToName.test.ts`) jmenuje nejvyšší milník, který **tenhle zápis překročil** – ten,
  ke kterému běží světlo – ať je zaplacený, nebo čeká. Čekající odměna se další den vyplatí beze slov: jsou vidět její XP,
  ale ten zápis k žádnému zářezu nedošel. Zápis, který cíl dokončí, nejmenuje nic; má svoje okno.
- **„Zpět“ vrací přesně to, co zápis dostal** (`goal_progress.xp_awarded`, sloupec přidán 2026-11-25
  migrací `ALTER TABLE … ADD COLUMN xp_awarded INTEGER` – staré zápisy NULL = staré chování). Čtvrté
  ťuknutí dne + „Zpět“ tak nic neodečte. Pomocná `awardedXP()` v `SQLiteGoalStorage.ts`; testy
  `sqliteGoalStorage.progressXP.test.ts` („reverses exactly its own XP“) a `database/__tests__/init.test.ts`.
- Jiskry XP letí od ťuknutého tlačítka (`registerXpOrigin` se `sourceId = goalId`); XP vrácené „↺“
  odlétá od kroužku (`measureInWindow`).
- **Panel „Jiné“** (`GoalLogSheet`): vlastní číselník, Přičíst / Odečíst / Nastavit = `progressType`
  `add` / `subtract` / `set` 1:1 (XP pravidla úložiště beze změny: odečet bere 35 XP, nastavení XP nedává),
  náhled „teď → potom · %“, částky z karty, **datum Dnes / Včera / Jiné datum** (pravidlo
  `progressDateError` – skutečné datum, ne v budoucnu), poznámka. Částka > 0 a ≤ `MAX_GOAL_VALUE`
  (`logAmountError`). Chyba = zatřesení a věta v panelu.
- Chyby akcí = jedna klidná věta v pruhu `ProblemNote` (`goals.errors.*`), nikdy `error.message`.

## Goal Templates System

### Template Categories

#### Health Templates
```typescript
const HEALTH_TEMPLATES = [
  {
    id: 'lose_weight',
    title: 'Lose Weight',
    description: 'Set a target weight loss goal with healthy progress tracking.',
    category: GoalCategory.HEALTH,
    unit: 'kg',
    suggestedTargetValue: 10,
    tags: ['weight', 'health', 'fitness'],
    icon: 'fitness',
    color: '#FF6B6B',
  }
  // Note: Daily Steps and Water Intake removed (belong in Habits)
];
```

#### Financial Templates
```typescript
const FINANCIAL_TEMPLATES = [
  {
    id: 'save_money',
    title: 'Save Money',
    description: 'Build your savings with a specific target amount.',
    category: GoalCategory.FINANCIAL,
    unit: '$',
    suggestedTargetValue: 5000,
    tags: ['savings', 'money', 'financial'],
    icon: 'piggy-bank',
    color: '#4ECDC4',
  },
  {
    id: 'pay_debt',
    title: 'Pay Off Debt',
    description: 'Track progress toward eliminating debt completely.',
    category: GoalCategory.FINANCIAL,
    unit: '$',
    suggestedTargetValue: 10000,
    tags: ['debt', 'money', 'financial'],
    icon: 'credit-card',
    color: '#4ECDC4',
  }
];
```

#### Learning Templates
```typescript
const LEARNING_TEMPLATES = [
  {
    id: 'read_books',
    title: 'Read Books',
    description: 'Set an annual or monthly reading goal.',
    category: GoalCategory.LEARNING,
    unit: 'books',
    suggestedTargetValue: 12,
    tags: ['reading', 'books', 'learning'],
    icon: 'book',
    color: '#45B7D1',
  },
  {
    id: 'learn_language',
    title: 'Learn New Language',
    description: 'Track progress in language learning milestones.',
    category: GoalCategory.LEARNING,
    unit: 'levels',
    suggestedTargetValue: 5,
    tags: ['language', 'learning', 'skills'],
    icon: 'globe',
    color: '#45B7D1',
  }
];
```

### Template Selection Rules
```typescript
// Templates must represent concrete, measurable goals
// NOT daily activities (those belong in Habits)

// ✅ GOOD TEMPLATES:
// - Lose 10 kg (specific target, completion point)
// - Save $5000 (specific amount, measurable)
// - Read 24 books (countable target)
// - Learn Spanish Level B2 (specific milestone)

// ❌ BAD TEMPLATES (belong in Habits):
// - Daily Steps (daily recurring activity)
// - Water Intake (daily recurring activity)
// - Journal Entries (daily recurring activity)
```

---

## 📊 Detail cíle (E15b)

Trasa `goal-stats?goalId=` (`app/goal-stats.tsx`) → `src/components/goals/detail/GoalDetailPage.tsx`;
logika `src/screens/goals/goalDetailLogic.ts` (test `__tests__/goalDetailLogic.test.ts`). Nahradila tři
záložky (Přehled, Trendy, Předpovědi s pěti metodami) – smazány `GoalStatsScreen`, `GoalStatsCard`,
`ProgressTrendAnalysis`, `GoalCompletionPredictions`, `ProgressHistoryList`, `GoalPerformanceDashboard`
a nepoužívaný `GoalCompletionModal` (okno dokončení je od E10 `GoalDoneWindow`).

Jedna stránka, tři otázky: **Kde jsem?** (kruh `Ring`, hodnota, „Cíl: 100 km“, čip tempa + tiché „i“ téma
`pace`) → **Stihnu to?** (fakta tempa z `paceOf`: zbývá dní, potřeba za týden, tvoje tempo za týden,
„V tomhle tempu: 3. 1.“; graf „Ty a plán“ – tvoje čára ve schodech v barvě cíle, čárkovaný plán start →
termín, tečkovaný dojezd v tvém tempu, čára cíle, posun prstem čte bod) → **Co se stalo?** (milníky
25/50/75/100 % s dnem dosažení a odměnou, historie zápisů).

**Tempo až po týdnu (2027-01-01, `PACE_KNOWN_AFTER_DAYS` = 7):** do té doby je `yourPerWeek` i `projected` `null` – žádný řádek
„za týden“, „v tomhle tempu“ ani tečkovaná čára. Jedna kniha první den hlásila „7 books a week, Jan 6“. Kolik je potřeba za týden
a náskok proti plánu se říká hned. **Milníky věcí, které jsou celé** (`comesWhole`: knihy, lekce, recepty…), se píší nahoru na
celé číslo („2 books“, ne „1.5 books“); kdy se milník splní a zaplatí, se nemění.

🚨 **Jedno pravidlo, žádná kopie:**
✅ CORRECT: průběh hodnoty = `goalSeries` – přehrává zápisy jako úložiště (`recalculateGoalValue`):
podle data, v rámci dne podle vzniku; přičíst / odečíst (ne pod 0) / nastavit. Tempo = `paceOf`.
❌ WRONG: vlastní odhad v obrazovce (starý `estimatedCompletionDate` byl průměr na den se zápisem, UTC).
**Proč:** karta a detail by si odporovaly (P37); pořadí zápisů dne mění výsledek („+5, pak =10“ je 10).

- **Zápis, úprava, smazání** používají stejné listy a pravidla jako záložka Cíle: `GoalLogSheet`,
  `GoalComposer` a hook **`useGoalActions`** (fronta zápisů, okno dokončení podle stavu před/po,
  potvrzení se „↺“, uložení, smazání zápisu přes úložiště – přesné vrácení XP). Detail nic nekopíruje.
  Stejný hook má i řádek cíle na Home (`GoalRow.tsx`, pravidla v `technical-guides:Home.md`, „Řádek cíle“).
- **XP u zápisu v historii** = `xpAwarded` (skutečné XP od 2026-11-25); starší zápisy bez údaje číslo
  nemají – nikdy odhad. Odměny milníků = `XP_REWARDS.GOALS`, 100 % = `goalCompletionXP(targetValue)`.
- Den dosažení milníku = první bod průběhu, který ho dosáhl (data výplaty v `goal_milestones` čtecí
  funkci nemají).
- Smazaný cíl (nebo ještě nenačtený) = jen tlačítko zpět.
- **Graf se nenechá natáhnout** (revize E15, 2026-11-29): `chartDomain` sahá k odhadu dojezdu jen do
  +50 % rozpětí za termínem / dneškem (nejméně 14 dní); dál se tečkovaná čára utne na okraji
  (`projectionEnd`). `paceOf` odhad dál než `MAX_PROJECTION_DAYS` (10 let) nevrací – obří cíl s malým
  tempem dřív přetekl na „NaN-NaN-NaN“ a rozbil graf. Data mimo letošní rok nesou rok („27. 2. 2027“).
- **Popisky osy** `axisLabels`: jeden na datum, na svém místě, nikdy přes sebe (přednost má „Dnes“) – nový
  cíl dřív ukázal dvě „Dnes“ a termín po datu seděl na špatném okraji.
- Legenda: čárkovaná a tečkovaná značka jsou z dílků (iOS nekreslí přerušovaný okraj jen na jedné straně).

## Goal Analytics & Statistics

### Goal Completion Rates
```typescript
interface GoalAnalytics {
  totalGoals: number;
  completedGoals: number;
  activeGoals: number;
  completionRate: number;        // Percentage of completed goals
  averageTimeToComplete: number; // Days from creation to completion
  categoryBreakdown: {
    [key in GoalCategory]: {
      total: number;
      completed: number;
      rate: number;
    };
  };
}
```

### 🚨 Tempo cíle – jedno pravidlo (E14, R-17)

`paceOf(goal, today)` v `src/utils/goalCalculations.ts` (test `src/utils/__tests__/goalPace.test.ts`):
**přímka od data začátku (počáteční hodnota) k termínu (cílová hodnota)** proti skutečnému pokroku.
Dny napřed / pozadu = o kolik dní té přímky je pokrok před (za) dnešním bodem na ní. Čte ji karta cíle
(čip a ryska plánu), přehled „v plánu“ a od E15 detail (fakta tempa, graf „Ty a plán“).

| Stav | Kdy | Na kartě |
|---|---|---|
| `done` | `status = COMPLETED` nebo ≥ 100 % | čip „Splněno“ |
| `none` | bez termínu | „Bez termínu“, nic se nepočítá |
| `overdue` | termín uplynul, cíl nesplněný | teplý čip „Termín uplynul“, **nic dál nepočítá** (číslo rostoucí každý den jen kárá); nové datum přes „⋯ → Upravit cíl“ |
| `ahead` / `onPace` / `behind` | ±`PACE_TOLERANCE_DAYS` (3) kolem přímky | „o N dní napřed“ / „v plánu“ / „o N dní pozadu“ (teplá barva, ne červená) |

Čip tempa v detailu má `fit` a „i“ vedle něj zůstává v kartě i na malém telefonu („20 días de adelanto“ ho vytlačilo ven).

✅ CORRECT: kartu, přehled i detail krmí `paceOf` / `fractionOf`.
❌ WRONG: vlastní výpočet tempa v obrazovce, nebo převzetí `getGoalStats().estimatedCompletionDate`
(průměr na **den se zápisem**, datum přes `toISOString` = UTC).
**Proč:** dvě pravidla tempa = karta říká „v plánu“ a detail „pozadu“ (P37).

- Data cíle parsuje `goalDate()` **místně** (i starý tvar `DD.MM.YYYY`), nikdy `new Date('YYYY-MM-DD')`.
- Procento pro oko jen přes `percentOf`: 100 % až po dosažení cíle (199 z 200 = 99 %).
- `fractionOf` umí směr dolů (`startValue` > cíl – připraveno pro druh „Messen“ v E16) a smí přes 100 %.
- První den cíle není „pozadu“ (uplynulé dny se počítají nejméně jako 1).
- Starý `calculateTimelineStatus` (pásma ±1/±30 dní z odhadu) zůstává jen pro `getGoalStats().timelineStatus`
  do E15, kdy zanikají záložky Trendy a Předpovědi.

**Rychlé částky** na kartě: `quickAmounts(targetValue)` (týž soubor a test) – do 30 po jedné, do 200
[1, 5], do 2 000 [10, 50], nad tím [5, 10, 25] × řád (10 000 → 50/100/250, 1 000 000 → 5 000/10 000/25 000).
Počítá se při zobrazení z cílové hodnoty, **v datech se nic neukládá**.

**Ikona a barva cíle** = jeho kategorie: `goalLook(category)` v `src/constants/goalLook.ts` (test
`goalLook.test.ts`), barvy z palety návyků (`c.habit[...]`, kontrast symbolu přes `onHabitColor`). Čte ji karta,
čára termínů a okno „Cíl splněn“.

### Progress Prediction
```typescript
// Estimate completion date based on current progress rate
const estimateCompletion = (goal: Goal): Date | null => {
  if (!goal.targetDate || goal.currentValue >= goal.targetValue) {
    return null;
  }
  
  const progressHistory = getProgressHistory(goal.id, 30); // Last 30 days
  if (progressHistory.length < 2) return null;
  
  const dailyRate = calculateDailyProgressRate(progressHistory);
  const remainingProgress = goal.targetValue - goal.currentValue;
  const estimatedDays = Math.ceil(remainingProgress / dailyRate);
  
  const estimatedDate = new Date();
  estimatedDate.setDate(estimatedDate.getDate() + estimatedDays);
  
  return estimatedDate;
};
```

### Timeline Recommendations
```typescript
// Smart recommendations based on goal analysis
const generateTimelineRecommendations = (goal: Goal): Recommendation[] => {
  const recommendations: Recommendation[] = [];
  
  // Check if goal is behind schedule
  if (goal.targetDate && isGoalBehindSchedule(goal)) {
    recommendations.push({
      type: 'timeline_check',
      priority: 'medium',
      title: 'Timeline Check',
      description: 'Your goal might need a timeline adjustment or increased effort.',
      actionable: true
    });
  }
  
  // Suggest breaking down large goals
  if (goal.targetValue > 100 && goal.currentValue === 0) {
    recommendations.push({
      type: 'break_down',
      priority: 'low',
      title: 'Break It Down',
      description: 'Consider setting smaller milestone targets for better motivation.',
      actionable: false
    });
  }
  
  return recommendations;
};
```

---

## XP Integration

### Goal XP Rewards
```typescript
// XP rewards for goal-related activities
XP_REWARDS = {
  GOAL_PROGRESS: 35,          // Adding progress (max 3x per goal per day)
  GOAL_MILESTONE_25: 50,      // 25% completion milestone
  GOAL_MILESTONE_50: 75,      // 50% completion milestone
  GOAL_MILESTONE_75: 100,     // 75% completion milestone
  GOAL_COMPLETION: 250,       // Goal completion
  GOAL_COMPLETION_BIG: 350,   // Completion of a goal worked on ≥ 30 days with ≥ 10 entries (O-8, E16)
};
```

### 🚨 Bonus za dokončení podle ÚSILÍ, vrácený přesně (O-8, E16 – Petr 2026-11-16 / 2026-11-29)

✅ CORRECT: `goalCompletionXPByEffort(dníOdZačátkuDoDokončení, početZápisů)` v `src/constants/gamification.ts`
(`BIG_GOAL_MIN_DAYS` 30, `BIG_GOAL_MIN_ENTRIES` 10). Úložiště ho vyplatí v **jednom** místě
(`SQLiteGoalStorage.payCompletion` – volá ho zápis, přepočet i úprava cíle) a **skutečně připsanou částku**
(včetně násobiče) uloží do `goals.completion_xp`. Zrušení dokončení (`reverseCompletion`) vrátí přesně
ji (`subtractXP` s `metadata.exactAmount`) a sloupec vynuluje – i jiný den, i když se mezitím změnil
počet zápisů. Okno „Cíl splněn“ ukazuje `goal.completionXp` i s tím, co připsal poslední zápis (`windowXp('goal', xp, goal.id)`:
jen tenhle cíl, dva mohou být dokončené hned po sobě);
detail u 100 % ukazuje vyplacenou odměnu, nebo co by dokončení dnes dalším zápisem vyneslo.
❌ WRONG: odměnu podle velikosti čísla (dřív `target ≥ 10 000` – 10 000 Kč není desetkrát víc práce než
1 000 Kč) nebo vrácení přepočtem (počet zápisů se mezi dokončením a zrušením mění).
**Proč:** jinak by šlo XP vyrábět i ztrácet úpravami a mazáním.

- Cíl dokončený **před E16** má `completion_xp` NULL → vrácení postaru `goalCompletionXP(targetValue)`.
- Úprava cílové hodnoty u dokončeného cíle **nemění** vyplacený bonus (dřív se doplácel rozdíl 350 − 250).
- Statistika „velkých cílů“ = vyplacený velký bonus (staré cíle podle cílové hodnoty).
- Hlídají `sqliteGoalStorage.progressXP.test.ts` („completion bonus by effort“), `…targetEdit.test.ts`,
  `src/constants/__tests__/goalCompletionXP.test.ts`.

### 🚨 Bonus za dokončení: cíl starý týden, nejvýš 3 denně (audit vydání 7.1.0 – Petr 2026-12-18)

Bonus za dokončení je vyjmutý ze všech limitů XP (skutečný cíl trvá týdny). To otevíralo farmu:
založit cíl „1“, jedním ťuknutím splnit (+250 XP), smazat, opakovat. `payCompletion` proto bonus vyplatí,
jen když (`src/services/gamification/goalCompletionGuard.ts`):
1. je cíl v den dokončení **aspoň týden starý** (`created_at`, stejný týden jako u trofejí –
   `isGoalOldEnoughForTrophies`; `start_date` ne, ten si uživatel může posunout), a
2. dnes nebyly vyplaceny už **3** bonusy (`MAX_PAID_GOAL_COMPLETIONS_PER_DAY`; počítá se z
   `xp_transactions` – granty minus vrácení, stejně jako strop zápisů; smazání cíle XP nevrací, takže
   mazáním se místo neuvolní).

Zablokované dokončení cíl **dokončí**, vyplatí 0 a uloží `completion_xp = 0` – zrušení pak nic nebere.
Měsíční výzva „Goal Finisher" ho přesto započítá (pokud je cíl týden starý – limit 3 denně
se týká jen bonusu): `payCompletion` pošle trackeru odložený ping (500 ms – stav cíle se uloží až po
výplatě) a výzva čte dokončené cíle z úložiště (E32, `technical-guides:Monthly-Challenges.md`).
Okno „Cíl splněn“ ukáže XP samotného zápisu a pod ním klidně řekne, proč bonus není (`goals.completion.noBonusYoung` /
`noBonusLimit`); dřív z jeho tlačítka vyletělo XP, o kterém okno nemluvilo;
detail u 100 % ukazuje u mladého cíle „XP od {datum}“ (`goals.detail.bonusFrom`). Nápověda „Mezníky“
pravidlo uvádí.

```typescript
// ✅ CORRECT – každé vyplacení bonusu jde přes payCompletion (stráž uvnitř)
await this.payCompletion(goal, completedOn);
// ❌ WRONG – přímé addXP(GOAL_COMPLETION) mimo payCompletion obejde obě pojistky
await GamificationService.addXP(250, { source: XPSourceType.GOAL_COMPLETION, sourceId: goal.id });
```

Testy: `src/services/gamification/__tests__/goalCompletionGuard.test.ts`,
`src/services/storage/__tests__/sqliteGoalStorage.completionFarm.test.ts` (živé SQLite: farma 5×, 5 týden
starých cílů → 3 vyplacené, zrušení nevyplaceného). Testy výše bonusu zakládají cíl 8 dní starý.

### 🚨 Druh cíle: „Přičítat“ × „Měřit“ (E16)

`Goal.kind`: `count` (přičítá se od 0 – knihy, peníze, hodiny; všechny cíle z doby před E16) nebo
`measure` (zapisuje se **naměřená hodnota** od `startValue` k cíli **v obou směrech** – váha 84,6 → 78 kg,
dluh 1 000 000 → 0). Druh se po vzniku nemění; přičítací cíl má start vždy 0.

✅ CORRECT: pokrok, dosažení a velikost cíle jen přes pravidla v `src/utils/goalCalculations.ts`:
`goalStartValue`, `fractionOf`, `goalReached` (oba směry), `goalSpan` (|cíl − start|), `replayGoalValues`
(přehrání zápisů od startu – úložiště i graf detailu). ❌ WRONG: `currentValue >= targetValue` nebo
`currentValue / targetValue` kdekoli – u měření dolů je to obráceně.

- **Zápis u „Měřit“ = `progressType: 'set'`** (naměřená hodnota, smí být 0).
- **XP za naměřenou hodnotu** (Petr 2026-11-29): hodnota **blíž k cíli** než předchozí (`readingEarnsXp`)
  = 35 XP jako zápis (stejný denní strop 3 transakcí, počítá se do měsíční výzvy); dál od cíle = nic,
  nic se nebere. Uloží se do `xp_awarded`, smazání vrátí přesně.
- **Trofeje za velké cíle** („milion“, největší cíl) a cíl pro výzvy berou `goalSpan` – dluh 1 000 000 → 0
  se počítá.
- Milníky 25/50/75 % platí oběma směry (např. 81,3 kg = 50 % cesty z 84,6 na 78).
- **Hodnota po zápisu = přehrání všech zápisů podle data** (revize E16): i v `addProgress`, nejen při
  přepočtu – zpětná hodnota („včera“) nepřepíše dnešní; „blíž k cíli“ se posuzuje proti hodnotě těsně před
  tímto zápisem. Přehrání dostává zápisy **od nejstaršího** (`oldestFirst`) – dva zápisy ve stejné
  milisekundě si tak drží pořadí vložení.
- Změna **startu** u „Měřit“ hodnotu přepočítá (bez zápisů = nový start) a znovu rozhodne „splněno“.
  V okně úpravy se pole jmenuje „Start“ (ne „Nyní“ – dnešní hodnota je zápis).
- Statistika „velkých cílů“ rozhoduje **podle úsilí** (dny + zápisy), ne podle vyplacené částky – násobič
  ji nafukuje (běžný cíl pod 2× = 500).

**Vzhled „Měřit“ (E16c):**
- **Okno tvorby:** volba druhu (jen u nového cíle – po vzniku pevný), u „Měřit“ pole „Nyní“ (start) + cíl
  (smí být 0); pravidla `goalFormErrors` s `kind` / `startValue` (start povinný a jiný než cíl;
  `goals.form.errors.startRequired` / `targetRequiredMeasure`). Šablona „Zhubnout“ = `kind: 'measure'`
  (start a cíl vyplní uživatel); úvod appky šablony dál převádí na „Přičítat“ (`templateToGoalInput` druh
  nepředává).
- **Karta:** „84,6 kg → 78 kg“, místo rychlých částek jedno široké „Zapsat hodnotu“.
- **Panel zápisu:** bez Přičíst/Odečíst/Nastavit, nadpis „Dnešní hodnota“, předvyplněná poslední hodnota,
  ± krok podle velikosti cíle (`readingStep`: kg po 0,1, hypotéka po 1 000), 0 je platná hodnota
  (`readingError`); ukládá `progressType: 'set'`. Pruh „84,3 kg zapsáno“; „XP zase zítra“ jen když hodnota
  byla blíž k cíli a XP nepřišlo (strop) – u hodnoty dál od cíle nikdy (`logNoteParts` s `xpDue`).
- **Detail:** „84,6 → 78 kg“, „Zapsat hodnotu“, historie = naměřená hodnota + změna od předchozí
  („−0,3 kg“); graf: osa jen kolem hodnot cíle (ne od 0), plán ze startovní hodnoty.

### 🎉 Goal Completion Celebration System

#### Completion Detection & XP Awarding
```typescript
// CRITICAL: Goal completion XP is awarded when goal reaches 100%+ for first time
const justCompleted = isCompleted && !wasCompleted; // First-time completion only

if (justCompleted) {
  await GamificationService.addXP(XP_REWARDS.GOALS.GOAL_COMPLETION, {
    source: XPSourceType.GOAL_COMPLETION,
    description: `🎉 Goal completed: ${goal.title}`,
    sourceId: goal.id
  });
  console.log(`🏆 Goal completed: ${goal.title} (+250 XP)`);
}
```

#### Reversible XP Logic
```typescript
// CRITICAL: When goal drops below 100%, completion XP is subtracted
const shouldBeActive = !isCompleted && goal.status === GoalStatus.COMPLETED;

if (shouldBeActive && wasCompleted) {
  await GamificationService.subtractXP(XP_REWARDS.GOALS.GOAL_COMPLETION, {
    source: XPSourceType.GOAL_COMPLETION,
    description: `📉 Goal dropped below completion: ${goal.title}`,
    sourceId: goal.id
  });
  console.log(`📉 Goal completion reversed: ${goal.title} (-250 XP)`);
}

// Reverze platí v OBOU cestách (sjednoceno 2026-07-19, super audit N-5.2):
//  1. přímé ODEČTENÍ progressu pod target (addProgress + updateGoalValue
//     přepne COMPLETED → ACTIVE, smaže completedDate, odečte 250/350 XP),
//  2. SMAZÁNÍ progress záznamu (recalculateGoalValue — stejné chování).
//  3. ÚPRAVA CÍLOVÉ HODNOTY (goalStorage.update, 2026-11-24) — viz níže.
// Opětovné dokončení pak znovu udělí +250/350 (symetrický cyklus, net 0).
```

#### Změna cílové hodnoty znovu rozhodne „splněno" (2026-11-24)
`SQLiteGoalStorage.update` dřív jen sloučil úpravu: zvýšený target nad progress nechal cíl
COMPLETED i s vyplaceným XP, snížený target pod progress cíl nikdy nedokončil. Teď — **jen když
se mění `targetValue` a úprava nenese vlastní `status`** (vnitřní zapisovače ho posílají samy),
a jen u ACTIVE/COMPLETED:
- target zvýšen nad progress → ACTIVE, `completedDate` smazáno, vrátí se přesně vyplacený bonus,
- target snížen pod progress → COMPLETED, `completedDate` = dnes, vyplatí se bonus podle úsilí;
  `GoalsScreen` pak ukáže okno dokončení (stejný `celebrateCompletion` jako u progressu).
- zůstává COMPLETED → vyplacený bonus se nemění (od E16 je podle úsilí, ne podle cíle).
- u „Měřit“ totéž rozhodne i změna **startovní hodnoty**.
- Jinak se stav nemění → žádné XP. Hlídá `src/services/storage/__tests__/sqliteGoalStorage.targetEdit.test.ts`.

#### Datum dokončení se ukládá jako místní půlnoc (E32, 2026-12-20)
`SQLiteGoalStorage.update` převádí `completedDate` (`YYYY-MM-DD`) na `completed_at` přes
`parseDate` (místní půlnoc) – čte se zpět `formatDateToString` (místně). Dřív
`new Date('YYYY-MM-DD')` = UTC půlnoc: západně od UTC se cíl dokončený dnes četl jako
včerejší a **každá další úprava ho posunula o další den zpět** (měsíční výzva „Dokonči cíle"
ho pak nezapočítala). Staré řádky východně od UTC se čtou správně dál. Hlídá
`monthlyChallenge.e32.test.ts` („a goal finished today stays finished today").

#### Datum zápisu pokroku (2026-11-24)
Pole data v `ProgressEntryForm` je volný text. `progressDateError` (`src/components/goals/progressEntryRules.ts`)
pustí jen skutečné datum `YYYY-MM-DD`, dnes nebo dřív (texty `goals.progress.form.errors.invalidDate` /
`futureDate`). Dřív se uložilo cokoliv – a úložiště zápisy podle data řadí i přehrává. Hlídá
`src/components/goals/__tests__/progressEntryRules.test.ts`.

#### Pořadí záznamů jednoho dne (2026-11-24)
`getProgressByGoalId` řadí `date DESC, created_at DESC, rowid DESC`. Přepočet (`recalculateGoalValue`)
přehrává záznamy od nejstaršího — řazení jen podle data vracelo záznamy jednoho dne v libovolném
pořadí a „+5, pak =10" po smazání jiného záznamu dalo 15. Hlídá
`src/services/storage/__tests__/sqliteGoalStorage.recalcOrder.test.ts`.

#### Goal Deletion & XP (rozhodnutí Petra, 2026-07-19 — paralela N-4.5 u návyků)
```typescript
// Smazání celého CÍLE (goalStorage.delete):
// - hard-delete cíle + všech progress záznamů + goal_milestones,
// - XP se NEVRACÍ — veškeré XP vydělané cílem (progress, milestones,
//   completion) uživateli zůstává.
// ZÁMĚRNÉ chování, ne bug — mazání nesmí vzít poctivě vydělané XP.
```

#### Goal Completion Modal Integration
```typescript
// Goal completion is enqueued via centralized ModalQueueContext
// GoalsScreen.tsx detects completion and enqueues:
enqueueModal({
  type: 'goal_completion',
  priority: ModalPriority.GOAL_COMPLETION,  // Priority 2
  props: { goal: freshGoal },
});

// GoalCompletionModal rendered by ModalRenderer in ModalQueueContext
// No notify functions needed - queue handles priority ordering
// onClose calls closeCurrentModal() → next modal in queue shows
```

#### User Experience Flow
```typescript
// COMPLETE GOAL COMPLETION FLOW:
1. User adds progress that reaches/exceeds 100% → goalStorage.addProgress()
2. Storage detects completion → Awards +250 XP via GamificationService
3. XP popup animation appears immediately (via XpAnimationContext)
4. Goal status updates to COMPLETED → GoalsScreen detects change
5. PRIMARY goal completion modal shows with "+250 XP" display
6. User closes modal → Modal coordination releases to show any level-up modal
7. If progress later reduces below 100% → Subtracts -250 XP automatically
```

### XP Transaction Limits
```typescript
// Daily limits to prevent XP exploitation
MAX_GOAL_TRANSACTIONS_PER_DAY = 3;

// Progress XP is only awarded 3 times per goal per day
const canAwardProgressXP = async (goalId: string): Promise<boolean> => {
  const todayTransactions = await getXPTransactionCount(goalId, 'today');
  return todayTransactions < MAX_GOAL_TRANSACTIONS_PER_DAY;
};
```

### Milestone Detection
```typescript
// SKUTEČNÁ IMPLEMENTACE (od 2026-07-19, super audit N-5.1 — milestone XP se
// při přepisu na SQLite ztratilo, obnoveno v SQLiteGoalStorage.addProgress):
//
// - Prahy 25/50/75 % → 50/75/100 XP (XPSourceType.GOAL_MILESTONE)
// - Vyhodnocuje se jen KLADNÝ směr (progressType !== 'subtract' a nové % > staré %)
// - Jeden zápis může překročit víc prahů najednou → udělí se všechny
// - ANTI-RE-EARN: "už uděleno" se persistuje v SQLite tabulce goal_milestones
//   (id = `${goalId}_xp_${threshold}`) — kolísání kolem hranice (odečti pod
//   25 %, přidej zpět) milestone NIKDY neudělí podruhé; smazání progress
//   záznamů udělené milestones neresetuje (záměr)
// - Milestone XP podléhá dennímu limitu 3 kladných transakcí/cíl/den
//   (sdílený s GOAL_PROGRESS, centrálně v xpLimits.validateXPAddition)
//
// Kryto testy: sqliteGoalStorage.progressXP.test.ts
```

---

## Data Storage & Validation

### Goal Storage Schema
```typescript
interface Goal {
  id: string;                // Unique identifier
  title: string;             // Goal title
  description?: string;      // Optional description
  category: GoalCategory;    // Goal category
  targetValue: number;       // Target amount
  currentValue: number;      // Current progress
  unit: string;             // Unit of measurement
  targetDate?: Date;        // Optional deadline
  status: GoalStatus;       // Current status
  createdAt: Date;          // Creation timestamp
  updatedAt: Date;          // Last update timestamp
  completedAt?: Date;       // Completion timestamp
  tags: string[];           // Organization tags
  color?: string;           // Custom color
  icon?: string;           // Custom icon
}
```

### Progress Entry Schema
```typescript
interface ProgressEntry {
  id: string;               // Unique identifier
  goalId: string;          // Goal reference
  amount: number;          // Progress amount
  note?: string;           // Optional note
  timestamp: Date;         // When recorded
  source: 'manual' | 'auto'; // How it was added
}
```

### Validation Services
```typescript
// ŽÁDNÁ centrální GoalValidationService třída NEEXISTUJE (super audit N-5.6).
// Validace žije v čistých pravidlech, která čtou listy (E14/E15):
//   - goalFormRules.goalFormErrors()      → název / jednotka / cílová hodnota / popis
//   - goalsPageLogic.logAmountError()     → částka zápisu; progressEntryRules → datum zápisu
//   - kalendář termínu v GoalComposer     → minulé dny nejdou vybrat
// Storage vrstva nevaliduje — listy jsou jediná vstupní brána z UI.
// Přesná pravidla: viz "Validation Rules" výše.
```

---

## UI/UX Standards

### Řazení aktivních cílů (reorder mode)
Stejná sdílená komponenta a pravidla jako u návyků — **jediný zdroj pravdy**:
@technical-guides:Habits.md → „Řazení (reorder mode)". Řadí se jen sekce Aktivní cíle;
dokončené a ostatní cíle zůstávají statické. Úchyt v `GoalItem` (`showReorderHandle`)
má dotykovou plochu 44 pt se zápornými okraji, takže výška hlavičky karty se nemění.

### Visual Consistency
```typescript
// Goal card styling
GOAL_CARD_STYLES = {
  borderRadius: 12,
  padding: 16,
  marginVertical: 8,
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.1,
  shadowRadius: 4,
  elevation: 3
};

// Progress bar styling
PROGRESS_BAR_STYLES = {
  height: 8,
  borderRadius: 4,
  backgroundColor: '#E0E0E0',
  overflow: 'hidden'
};
```

### Color Coding
```typescript
// Goal status colors
STATUS_COLORS = {
  [GoalStatus.ACTIVE]: '#4CAF50',      // Green
  [GoalStatus.COMPLETED]: '#2196F3',    // Blue
  [GoalStatus.PAUSED]: '#FF9800',      // Orange
  [GoalStatus.ARCHIVED]: '#9E9E9E'     // Gray
};

// Category colors
CATEGORY_COLORS = {
  [GoalCategory.HEALTH]: '#FF6B6B',     // Red
  [GoalCategory.FINANCIAL]: '#4ECDC4',  // Teal
  [GoalCategory.LEARNING]: '#45B7D1',   // Blue
  [GoalCategory.CAREER]: '#96CEB4',     // Green
  [GoalCategory.PERSONAL]: '#FECA57',   // Yellow
  [GoalCategory.OTHER]: '#A8E6CF'       // Light green
};
```

### Accessibility Standards
```typescript
// Accessibility requirements
ACCESSIBILITY_STANDARDS = {
  // All interactive elements need accessibility labels
  accessibilityLabels: true,
  
  // Support for screen readers
  screenReaderSupport: true,
  
  // Minimum touch target size
  minimumTouchTarget: 44, // 44x44 points
  
  // Color contrast ratios
  minimumContrast: 4.5,   // WCAG AA standard
  
  // Keyboard navigation support
  keyboardNavigation: true
};
```

### Animation Standards
```typescript
// Standard animation durations
ANIMATION_DURATIONS = {
  fast: 150,      // Quick feedback
  normal: 300,    // Standard transitions
  slow: 500       // Complex animations
};

// Easing curves
EASING_CURVES = {
  easeOut: 'cubic-bezier(0, 0, 0.2, 1)',
  easeIn: 'cubic-bezier(0.4, 0, 1, 1)',
  easeInOut: 'cubic-bezier(0.4, 0, 0.2, 1)'
};
```

---

## Error Handling & Edge Cases

### Common Error Scenarios
```typescript
// Error handling patterns
const COMMON_ERRORS = {
  INVALID_DATE: 'Selected date is invalid or in the past',
  VALUE_TOO_LARGE: 'This number is too large', // nad MAX_GOAL_VALUE
  PROGRESS_OVERFLOW: 'Progress update would exceed target value',
  DAILY_LIMIT_REACHED: 'Daily progress update limit reached (3 updates)',
  NETWORK_ERROR: 'Unable to save goal. Please check your connection.',
  VALIDATION_ERROR: 'Please check all required fields are filled correctly'
};

// Graceful error recovery
const handleGoalError = (error: Error, operation: string) => {
  console.error(`Goal operation '${operation}' failed:`, error);
  
  // Show user-friendly error message
  showErrorMessage(COMMON_ERRORS[error.type] || 'Something went wrong. Please try again.');
  
  // Log for debugging but don't crash app
  // Continue with app functionality
};
```

### Data Recovery & Migration
```typescript
// Goal data migration for app updates
const migrateGoalData = async (version: number) => {
  switch (version) {
    case 1:
      // Add new fields with default values
      // Ensure backward compatibility
      break;
    case 2:
      // Update data structures
      // Preserve user data integrity
      break;
  }
};
```

---

**GOLDEN RULE**: *"Goals are specific, measurable targets with completion points - not daily recurring activities. One sheet creates and edits a goal; its pace is one rule (paceOf) that the card, the overview and the detail all read."*

---

*This technical guide serves as the authoritative reference for all Goals system mechanics in SelfRise V2. All development work on Goals features must strictly follow these specifications.*