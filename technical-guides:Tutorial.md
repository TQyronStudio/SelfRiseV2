# 🎓 SelfRise V2 — Onboarding Technical Guide

**🏃 CO TOHLE OBSAHUJE:**
- **6 kritických pravidel** — bez nich zamrzá iOS, mizí trofeje, úvod zakryje sám sebe nebo uživatel skončí v prázdné aplikaci
- **Průběh úvodu (E21)** — uvítání → návyk → cíl → vděčnost → odškrtnutí → závěr → připomínky → přelet na Home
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
dojede. **Na prvním spuštění** se otevře hned (po oponě a app-ready) a okna o datech přijdou až po úvodu, v klidné
chvíli na Home. Detaily v @technical-guides:Startup-Orchestrator.md („První spuštění“).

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
použít nic, co volá `useIsFocused` (např. `StreakFlame`; krystal závěru o navigaci nic neví).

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
| Uvítání | `WelcomeStep.tsx` | logo, slogan, slib prvního dne, „Let’s go“. Jazyk (z telefonu, `resolveDeviceLanguage`) a vzhled (při první instalaci bez uložené volby **Automaticky**) jsou **předvybrané** a pod tlačítkem jako dva tiché štítky — nikdo nemusí odpovídat na otázku, změna platí hned. |
| 1 návyk | `HabitStep.tsx` | 6 předvoleb + „Něco jiného"; jedno ťuknutí vyplní název, ikonu, barvu a slunce se pohne. Název editovatelný v náhledu, „Přizpůsobit" otevře barvy (`Swatch`), ikony a dny (`DayToggle`) z formuláře návyku. Validace `habitFormErrors` (stejná pravidla jako formulář, min. 2 znaky). |
| 2 cíl | `GoalStep.tsx` | **šest** šablon cílů (`IDEAS`) + „Něco jiného“; na každé dlaždici její číslo („12 knih“). Víc šablon čeká v Cílech: první volba se dělá na první pohled a karta vybraného se vejde na tutéž stránku. Číslo a jednotka hned vedle; vždy počet, **bez data**. Číslo se píše s oddělovači jazyka (`groupTyped`). Validace `goalDraft.ts` = pravidla formuláře cíle. |
| 3 vděčnost | `GratitudeStep.tsx` | skutečné výzvy deníku a skutečné `createGratitude` (první zápis s XP a trofejí). „Jiná otázka“ stojí vpravo pod otázkou (`aside` v `TaskFrame`), pole začíná na 96 bodech (na displeji pod 830 bodů na dvou řádcích, 64) a roste s textem. Brána dluhu deníku (`blockingDebtDays`) platí i tady: při dluhu se krok **tiše přeskočí**. Pod polem stojí tichý zámek „Your words stay on your phone.“ (`onboarding.gratitude.private`) — **smí tam být jen, dokud zápisy opravdu nikam neodcházejí**; s případnou zálohou do cloudu se musí změnit. |
| 4 odškrtnutí | `OnboardingAsk.tsx` | karta nad skutečnou záložkou Návyky (viz níže) |
| Závěr | `OnboardingEnding.tsx`, `EndingCrystal.tsx`, `endingRoom.ts`, `useFarewell.ts`, `src/components/crystal/useBirth.ts` | zrození krystalu, otázka na připomínky, přelet na Home (viz níže) |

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
- **Návyk musí být nad kartou** (`askArea.ts`, `useAskReveal.ts`): karta ohlásí svůj horní okraj,
  `HabitsListView` jednou posune ten návyk do volného místa (`askRevealScroll`)
  a seznam dostane dole místo navíc. Bez toho při restartu (nový návyk je až za
  starými) nebo na malém telefonu ležel návyk pod kartou a ťuknutí trefilo jiný
  (nalezeno na simulátoru, E21c). Zmizí-li karta a vrátí se (návyky se načetly znovu), posun
  se zopakuje: s kartou zmizelo i místo na konci a seznam sjel zpátky.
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

### Závěr: krystal se zrodí

Dvě stránky na nebi, jeden překryv (`OnboardingEnding.tsx`), pak přelet na Home.

**1. Vrchol** je malé představení s pořadím, ne stránka dvaceti textů (`EndingCrystal.tsx`; hodiny zrození
`src/components/crystal/useBirth.ts` má společné s oknem splněné měsíční výzvy, tempo si dává každý své – změnu zkus na obou):

| Kdy | Co přijde |
|---|---|
| 0 | z noci vyroste krystal, sám |
| 0,7 s | nadpis a věta o krystalu |
| 1,0 s | karta s tím, co uživatel **sám** vytvořil: návyk, cíl a jeho slova v uvozovkách jeho jazyka (`Quote.tsx`, `common.quoted`, nejvýš 2 řádky) |
| 1,4 s, pak po 0,43 s | světlo z cíle, ze slov a **jako poslední z odškrtnutého návyku** |
| 0,42 s po posledním | krystal se rozžhaví a za 0,46 s blýskne (`born`) |
| se zábleskem | trofeje tohoto běhu, poslední věta, slunce a bílé tlačítko; zvuk začne dřív, aby záblesk potkal jeho poslední tón (`lastNote`) |

- **Učí pravidlo Home**: krystal rozsvítí odškrtnutý návyk. Bez odškrtnutí zůstane na půl (`ticked`).
- **Nic neposkočí**: místo pro všechno je tam od začátku (`StepIn when`).
- **XP, úroveň ani série tu nejsou.** Tři čísla navíc by krystal přebila a uživatel je za chvíli uvidí na Home.
- **Nikdo nečeká**: kdo klepne hned, tomu světla dorazí naráz a zvuk se už neozve (`hurry`). Kdo všechno přeskočil,
  dostane krystal taky, jen bez světel. Čtení, které visí, závěr nedrží déle než 4 s; pak se ukáže, co je známo.
- **Řada „Tvůj první den“ tu není**: úkol je splněný a pět koleček nad krystalem by mu bralo pozornost. Bílé tlačítko
  proto po odškrtnutí říká „Continue“; „Let’s do this“ patří jen závěru bez odškrtnutí, tam se teprve začíná.
- **Karta je jen tak široká, jak je její obsah** (nejméně 280 bodů), a stojí na jedné ose s krystalem. Přes celou šířku
  měla krátká slova u levého kraje a půlku prázdnou; dlouhá vděčnost si ji roztáhne sama.
- **Citát má vždy obě uvozovky** (`Quote.tsx`, `cutWords`, test): dlouhá vděčnost končí mezi dvěma slovy „…“ a zavřenou
  uvozovkou. `numberOfLines` sám by uřízl konec i s ní. Kolik slov se vejde, říká neviditelná kopie textu
  (`onTextLayout`), čtečka čte celou větu.
- **Vejde se na jednu stránku** (`endingRoom.ts`, čistý výpočet s testem): nejdřív slova, z toho, co zbude, šestina
  slunci a zbytek krystalu. Kde zbude málo (iPhone SE, nejnižší Androidy), slunce u první stránky nevyjde vůbec a
  vděčnost má jeden řádek místo dvou. Větší písmo a úzký displej se počítají s sebou.
- **Otázka na připomínky má slunce vždycky** (`SUN_OVER_QUESTION`): slov je tam míň, i na SE vyjde nad tlačítko.
  Slunce se rozsvěcí průhledností (`shine`, 0,4 s), nepřipojuje se – jinak by na druhé stránce naskočilo.

**2. Připomínky**: krystal zůstane, kde byl, slova se vymění a bílé tlačítko stojí dál, mění se jen nápis (`words`). Pod
otázkou je jediná krátká věta (`notifications.priming.change`) a dva řádky se skutečnými časy z nastavení, psanými podle
hodin telefonu (`useClock`: 16:00, nebo 4:00 PM).

- „Yes, remind me" → `finishOnboarding(true)` (systémový prompt, pravidlo 6), „Not now" → `finishOnboarding(false)`.
  **Kdo má připomínky už zapnuté** (restart), toho se úvod neptá → `finishOnboarding(null)`.
- **Odpověď v první půlvteřině neplatí** (`ANSWER_AFTER_MS`): tlačítko stojí tam, kde bylo to první, a druhé
  rychlé ťuknutí by otevřelo systémový prompt někomu, kdo otázku ještě neviděl.
- Čtečka obrazovky dostane nadpis první stránky i otázku nahlas; tlačítka obou stránek mají vlastní `key`, aby poznala, že jsou jiná.

**Přelet na Home** (`useFarewell.ts`, `crystalHandover.ts`) trvá 1,4 s a má jediný čas 0–1. **Slova a tlačítko odejdou
hned po ťuknutí, na vlastních hodinách** (0,34 s, tlačítko první): Home se nejdřív musí znovu nakreslit a než se to
stane, prst by neměl žádnou odpověď.

| Část | Co se děje |
|---|---|
| 0,20–0,44 | zmizí noc; pod ní je závoj v barvě podkladu Home |
| 0,54–0,76 | zmizí závoj a přijde Home |
| 0,88 | krystal dosedne přesně do oblouku Home |
| 0,88–0,94, pak 0,94–1 | objeví se domácí krystal, teprve potom zmizí tenhle |

```typescript
// ❌ WRONG: nejdřív zapsat konec, potom letět
await completeTutorial(); await farewell();
// → odznak, jiskry a okna se rozjedou přes letící krystal

// ✅ CORRECT (finishOnboarding): zápis počká, až krystal dosedne
await farewell?.(); await completeTutorial();
```

- **Pořadí odchodu**: událost `introLeaving` → `goHome()` → hledání místa. `goHome` nejdřív zavře stránky otevřené pod
  úvodem (restart z Nastavení); bez toho by Home byla pod nimi, nebo by vznikla druhá.
- **Noc a Home se nikdy neprolínají**, mezi nimi je chvíle čisté barvy.
- **Převzetí až na místě**: dřív by byly vidět dva krystaly vedle sebe. Domácí při něm převezme natočení, výšku i světlo
  letícího (`follow` v `crystalMotion.ts`) a zahodí, co si nastřádal pod úvodem.
- **Home poprvé otevřená úvodem nemá vlastní nástup** (`useHomeEntrance`): její karta by se teprve sunula na místo,
  krystal by se změřil o 16 bodů vedle.
- Odjetá stránka Home se nejdřív vrátí nahoru. Když se krystal nenajde, je mimo obrazovku, nebo má člověk
  omezený pohyb, všechno se jen rozpustí (0,6 s). **Hledání má 15 pohledů po 60 ms, ne 0,9 s na hodinách**: probouzející
  se Home na pomalém telefonu zastaví JavaScript klidně na 0,7 s a hodiny by vypršely dřív, než se kdo podívá
  (nalezeno 2026-12-28, přelet se tehdy úplně vynechal). Selže-li zápis konce, závěr se vrátí, jak byl (`undo`).
- Od 0,32 (`arriving`) se krystal kreslí pro podklad Home a hodiny ztmavnou: záře nakreslená pro noc by na bílé kartě
  byla skvrna.

Každá věta závěru jde přes `onboardingEndingCopy(facts)` (`firstCheckCopy.ts`):

```typescript
// ❌ WRONG: „Day 1 done" bez odškrtnutí, nebo „tick off …" bez návyku
// → oslava za nic; věta o kroku, který uživatel přeskočil

// ✅ CORRECT: texty jen z faktů tohoto běhu
onboardingEndingCopy({ ending, habitName, remindersOn })
// done jen s návykem; bez návyku noHabitBody;
// připomínku slíbí jen tomu, kdo ji opravdu dostane
```

„How it all works →" (tichý odkaz) vede **přes tutéž otázku na připomínky** (kdo je má zapnuté, jde rovnou). Dřív ji
přeskočil, a kdo byl zvědavý, o připomínkách se už nikdy nedozvěděl (2027-01-01). Nad otázkou pak stojí
`notifications.priming.thenPage` („One quick question, then how it all works.“) – bez ní si člověk myslel, že ťukl vedle. Po odpovědi úvod **nejdřív skončí**
(`finishOnboarding(odpověď)`, `introLeaving`, bez přeletu krystalu) a pak se otevře `/how-it-works` **nad Home** — jinak
by závěr visel za čtenářem. Během přeletu odkaz nereaguje. **Odpověď na „chtěl bych delší tutoriál" je tahle stránka,
ne delší úvod** (@technical-guides:Help-Tooltips.md).

Cíl a slova vděčnosti žijí jen v paměti běhu (`OnboardingFlow`): po zabití appky
závěr ukáže návyk (uložený) a trofeje (zapamatované), cíl a citát ne. Přijatelné —
data samotná jsou uložená normálně.

XP úvodu: odznak úrovně je během úvodu schovaný. Po přistání ukáže rovnou výsledek: s `introLeaving` si odznak
převezme XP i úroveň bez jisker (`XpDisplay`), oslavou byl závěr. Okno level-upu je potlačené (pravidlo 4).

---

## Nebe úvodu (vzhled)

Nebe je **vlastní svět v obou vzhledech** (`sky.tsx`): barvy pevné, bílý text
ověřený na každé fázi (nejhůř 5,2 : 1), slunce nikdy za textem — tělo končí nad
patičkou, slunce vychází jen v pásu patičky za bílým tlačítkem, tiché odkazy stojí
na tmavém kopci. V závěru stojí pod tlačítkem odkaz, kopec i slunce jsou proto výš (`ending`). Fáze `SkyStage`: 0 noc (uvítání) → 1–3 kroky → 3 závěr „later" /
bez návyku → 4 den (závěr „done", připomínky). Ťuknutí na dlaždici slunce
povytáhne (`nudged`).

- **Stavový řádek je na nebi světlý** (`<StatusBar style="light" />` v každém
  překryvu nebe; po odmontování se vrátí ten kořenový podle vzhledu, za přeletu na
  světlé Home ztmavne hned). Bez toho
  byly hodiny černé na tmavém nebi (nalezeno na simulátoru, E21c).
- Karta výzvy (krok 4) **není nebe** — je to `Surface` aplikace ve světlém/tmavém vzhledu, široká přesně jako karty
  seznamu nad ní (`space.xl` od okrajů).
- Pohyb na native driveru; reduce-motion postaví slunce rovnou na místo a krystal závěru stojí hotový, bez světel.
- **Klávesnice**: `TaskFrame` drží tlačítko nad klávesnicí (`useKeyboardLift`,
  `LiftedFooter`) a pole, do kterého se píše, vyjede nad něj (`SkyInput` → `useFieldReveal`): jednořádkové i se
  zbytkem své karty, víceřádkové s každým novým řádkem. S klávesnicí má obsah dole navíc výšku tlačítka;
  bez toho nešlo to poslední vytáhnout zpod něj (nalezeno 2026-12-28 na iPhonu SE). Stejně jede nový návyk a nový cíl;
  pravidla i rozdíly Androidu: `technical-guides:Design-System.md`, „Formulář a klávesnice“.
- **Slunce při psaní zapadne** (`sky.tsx`): klávesnice iPhonu je průsvitná a slunce svítilo skrz klávesy. Musí být pryč
  za 0,12 s, klávesnice má za tu dobu většinu cesty za sebou. Kurzor je na nebi jantarový, ne modrý (`CARET`
  v `parts.tsx`), a klávesnice tmavá v obou režimech appky.
- **Vybraná dlaždice** (`picked` v `TaskFrame`, výpočet `pageStop.ts`, test): karta se otevře pod dlaždicemi a musí být
  vidět, ale volba kvůli ní nesmí zmizet – je to první odpověď appky na první rozhodnutí uživatele. Dokud by se schoval
  jen vzduch pod kartou, stránka stojí. Pár bodů si vezme ze vzduchu nad otázkou, ta zůstane celá. Jinak odjede otázka
  celá a nahoře stojí dlaždice (půl řádku pod okrajem vypadá jako chyba); vybraná neodjede posunem nikdy. Na nižším
  displeji než 820 bodů (`compact`) je všechno o něco menší, aby posun většinou nebyl potřeba.
- **Dlaždice ustoupí, když člověk v kartě pracuje** (`FoldContext`, `TileGrid`, od 2026-12-28): píše do pole, nebo si
  otevřel „Make it yours“. Karta vyjede hned pod otázku, celá i s barvami a dny; po dopsání (nebo druhém ťuknutí na
  „Make it yours“) se dlaždice vrátí a s nimi i volba. S dlaždicemi se musela stránka posunout a vybraná bílá se šedě
  rozmazala pod okrajem (nezávislý kritik, 3. kolo).

```tsx
// ✅ CORRECT
const folded = more || (card && typing);     // bez karty se nic neskládá: klávesnice předchozího kroku teprve odjíždí
<ChoiceCard><CardMore>{barvy, ikony, dny}</CardMore></ChoiceCard>
// ❌ WRONG – obsah karty bez CardMore: barvy lezou z karty, než její rám doroste, a dlaždice skrz ni prosvítají
{more ? <View>{barvy}</View> : null}
```

  Pořadí je dané: dlaždice zmizí za 0,12 s, karta jede 0,25 s (jako klávesnice) **po stejné křivce jako tlačítko**
  (`glide()`; s výchozí křivkou se rozjížděla pomalu a tlačítko přes ni přejelo), zpátky dolů obojí o třetinu pomaleji
  (`DOWN_SLOWER`), vracející se dlaždice čekají 0,2 s,
  až jim uvolní místo. Kroky 1 a 2 proto říkají `useFieldReveal`, že se s klávesnicí samy přestavují (`moves`): pole se
  měří, až karta dojede. **Další krok nesmí ukázat odcházející dlaždice** (`LayoutAnimationConfig skipExiting`).
- **Na nízkém displeji (pod 700 bodů) se otázka po výběru zmenší na jeden řádek a nápověda pod ní zmizí**
  (`tight` v `TaskFrame`, test v `pickedTile.test.tsx`, od 2026-12-28), a zůstane tak i bez klávesnice. S jedním řádkem se
  otázka, dlaždice i karta vejdou nad slunce a stránka stojí. Dřív otázka po výběru odjela, při psaní se vrátila a po
  něm zase odjela (nezávislý kritik, 4. pohled). Dlaždice pod ní vyjedou plynule (`LinearTransition`), neskočí. Jinde
  zůstává otázka celá. Pro kartu otevřenou přes „Make it yours“ místo není, tam otázka odjede.
- **„Něco jiného“** se předává jako `null`: tam přijde klávesnice a pole si místo najde samo. Pole vlastní volby má
  vlastní `key`, protože `autoFocus` platí jen při příchodu pole; bez něj klávesnice po výběru hotové dlaždice nepřišla.
  Hotová volba klávesnici schová (`Keyboard.dismiss`), jinak by karta skončila pod ní. Druhé ťuknutí na vybranou
  dlaždici nedělá nic, leží hned nad polem a mazalo, co člověk napsal.
- **Vypnuté tlačítko je plné** (`ctaOff`), ne průsvitné: na malém telefonu skrz něj prosvítal text pod ním.
- **Okraj, pod který slova zajíždějí, se rozplyne** v barvě nebe (`SkyEdge`, `skyColourAt`) — jen když za ním opravdu
  něco je. Nad sluncem ne: jeho záře není jedna barva a závoj by v ní byl vidět.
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
15. **Fáze krystalu Home podle kroku, ne podle toho, co je vidět** — v kroku 4 je appka
    otevřená; `covered` tam nechal na Home zmrzlý krystal (nalezeno 2026-12-27, `introOverHome.test.tsx`).
16. **`completeTutorial` před přeletem** — odznak, jiskry i okna čekají na konec úvodu a rozjela by se přes něj.
17. **Předat krystal před dosednutím, nebo dát Home vlastní nástup** — na chvíli jsou vidět dva krystaly vedle sebe.
18. **Přidat do závěru další číslo nebo štítek** — vrcholem je krystal; co nepatří k záblesku, patří na Home.
19. **Efekt nebo `layout` animace na kartě kroku bez zkoušky zpomaleného záznamu** — složení dlaždic má čtyři díly
    s různým začátkem; jeden posunutý čas a přes kartu prosvitne, co má být pryč. Natoč to a projdi po snímcích.
20. **Posunout pole časovačem po ťuknutí** — na pomalejším telefonu přijede klávesnice později a pole zůstane pod
    tlačítkem; na Androidu se o klávesnici, která zůstala stát z minulého kroku, stránka jinak nedozví. Jen `useFieldReveal`.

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
✅ useBirth.test.tsx        — (src/components/crystal) světlo za každou skutečnou věc, zvuk se zábleskem, nikdo nečeká
✅ endingPages.test.tsx     — co přijde se zábleskem, otázka nahlas, předčasná odpověď, slunce ustoupí slovům a u otázky vyjde
✅ useFarewell.test.tsx     — krystal dosedne přesně do oblouku Home, nikdy neslábne, nic konec nezdrží
✅ introOverHome.test.tsx   — kdy krystal Home pod úvodem odpočívá a kdy je živý (krok 4)
✅ endingRoom.test.ts       — závěr se vejde na jednu stránku, slovům ustoupí nejdřív vzduch a pak slunce
✅ onboardingKit.test.ts    — data šablon cílů
✅ pageStop.test.ts         — kde stránka zastaví po výběru: otázka a vybraná dlaždice zůstanou
✅ pickedTile.test.tsx      — sjetí ke kartě, klávesnice pro vlastní volbu, druhé ťuknutí nic nesmaže, složení a návrat dlaždic
✅ quote.test.tsx           — citát končí mezi slovy a vždy zavřenou uvozovkou
✅ sky.test.tsx             — slunce zapadne s prvním pohybem klávesnice, v závěru zůstane, u cíle stojí níž
✅ useAskReveal.test.tsx    — seznam návyků dojede k návyku, i když se načte později nebo znovu
// src/components/home/__tests__/useHomeEntrance.test.tsx — Home otevřená úvodem stojí hned na místě

// src/services/analytics/__tests__/firstDayEvents + firstDayAnalytics — trychtýř prvního dne
// src/locales/__tests__/ — localeParity, onboardingCopy, sentenceCase, typography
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
- Závěr neříká nic, co se nestalo; trofeje jen opravdu odemčené a jen poprvé; světlo do krystalu jen za skutečnou věc
- Konec úvodu se zapíše vždy, ať přelet dopadne jakkoli
- Potlačení level-up **okna** během úvodu; skrytí reklam
- Obnovení po zabití aplikace — pokračuje na rozdělaném kroku (krok 4: výzva,
  a je-li návyk odškrtnutý, rovnou závěr)
- Návyk k odškrtnutí je vždy vidět nad kartou výzvy
- Všechno vytvořené jde okamžitě upravit

---

## Device scénáře (po každé změně úvodu)

1. **Čistá instalace** → uvítání (jazyk z telefonu, vzhled
   Automaticky) → návyk → cíl → vděčnost → odškrtnutí → závěr: krystal vyroste, vletí do něj světla
   z cíle, slov a nakonec z návyku, blýskne a s ním přijdou trofeje, slunce a bílé tlačítko → připomínky →
   krystal sletí do oblouku na Home a zezlátne, den je hotový → asi 5 s klidu → ATT → souhlas. **Nikdy okno přes krok.** Stavový řádek bílý.
2. **Zabití aplikace na kroku 2 / na kroku 4** → další start pokračuje tam, bez
   uvítání; na kroku 4 výzva (a po odškrtnutí rovnou závěr).
3. **Restart ze Settings**, když už je dnes něco odškrtnuté a je víc návyků →
   výzva jmenuje **nový** návyk, seznam ho posune nad kartu, pulzuje jen on;
   závěr bez trofejí (už vlastní); s připomínkami zapnutými se na ně neptá.
4. **Přeskočit návyk** (i cíl) → po vděčnosti rovnou závěr „Your journey starts
   today" s textem bez návyku a série; krystal vyroste bez světel.
5. **„I'll do it later"** → závěr „later" s úkolem; **„How it all works →"** → otázka na
   připomínky → úvod skončí a otevře se stránka, pod ní Home; okna o datech až po návratu na Home.
6. **Světlý i tmavý vzhled × EN/DE/ES** — změna jazyka i vzhledu na uvítání platí
   hned; karta výzvy ve vzhledu aplikace, nebe stejné.
7. **Dlaždice** — hotová → stránka sjede ke kartě; „Make it yours“ → dlaždice ustoupí a karta stojí pod otázkou;
   znovu totéž → vrátí se i s vybranou. „Něco jiného“ → klávesnice, dlaždice pryč, pole nad tlačítkem; schovat klávesnici → zase celé.
8. **Malý displej (iPhone SE)** — tlačítko nad klávesnicí, nic pod ním neuvízne (vlastní návyk, vlastní cíl, dlouhá
   vděčnost), otázka po výběru na jednom řádku a pořád vidět, návyk nad kartou výzvy, závěr i otázka na jedné stránce, i s největším běžným písmem.
9. **Tablet** — sloupec 560, dlaždice se neroztáhnou.
10. **Krok 4 a mezitím na Home** — krystal se točí a na odškrtnutí odpoví; Home odjetý dolů a pak konec úvodu →
    stránka je nahoře a krystal dosedne do oblouku. Omezený pohyb → všechno se jen prolne.
11. **Android** — karta výzvy nad kartami seznamu (elevation), nebe přes lištu; vlastní cíl → vděčnost: klávesnice
    zůstane stát a tlačítko musí být nad ní i na nové stránce.

Ověřeno 2026-12-07 na iPhone 17 Pro Max (simulátor): scénáře 1, 2 (krok 4), 3, 4,
5, 6 (EN světlý, DE tmavý). Závěr s krystalem a přelet 2026-12-27: Pro Max světlý i tmavý, omezený pohyb, scénář 10.
Celý úvod německy na iPhonu SE i s největším běžným písmem 2026-12-28. Týž den po přestavbě tří kroků znovu: Pro Max
anglicky (hotové dlaždice i vlastní volby), SE německy, Android 16 (emulátor Pixel 7) anglicky s vlastním návykem a
cílem, závěrem i přeletem. Tablet zatím ne, skutečný Android čeká na nový build.

---

**GOLDEN RULE**: *„Žádný modál, žádné okno přes krok. Start až za bariérou.
Nabít → vytvořit → zapamatovat, trofeje až v závěru. Flagy se nepřejmenovávají.
Závěr říká jen to, co se stalo."*

---

*Tento průvodce je závazná reference pro veškerou práci na úvodu.
Popisuje stav kódu — když se kód změní, změň i tenhle soubor.*
