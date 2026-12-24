# 🎓 SelfRise V2 — Onboarding Technical Guide

**🏃 CO TOHLE OBSAHUJE:**
- **6 kritických pravidel** — bez nich zamrzá iOS, mizí trofeje, úvod zakryje sám sebe nebo uživatel skončí v prázdné aplikaci
- **Průběh úvodu (E21)** — uvítání → návyk → cíl → vděčnost → odškrtnutí → závěr → připomínky
- **Stav a úložiště** — klíče AsyncStorage a jejich sémantika, na které visí půlka aplikace
- **Trofeje úvodu** — čekají na závěr; nabít → vytvořit → zapamatovat
- **Kroky 1–4 a závěr** — co dělají a proč zrovna takhle
- **Nebe úvodu, lokalizace, zařízení, přístupnost** — závazné vzory
- **Nebezpečné zóny** — přesně ty způsoby, jak si tenhle systém rozbít

**🔧 KDY TOHLE POUŽÍVAT:**
- Saháš na `src/components/onboarding/`, `TutorialContext` nebo `tutorialAchievementGate`
- Přidáváš cokoliv, co se má zobrazit při prvním spuštění
- Měníš `TUTORIAL_STORAGE_KEYS` nebo cokoliv, co je čte
- Řešíš „během úvodu vyskočilo okno / appka zamrzla / úvod naskočil moc brzy / návyk není vidět"
- Přidáváš texty do `onboarding.*` nebo nový jazyk

> Soubor se jmenuje `Tutorial.md`, protože tak se subsystém jmenuje i v kódu:
> `TutorialContext`, `TUTORIAL_STORAGE_KEYS`, `useTutorial()`. Přejmenování
> těch klíčů by bylo **tiché** rozbití — několik souborů čte ty přesné
> řetězce a nespadlo by nic nahlas.

---

## Proč tenhle systém existuje

Uživatel po prvním spuštění nesmí skončit v prázdné aplikaci. Úvod má jediný cíl:
**odejít z něj se svým prvním dnem** — návykem, cílem, pár slovy vděčnosti
a prvním odškrtnutím. Každý krok jde přeskočit; žádný nesmí lhát o tom, co se stalo.

Druhý důvod je obranný. Úvod je jediné místo, kde se potkává nativní okno (ATT,
souhlas s reklamou, povolení oznámení), naše vrstvy a okna trofejí. **Dvě okna
přes sebe zmrazí iOS natvrdo** a okno nad krokem úvodu ho zakryje — proto je
celý systém postavený tak, aby se nikdy nepotkaly.

```
uvítání → 1 návyk → 2 cíl → 3 vděčnost → 4 odškrtnutí → závěr → připomínky
(nebe)    (nebe)    (nebe)   (nebe)       (karta nad     (nebe)   (nebe)
                                           Návyky)
```

Návrh je 1:1 z Design Labu (`OnboardingConcept.tsx`, laboratoř smazaná v E26 – v historii gitu;
rozhodnutí plán R-27, převod E21). Uvítání není číslovaný krok — řada „Tvůj první
den" ukazuje start (už získaný, endowed progress) a čtyři úkoly.

---

## 🚨 6 KRITICKÝCH PRAVIDEL (bez nich systém NEFUNGUJE)

### Pravidlo 1: V úvodu není žádný RN `<Modal>`

```tsx
// ❌ FATAL: krok jako modál
<Modal visible={screen === 1}>
  <HabitStep />
</Modal>
// → potká se se systémovým promptem nebo oknem → ZAMRZNUTÍ iOS

// ✅ CORRECT: plnohodnotné view nad navigátorem (OnboardingFlow.tsx, sky.tsx skyStyles.takeover)
<View style={skyStyles.takeover} accessibilityViewIsModal>
  <Sky stage={1} />
  <HabitStep … />
</View>
```

**Proč**: celá ochrana proti zamrznutí stojí na tom, že se RN modály nikdy
nepotkají. Od E21 nemá úvod **žádnou výjimku** — brána předvoleb
(`OnboardingPreferencesModal`) je smazaná, jazyk a vzhled jsou na uvítání.

**`elevation` není zbytečné.** Na Androidu přebíjí `zIndex` v pořadí kreslení
sourozenců — bez něj se přes nebe prokreslí spodní lišta a přes kartu výzvy karty
seznamu. Vrstva oken (`WINDOW_LAYER_Z`) je vždy výš — hlídá
`windowLayerAboveOnboarding.test.ts`.

### Pravidlo 2: Start až za `awaitStartupComplete()`

```typescript
// ❌ WRONG: úvod hned po namontování
useEffect(() => { autoStart(); }, []);
// → naskočí přes ještě zobrazený ATT / consent prompt → ZAMRZNUTÍ

// ✅ CORRECT (TutorialContext.tsx, efekt s autoStart)
const run = async () => {
  await awaitStartupComplete();   // bariéra Startup Orchestratoru
  if (cancelled) return;
  await autoStart();
};
const timer = setTimeout(run, 300);  // + čas na inicializaci kontextů a navigace
```

**Proč**: `awaitStartupComplete()` doběhne, teprve až fronta startovních oken
dojede. Detaily v @technical-guides:Startup-Orchestrator.md.

### Pravidlo 3: Trofeje úvodu čekají na závěr — nabít PŘED vytvořením

```typescript
// ❌ WRONG: zeptat se úložiště až po vytvoření
await habitActions.createHabit(data);
const note = armOnboardingTrophy('first-habit');
// → odemčení přijde ~100 ms po vytvoření, trofej už vypadá „vlastněná" a v závěru chybí

// ❌ WRONG: okno trofeje uprostřed úvodu
// → zakryje krok (okna jsou nad nebem) a s nativním promptem zamrazí iOS

// ✅ CORRECT (createWithTrophyGate.ts + tutorialAchievementGate.ts)
await createWithTrophyGate({
  arm: () => armOnboardingTrophy('first-habit'),   // 1. NABÍT: vlastní ji už? (dotaz hned)
  create: () => habitActions.createHabit(data),    // 2. VYTVOŘIT
});                                                // 3. ZAPAMATOVAT jako novou (NEW_TROPHIES)
```

**Proč**: během úvodu `routeTrophyBatch` vrátí `null` (žádné okno ani poznámka).
Závěr ukáže trofeje **tohoto běhu** najednou jako vrchol: `settleOnboardingTrophies()`
vrátí zapamatované **a v úložišti opravdu odemčené** (na odemčení, které je ještě
na cestě, krátce počká — max. 1,5 s). Restart ze Settings: trofeje už vlastní →
nic se nezapamatuje → v závěru žádné znovu. Selhané čtení = „vlastní" (radši
trofej vynechat než ukázat dvakrát).

V hlavičce `tutorialAchievementGate.ts` jsou dvě dřívější chyby (odhad z příznaku
restartu, časové zkratky) — přečti si je, než na to sáhneš.

### Pravidlo 4: Sémantika storage flagů se nemění

```typescript
// ✅ Jediná povolená sémantika
dokončení úvodu        → COMPLETED = 'true'  (až po odpovědi na připomínky / „Jak to funguje")
rozdělaný krok         → CURRENT_STEP = '1' | '2' | '3' | '4'
SKIPPED                → už se NEZAPISUJE; stará hodnota 'true' dál znamená „úvod skončil"

// ❌ WRONG: „uklidím to a zavedu jeden čistý příznak"
await AsyncStorage.setItem('onboarding_state', 'done');
// → filtr trofejí i potlačení level-up okna tiše přestanou platit
```

**Proč**: na těch flagech visí věci, které s úvodem na první pohled nesouvisejí:

| Kdo | Co dělá | Čte |
|---|---|---|
| `AchievementContext.tsx` → `routeTrophyBatch` | během úvodu neotevře žádné okno trofeje | `isTutorialActive()` |
| `XpAnimationContext.tsx` | potlačí **okno** level-upu | `COMPLETED` / `SKIPPED` |
| `HabitsContext.tsx`, `GoalsContext.tsx` | při restartu jen jiný log | `isTutorialRestarted()` |
| `AdBanner` | skryje reklamu | React `state.isActive` |

Klíče jsou v `src/constants/tutorialStorageKeys.ts` jako **single source of
truth** — překlep by neodhalil ani `tsc`, ani test.

**`COMPLETED` až po posledním kroku** (`finishOnboarding`): závěr i otázka na
připomínky ještě patří úvodu, takže za nimi nemůže vyskočit žádné okno.

### Pravidlo 5: `CURRENT_STEP` mimo rozsah → začít od 1, nikdy neořezávat

```typescript
// ❌ WRONG: ořezání do rozsahu
const screen = Math.min(Math.max(savedStep, 1), 4);
// → hodnota ze starého 25krokového průvodce (třeba 17) posadí uživatele na odškrtnutí bez návyku

// ✅ CORRECT (TutorialContext.tsx resolveOnboardingStartScreen)
if (step < 1 || step > ONBOARDING_TOTAL_SCREENS) return 1;
```

**Proč**: nesmyslná hodnota znamená „nevíme, kde jsi" — jediná bezpečná odpověď
je začít znovu. Stará „3" (dřív odškrtnutí) dnes znamená vděčnost a pak
odškrtnutí — uživatel jen napíše pár slov navíc.

### Pravidlo 6: Systémová otázka na oznámení jen nad posledním krokem

```typescript
// ❌ WRONG: povolení oznámení na začátku úvodu nebo po COMPLETED
await requestPermissions();   // v uvítání → nativní okno přes naše nebe; po COMPLETED → může
                              //   se potkat s level-up oknem, které už nic nepotlačuje

// ✅ CORRECT (TutorialContext.tsx finishOnboarding)
if (wantsReminders) remindersOn = await enableAllRemindersAfterOptIn(); // nad krokem připomínek
…
await completeTutorial();   // COMPLETED až potom
```

**Proč**: okna (vrstva 4) jsou nad nebem úvodu — kdyby se během kroku cokoliv
otevřelo, krok zmizí pod ním. Nativní prompt proto smí přijít jen nad krokem
připomínek, kdy úvod ještě běží (nic jiného se neotevře), a úvod skončí,
ať systém odpoví jakkoliv — nikdy nenechat uživatele viset na otázce.

---

## Kde se úvod spouští

`TutorialContext.tsx`, efekt `autoStart`, v tomto pořadí:

1. `awaitStartupComplete()` (pravidlo 2) + 300 ms
2. `shouldShowOnboarding()` — nic, když je `COMPLETED` nebo `SKIPPED`
3. `router.push('/(tabs)')` + 300 ms — ať se to zjeví nad domovskou obrazovkou
4. rozhodnutí:

| Podmínka | Co se stane |
|---|---|
| `CURRENT_STEP > 1` | pokračuje se na rozdělaném kroku, **uvítání se přeskočí** |
| `PREFS_COMPLETED ≠ 'true'` | **první spuštění**: `onb_start`, `isFirstLaunch`, uvítání |
| jinak (restart ze Settings) | uvítání |

`completeOnboardingWelcome(choice)` zapíše `PREFS_COMPLETED`, pošle analytiku
jazyka a vzhledu a spustí krok 1.

Namontováno je to na **jediném místě**: `app/_layout.tsx` (`<OnboardingFlow />`),
jako sourozenec navigátoru — **mimo obrazovku navigace**. Proto v úvodu nejde
použít nic, co volá `useIsFocused` (např. `StreakFlame`; závěr má vlastní `Flame`).

---

## Stav

### ⚠️ Dvě různé pravdy o tom, „jestli úvod běží"

```typescript
// A) React stav — platí, JEN když je úvod právě vidět
const { state } = useTutorial();
state.isActive          // AdBanner
state.onboardingScreen  // 1 | 2 | 3 | 4 | null  (4 = odškrtnutí, závěr i připomínky)

// B) Storage flagy — async, čte se i zvenčí React stromu
await isTutorialActive()
// true, kdykoliv NENÍ ani COMPLETED ani SKIPPED → I PŘEDTÍM, NEŽ ÚVOD ZAČNE
```

**Ticho trofejí (`AchievementContext`) stojí na B, ne na A.** Kdo změní zápis
flagů, rozbije ho, aniž by se ho dotkl. To je důvod pravidla 4.

Další stav v `useTutorial()`:

| Pole | Význam |
|---|---|
| `showOnboardingWelcome`, `isFirstLaunch` | uvítání je vidět; jde o úplně první spuštění |
| `onboardingHabitId` | návyk z kroku 1 **tohoto běhu** (po zabití appky se načte z `HABIT_ID`) |
| `onboardingHabitResolved` | už víme, jestli návyk je — bez toho by krok 4 po zabití appky rozhodl „žádný návyk" dřív, než se id načte |

### Klíče (`tutorialStorageKeys.ts`)

| Klíč | Význam |
|---|---|
| `COMPLETED` | úvod doběhl (píše jen `finishOnboarding` → `completeTutorial`) |
| `SKIPPED` | **starý** „úvod opuštěn" — už se nepíše, čte se dál |
| `CURRENT_STEP` | rozdělaný krok 1–4 |
| `PREFS_COMPLETED` | uvítání s volbou jazyka a vzhledu proběhlo (= nejde o první spuštění) |
| `RESTARTED` | běží znovu ze Settings |
| `HABIT_ID` | id návyku z kroku 1 tohoto běhu; maže dokončení i restart |
| `NEW_TROPHIES` | trofeje, které tento běh získal poprvé (pravidlo 3); maže dokončení i restart |
| `SESSION`, `SESSION_TIMESTAMP`, `CRASH_LOG`, `ERROR_COUNT`, `RECOVERY_STATE` | **nikdy se nezapisují**, jen maže `clearCrashData()` |

---

## Průběh a kroky

| Krok | Soubor | Obsah |
|---|---|---|
| Uvítání | `WelcomeStep.tsx` | logo, slogan, slib prvního dne, „Let's go". Jazyk (z telefonu, `resolveDeviceLanguage`) a vzhled (při první instalaci bez uložené volby **Automaticky**) jsou **předvybrané** a pod tlačítkem jako dva tiché štítky — nikdo nemusí odpovídat na otázku, změna platí hned. |
| 1 návyk | `HabitStep.tsx` | 6 předvoleb + „Něco jiného"; jedno ťuknutí vyplní název, ikonu, barvu a slunce se pohne. Název editovatelný v náhledu, „Přizpůsobit" otevře barvy (`Swatch`), ikony a dny (`DayToggle`) z formuláře návyku. Validace `habitFormErrors` (stejná pravidla jako formulář, min. 2 znaky). |
| 2 cíl | `GoalStep.tsx` | šablony cílů jako dlaždice (`useGoalTemplates`), číslo a jednotka hned vedle; vždy počet, **bez data**. Validace `goalDraft.ts` = pravidla formuláře cíle. |
| 3 vděčnost | `GratitudeStep.tsx` | skutečné výzvy deníku a skutečné `createGratitude` (první zápis s XP a trofejí). Brána dluhu deníku (`blockingDebtDays`) platí i tady: při dluhu se krok **tiše přeskočí**. |
| 4 odškrtnutí | `OnboardingAsk.tsx` | karta nad skutečnou záložkou Návyky (viz níže) |
| Závěr | `OnboardingEnding.tsx` | vrchol + otázka na připomínky (viz níže) |

Každý krok 1–3 má nahoře „Přeskočit" (`skipOnboardingStep` — opustí **jen krok**,
`onb_step_skip`) a řadu „Tvůj první den" (`DaySlots`), která se plní uživatelovými
vlastními věcmi (ikona a barva jeho návyku a cíle, srdce vděčnosti, fajfka).

### Krok 4: výzva nepřekrývá aplikaci

```tsx
// ❌ WRONG: karta uvnitř celoobrazovkového překryvu
<View style={skyStyles.takeover}><OnboardingAsk /></View>
// → zablokuje přesně to ťuknutí, o které si říká

// ✅ CORRECT (OnboardingAsk.tsx): karta nad lištou, zbytek appky klikatelný
<View style={styles.root} pointerEvents="box-none">
```

- Karta jmenuje **návyk z kroku 1** (`askTitleNamed`, název zkrácený na 40 znaků
  `quotedHabitName` — němčina má sloveso až za názvem). Pulzuje **jen jeho**
  zaškrtávátko (`HabitsListView` → `HabitCard highlight`).
- **Návyk musí být nad kartou** (`askArea.ts`): karta ohlásí svůj horní okraj,
  `HabitsListView` jednou posune ten návyk do volného místa (`askRevealScroll`)
  a seznam dostane dole místo navíc. Bez toho při restartu (nový návyk je až za
  starými) nebo na malém telefonu ležel návyk pod kartou a ťuknutí trefilo jiný
  (nalezeno na simulátoru, E21c).
- **Karta je jen nad samotným seznamem**: schová se, když je otevřený panel
  (`useOverlayCovered` — „⋯" návyku, potvrzení smazání, složení návyku, detail)
  nebo když uživatel odejde ze záložky Návyky (`usePathname() !== '/habits'`).
  Kreslí se nad vším (zIndex 9999), takže by jinak zakryla tlačítka panelu —
  i „Smazat" (revize E21c). Schovaná karta dál hlídá odškrtnutí.
- Odškrtnutí se pozná na **tom návyku** (`isHabitCheckedOn`) — bez základní
  hodnoty; večerní restart s jinými odškrtnutými návyky nic nespustí.
- **Pauza 1,2 s** (`ENDING_AFTER_CHECK_MS`) před závěrem: odškrtnutí a XP se stihnou
  ukázat. Odškrtnutí zpět během pauzy závěr zruší; „Mache ich später / I'll do it
  later" během pauzy (už odškrtnuto) vede na závěr „done".
- **Bez návyku** (přeskočen, nebo mezitím smazán) se nic neodškrtává → rovnou závěr
  (`onb_complete` s `no_habit`). Rozhoduje se až po `onboardingHabitResolved`
  a načtení návyků — nikdy ne závodem.

### Závěr: slunce vyšlo

Dvě fáze na nebi, jeden překryv (`OnboardingEnding.tsx`):

1. **Vrchol** — co uživatel **sám** vytvořil (jeho návyk, cíl a jeho slova
   v uvozovkách), **všechny trofeje tohoto běhu najednou**, skutečné XP dnes
   (`getTodayXP`) a úroveň, po odškrtnutí plamen a série 1 den. Tělo se ukáže až
   po načtení faktů (žádné probliknutí „0 XP", žádná trofej naskočená pozdě; čtení,
   které visí, závěr nedrží déle než 4 s — pak se ukáže, co je známo);
   pak `feel('trophyWindow')` (s trofejemi) nebo `feel('dayDone')` a ohlášení
   pro čtečku obrazovky.
2. **Připomínky** — zvonek, `notifications.priming.*`; „Yes, remind me" →
   `finishOnboarding(true)` (systémový prompt, pravidlo 6), „Not now" →
   `finishOnboarding(false)`. **Kdo má připomínky už zapnuté** (restart), toho se
   úvod neptá znovu → `finishOnboarding(null)`.

Každá věta závěru jde přes `onboardingEndingCopy(facts)` (`firstCheckCopy.ts`):

```typescript
// ❌ WRONG: „Day 1 done" bez odškrtnutí, nebo „tick off …" bez návyku
// → oslava za nic; věta o kroku, který uživatel přeskočil

// ✅ CORRECT: texty jen z faktů tohoto běhu
onboardingEndingCopy({ ending, habitName, remindersOn, xpToday, level, trophies })
// done jen s návykem; bez návyku noHabitBody; XP/úroveň jen > 0; série jen po odškrtnutí;
// připomínku slíbí jen tomu, kdo ji opravdu dostane
```

„How it all works →" (tichý odkaz) úvod **nejdřív ukončí** (`finishOnboarding(null)`,
otázka na připomínky se nepoloží) a pak otevře `/how-it-works` — jinak by závěr
visel za čtenářem. **Odpověď na „chtěl bych delší tutoriál" je tahle stránka,
ne delší úvod** (@technical-guides:Help-Tooltips.md).

Cíl a slova vděčnosti žijí jen v paměti běhu (`OnboardingFlow`): po zabití appky
závěr ukáže návyk (uložený) a trofeje (zapamatované), cíl a citát ne. Přijatelné —
data samotná jsou uložená normálně.

XP úvodu: odznak úrovně je během úvodu schovaný, jeho jiskry počkají a rozletí se
po zavření úvodu (`LevelBadgeLayer`, E7); okno level-upu je potlačené (pravidlo 4).

---

## Nebe úvodu (vzhled)

Nebe je **vlastní svět v obou vzhledech** (`sky.tsx`): barvy pevné, bílý text
ověřený na každé fázi (nejhůř 5,2 : 1), slunce nikdy za textem — tělo končí nad
patičkou, slunce vychází jen v pásu patičky za bílým tlačítkem, tiché odkazy stojí
na tmavém kopci. Fáze `SkyStage`: 0 noc (uvítání) → 1–3 kroky → 3 závěr „later" /
bez návyku → 4 den (závěr „done", připomínky). Ťuknutí na dlaždici slunce
povytáhne (`nudged`).

- **Stavový řádek je na nebi světlý** (`<StatusBar style="light" />` v každém
  překryvu nebe; po odmontování se vrátí ten kořenový podle vzhledu). Bez toho
  byly hodiny černé na tmavém nebi (nalezeno na simulátoru, E21c).
- Karta výzvy (krok 4) **není nebe** — je to `Surface` aplikace ve světlém/tmavém vzhledu.
- Pohyb na native driveru; reduce-motion postaví slunce rovnou na místo, plamen
  závěru ukáže statický snímek.
- **Klávesnice**: `TaskFrame` drží tlačítko nad klávesnicí (`useKeyboardLift`,
  `LiftedFooter`) a pole, do kterého se píše, odroluje nad něj (`SkyInput`). Bez
  toho na malém displeji CTA zmizí a krok je slepá ulička.
- **Tablety**: obsah ve sloupci `ONB_MAX_CONTENT_WIDTH = 560`.

---

## Analytika úvodu (trychtýř prvního dne)

Pravidla, seznam událostí a místa volání: @technical-guides:Analytics.md

```typescript
// ✅ CORRECT: vypálit a zapomenout, posílat id dlaždice / šablony
void FirstDayAnalytics.habitCreated(selected);

// ❌ WRONG: čekat na analytiku nebo posílat text od uživatele
await FirstDayAnalytics.habitCreated(name);
```

- **Nikdy `await`** — přechody úvodu nesmí na analytice čekat.
- **Do trychtýře vstupuje jen první spuštění** (`onb_start` v `autoStart`). Restart
  ze Settings ani obnovení po zabití appky nový průchod nezakládají.
- `onb_complete` jednou za běh (`check` | `later` | `no_habit`); `onb_notifications`
  až po něm (krok připomínek je za závěrem); `onb_step_skip {step}` jednou za krok;
  `onb_skip` je vyřazená (její starý příznak dál ukončí trychtýř).
- **Nový krok úvodu** = nová událost ve whitelistu `firstDayEvents.ts`.
  **Nová předvolba / šablona** = id do `HABIT_PRESET_IDS` / `GOAL_TEMPLATE_IDS`.

---

## Restart ze Settings

`SettingsPage.tsx` (`restart`, po potvrzení v `ConfirmSheet`) → `restartTutorial()` +
`clearCrashData()`. Selhání = `ProblemNote` `settings.tutorialResetFailed` + Zkusit znovu.

**Žádná hláška „úspěšně restartováno".** Potvrzením je samotný úvod.

**Potvrzení je klidné** (`tone="primary"`) a říká, že se nic nemaže – restart maže jen vlastní klíče úvodu,
nikdy návyky, zápisy, cíle ani trofeje. ❌ WRONG: červené tlačítko a „nelze vrátit zpět“.

`restartTutorial()` smaže `COMPLETED`, `CURRENT_STEP`, `SKIPPED`, `HABIT_ID`,
`NEW_TROPHIES` → `RESTARTED='true'` → taby → **uvítání** (restart má působit jako
to pravé). Trofeje, které uživatel vlastní, se v závěru neukážou znovu (pravidlo 3);
připomínky, které má zapnuté, se znovu nenabízejí.

---

## Lokalizace

**EN, DE, ES.** Texty úvodu pod `onboarding.*` (krok připomínek `notifications.priming.*`).
Němčina říká návyku **Routine**.

**Jazyk při prvním spuštění**: první z jazyků telefonu, který appka umí, jinak
angličtina — `resolveDeviceLanguage()` (`src/config/deviceLanguage.ts`).

**Podtitul uvítání = slogan značky** („Build a better life, one small step a day.")
— stejná věta jako ve videích. Při změně sloganu změň `onboarding.welcome.tagline`
ve všech 3 jazycích.

Návyk a cíl se uloží v jazyce, který byl zvolený při vytvoření; pozdější změna
jazyka už data nepřepisuje. Měna `goals.units.currency`: EN `$`, DE/ES `€`.

| Test | Co ohlídá |
|---|---|
| `localeParity.test.ts` | DE a ES mají **přesně** klíče co EN |
| `onboardingCopy.test.ts` | délku textů — **když limit padne, zkrať text, nezvyšuj číslo** |
| `onboardingEnding.test.ts` | každou kombinaci závěru v EN/DE/ES (žádná věta o přeskočeném kroku) |

---

## Přístupnost

- Překryv nebe má `accessibilityViewIsModal`; nadpis kroku `accessibilityRole="header"`.
- Dlaždice: viditelný popisek = přístupnostní, výběr hlásí `accessibilityState`.
- Řada „Tvůj první den": `progressbar` + `onboarding.progressA11y`.
- **Pole a tlačítko nesmí mít stejný název** — pole vděčnosti se jmenuje otázkou
  kroku, ne „Add gratitude" (čtečka i Maestro jinak trefí pole místo tlačítka).
- Karta výzvy i závěr se při objevení ohlásí (`announceForAccessibility`); medaile trofejí mají název.
- Dotykové cíle min. 44 pt; tiché odkazy `minHeight: 44`.

---

## ⚠️ NEBEZPEČNÉ ZÓNY (nejčastější způsoby, jak to rozbít)

1. **⛔ Krok úvodu jako `<Modal>`** — pravidlo 1. Vypadá to přirozeně, a je to
   přesně ta příčina zamrzání iOS.
2. **⛔ Přejmenování / „úklid" storage klíčů** — pravidlo 4. Tiše vypne ticho
   trofejí i potlačení level-up okna.
3. **⛔ Nabití trofeje až po vytvoření** — pravidlo 3. Trofej v závěru chybí.
4. **⛔ Otevřít během úvodu jakékoliv okno** (trofej, level, systémový prompt mimo
   krok připomínek) — okna jsou nad nebem a krok zmizí pod nimi (pravidlo 6).
5. **⛔ Zapsat `COMPLETED` dřív než po kroku připomínek** — za závěrem by se
   otevřela okna a prompt by se potkal s level-up oknem.
6. **Zabalit krok 4 do překryvu** — zablokuje ťuknutí, o které si říká.
7. **Vyhodit `askArea`** — návyk se na malém telefonu / při restartu schová pod kartu.
8. **Rozhodnout „bez návyku" bez `onboardingHabitResolved`** — po zabití appky by
   úvod přeskočil odškrtnutí, které uživatel ještě má udělat.
9. **`StreakFlame` (nebo cokoliv s `useIsFocused`) v úvodu** — úvod stojí mimo
   obrazovku navigace, `useIsFocused` tam spadne.
10. **Věta závěru mimo `onboardingEndingCopy`** — dřív nebo později bude tvrdit
    něco, co se nestalo („Day 1 done" bez odškrtnutí).
11. **Odebrat „I'll do it later" nebo „Přeskočit"** — bez únikové cesty je
    uživatel rukojmím a kdo návyk ještě nesplnil, odškrtne naprázdno.
12. **Nová startovní obrazovka mimo `OnboardingFlow`** — dvě místa, která
    rozhodují, co se zobrazí, se dřív nebo později neshodnou.
13. **`await` analytiky v toku úvodu** — viz Analytika.
14. **Karta výzvy viditelná pod panelem nebo na jiné stránce** — je nad vším,
    zakryje tlačítka panelu (i smazání). Drží ji `useOverlayCovered` + `usePathname`.

---

## Testování

```typescript
// src/contexts/__tests__/
✅ onboardingFlow.test.ts            — reducer, rozsah 1–4, stará „3", další krok / přeskočení (pravidlo 5)
✅ windowLayerAboveOnboarding.test.ts — vrstva oken nad každým zIndex/elevation úvodu

// src/utils/__tests__/
✅ tutorialAchievementGate.test.ts — první běh / restart / selhané čtení / krátké čekání na odemčení

// src/services/moments/__tests__/trophyBatch.test.ts — během úvodu žádné okno

// src/components/onboarding/__tests__/
✅ firstHabit.test.ts, firstGoal.test.ts — předvolby, goalDraft
✅ firstCheck.test.ts       — isHabitCheckedOn (včetně večerního restartu) + texty výzvy
✅ onboardingEnding.test.ts — všechny varianty závěru v EN/DE/ES
✅ askArea.test.ts          — posun návyku nad kartu výzvy
✅ onboardingKit.test.ts    — data šablon cílů

// src/services/analytics/__tests__/firstDayEvents + firstDayAnalytics — trychtýř prvního dne
// src/locales/__tests__/ — localeParity, onboardingCopy
```

`goalDraft.ts`, `checkDetection.ts`, `firstCheckCopy.ts` a výpočet v `askArea.ts`
jsou **záměrně bez importů aplikace** — testují se bez montování providerů.

**Spuštění vyžaduje Node ≥ 22.5:**

```bash
PATH="$HOME/.nvm/versions/node/v24.18.0/bin:$PATH" npm test
```

---

## Co se NESMÍ rozbít

- Úvod vždy skončí — každý krok jde přeskočit, odškrtnutí odložit, připomínky odmítnout
- Nikdy dvě okna přes sebe a nikdy okno přes krok úvodu
- Závěr neříká nic, co se nestalo; trofeje jen opravdu odemčené a jen poprvé
- Potlačení level-up **okna** během úvodu; skrytí reklam
- Obnovení po zabití aplikace — pokračuje na rozdělaném kroku (krok 4: výzva,
  a je-li návyk odškrtnutý, rovnou závěr)
- Návyk k odškrtnutí je vždy vidět nad kartou výzvy
- Všechno vytvořené jde okamžitě upravit

---

## Device scénáře (po každé změně úvodu)

1. **Čistá instalace** → ATT → souhlas → uvítání (jazyk z telefonu, vzhled
   Automaticky) → návyk → cíl → vděčnost → odškrtnutí → závěr se třemi trofejemi,
   XP, úrovní a plamenem → připomínky. **Nikdy okno přes krok.** Stavový řádek bílý.
2. **Zabití aplikace na kroku 2 / na kroku 4** → další start pokračuje tam, bez
   uvítání; na kroku 4 výzva (a po odškrtnutí rovnou závěr).
3. **Restart ze Settings**, když už je dnes něco odškrtnuté a je víc návyků →
   výzva jmenuje **nový** návyk, seznam ho posune nad kartu, pulzuje jen on;
   závěr bez trofejí (už vlastní); s připomínkami zapnutými se na ně neptá.
4. **Přeskočit návyk** (i cíl) → po vděčnosti rovnou závěr „Your journey starts
   today 🌱" s textem bez návyku, bez plamene a série.
5. **„I'll do it later"** → závěr „later" s úkolem; **„How it all works →"** →
   úvod skončí a otevře se stránka.
6. **Světlý i tmavý vzhled × EN/DE/ES** — změna jazyka i vzhledu na uvítání platí
   hned; karta výzvy ve vzhledu aplikace, nebe stejné.
7. **Malý displej (iPhone SE)** — tlačítko nad klávesnicí, návyk nad kartou výzvy.
8. **Tablet** — sloupec 560, dlaždice se neroztáhnou.
9. **Android** — karta výzvy nad kartami seznamu (elevation), nebe přes lištu.

Ověřeno 2026-12-07 na iPhone 17 Pro Max (simulátor): scénáře 1, 2 (krok 4), 3, 4,
5, 6 (EN světlý, DE tmavý). Android, iPhone SE a tablet zatím ne.

---

**GOLDEN RULE**: *„Žádný modál, žádné okno přes krok. Start až za bariérou.
Nabít → vytvořit → zapamatovat, trofeje až v závěru. Flagy se nepřejmenovávají.
Závěr říká jen to, co se stalo."*

---

*Tento průvodce je závazná reference pro veškerou práci na úvodu.
Popisuje stav kódu — když se kód změní, změň i tenhle soubor.*
