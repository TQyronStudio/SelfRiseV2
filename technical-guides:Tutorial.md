# 🎓 SelfRise V2 — Onboarding Technical Guide

**🏃 CO TOHLE OBSAHUJE:**
- **5 kritických pravidel** — bez nich zamrzá iOS, mizí trofeje nebo uživatel skončí v prázdné aplikaci
- **Průběh onboardingu** — brána předvoleb → uvítání → 3 obrazovky, a kde se to spouští
- **Stav a úložiště** — klíče AsyncStorage a jejich sémantika, na které visí půlka aplikace
- **Brána trofejí** — pořadí nabít → vytvořit → počkat
- **Obrazovky 1–3** — co dělají a proč zrovna takhle
- **Lokalizace, theme, zařízení, přístupnost** — závazné vzory
- **Nebezpečné zóny** — přesně ty způsoby, jak si tenhle systém rozbít

**🔧 KDY TOHLE POUŽÍVAT:**
- Saháš na `src/components/onboarding/`, `TutorialContext` nebo bránu předvoleb
- Přidáváš cokoliv, co se má zobrazit při prvním spuštění
- Měníš `TUTORIAL_STORAGE_KEYS` nebo cokoliv, co je čte
- Řešíš „během úvodu vyskočila cizí trofej / appka zamrzla / úvod naskočil moc brzy"
- Přidáváš texty do `onboarding.*` nebo nový jazyk

> Soubor se jmenuje `Tutorial.md`, protože tak se subsystém jmenuje i v kódu:
> `TutorialContext`, `TUTORIAL_STORAGE_KEYS`, `useTutorial()`. Přejmenování
> těch klíčů by bylo **tiché** rozbití — několik souborů čte ty přesné
> řetězce a nespadlo by nic nahlas.

---

## ⚠️ E21 – PŘESTAVBA ÚVODU ROZPRACOVANÁ (stav 2026-12-07, schválil Petr)

Tahle sekce je nadřazená zbytku průvodce, dokud ho E21c celý nepřepíše. Popsaný stav kódu:

- **Průběh:** uvítání (jazyk z telefonu, vzhled „Automaticky“ při první instalaci bez uložené
  volby; dva tiché štítky) → 1 návyk → 2 cíl → 3 vděčnost → 4 odškrtnutí. Brána předvoleb
  (`OnboardingPreferencesModal`, RN `<Modal>`) je **smazaná** – výjimka z pravidla 1 neplatí.
  Nové kroky: `WelcomeStep`, `HabitStep`, `GoalStep`, `GratitudeStep` na nebi (`sky.tsx`, `parts.tsx`).
- **Pravidlo 3 nově – trofeje úvodu čekají na závěr:** `routeTrophyBatch` během úvodu neotevře
  nic; `armOnboardingTrophy` (`tutorialAchievementGate.ts`) se před vytvořením zeptá úložiště,
  neměné trofeje zapíše do `NEW_TROPHIES`, `getOnboardingTrophies()` vrátí jen opravdu odemčené.
  Na okno trofeje už úvod nikdy nečeká.
- **„Přeskočit“** opouští jen krok (`skipOnboardingStep`, událost `onb_step_skip`); `SKIPPED`
  se nezapisuje. `CURRENT_STEP` 1–4 (stará „3“ = vděčnost a pak odškrtnutí).
- **Konec:** `finishOnboarding(wantsReminders | null)` – dotaz na systémové oznámení až tady
  (nové pravidlo 6), pak `COMPLETED`.
- **Ještě postaru (E21b pokračuje):** krok 4 je dosavadní `FirstCheckCard` + `DayOneCelebration`;
  nový závěr (vše vytvořené a trofeje najednou, `onboardingEndingCopy`) a dotaz na připomínky
  přijdou místo nich. Do té doby se úvod na připomínky neptá.
- Vděčnost: skutečné `createGratitude` + brána dluhu deníku (při dluhu se krok tiše přeskočí).

---

## Proč tenhle systém existuje

Uživatel po prvním spuštění nesmí skončit v prázdné aplikaci. Onboarding má
jediný cíl: **odejít z něj s návykem, cílem a prvním odškrtnutím.**

Druhý důvod je obranný. Onboarding je jediné místo, kde se potkává nativní
okno (ATT, souhlas s reklamou, povolení notifikací), naše RN okno a oslavné
okno trofeje. **Dva modály přes sebe zmrazí iOS natvrdo** — proto je celý
systém postavený tak, aby se nikdy nepotkaly.

```
brána předvoleb  →  uvítání  →  obrazovka 1  →  obrazovka 2  →  obrazovka 3
(jazyk, téma,       (jedna       (návyk)         (cíl)          (odškrtnutí)
 notifikace)         stránka)     ●○○             ○●○            ○○●
```

Brána a uvítání **nejsou číslované obrazovky** — tečky ukazují tři úkoly, ne
pět kroků. Brána běží jen při úplně prvním spuštění.

---

## 🚨 5 KRITICKÝCH PRAVIDEL (bez nich systém NEFUNGUJE)

### Pravidlo 1: V onboardingu není žádný RN `<Modal>`

```tsx
// ❌ FATAL: obrazovka jako modál
<Modal visible={screen === 1}>
  <FirstHabitScreen />
</Modal>
// → potká se s oslavným oknem trofeje nebo se systémovým promptem → ZAMRZNUTÍ iOS

// ✅ CORRECT: plnohodnotné view nad navigátorem (OnboardingFlow.tsx)
<View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
               zIndex: 9999, elevation: 9999 }}>
  <FirstHabitScreen />
</View>
```

**Proč**: celá ochrana proti zamrznutí stojí na tom, že se RN modály nikdy
nepotkají. Jediné modály, které ve flow smějí být: **brána předvoleb** a
**oslavná okna trofejí** (řídí je `ModalQueueContext`, jedno v jeden okamžik).

**`elevation` není zbytečné.** Na Androidu přebíjí `zIndex` v pořadí kreslení
sourozenců — bez něj se přes obrazovku prokreslí spodní lišta.

### Pravidlo 2: Start až za `awaitStartupComplete()`

```typescript
// ❌ WRONG: onboarding hned po namontování
useEffect(() => { autoStart(); }, []);
// → naskočí přes ještě zobrazený ATT / consent prompt → ZAMRZNUTÍ

// ✅ CORRECT (TutorialContext.tsx:421-432)
const run = async () => {
  await awaitStartupComplete();   // bariéra Startup Orchestratoru
  if (cancelled) return;
  await autoStart();
};
const timer = setTimeout(run, 300);  // + čas na inicializaci kontextů a navigace
```

**Proč**: `awaitStartupComplete()` doběhne, teprve až fronta startovních oken
dojede. Na dalších spuštěních je to prakticky okamžité, protože se nic
nezobrazuje. Detaily v @technical-guides:Startup-Orchestrator.md.

### Pravidlo 3: Bránu trofejí nabít PŘED vytvořením, přejít až po `wait()`

```typescript
// ❌ WRONG: nabít až po vytvoření
await habitActions.createHabit(data);
const gate = armTutorialAchievementGate('first-habit');
await gate.wait();
// → odemčení přijde ~100 ms po vytvoření, posluchač ho promešká → čeká se naprázdno

// ❌ WRONG: nečekat na zavření oslavy
const gate = armTutorialAchievementGate('first-habit');
await habitActions.createHabit(data);
void gate.wait();          // ← přechod na další obrazovku PŘES otevřenou oslavu
onCreated();

// ✅ CORRECT (createWithTrophyGate.ts)
await createWithTrophyGate({
  arm: () => armTutorialAchievementGate('first-habit'),  // 1. NABÍT
  create: () => habitActions.createHabit(data),          // 2. VYTVOŘIT
});                                                       // 3. POČKAT (uvnitř)
onCreated();
```

**Proč**: uživatel musí oslavné okno zavřít dřív, než onboarding přejde dál —
jinak se dvě okna perou. **Při restartu ze Settings ale žádné okno nepřijde**
(trofej už vlastní), takže `wait()` nesmí čekat vůbec. Rozlišuje se dotazem do
úložiště trofejí *před* vytvořením, ne odhadem z příznaku restartu.

Časové limity v `tutorialAchievementGate.ts` jsou **záchranné brzdy, ne tempo**.
V hlavičce toho souboru jsou popsané dva dřívější pokusy, které tohle spletly —
přečti si je, než na to sáhneš.

### Pravidlo 4: Sémantika storage flagů se nemění

```typescript
// ✅ Jediná povolená sémantika
dokončení onboardingu  → COMPLETED = 'true'
přeskočení             → SKIPPED   = 'true'
rozdělaná obrazovka    → CURRENT_STEP = '1' | '2' | '3'

// ❌ WRONG: „uklidím to a zavedu jeden čistý příznak"
await AsyncStorage.setItem('onboarding_state', 'done');
// → filtr trofejí i potlačení level-up modálu tiše přestanou platit
```

**Proč**: na těch flagech visí věci, které s onboardingem nesouvisejí na první
pohled:

| Kdo | Co dělá | Čte |
|---|---|---|
| `AchievementContext.tsx:339-348` | propustí jen `first-habit` a `first-goal`, ostatní oslavy potlačí | `isTutorialActive()` |
| `XpAnimationContext.tsx:11-14` | potlačí **modál** level-upu | `COMPLETED` / `SKIPPED` |
| `HabitsContext.tsx:202`, `GoalsContext.tsx:165` | při restartu neslaví trofej znovu | `isTutorialRestarted()` |

Klíče jsou v `src/constants/tutorialStorageKeys.ts` jako **single source of
truth** právě proto, že to jsou obyčejné řetězce — překlep by neodhalil ani
`tsc`, ani žádný test, a projevil by se až jako zamrznutí na telefonu.

### Pravidlo 5: `CURRENT_STEP` mimo rozsah → začít od 1, nikdy neořezávat

```typescript
// ❌ WRONG: ořezání do rozsahu
const screen = Math.min(Math.max(savedStep, 1), 3);
// → uživatel, který upgradoval uprostřed starého flow, má uloženo třeba 17
//   a skončí rovnou na obrazovce 3 — bez návyku a bez cíle

// ✅ CORRECT (TutorialContext.tsx:40-45)
export function resolveOnboardingStartScreen(savedStep: number): OnboardingScreen {
  if (!Number.isFinite(savedStep)) return 1;
  const step = Math.trunc(savedStep);
  if (step < 1 || step > ONBOARDING_TOTAL_SCREENS) return 1;
  return step as OnboardingScreen;
}
```

**Proč**: `CURRENT_STEP` je sdílený klíč, který dřív počítal do 25. Nesmyslná
hodnota znamená „nevíme, kde jsi" — a jediná bezpečná odpověď je začít znovu.
Ořezání na 3 by uživatele posadilo na cílovou čáru s prázdnou aplikací, což je
přesně to, čemu má celý onboarding zabránit.

---

## Kde se onboarding spouští

`TutorialContext.tsx:379-433`, v tomto pořadí:

1. `awaitStartupComplete()` (pravidlo 2)
2. `setTimeout(…, 300)` — kontexty a navigace se stihnou inicializovat
3. `shouldShowOnboarding()` — nic, když je `COMPLETED` nebo `SKIPPED`
4. `router.push('/(tabs)')` + 300 ms — ať se to zjeví nad domovskou obrazovkou
5. rozhodnutí, co zobrazit:

| Podmínka | Co se stane |
|---|---|
| `CURRENT_STEP > 1` | pokračuje se na rozdělané obrazovce, **uvítání se přeskočí** |
| `PREFS_COMPLETED ≠ 'true'` | brána předvoleb |
| jinak | uvítání |

Namontováno je to na **jediném místě**: `app/_layout.tsx:99`, jako poslední
sourozenec, aby kreslilo přes navigátor.

---

## Stav

### ⚠️ Dvě různé pravdy o tom, „jestli onboarding běží"

Vypadají zaměnitelně. Nejsou.

```typescript
// A) React stav — platí, JEN když je onboarding právě vidět
const { state } = useTutorial();
state.isActive        // AdBanner, zvýraznění zaškrtávátka
state.onboardingScreen // 1 | 2 | 3 | null

// B) Storage flagy — async, čte se i zvenčí React stromu
await isTutorialActive()
// vrací true, kdykoliv NENÍ ani COMPLETED ani SKIPPED
// → TEDY I PŘEDTÍM, NEŽ ONBOARDING VŮBEC ZAČNE
```

**Filtr trofejí (`AchievementContext`) stojí na B, ne na A.** Kdo změní zápis
flagů, rozbije filtr, aniž by se ho dotkl. To je důvod pravidla 4.

### Klíče (`tutorialStorageKeys.ts`)

| Klíč | Význam |
|---|---|
| `COMPLETED` | onboarding doběhl do konce |
| `SKIPPED` | uživatel ho opustil |
| `CURRENT_STEP` | číslo rozdělané obrazovky (1–3) |
| `PREFS_COMPLETED` | brána předvoleb proběhla |
| `RESTARTED` | běží znovu ze Settings (trofeje už vlastněné) |
| `HABIT_ID` | id návyku z obrazovky 1 **tohoto běhu** — obrazovka 3 ho jmenuje a čeká na jeho odškrtnutí. Zapisuje `setOnboardingHabit()`, maže dokončení, přeskočení i restart (od 2026-10-11) |
| `SESSION`, `SESSION_TIMESTAMP`, `CRASH_LOG`, `ERROR_COUNT`, `RECOVERY_STATE` | **nikdy se nezapisují**, jen maže `clearCrashData()` |

---

## Principy návrhu (tyhle drží kvalitu, ne funkčnost)

### Předvolba je startovní hodnota, ne zámek

```tsx
// ❌ WRONG: ťuknu na dlaždici a mám hotovo, nic nejde změnit
<OnbTileGrid items={presets} onSelect={createHabitImmediately} />

// ✅ CORRECT (FirstHabitScreen.tsx:160-194): pod mřížkou skutečné ovládací prvky
<OnbTileGrid items={tiles} selectedId={selectedId} onSelect={handleSelect} />
{selectedId !== null && (
  <>
    <TextInput value={name} onChangeText={setName} />
    <ColorPicker selectedColor={color} onColorSelect={setColor} />
    <IconPicker selectedIcon={icon} onIconSelect={setIcon} />
    <DayPicker selectedDays={days} onDayToggle={toggleDay} />
  </>
)}
```

Jsou to **ty samé komponenty**, co používá normální formulář. Jeden ťuk vyplní
název, ikonu a barvu — a všechno zůstane editovatelné.

Formulář se zobrazí až po výběru: prázdná pole nad dlaždicemi by dělala
z obrazovky práci dřív, než si uživatel cokoliv vybral.

### „Přeskočit" je na každé obrazovce

`OnbScreenContainer.tsx:157-164`. Nikdo nesmí být rukojmí úvodu.

### Hloubka je dobrovolná, ne delší úvod

Kdo chce vědět víc, jde na obrazovku **„Jak SelfRise funguje"**
(`app/how-it-works.tsx`, podrobně v @technical-guides:Help-Tooltips.md).

```tsx
// ❌ WRONG: rozcestník na poslední kartě
<Button title="Rozumím" />
<Button title="Projít si, jak to funguje" />
// → rozhodnutí přesně v momentě odměny, a „čti návod" soupeří s „jdi to používat"

// ✅ CORRECT (DayOneCelebration.tsx): hlavní akce + tichý druhotný odkaz
<TouchableOpacity style={styles.cta}>…Let's do this…</TouchableOpacity>
<TouchableOpacity style={styles.learnMore}>…Jak to celé funguje →…</TouchableOpacity>
```

**Proč**: závěr úvodu je moment odměny — uživatel právě odškrtl první návyk.
(Prohodit důraz ve prospěch „Jak to funguje" Petr zvažoval 2026-10-11 a zůstalo
se u tohohle; kolik lidí odkaz použije, ukazuje událost `onb_learn_more`.)
Postavit tam volbu je přesně to, čeho se celé přepracování zbavovalo. Odkaz
je nabídka, ne rozhodnutí.

Odkaz **nejdřív zavře onboarding** (`onDone()`) a teprve pak naviguje. Jinak by
závěr zůstal viset za čtenářem a čekal na zavření, až se vrátí.

**Odpověď na „chtěla bych delší tutoriál" je tahle obrazovka, ne delší úvod.**

### Výzva na obrazovce 3 nepřekrývá aplikaci

Ostatní obrazovky aplikaci zakrývají. Výzva obrazovky 3 **nesmí** — celý smysl je,
že uživatel vidí svůj návyk a ťukne na skutečné zaškrtávátko. (Závěr, který přijde
po odškrtnutí nebo „později", už celou obrazovku zakrývá — viz Obrazovky.)

```tsx
// ❌ WRONG: karta uvnitř celoobrazovkového překryvu
<View style={styles.takeover}><FirstCheckCard /></View>
// → zablokuje přesně to ťuknutí, o které si říká

// ✅ CORRECT (FirstCheckCard.tsx:189): karta u spodního okraje, klikatelná appka
<View style={styles.root} pointerEvents="box-none">
```

Ukazuje se **pulzováním samotného zaškrtávátka**
(`HabitItemWithCompletion` → `HabitCompletionButton highlight`), ne overlayem,
který by dopočítával souřadnice. Pulzuje **jen návyk z obrazovky 1**
(`onboardingHabitId`); když ho úvod nezná (žádné id, nebo uživatel návyk mezitím
smazal), pulzují všechny neodškrtnuté jako dřív.

### Validace kopíruje pravidla normálního formuláře

`goalDraft.ts` má stejná pravidla jako `GoalForm`: celé číslo, > 0, ≤ `MAX_GOAL_VALUE`
(sdílená konstanta v `src/constants/goals.ts`).
Cíl vytvořený v onboardingu a upravený potom v normálním formuláři nesmí
poslouchat dvě různá pravidla.

### Sdílí se data, ne vzhled

`goalTemplates.ts` drží 11 šablon. `GoalTemplatesModal` (záložka Cíle) je
ukazuje jako **široké řádky**, onboarding jako **kompaktní dlaždice**. Jedna
komponenta pro obojí by změnila vzhled Cílů.

---

## Obrazovky

| | Soubor | Obsah |
|---|---|---|
| Brána | `OnboardingPreferencesModal.tsx` | jazyk → téma → notifikace. Zavírá se **před** systémovým promptem (`TutorialContext.tsx:295`) — nikdy dva modály. |
| Uvítání | `WelcomeScreen.tsx` | jedna stránka, tři řádky, jedno tlačítko. Je to **příznak**, ne čtvrtá obrazovka, aby tečky mluvily pravdu. |
| 1 | `FirstHabitScreen.tsx` | 6 předvoleb + „Něco jiného". CTA se rozsvítí při neprázdném názvu a aspoň jednom dni. |
| 2 | `FirstGoalScreen.tsx` | 11 šablon + „Něco jiného". Číslo a jednotka na jednom řádku — „12 knih" je jedna odpověď. **Bez výběru data** (volitelné, kalendář uprostřed flow je překážka). |
| 3 | `FirstCheckCard.tsx` + `DayOneCelebration.tsx` | **výzva** u spodního okraje jmenuje návyk z obrazovky 1 („Last step: tick off „…"") + tichý odkaz „I'll do it later" → **závěr přes celou obrazovku**: po odškrtnutí „Day 1 done 🔥" (XP dnes, úroveň, série 1), po „později" „Your journey starts today 🌱" (bez odměn, s úkolem). Hlavní tlačítko „Let's do this", tichý odkaz na „Jak SelfRise funguje". |

**`CUSTOM_HABIT_DEFAULTS.scheduledDays = ALL_DAYS`**: dny jsou jediné povinné
pole bez výchozí hodnoty; prázdné by uživatele zastavila validace.

**Obrazovka 3 v detailu (od 2026-10-11, podle Petrova testu):**

| Fáze | Kdy | Co se ukáže |
|---|---|---|
| Výzva | dokud návyk z obrazovky 1 není dnes odškrtnutý | karta dole: `askTitleNamed`/`askBodyNamed` (s názvem), jinak `title`/`body`; tichý odkaz `later` |
| Závěr „done" | 1,2 s po odškrtnutí (`ENDING_AFTER_CHECK_MS`) | celá obrazovka: `dayOneTitle` + odměny + `dayOneBodyReminders` / `…NoReminders` |
| Závěr „later" | po ťuknutí na „I'll do it later" | celá obrazovka: `laterTitle` + `laterBodyNamed` / `laterBody` (+ `laterReminder`) — **bez odměn** |

```tsx
// ❌ WRONG: „Day 1 done" i bez odškrtnutí
onLater={() => setEnding('done')}
// → oslava za nic: uživatel se hned první den naučí, že odškrtnutí nic neznamená

// ❌ WRONG: výzva bez únikové cesty
// → kdo návyk ještě nesplnil (ráno „Jít běhat"), musí odškrtnout naprázdno, nebo zůstane rukojmím

// ✅ CORRECT (FirstCheckCard.tsx): poctivé dvě varianty téhož motivujícího závěru
const checked = habit ? isHabitCheckedOn(completions, habit.id, today) : hasNewCheckSince(…);
```

- **Který návyk**: ten, který vytvořila obrazovka 1 **tohoto běhu**
  (`setOnboardingHabit()` → React stav `onboardingHabitId` + klíč `HABIT_ID`, po
  zabití appky se načte zpět). Při restartu ze Settings vzniká nový návyk, takže
  úvod vždy ví, co jmenovat — **žádný pomocný „falešný" návyk** (rozhodnutí Petra
  2026-10-11: propsal by se do XP, trofejí, statistik, výzev i měření).
- **Odškrtnutí se pozná na tom návyku** (`isHabitCheckedOn`) — bez základní hodnoty:
  návyk je nový, takže každé jeho odškrtnutí je první. Večerní restart s jinými už
  odškrtnutými návyky tím nic nespustí.
- **Náhradní cesta**: když návyk neznáme (smazaný, ztracený stav), obecné texty a
  **základní hodnota** (`countChecksOn` při zobrazení → čeká se, až počet
  **naroste**), jako dřív.
- **Pauza 1,2 s** před závěrem: odškrtnutí se stihne ukázat dřív, než
  je závěr zakryje. Odškrtnutí zpět během pauzy závěr zruší. Ťuknutí na „later"
  během pauzy (už odškrtnuto) vede na závěr „done" — odškrtnutí se počítá.
- **Dlouhý název** se do vět vkládá zkrácený na 40 znaků (`quotedHabitName`) — ne
  přes limit řádků, protože němčina má sloveso až za názvem („Hake „…“ ab").
- **Závěr je pohled přes celou obrazovku, ne `<Modal>`** (pravidlo 1). Zakrývá
  appku, takže za ním nejde nic získat — úvod proto stačí zapsat jako dokončený až
  **při zavření závěru** (`onDone` → `completeTutorial`). Po zabití appky na závěru
  se vrátí výzva; je-li návyk už odškrtnutý, naváže hned závěr „done".
- **Odměny jen po odškrtnutí**: XP dnes (z XP záznamů, ne dopočítané), úroveň a
  „série 1 den" (jen pro známý návyk — nový návyk odškrtnutý dnes má sérii přesně 1).
  Modál level-upu je během úvodu potlačený, takže tady uživatel svou úroveň poprvé vidí.
- **Připomínku slibuje jen tomu, kdo ji dostane** (`afternoonReminderEnabled`);
  do načtení nastavení platí varianta bez slibu.
- **Čtečka obrazovky**: závěr se na iOS ohlásí přes `announceForAccessibility`;
  reduce-motion vynechá náběhovou animaci.

---

## Analytika úvodu (trychtýř prvního dne)

Od 2026-10-10 úvod posílá anonymní kroky trychtýře (`onb_start` … `onb_complete` /
`onb_skip`). Pravidla, seznam událostí a místa volání:
@technical-guides:Analytics.md

Co z toho platí pro práci na úvodu:

```typescript
// ✅ CORRECT: vypálit a zapomenout, posílat id dlaždice
void FirstDayAnalytics.habitCreated(selectedId);
onCreated();

// ❌ WRONG: čekat na analytiku nebo posílat text od uživatele
await FirstDayAnalytics.habitCreated(name);
```

- **Nikdy `await`** — přechody úvodu nesmí na analytice čekat (pravidlo 1 a 2
  tohoto průvodce stojí na přesném pořadí oken).
- **Do trychtýře vstupuje jen větev brány předvoleb** v autoStartu. Restart ze
  Settings ani obnovení po zabití appky nový průchod nezakládají.
- **Nová obrazovka nebo krok úvodu** = nová událost ve whitelistu
  `src/services/analytics/firstDayEvents.ts`, jinak trychtýř krok neuvidí.
- **Nová předvolba návyku nebo šablona cíle** = přidat id do `HABIT_PRESET_IDS` /
  `GOAL_TEMPLATE_IDS` (test na to upozorní).

---

## Restart ze Settings

`SettingsPage.tsx` (`restart`, po potvrzení v `ConfirmSheet`) → `restartTutorial()` + `clearCrashData()`. Selhání = `ProblemNote` `settings.tutorialResetFailed` + Zkusit znovu (E20; `ProblemNote` není RN `<Modal>`, takže pravidlo níže neporušuje).

**Žádná hláška „úspěšně restartováno".** `restartTutorial()` odnaviguje na taby
a otevře onboarding — potvrzením je ten onboarding. Nastavit tu stav modálu
znamená natáhnout RN `<Modal>` na obrazovce, ze které uživatel právě odešel:
zůstane „otevřený" po celý onboarding a vyskočí, až na Settings příště přijde.
Settings je záložka, takže se neodmontuje. Viz pravidlo 1 (nikdy dva modály).

`restartTutorial()` (`TutorialContext.tsx:322-350`) smaže `COMPLETED`,
`CURRENT_STEP`, `SKIPPED` → nastaví `RESTARTED='true'` → `router.push('/(tabs)')`
+ 300 ms → **uvítání** (restart má působit jako to pravé).

`RESTARTED` říká kontextům návyků a cílů, že trofeje už uživatel vlastní.
Maže se při dokončení i přeskočení.

---

## Lokalizace

**EN, DE, ES.** Texty onboardingu pod `onboarding.*`, brána pod
`tutorial.languageSetup.*` a `tutorial.themeSetup.*`.

**Jazyk při prvním spuštění** (od 2026-10-10): první z jazyků telefonu, který appka
umí, jinak angličtina — `resolveDeviceLanguage()` v `src/config/deviceLanguage.ts`,
volaný z detektoru v `src/config/i18n.ts`. Prochází **celý** seznam preferovaných
jazyků jako iOS/Android (český telefon s němčinou na druhém místě dostane němčinu).
i18next výsledek hned uloží, takže od druhého spuštění platí uložená volba a
stávající uživatelé (mají uloženou angličtinu) změnu nevidí. Krok jazyka v bráně
zůstává — jen je rovnou předvybraný správně.

**Podtitul uvítání = slogan značky** („Build a better life, one small step a day.")
— stejná věta jako ve videích, aby nový uživatel po instalaci viděl, co mu reklama
slíbila. Při změně sloganu změň i `onboarding.welcome.tagline` ve všech 3 jazycích.

```typescript
// ✅ CORRECT: název se překládá v okamžiku vytvoření
setName(t(preset.nameKey));   // FirstHabitScreen.tsx:85

// ❌ WRONG: natvrdo psaný anglický řetězec v konstantě
{ id: 'read', name: 'Read', ... }
```

Návyk se uloží v jazyce, který si uživatel vybral. Pozdější změna jazyka už
vytvořená data nepřepisuje — od té chvíle jsou to uživatelova data.

**Měna** `goals.units.currency`: EN `$`, DE `€`, ES `€`. Německá šablona dá
„Bücher" a eura.

| Test | Co ohlídá |
|---|---|
| `localeParity.test.ts` | DE a ES mají **přesně** klíče co EN — chybějící i přebývající |
| `onboardingCopy.test.ts` | délku textů |
| `helpTooltipKeys.test.ts` | každý `helpKey` z kódu existuje ve všech 3 jazycích |

`localeParity` je **jediná** pojistka na úplnost DE/ES: oba soubory jsou
`Partial<TranslationKeys>` s ~30 přetypováními `as any`, takže `tsc` neohlídá nic.

`onboardingCopy` drží texty krátké, s rezervou pro delší němčinu a španělštinu.
**Když limit padne, zkrať text — nezvyšuj číslo.**

---

## Theme, zařízení, přístupnost

```typescript
// ❌ WRONG: StyleSheet na úrovni modulu
const styles = StyleSheet.create({ card: { backgroundColor: '#FFFFFF' } });

// ✅ CORRECT: uvnitř komponenty, barvy z useTheme()
export function OnbTile() {
  const { colors } = useTheme();
  const styles = StyleSheet.create({
    card: { backgroundColor: colors.cardBackgroundElevated },
  });
}
```

- **2-tier systém**: stránka `backgroundSecondary`, karty
  `cardBackgroundElevated`, texty `textPrimary` / `textSecondary`.
- Zakázáno: natvrdo psané barvy, stíny v tmavém režimu, čistě černé pozadí.
- Typografie přes `Fonts` + `scaleFont()`. Žádné holé číselné `fontSize`.
- Breakpointy z `src/utils/responsive.ts` — `getScreenSize()`, `scaleFont()`,
  `getCardPadding()`, `isTablet()`. Nevymýšlet vlastní.
- Mřížka: **2 sloupce** na telefonu, **3** od šířky okna 600 dp (`getOnbTileColumns(width)`
  v `gridLayout.ts`, šířka z `useWindowDimensions()`). ⚠️ Ne podle `getScreenSize()` — `isTablet()`
  hlásí TABLET i na většině telefonů a 3 sloupce dělily slova („Somet / hing else", do 7.0.2).
- **Tablety**: obsah do sloupce `ONB_MAX_CONTENT_WIDTH = 560`. Dlaždice přes
  celý iPad vypadají rozbitě.
- Orientace zamčená na portrait (`app.json:6`) — platí na telefonech. Android 16 zámek na
  obrazovkách ≥ 600 dp ignoruje; onboarding to zvládá díky sloupci 560 dp (ověřeno i po otočení,
  @technical-guides:Large-Screens.md).

**Klávesnice** — klasický zdroj chyb:

```tsx
// ✅ CORRECT (OnbScreenContainer.tsx:133)
behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
```

Na iOS klávesnice view překrývá, na Androidu okno zmenší. Jedna hodnota pro
obojí způsobí dvojitý posun. Bez toho zmizí CTA pod klávesnicí na malých
displejích a flow se stane slepou uličkou.

**Přístupnost:**
- Dlaždice: `accessibilityRole="button"` + `accessibilityLabel`. **Viditelný
  popisek je zároveň ten přístupnostní** — druhý řetězec by se jen rozešel
  s prvním. Výběr hlásí `accessibilityState`, ten si OS lokalizuje sám.
- Tečky postupu: `accessibilityRole="progressbar"` + `onboarding.progressA11y`.
- Dotykové cíle min. 44 pt (CTA má 48).
- **Reduce-motion** (`useAccessibility()`): dlaždice vynechá stisk-scale,
  zaškrtávátko dostane **statický kroužek místo pulzu**. Zvýraznění nesmí
  zmizet, jen se přestane hýbat.

---

## ⚠️ NEBEZPEČNÉ ZÓNY (nejčastější způsoby, jak to rozbít)

1. **⛔ Obrazovka onboardingu jako `<Modal>`** — pravidlo 1. Vypadá to
   přirozeně („je to přece překryv"), a je to přesně ta příčina zamrzání iOS.
2. **⛔ Přejmenování / „úklid" storage klíčů** — pravidlo 4. Tiše vypne filtr
   trofejí i potlačení level-up modálu. `tsc` ani testy nic nenajdou.
3. **⛔ Nabití brány trofejí až po vytvoření** — pravidlo 3. Posluchač
   promešká odemčení a čeká se naprázdno do timeoutu.
4. **`void gate.wait()` místo `await`** — přechod proběhne přes otevřenou
   oslavu. V testu se to neprojeví, dokud se mikrofronta pořádně nevyprázdní
   (`await new Promise(r => setImmediate(r))`, ne `await Promise.resolve()`).
5. **Zabalení obrazovky 3 do překryvu** — zablokuje ťuknutí, o které si říká.
6. **Nová startovní obrazovka mimo `OnboardingFlow`** — dvě místa, která
   rozhodují, co se zobrazí, se dřív nebo později neshodnou.
7. **`StyleSheet.create` na úrovni modulu** — nedostane se k `colors` a
   nepřizpůsobí se tmavému režimu.
8. **Zvýšení limitu v `onboardingCopy.test.ts`** místo zkrácení textu — tak
   vznikl 25krokový průvodce, který nikdo nedočetl.
9. **`await` analytiky v toku úvodu** nebo zápis stavu trychtýře mimo bránu
   předvoleb — viz sekce Analytika úvodu a @technical-guides:Analytics.md.
10. **Závěr obrazovky 3 jako `<Modal>`** nebo **„Day 1 done" bez odškrtnutí** —
    první zamrazí iOS při souběhu s oslavou trofeje, druhé oslavuje nic. Závěr je
    pohled přes celou obrazovku a „later" má vlastní poctivou variantu.
11. **Odebrat „I'll do it later"** — bez únikové cesty je uživatel úvodu rukojmím
    a kdo návyk ještě nesplnil, odškrtne naprázdno.

---

## Testování

```typescript
// src/contexts/__tests__/onboardingFlow.test.ts
✅ reducer: start, přechod, dokončení, přeskočení, restart
✅ resolveOnboardingStartScreen — rozsah, junk, hodnota ze starého flow (pravidlo 5)

// src/components/onboarding/__tests__/
✅ onboardingKit.test.ts — chunkIntoRows, sdílené bloky
✅ firstHabit.test.ts    — předvolby návyků
✅ firstGoal.test.ts     — parseGoalTarget, isGoalDraftComplete (hranice 0, `GOAL_TARGET_MAX`, "12abc")
✅ firstCheck.test.ts    — detekce odškrtnutí (počet i konkrétní návyk, VČETNĚ večerního restartu) + texty výzvy a závěru („Day 1 done" jen po odškrtnutí, připomínku slíbí jen tomu, kdo ji dostane)

// src/locales/__tests__/
✅ localeParity.test.ts   — úplnost DE/ES v obou směrech
✅ onboardingCopy.test.ts — délka textů
```

`goalDraft.ts`, `checkDetection.ts` a `gridLayout.ts` jsou **záměrně bez
importů** — jinak by test kvůli tvrzení „šest dlaždic udělá tři řádky" vtáhl
`@expo/vector-icons`, theme a i18n. Reducer se testuje bez montování provideru
(ten potřebuje AsyncStorage, router a startovní bránu), proto jsou
`tutorialReducer` a `initialState` exportované.

**Spuštění vyžaduje Node ≥ 22.5:**

```bash
PATH="$HOME/.nvm/versions/node/v24.18.0/bin:$PATH" npm test
```

---

## Co se NESMÍ rozbít

- Onboarding vždy skončí návykem, cílem a odškrtnutím — nebo vědomým „Přeskočit" /
  „I'll do it later"
- Nikdy dva modály přes sebe (nativní × RN × oslava trofeje)
- Filtr trofejí: během onboardingu projde jen `first-habit` a `first-goal`
- Potlačení level-up **modálu**. XP během úvodu: odznak úrovně je při úvodu schovaný, jeho jiskry počkají a rozletí se
  po zavření úvodu (E7, `LevelBadgeLayer`) – souhrnná lišta už není
- Skrytí reklam po dobu onboardingu
- Obnovení po zabití aplikace — pokračuje na rozdělané obrazovce
- Restart ze Settings neslaví trofeje podruhé a nečeká na okno, které nepřijde
- Všechno vytvořené jde okamžitě upravit

---

## Device scénáře (po každé změně onboardingu)

1. **Čistá instalace** → ATT → souhlas → brána → uvítání → 3 obrazovky.
   **Nikdy dvě okna přes sebe.** Trofeje za první návyk a cíl vyskočí a čeká se
   na jejich zavření.
2. **Zabití aplikace na obrazovce 2** → další start pokračuje na 2, bez uvítání.
3. **Restart ze Settings večer**, když už je dnes něco odškrtnuté → výzva na
   obrazovce 3 jmenuje **nově vytvořený** návyk a závěr naskočí až po jeho
   odškrtnutí (ne kvůli starým). Pulzuje jen on.
3a. **Obrazovka 3 oběma cestami**: odškrtnout → po ~1 s „Day 1 done 🔥" s XP,
   úrovní a sérií; podruhé „I'll do it later" → „Your journey starts today 🌱"
   bez odměn. Text o připomínce jen tomu, kdo v bráně připomínky povolil.
3b. **Zabít appku na závěru** → po spuštění výzva; když je návyk odškrtnutý,
   hned naváže závěr „done". Zabít až po „Let's do this" → úvod se už neukáže.
4. **Světlý i tmavý režim × EN/DE/ES** — němčina u cíle ukáže „Bücher" a €.
   Čistá instalace na německém / španělském telefonu otevře bránu rovnou v tom
   jazyce; na českém telefonu anglicky.
5. **Malý displej** — CTA nesmí zmizet pod klávesnicí u „Něco jiného".
6. **Tablet** — dlaždice se neroztáhnou přes celou šířku.
7. **Na obrazovce 3 otevřít „+ Přidat návyk"** — formulář jde scrollovat, uložit
   i zavřít tlačítkem zpět (obrazovka 3 nechává aplikaci schválně použitelnou).

---

**GOLDEN RULE**: *„Žádný modál. Start až za bariérou. Nabít → vytvořit →
počkat. Flagy se nepřejmenovávají. Předvolba je startovní hodnota, ne zámek."*

---

*Tento průvodce je závazná reference pro veškerou práci na onboardingu.
Popisuje stav kódu — když se kód změní, změň i tenhle soubor.*
