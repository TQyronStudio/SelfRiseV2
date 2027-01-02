# 📊 SelfRise V2 — Analytics (trychtýř prvního dne) Technical Guide

**🏃 CO TOHLE OBSAHUJE:**
- **5 kritických pravidel** — bez nich trychtýř lže, vynáší osobní data nebo rozbije úvod
- **Seznam událostí a štítků** — co přesně se posílá, odkud a s jakými hodnotami
- **Kdo se do trychtýře počítá** — jen nové instalace, každý krok jednou
- **Vztah k souhlasům** (ATT, UMP, consent mode) a k Privacy Policy
- **Nebezpečné zóny** — jak si to rozbít, aniž by spadl jediný test

**🔧 KDY TOHLE POUŽÍVAT:**
- Přidáváš, měníš nebo mažeš jakoukoliv analytickou událost
- Saháš na úvod (`TutorialContext`, `src/components/onboarding/`)
  — volají se z něj události trychtýře
- Měníš předvolby návyků (`habitPresets.ts`) nebo šablony cílů (`goalTemplates.ts`)
  — jejich id jsou na whitelistu
- Měníš sběr dat, souhlasová okna nebo Privacy Policy

---

## Proč tenhle systém existuje

Appka vydělává jen na reklamách, takže výdělek = počet uživatelů × počet dní, kdy
appku otevřou. Z Firebase (září–říjen 2026) bylo vidět, že kdo zůstane, tráví v appce
přes 7 minut denně — ale většina nových lidí odejde hned první den. Do té doby
appka posílala jen technické události, takže nebylo vidět, **na kterém kroku**
lidé odpadají.

Trychtýř prvního dne (od 2026-10-10) to měří: od otevření úvodu přes první návyk,
cíl a první odškrtnutí až po návrat v dalších dnech. Na jeho datech se rozhoduje,
co v prvním dni zlepšit (viz „vlna B" v `projectplan.md`).

---

## 🚨 5 KRITICKÝCH PRAVIDEL

### Pravidlo 1: Žádný osobní obsah — jen hodnoty z whitelistu

```typescript
// ❌ WRONG: název, který uživatel napsal, odejde do Firebase
FirebaseAnalytics.logEvent('onb_habit_created', { name: habit.name });

// ✅ CORRECT: id dlaždice, ze které uživatel vyšel — nikdy text
void FirstDayAnalytics.habitCreated(selectedId);   // → { source, preset }
```

**Proč**: Privacy Policy slibuje, že obsah (návyky, cíle, deník) neopouští telefon.
`firstDayEvents.ts` drží whitelist každé události, parametru i hodnoty a
`sanitizeFirstDayParams()` ho uplatní těsně před odesláním. Hodnota mimo seznam se
nahradí `other`, neznámý parametr se zahodí, neznámá událost se nepošle vůbec.
Typy hlídají volání při kompilaci, sanitizace za běhu.

### Pravidlo 2: Analytika nikdy neblokuje a nikdy nehází

```typescript
// ❌ WRONG: čekat na analytiku v toku úvodu
await FirstDayAnalytics.welcomeDone();
setShowOnboardingWelcome(false);

// ✅ CORRECT: vypálit a zapomenout
void FirstDayAnalytics.welcomeDone();
setShowOnboardingWelcome(false);
```

**Proč**: úvod stojí na přesném pořadí oken (jinak iOS zamrzne — viz
@technical-guides:Tutorial.md a @technical-guides:Startup-Orchestrator.md).
Analytika ho nesmí zdržet ani rozbít. Každá veřejná funkce `FirstDayAnalytics` je
obalená `guard()`: chybu zaloguje a spolkne.

### Pravidlo 3: Do trychtýře vstupují jen nové instalace — na jediném místě

```typescript
// ✅ CORRECT (TutorialContext.tsx, autoStart, větev prvního spuštění — bez PREFS_COMPLETED)
void FirstDayAnalytics.onboardingStarted();   // jediný zápis stavu trychtýře
setIsFirstLaunch(true);
setShowOnboardingWelcome(true);

// ❌ WRONG: zapsat stav trychtýře jinde (např. při restartu ze Settings)
```

**Proč**: tahle větev (uvítání s volbou jazyka a vzhledu, do E21 „brána předvoleb“) běží jen při úplně prvním spuštění. Uživatelé, kteří
appku měli před touto verzí, ji už neuvidí, takže do trychtýře nikdy nevstoupí —
jinak by jim po aktualizaci naskočilo „první odškrtnutí" a trychtýř by lhal. Všechny
ostatní události trychtýře bez stavu (`analytics_first_day_state`) nic nepošlou.

**Past, kterou `onboardingStarted()` hlídá sám:** do té větve se může dostat i stávající
uživatel — kdo appku měl dřív, než `PREFS_COMPLETED` existoval, dal restart úvodu ze
Settings a appku mu systém v půlce zabil. Při dalším startu autoStart vezme větev
prvního spuštění. Proto `onboardingStarted()` nic nezapíše, když je nastavený
`TUTORIAL_STORAGE_KEYS.RESTARTED` (přežije zabití appky, maže se až dokončením nebo
přeskočením úvodu).

### Pravidlo 4: Každý krok nejvýš jednou; po konci úvodu už žádný `onb_*`

```typescript
// claimOnce(step): příznak se zapíše PŘED odesláním → raději ztratit jednu
// událost při pádu než počítat krok dvakrát
// onboardingEnded(): po onb_complete (nebo starém onb_skip) se další onb_* krok nepošle
//   — výjimky: onb_notifications a onb_learn_more (patří až za závěr)
```

**Proč**: restart úvodu ze Settings projde uvítáním, návykem i cílem znovu. Bez
těchto pojistek by jeden člověk prošel trychtýřem dvakrát. Proti dvěma souběžným
voláním téhož kroku (dvojí ťuk, efekt + tlačítko) chrání ještě `claimsInFlight`.

### Pravidlo 5: Firebase se načítá líně přes most v `useFirebaseAnalytics`

```typescript
// ✅ CORRECT (firstDayAnalytics.ts, send())
const { FirebaseAnalytics } = require('../../hooks/useFirebaseAnalytics');

// ❌ WRONG: top-level import '@react-native-firebase/analytics' v modulu,
//    který importují kontexty
```

**Proč**: `HabitsContext`, `GratitudeContext` a `TutorialContext` importují
analytický modul. Top-level import nativního modulu by ho natáhl do Jest grafu
všech jejich testů (nemockuje se globálně) a rozbil je.

---

## Události

Soubor pravdy: `src/services/analytics/firstDayEvents.ts` (`FIRST_DAY_EVENTS`).

| Událost | Kdy | Parametry | Odkud |
|---|---|---|---|
| `onb_start` | úplně první spuštění, uvítání se ukázalo | – | `TutorialContext` autoStart |
| `onb_language` | „Let's go" na uvítání (i s výchozí hodnotou) | `language`: en/de/es, `changed`: yes/no | `TutorialContext.completeOnboardingWelcome` |
| `onb_theme` | „Let's go" na uvítání (i s výchozí hodnotou) | `theme`: light/dark/system, `changed`: yes/no | `TutorialContext.completeOnboardingWelcome` |
| `onb_welcome_done` | odchod z uvítání | – | `TutorialContext.completeOnboardingWelcome` |
| `onb_habit_created` | první návyk | `source`: preset/custom, `preset`: id/none | `HabitStep` |
| `onb_goal_created` | první cíl | `source`: template/custom, `template`: id/none | `GoalStep` |
| `onb_gratitude_saved` | vděčnost v kroku 3 | – | `GratitudeStep` |
| `onb_step_skip` | „Přeskočit" na kroku (tok jde dál) | `step`: habit/goal/gratitude | `TutorialContext.skipOnboardingStep` |
| `onb_complete` | úvod došel na závěr | `method`: check/later/no_habit, `duration_s` | `OnboardingFlow` (`reachEnding`) |
| `onb_notifications` | odpověď v kroku připomínek (po závěru) | `choice`: yes/later, `os`: granted/denied/none | `TutorialContext.finishOnboarding` |
| `onb_learn_more` | „How it all works" na závěru | – | `OnboardingFlow` |
| `first_habit_check` | vůbec první odškrtnutí návyku | `in_onboarding`: 0/1, `min_since_start` | `HabitsContext.toggleCompletion` |
| `first_journal_entry` | vůbec první zápis do deníku | `day` (dny od instalace) | `GratitudeContext.createGratitude` |
| `day_return` | první aktivace appky v den 1–7 | `day`: 1–7 | `useDayReturnTracking` (`app/_layout.tsx`) |
| `reminder_open` | ťuknutí na připomínku (**všichni uživatelé**) | `type`: afternoon/evening | `useNotificationLifecycle` |

**Upřesnění, na kterých záleží:**
- `onb_complete` se posílá jednou, ve chvíli, kdy se ukáže **závěr** úvodu: `check`
  1,2 s po odškrtnutí návyku z kroku 1, `later` po „I'll do it later", `no_habit`,
  když uživatel návyk přeskočil (není co odškrtnout). Kolik lidí první den opravdu
  odškrtne, je tedy přímo podíl `check`.
- `onb_notifications` a `onb_learn_more` přicházejí **po** `onb_complete` (krok
  připomínek a odkaz jsou až na závěru), proto je neblokuje pojistka „po konci úvodu
  už žádný `onb_*`" — jen stav trychtýře a jejich vlastní příznak „jednou za instalaci".
  „How it all works" úvod ukončí bez otázky na připomínky → `onb_notifications` nepřijde.
- `onb_step_skip` jednou za krok (`onb_step_skip_<krok>`); staré `onb_skip` (= opustil
  celý úvod) se už neposílá a nesmí dostat nový význam — jeho starý příznak dál
  ukončuje trychtýř.
- `onb_language` / `onb_theme` nesou i výchozí hodnotu (jazyk z telefonu, vzhled
  Automaticky) — `changed: no` říká, kolik lidí předvolbu nechá.
- `duration_s` a `min_since_start` se měří od **prvního** uvítání; force-quit start
  nepřepíše.
- `reminder_open` se počítá i ze **studeného startu**: ťuknutí, které appku spustilo,
  posluchač nedostane, proto se při startu čte `getLastNotificationResponse()`.
  Stejné ťuknutí z obou cest se počítá jednou (klíč `identifier|date`).
- `day_return` se kontroluje při startu i při každém návratu do popředí — kdo appku
  nezavřel, druhý den ji jen přepne. „Den" je **kalendářní den** v čase telefonu:
  instalace ve 23:00 a návrat v 00:30 je `day: 1`.

### Události mimo trychtýř

| Událost | Kdy | Parametry | Odkud |
|---|---|---|---|
| `ad_banner_failed` | banner se nenačetl (**všichni uživatelé**) | `code`: kód z AdMob SDK (`no-fill`, `network-error`, `invalid-request`, … / `unknown`), `attempt`: 1–3 (kolikátý pokus od posledního úspěchu), `will_retry`: 0/1 | `useBannerRetry` (`src/components/ads/`) |
| `offline_days` | první den, kdy je telefon zase online (**všichni uživatelé**) | `days`: kolik dní používání před tím proběhlo bez připojení (1–365) | `offlineDays.ts` (`app/_layout.tsx`) |

- Není ve whitelistu `firstDayEvents.ts` — s trychtýřem nesouvisí. Hodnoty nejsou
  od uživatele: `getBannerErrorCode()` pustí jen krátký kód `[a-z0-9-]`, jinak `unknown`.
- „Reklama nepřišla v první půlminutě" = počet `will_retry = 0` (banner to pak zkouší dál, ale už se to neposílá); podíl
  `code` ukáže, jestli chybí inventář (`no-fill`), nebo síť. **Android bez sítě hlásí `internal-error`.** V obchodě
  událost poprvé pošle 7.1.0: 7.0.2 je sestavená 2026-10-21, událost přibyla až 2026-10-29. Starší čísla tedy nejsou.
- **`offline_days` (2027-01-02)** odpovídá na „používají lidé appku bez internetu?“. Kdo je offline, nemůže nic poslat, proto
  dny počítá telefon a jedno číslo odejde, až je spojení. ❌ Poslat událost každý offline den a spolehnout se na frontu
  Firebase. Kdo se nepřipojí nikdy, není vidět.
  - Den = den, kdy se appka otevřela. Offline je, když ten den neprošel žádný dotaz; pozdější úspěšný ho vezme zpátky.
  - Dotaz = prázdná odpověď 204 od `www.gstatic.com/generate_204`, při startu a návratu do appky, po souhlasových oknech. Jakmile
    je den online, už se neptá (většina lidí jeden dotaz denně). Přihlašovací stránka hotelové wi-fi není internet.
  - Hodnotu parametru ukážou přehledy, jen když má v GA4 vlastní dimenzi (Správce → Vlastní definice, rozsah Událost); starší
    data se nedoplní. Založené 2027-01-02: „Dny offline“ = `days`, „Chyba banneru“ = `code`. ❌ Přejmenovat tyhle parametry v kódu.
  - ❌ Poznávat offline podle chyby reklamy: na Androidu vypadá jako `internal-error` a stejně i blokování reklam.
- Posílá se přes stejný líný most (pravidlo 5), vypálit a zapomenout (pravidlo 2).
- Pravidla opakování: @technical-guides:AdMob.md → *Banner retry*.

### Štítky uživatele (user properties)

| Štítek | Hodnoty | Kdy |
|---|---|---|
| `onb_result` | in_progress / completed | `onb_start`, `onb_complete` (staré `skipped` se už nezapisuje) |
| `notif_optin` | granted / denied / later | odpověď v kroku připomínek úvodu (**ne** pozdější změna v Nastavení) |

Na štítcích stojí hlavní otázka měření: **„mají lidé s povolenými notifikacemi
lepší návratnost?"** — ve Firebase porovnání retence podle štítku.

---

## Firebase limity (hlídá `firstDayEvents.test.ts`)

- Název události a parametru: písmeno na začátku, jen `[a-zA-Z0-9_]`, max 40 znaků,
  bez prefixů `firebase_`, `google_`, `ga_`
- Textová hodnota parametru max 100 znaků
- Štítek: název max 24, hodnota max 36 znaků; celkem max 25 štítků na projekt

---

## Vývojové relace (od 2026-10-31)

Týdenní kontrola Firebase 2026-10-31 ukázala, že se do čísel míchají vývojová data:
165 zobrazení `DevLauncherViewController`, emulátor `sdk_gphone64_arm64` a hlavně
Petrovy vlastní průchody úvodem na čisté instalaci (`onb_*`). Vývojové buildy sdílejí
bundle ID i Firebase projekt s ostrou appkou.

**Pravidlo**: relace, kde `__DEV__` platí (JS z `npm start`) a v `.env` není
`EXPO_PUBLIC_ANALYTICS_IN_DEV=true`, je **vývojová relace** — nic z ní nesmí do
Analytics ani Crashlytics. Rozhoduje jediná funkce `isDevelopmentSession()`
(`src/config/diagnosticsMode.ts`).

```typescript
// ✅ CORRECT: jedno místo pravdy
if (isDevelopmentSession()) return;

// ❌ WRONG: vlastní kontrola __DEV__ jinde → rozejdou se podmínky
if (__DEV__) return;
```

Co se ve vývojové relaci děje:
- `applyDevelopmentSessionPolicy()` (volá ji `app/_layout.tsx` jako první věc, bez
  čekání na souhlasová okna) **vypne sběr** — `setAnalyticsCollectionEnabled(false)`.
  Firebase si volbu pamatuje, takže se další vývojová spuštění utlumí už nativně,
  včetně událostí, které naskočí ještě před JS (spuštění relace, obrazovka launcheru).
  Jednorázově unikne jen úplně první spuštění po přepnutí z ostré relace.
- `initAnalyticsAfterConsent()` sběr **nezapíná** a neposílá `app_open`.
- Most `FirebaseAnalytics` / `useFirebaseAnalytics` neodesílá události ani štítky.
- **Trychtýř (`FirstDayAnalytics`) nedělá nic — nezapisuje ani svůj stav a příznaky.**
  Kdyby je zapsal, vývojová relace by je „spotřebovala" a pozdější záměrný test
  (`EXPO_PUBLIC_ANALYTICS_IN_DEV=true`) by už nic neposlal.
- Crashlytics se vypíná, ne zapíná (@technical-guides:Crashlytics.md).

**Ostrých uživatelů se to netýká**: store/TestFlight build má `__DEV__ = false`, a
navíc `initAnalyticsAfterConsent()` zapíná sběr při **každém** startu, takže uložené
„vypnuto" z vývoje se u nich samo napraví.

**Záměrné testování událostí** (např. `day_return` posunem data): do `.env`
`EXPO_PUBLIC_ANALYTICS_IN_DEV=true`, restart `npm start`, otevřít appku, události
sledovat v Realtime. Po testu vrátit na `false`. Testovací data pak v GA4 odfiltruj
(model zařízení / obrazovka), ať nezkreslí čísla.

**Co NEDĚLAT**:
- `analytics_auto_collection_enabled: false` v `firebase.json` — vypnulo by sběr i pro
  ostré uživatele do konce souhlasových oken, `first_open` by přišel až po nich a
  zmizel by celý trychtýř prvního spuštění (kandidát č. 1 vlny B).
- Vypínat sběr nativně podle EAS profilu — Petrův iPhone běží na profilu `preview`,
  který používají i testeři; přišli by o analytiku také.
- Vlastní bundle ID + Firebase aplikace pro vývoj je čisté řešení, ale velký zásah
  (druhá registrace, plist, profil, druhá ikona) — neřeší se, dokud to nebude nutné.

**Historická vývojová data** v GA4 nejdou smazat, jen odfiltrovat (segment/filtr na
model zařízení `sdk_gphone64_arm64`, obrazovku `DevLauncherViewController`).

---

## Souhlasy, Privacy Policy, obchody

- **Sběr Firebase Analytics běží od prvního spuštění** (v ostrých buildech; vývojové
  relace viz výše). `firebase.json` automatický
  sběr nevypíná, takže `setAnalyticsCollectionEnabled(true)` v
  `initAnalyticsAfterConsent()` je jen formalita. **Od 2027-01-01 jde na prvním spuštění úvod PŘED
  souhlasovými okny** (@technical-guides:Startup-Orchestrator.md), takže kroky trychtýře odcházejí před nimi. Opírají
  se o oprávněný zájem jako dosud. `onb_start` teď zachytí i lidi, kteří dřív odešli na oknech — **čísla před a po
  tomhle vydání proto nejdou srovnat přímo**. Náš `app_open` přijde na prvním spuštění až po úvodu.
- **Consent mode v AdMob je vypnutý** (rozhodnutí Petra 2026-10-10). Analytika tak
  běží i u lidí z EU, kteří odmítli personalizované reklamy — v souladu s Privacy
  Policy, která základní analytiku opírá o **oprávněný zájem**
  (https://tqyronstudio.github.io/privacy.html). Kdyby se consent mode zapnul,
  odmítnutí z EU budou posílat jen anonymní signály a v trychtýři zmizí.
- **ATT** na trychtýř nemá vliv: Firebase posílá události i bez povolení, jen bez
  reklamního identifikátoru.
- **Deklarace v obchodech**: události spadají pod App Privacy → *Product Interaction*
  a Data safety → *App interactions*.
- **AdMob je s Firebase propojený**: `ad_impression` s výnosem přichází automaticky
  (výnos podle kohort bez dalšího kódu).

**Nová událost nebo parametr = zkontroluj, že stále sedí s Privacy Policy a
deklaracemi.** Cokoliv mimo „anonymní údaje o používání" vyžaduje jejich úpravu.

---

## ⚠️ NEBEZPEČNÉ ZÓNY

1. **⛔ Text od uživatele v parametru** — sanitizace ho sice nahradí `other`, ale
   pokus o to je chyba návrhu. Posílej id dlaždice, nikdy název.
2. **⛔ `await` analytiky v toku úvodu** — zdrží přechody a v nejhorším pustí okno
   přes okno (pravidlo 2).
3. **Nová předvolba návyku nebo šablona cíle bez úpravy whitelistu** — trychtýř
   funguje dál, ale dlaždice se ukáže jako `other`. Test `firstDayEvents.test.ts`
   na to upozorní (porovnává seznamy se skutečnými konstantami).
4. **Zápis stavu trychtýře mimo `onboardingStarted()`** — vpustí do trychtýře
   stávající uživatele (pravidlo 3).
5. **Přejmenování události** — ve Firebase vznikne nová, stará data zůstanou pod
   starým jménem a trychtýř se rozpadne na dvě půlky. Přejmenovávat jen vědomě.
6. **Top-level import `@react-native-firebase/analytics`** v modulu, který importují
   kontexty — rozbije Jest (pravidlo 5).
7. **Změna klíčů `analytics_first_day_*`** — stávající instalace by vstoupily do
   trychtýře znovu nebo z něj vypadly.
8. **Nová cesta, která posílá do Firebase mimo `FirebaseAnalytics` /
   `useFirebaseAnalytics`** (přímé `logEvent` z `@react-native-firebase/analytics`) —
   obejde pojistku vývojové relace a vývojová data poteče do čísel.
9. **Vlastní `__DEV__` kontrola místo `isDevelopmentSession()`** — ztratí se
   záměrné zapnutí přes `EXPO_PUBLIC_ANALYTICS_IN_DEV` a podmínky se rozejdou.

---

## Testování

```bash
PATH="$HOME/.nvm/versions/node/v24.18.0/bin:$PATH" npx jest src/services/analytics
```

- `firstDayEvents.test.ts` — whitelist (text neprojde, neznámé parametry a události
  se zahodí), Firebase limity, souhlas whitelistu s předvolbami a šablonami
- `firstDayAnalytics.test.ts` — kdo vstupuje do trychtýře (i past s restartem a
  zabitím appky), celý průchod, každý krok jednou (i dvojí souběžné volání kroků
  úvodu a prvního odškrtnutí), konec po skipu/dokončení, restart ze Settings nic
  nepošle, `day_return` dny 0/1/2/7/8, deduplikace `reminder_open`, nic nehází
- `src/config/__tests__/deviceLanguage.test.ts` — jazyk podle telefonu (pro úvod)
- `src/config/__tests__/diagnosticsMode.test.ts` — kdy je relace vývojová (opt-in nikdy
  nepromění ostrý build ve vývojový)
- `src/hooks/__tests__/useFirebaseAnalytics.session.test.ts` — vývojová relace sběr
  vypne a nic neodešle; ostrá ho zapíná při každém startu a posílá dál
- `firstDayAnalytics.test.ts` navíc: ve vývojové relaci se nic neposílá **ani nezapisuje**
- `src/services/analytics/__tests__/offlineDays.test.ts` — počítání dní, jedno odeslání po návratu online, druhý pokus,
  přihlašovací stránka wi-fi, dva dotazy naráz, vývojová relace
- `src/components/ads/__tests__/useBannerRetry.test.ts` — `ad_banner_failed`
  (kód, pokus, `will_retry`) a pravidla opakování banneru

Každý z těchto testů byl ověřen záměrným rozbitím hlídaného chování (2026-10-10).

**Na zařízení (bez kabelu) — přehled Realtime:**
Firebase Console → Analytics → *Realtime* (nebo GA4 → Reports → Realtime) ukazuje
události z posledních 30 minut. Čistá instalace → projít úvod → události se tam
objeví zhruba do minuty. Standardní reporty mají zpoždění až 24 h.

*DebugView* (události po jedné, s parametry) vyžaduje zapnutý debug režim:
iOS argument `-FIRDebugEnabled` při spuštění z Xcode, Android
`adb shell setprop debug.firebase.analytics.app com.petrturek.selfrise`. Obojí
potřebuje připojení k počítači, takže pro běžné ověření stačí Realtime.

---

## Co se NESMÍ rozbít

- Žádný obsah od uživatele nikdy neopustí telefon
- Úvod funguje přesně jako bez analytiky (žádné čekání, žádná výjimka)
- Stávající uživatelé po aktualizaci do trychtýře nevstoupí
- Restart úvodu ze Settings nepřidá druhý průchod
- Testy kontextů (`HabitsContext`, `GratitudeContext`, `TutorialContext`) běží bez
  mocku Firebase
- Ostré buildy (`__DEV__ = false`) měří vždy — vývojová pojistka je nesmí nikdy vypnout

---

## Device scénáře

1. **Čistá instalace, EN telefon** → DebugView ukáže `onb_start` … `onb_complete`
   v pořadí, `first_habit_check` s `in_onboarding = 1`.
2. **„Not now" v kroku připomínek** → po `onb_complete` přijde
   `onb_notifications { choice: later, os: none }`, štítek `notif_optin = later`.
3. **Přeskočit cíl** → `onb_step_skip { step: goal }`, úvod pokračuje vděčností;
   přeskočit návyk → na konci `onb_complete { method: no_habit }`.
3a. **„I'll do it later" na kroku 4** → `onb_complete { method: later }`;
   „How it all works" na závěru → `onb_learn_more`, `onb_notifications` nepřijde.
4. **Restart úvodu ze Settings** → žádná nová `onb_*` událost — ani když se appka
   během restartu zabije a při dalším startu ukáže uvítání.
5. **Druhý den** otevřít appku (i jen přepnout z pozadí) → `day_return { day: 1 }`,
   podruhé ten den už nic.
6. **Ťuknutí na připomínku při zavřené appce** → `reminder_open` jednou.
7. **Aktualizace ze starší verze** (appka už prošla úvodem) → žádná událost trychtýře.
8. **Vývojová relace** (`npm start`, bez opt-inu): čistá instalace a průchod úvodem →
   v Realtime **žádná** událost z tohoto zařízení.
9. **Záměrný test** (`EXPO_PUBLIC_ANALYTICS_IN_DEV=true`) → události v Realtime se objeví;
   po vrácení na `false` a restartu zase ne.

---

**GOLDEN RULE**: *„Jen id, nikdy text. Vypálit a zapomenout. Do trychtýře jen
nové instalace a každý krok jednou."*

---

*Tento průvodce je závazná reference pro veškerou práci s analytikou. Popisuje stav
kódu — když se kód změní, změň i tenhle soubor.*
