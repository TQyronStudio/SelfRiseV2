# 🚦 SelfRise V2 — Startup Orchestrator Technical Guide

**🏃 CO TOHLE OBSAHUJE:**
- **3 kritická pravidla** — bez nich se vrací zamrzání na prvním spuštění
- **Kontrakt `StartupStep`** (`prepare()` vs. `present()`) — jak přidat nové startovní okno
- **Bariéra `awaitStartupComplete()`** — proč naše UI čeká na systémová okna
- **První spuštění: nejdřív úvod, potom okna** (2027-01-01) — dvě bariéry a klidná chvíle
- **App-ready gate** — proč se prompt nesmí spustit moc brzy
- **Výjimka: opona** (E23) — první studený start dne; start čeká, až doběhne
- **Inicializace databáze** — retry, idempotence migrací, force-quit bezpečnost
- **Nebezpečné zóny** — přesně ty způsoby, jak si tenhle systém znovu rozbít

**🔧 KDY TOHLE POUŽÍVAT:**
- Přidáváš JAKÉKOLIV nové startovní okno (souhlas, oprávnění, onboarding krok)
- Saháš na `src/services/startup/`, `app/_layout.tsx` nebo start tutoriálu
- Měníš inicializaci databáze nebo migrace schématu
- Řešíš problém typu „appka zamrzla / okno se nezobrazilo / tutoriál naskočil moc brzy"

---

## Proč tenhle systém existuje

**Historický bug**: externí tester zamrzl na prvním spuštění aplikace. Příčina: na
iOS se **dvě modální okna zobrazila přes sebe** (systémový ATT prompt + naše RN
uvítací brána, dnes uvítání úvodu) → aplikace zamrzla natvrdo.

Původní řešení (`src/utils/startupGate.ts`) znalo **napevno jen 2 úkoly** (`att`,
`consent`) — byla to záplata na dvě konkrétní okna, ne systém. Jakmile by přibylo
libovolné další startovní okno (budoucí EU souhlas, druhá vrstva UMP, cokoliv),
princip by se rozbil.

**Startup Orchestrator** (od 2026-07-14, `src/services/startup/`) je obecný
dirigent: drží frontu startovních oken a pouští je **striktně jedno po druhém**.
Naše UI čeká za bariérou, dokud fronta nedoběhne — kromě prvního spuštění, kde úvod jde první
a okna až po něm (oddíl „První spuštění“ níže). Dvě věci naráz se nesmí sejít ani tam.
`startupGate.ts` byl smazán.

> ✅ **Ověřeno auditem 2026-07-20** (super audit Fáze 10) — všechna 3 kritická
> pravidla dodržena, 0 nálezů proti orchestrátoru. Potvrzeno i reálným provozem
> (testeři).

---

## 🚨 3 KRITICKÁ PRAVIDLA (bez nich systém NEFUNGUJE)

### Pravidlo 1: Timeout NIKDY neobaluje interaktivní zobrazení okna

```typescript
// ❌ FATAL: krátký timeout přes zobrazený prompt
await Promise.race([
  requestTrackingPermissionsAsync(),  // uživatel může přemýšlet minuty
  timeout(5000),                       // ...a tohle ho "přeskočí"
]);
// → orchestrator pokračuje, pustí tutoriál PŘES otevřený prompt → ZAMRZNUTÍ

// ✅ CORRECT: timeout jen na neinteraktivní přípravu, zobrazení bez timeoutu
prepare()  → obaleno prepTimeoutMs (síť, fail-open)
present()  → BEZ pacing timeoutu, jen 5min crash-pojistka
```

**Proč**: nativní prompt legitimně čeká na uživatele libovolně dlouho. Krátký
timeout přes zobrazené okno = orchestrator si myslí, že je hotovo, a pustí další
modal přes ten otevřený → **přesně to zamrznutí, které řešíme**.

**Jak je to vynuceno**: strukturálně, ne disciplínou. Rozhraní `StartupStep`
(`src/services/startup/types.ts`) fyzicky odděluje `prepare()` od `present()` a
orchestrator (`startupOrchestrator.ts`) aplikuje timeout **jen** na `prepare()`.
Stejný princip jako `tutorialAchievementGate` (120 s).

### Pravidlo 2: Reklamy + Crashlytics běží VŽDY

```typescript
// ✅ CORRECT (app/_layout.tsx) — bezpodmínečně PO sekvenci
await runStartupSequence();
await initAnalyticsAfterConsent();   // vždy
watchOfflineDays();                  // vždy, před reklamami (bez sítě jejich start trvá až půl minuty)
await finalizeAdsAndDiagnostics();   // vždy

// ❌ WRONG: gatovat je přes shouldRun() consent kroku
// → non-EEA uživatel (bez formuláře) by přišel o reklamy I crash reporting
```

> ℹ️ **Pořadí uvnitř `finalizeAdsAndDiagnostics()` (od 2026-10-31)**: nejdřív
> Crashlytics, potom reklamy — sběr pádů nesmí záviset na `mobileAds().initialize()`
> (zaseknutá inicializace reklam by ho tiše nechala vypnutý). Ve vývojové relaci se
> Crashlytics vypíná, ne zapíná. Detaily: @technical-guides:Crashlytics.md
> a @technical-guides:Analytics.md → „Vývojové relace". Navíc `app/_layout.tsx`
> volá `applyDevelopmentSessionPolicy()` **před** `runStartupSequence()` (bez čekání),
> aby se vývojová analytika vypnula i během dlouhých souhlasových oken.

**Proč**: uživatelé mimo EEA žádný souhlasový formulář nevidí. Kdyby inicializace
reklam a Crashlytics visela na tom, že se formulář zobrazil, přišli by o obojí.
`adConsentStep` je proto **jen modal**; nepodmíněná práce žije mimo pipeline.

### Pravidlo 3: Zachovat pořadí ATT → zapnout analytics → `app_open`

```typescript
// Pipeline pořadí = pořadí oken (src/services/startup/index.ts)
createStartupOrchestrator([attStep, adConsentStep]);

// Analytics až PO sekvenci (useFirebaseAnalytics.initAnalyticsAfterConsent):
await setAnalyticsCollectionEnabled(analytics, true);  // nejdřív zapnout
await logEvent(analytics, 'app_open', { ... });        // pak teprve událost
```

**Proč**: sledování nesmí začít dřív, než uživatel odpoví na ATT. Pořadí ATT→UMP
navíc doporučuje Google.

> ℹ️ **Upřesnění (ověřeno 2026-10-10)**: `firebase.json` automatický sběr Firebase
> Analytics **nevypíná**, takže Firebase sbírá anonymní údaje o používání už od
> spuštění a `setAnalyticsCollectionEnabled(true)` je jen formalita. Pořadí výš tedy
> chrání hlavně `app_open` a reklamní identifikátor (ten iOS bez ATT stejně nevydá).
> Trychtýř prvního dne posílá události už během úvodu, tedy před okny — stejně jako dřív `first_open`. Detaily:
> @technical-guides:Analytics.md

---

## Kontrakt `StartupStep` — jak přidat nové okno

**Celá hodnota systému**: každé budoucí startovní okno je **jedna položka v poli**.

```typescript
// src/services/startup/types.ts
export interface StartupStep {
  id: string;                      // stabilní id pro logy/telemetrii

  shouldRun(): Promise<boolean>;   // LEVNÝ, LOKÁLNÍ check (idempotence/resume)
                                   // ⚠️ žádná síť, žádné UI, žádné side-effecty

  prepare?(): Promise<void>;       // NEINTERAKTIVNÍ příprava (síť)
                                   // orchestrator ji obalí prepTimeoutMs (fail-open)
                                   // ⚠️ NESMÍ zobrazit UI

  present(): Promise<void>;        // INTERAKTIVNÍ: zobraz okno a čekej na zavření
                                   // ⚠️ ŽÁDNÝ krátký timeout (jen 5min crash-pojistka)

  prepTimeoutMs: number;           // timeout POUZE pro prepare()
  critical?: boolean;              // default false = fail-open
}
```

### Postup přidání nového okna

1. Vytvoř `src/services/startup/steps/<název>Step.ts` implementující `StartupStep`.
2. Nativní moduly importuj **lazy přes `require()`** uvnitř metod (ne top-level
   import) — jinak se natáhnou do Jest grafu, který je nemockuje.
3. Přidej krok do pole v `src/services/startup/index.ts` **na správnou pozici**
   (pozice v poli = pořadí zobrazení).
4. Doplň test do `startupOrchestrator.test.ts` (rozšiřitelnost je tam už krytá
   „3. mock-krok nic nerozbije").

```typescript
// Vzor (zkráceně)
export const mujStep: StartupStep = {
  id: 'muj-souhlas',
  prepTimeoutMs: 6000,
  async shouldRun() { return Platform.OS === 'ios' && !(await uzOdpovezeno()); },
  async prepare() { /* síť, žádné UI */ },
  async present() { /* zobraz a čekej na uživatele */ },
};
```

---

## První spuštění: nejdřív úvod, potom okna (2027-01-01)

**Proč:** nezávislý průchod „očima nového člověka“ dal první minutě 4 z 10. Úplně první věcí v appce byly
dvě systémové otázky o sledování a partnerech, dřív než člověk viděl, k čemu appka je. Apple dovoluje
požádat o ATT kdykoliv před sledováním; Google jen chce znát souhlas **před první reklamou**.

```
úplně první setkání (COMPLETED ani SKIPPED ≠ 'true' a úvod ještě nedošel za uvítání, CURRENT_STEP ≤ 1):
  opona + app-ready → awaitStartupComplete() se otevře → uvítání a kroky
  → Home 5 s v klidu (ConsentAfterIntro) → ATT → UMP → runStartupSequence() doběhne
  → analytics, app_open, Crashlytics, reklamy, teprve teď smí banner

každé další spuštění (i to, kdy člověk appku zavřel dřív, než se okna zeptala, třeba uprostřed úvodu):
  opona → ATT → UMP → awaitStartupComplete()  (jako vždy)
```

- Rozhoduje `introAhead()` (`src/services/startup/consentTiming.ts`); **nečitelné úložiště = staré pořadí**.
- Dvě bariéry: `awaitStartupComplete()` = naše UI smí ven; `awaitConsentComplete()` = souhlas je známý
  (čeká na ni řádek „Nastavení soukromí“ v Settings).
- **Rozdělaný úvod = okna první.** Poslední krok („odškrtni to“) může viset celé dny a appka se při něm dá
  používat; bez toho by se takový člověk otázky nedočkal nikdy a s ní ani reklamy, Crashlytics a `app_open`.
- Stav souhlasu si UMP vyzvedne ze sítě už **během úvodu** (`fetchConsentInfoEarly`, nic neukazuje), aby formulář
  nepřišel vteřiny po klidné chvíli přes něco, co si člověk mezitím otevřel.
- Klidnou chvíli hlídá `src/components/startup/ConsentAfterIntro.tsx`: jen na záložkách, úvod hotový, žádný
  sheet, okno, panel úrovně ani klávesnice a appka v popředí. Cokoliv z toho odpočet vrátí na začátek — okno tak nikdy nepřijde přes
  stránku „How it all works“ ani přes přistání krystalu.
- **Pojistka:** nepřijde-li úvod vůbec (chyba), zeptá se po 30 s (`NO_INTRO_MS`) — jinak by se reklamy a Crashlytics
  nezapnuly nikdy (pravidlo 2).
- Crashlytics se na prvním spuštění zapíná až po úvodu. Pád během úvodu zůstane v telefonu a odešle se, až se
  sběr zapne.
- Dokud se okna ptají (`useConsentState() === 'asking'`), fronta našich oken stojí (`ModalQueueOutlet`).
- Banner čeká na `adsAllowed` (@technical-guides:AdMob.md).

```typescript
// ✅ CORRECT: co potřebuje SOUHLAS, čeká na druhou bariéru
await awaitConsentComplete();
const required = await isPrivacyOptionsRequired();

// ❌ WRONG: na prvním spuštění se awaitStartupComplete() otevře dávno před souhlasem
await awaitStartupComplete();
const required = await isPrivacyOptionsRequired();
```

> 📝 **App Review:** recenzent Applu občas hlásí „nenašli jsme ATT prompt“. Do poznámek pro recenzi patří věta,
> že se ukáže po úvodu, pár vteřin po příchodu na Home.

---

## Bariéra: `awaitStartupComplete()`

```typescript
// Naše RN UI se NIKDY nesmí zobrazit, dokud běží systémová okna.
// src/contexts/TutorialContext.tsx
await awaitStartupComplete();   // bariéra s pamětí (latching)
await autoStartTutorial();      // uvítání i kroky úvodu až tady
```

**Vlastnosti bariéry**:
- **Latching (s pamětí)** — kdo se přihlásí až po doběhnutí, dostane resolve
  okamžitě; nikdo signál nezmešká.
- **Jediná instance** — `src/services/startup/index.ts` exportuje sdílený
  singleton (`createStartupFlow` kolem orchestrátoru). `_layout.tsx` sekvenci **spouští**, `TutorialContext` na ni **čeká**.
  Obojí musí importovat tentýž modul, jinak se míjejí.
- **Guard proti dvojímu spuštění** — `runStartupSequence()` je idempotentní;
  první volající běží, ostatní jen čekají (StrictMode / re-mount bezpečné).

**Pravidlo**: jakékoliv nové UI, které se zobrazuje při startu, **musí** být za
touto bariérou. UI reagující na akci uživatele (achievement/level-up modaly přes
ModalQueue) za ni nepatří — ty vznikají až po startu. **Jediná výjimka je opona**
(další oddíl) — a ta jde naopak PŘED celou sekvenci.

---

## Výjimka: opona při spuštění (E23, R-9)

Při **prvním studeném startu dne** se nativní splash (stejná barva, stejné krystalové S,
stejná velikost) promění v oponu, která se zvedne, a pod ní se poskládá Domov.
Kód: `src/services/startup/launchCurtain.ts` (rozhodnutí + brána),
`src/components/ui/launchCurtain.tsx` (hodiny a kresba), zapojení v `app/_layout.tsx`.

```typescript
// src/services/startup/index.ts
createStartupOrchestrator([attStep, adConsentStep], {
  waitForAppReady: curtainThenAppReady(awaitLaunchCurtain, defaultWaitForAppReady),
});
```

**Proč výjimka, a proč PŘED sekvencí**: opona je první, co uživatel vidí, a trvá 2,2 s
(ťuknutím hned). Kdyby šla za bariéru, čekala by na ATT/UMP — splash by visel, dokud
uživatel neodpoví. Kdyby běžela souběžně, systémové okno by se otevřelo přes zvedající
se noc (dvě věci přes sebe — přesně to, proti čemu tenhle systém vznikl). Proto:
**opona → app-ready (aktivní stav + snímek) → ATT → UMP → bariéra → úvod**. Úvod čeká
za bariérou jako dřív, takže se s oponou nepotká nikdy.

**Kdy hraje** (`decideLaunchCurtain`, test):
- jen první studený start místního dne — **každý** studený start den označí
  (`launch_curtain_last_day`), takže v den instalace (první otevření = úvod) opona nehraje;
- jen když je úvod za uživatelem (`onboarding_tutorial_completed` nebo `…_skipped` = `'true'`);
- návrat z pozadí nic — rozhoduje se jednou, při připojení `RootLayout`;
- chyba úložiště = bez opony (nikdy chyba).

**Jak běží**:
- `SplashScreen.preventAutoHideAsync()` na úrovni modulu `app/_layout.tsx` — splash schovává
  appka sama, ne expo-router.
- Rozhodnutí je jedno čtení z úložiště souběžně s písmy a databází (čekání neprodlužuje).
  Do rozhodnutí se kreslí `null` a splash drží.
- **S oponou**: opona se kreslí hned (statická; první snímek = splash), splash se schová pod
  ní (`onLayout` + snímek). Hodiny se spustí, až je opona na obrazovce **a** appka pod ní
  připojená (písma + databáze) — opona čeká S daty, ne po nich. Ťuknutí před startem hodin
  se zapamatuje (pak doběhne za 220 ms).
- **Bez opony**: splash se schová na prvním snímku appky (jako dřív) a brána se otevře hned.
- **Chyba databáze**: brána se otevře, splash zmizí, opona se zruší (ani po úspěšném
  „Zkusit znovu“ se už nepřehraje).
- Snížený pohyb: hodiny skočí na konec — appka je prostě tam.
- Brána má **pojistku 8 s** (`LAUNCH_GATE_SAFETY_MS`) — fail-open jako všechno tady.
- Okna fronty (`ModalQueueOutlet`) se nekreslí, dokud je opona nahoře; stavový řádek je
  světlý. Opona je nad každou vrstvou (`LAUNCH_CURTAIN_Z`, test).

---

## App-ready gate

```typescript
// defaultWaitForAppReady() — startupOrchestrator.ts
1. AppState.currentState === 'active'   // čeká na aktivní stav
2. requestAnimationFrame()               // čeká na první snímek
```

**Proč**: iOS **tiše zahodí** ATT prompt, když se zavolá moc brzy (během launche
nebo mimo aktivní stav). Uživatel pak nikdy nedostane možnost odpovědět.

Fonty a databázi řeší `app/_layout.tsx` — dokud nejsou hotové, appka se nepřipojí
(drží nativní splash, nebo statickou oponu) a sekvence se vůbec nespustí. Před
app-ready gate se ještě čeká na oponu (předchozí oddíl).

---

## Inicializace databáze (součást startu)

### Pravidlo: singleton se publikuje AŽ po úspěšné migraci

```typescript
// ✅ CORRECT (src/services/database/init.ts) — od opravy N-10.1
let database = await SQLite.openDatabaseAsync('selfrise.db');
await createTables(database);   // když tohle selže...
db = database;                  // ...sem se nikdy nedostaneme

// ❌ WRONG: přiřadit modulový `db` PŘED createTables
// → při selhání zůstane `db` nastavené → retry se přes `if (db) return db`
//   zkratuje a appka běží s POLOVIČNĚ zmigrovaným schématem
```

**Proč**: `app/_layout.tsx` má retry smyčku (3 pokusy, backoff, pak
`DatabaseErrorScreen`). Když singleton zůstane nastavený po selhání, retry vrátí
rozbitou databázi a označí ji za zdravou — appka pak hází chyby ve všech storage
voláních místo aby ukázala chybovou obrazovku. Při selhání se handle navíc
best-effort zavírá, aby retry otevřel čistý.

### Obrazovka chyby databáze (`src/screens/system/DatabaseErrorScreen.tsx`, E22c)

```tsx
// ✅ CORRECT – obrazovka zůstane, dokud pokus neskončí
if (dbInitFailed && !dbInitialized) return <DatabaseErrorScreen onRetry={initDatabase} fontsReady={fontsLoaded} />;
// initDatabase NEnuluje dbInitFailed na začátku pokusu
// ❌ WRONG – setDbInitFailed(false) na začátku pokusu → obrazovka zmizí, uživatel kouká na prázdno
```
**Proč:** dřív retry obrazovku hned schoval a během pokusu byla prázdná stránka. Teď tlačítko říká
„Zkouším znovu…“ (`useSingleTry`: jeden pokus naráz, test `useSingleTry.test.ts`), po úspěchu se
ukáže appka, po neúspěchu se tlačítko vrátí.

🚨 **Kreslí se PŘED `RootProvider`** — nesmí volat `useDesign()` (tedy ani `AppText`, `Divider`…).
Barvy z `useColorScheme()` + `palettes` z tokenů, písma až po `fontsLoaded` (nenačtená rodina = chyba
na iOS), texty `errors.database.*` (i18n je hotové už importem `src/config/i18n`).

### Pravidlo: každá migrace re-runnable NEBO transakční

```typescript
// ✅ Běžné kroky: idempotentní
CREATE TABLE IF NOT EXISTS ...
// + ALTER guardované přes PRAGMA table_info (kontrola sloupce před změnou)

// ✅ Restore ze zálohy: atomicky + bez duplicit (od opravy N-10.2)
await database.withTransactionAsync(async () => {
  await database.execAsync(`INSERT OR IGNORE INTO goal_progress (...) SELECT ...`);
  await database.execAsync(`DROP TABLE goal_progress_backup;`);
});

// ❌ WRONG: plain INSERT + DROP mimo transakci
// → force-quit mezi nimi → při dalším startu INSERT znovu → kolize PRIMARY KEY
//   → DB init selže navždy → uživatel trvale na DatabaseErrorScreen
```

**Proč**: `createTables()` běží při KAŽDÉM startu a uživatel může appku kdykoliv
zabít. Každý krok musí přežít force-quit uprostřed — buď je opakovatelný, nebo
je zabalený v transakci (rollback → další start začne čistě).

---

## ⚠️ NEBEZPEČNÉ ZÓNY (nejčastější způsoby, jak to rozbít)

1. **⛔ Timeout přes zobrazené okno** — pravidlo 1. Vypadá to jako rozumná
   ochrana („co když uživatel neodpoví?"), ale je to přesně ta příčina zamrzání.
   Uživatel smí přemýšlet libovolně dlouho.
2. **Gatování reklam/Crashlytics přes `shouldRun`** — pravidlo 2. Nepodmíněná
   práce nepatří do kroku pipeline.
3. **Side-effect v `shouldRun()`** — musí být levný a bez následků; volá se při
   každém startu.
4. **Top-level import nativního modulu v kroku** — rozbije Jest. Používej lazy
   `require()` uvnitř metody.
5. **Nové startovní UI mimo bariéru** — okamžitý návrat překryvu.
6. **Vlastní instance orchestrátoru** — musí se používat singleton z
   `src/services/startup/index.ts`, jinak si spouštěč a čekatel nerozumí.
7. **Přiřazení `db` před dokončením migrací** — viz výše (podkopává retry).
8. **Opona mimo bránu** — vyjmout `awaitLaunchCurtain` z `waitForAppReady` = ATT/UMP přes
   zvedající se noc. A obráceně: opona za bariérou = splash visí, dokud uživatel neodpoví.
9. **Druhé schování splashe / zapomenuté schování** — každá cesta (opona, bez opony,
   chyba databáze) splash schová právě jednou; nová startovní cesta musí taky.
10. **Práce se souhlasem za `awaitStartupComplete()`** — na prvním spuštění se otevře před okny.
    Patří za `awaitConsentComplete()` nebo za `runStartupSequence()`.

---

## Testování

```typescript
// src/services/startup/__tests__/startupOrchestrator.test.ts (10 testů)
✅ striktní sekvenčnost — krok B nezačne, dokud A nedoběhne
✅ idempotence — shouldRun()===false přeskočí (resume po force-quit)
✅ prep-timeout ANO, present-timeout NE („pomalý uživatel neposune sekvenci")
✅ reklamy + Crashlytics běží i když je consent formulář přeskočen
✅ rozšiřitelnost — 3. mock-krok nic nerozbije
✅ awaitStartupComplete resolvne i pozdnímu čekateli

// src/services/startup/__tests__/launchCurtain.test.ts (10 testů)
✅ opona jen 1× denně a nikdy před dokončeným úvodem; chyba úložiště = bez opony
✅ brána s pamětí + pojistka (fail-open)
✅ žádný krok se ani nezeptá, dokud opona neskončí; čekání na snímek až po ní
✅ sdílený orchestrátor má oponu ve své app-ready bráně (zapojení v index.ts)

// src/services/startup/__tests__/consentTiming.test.ts, src/components/startup/__tests__/ConsentAfterIntro.test.tsx
✅ první spuštění: appka hned, okna až na znamení, závislá práce až po odpovědi; jindy okna první
✅ nečitelné úložiště = okna první; spustí se jen jednou
✅ klidná chvíle: ne při úvodu, na jiné stránce, pod sheetem, oknem, panelem ani klávesnicí; odpočet začíná znovu
✅ `adConsentStep.test.ts`: co se vyzvedlo během úvodu, se použije; neúspěch se zopakuje

// src/services/database/__tests__/init.test.ts (6 testů)
✅ inicializace, všechny tabulky, WAL, foreign keys, stejná instance, zápis+čtení
```

**Jádro je čistě testovatelné**: `createStartupOrchestrator(pipeline, { waitForAppReady })`
nemá žádné nativní importy — pipeline i app-ready gate se injektují.

> ⚠️ **Limit testů**: mock `expo-sqlite` otevírá při každém otevření novou
> `:memory:` databázi, takže **force-quit / selhání-větve DB migrací se v testech
> vyvolat nedají**. Jejich správnost stojí na strukturální jasnosti (publish-after-success,
> transakční atomicita, `OR IGNORE`) — o to pečlivěji je při změnách kontroluj ručně.

---

## Co se NESMÍ rozbít

- ATT flow + UMP souhlas (včetně „Manage options" / partneři)
- Pořadí ATT → UMP → analytics → `app_open`
- Zapnutí Crashlytics po consent flow (privacy-first pořadí)
- Úvod (uvítání s jazykem/vzhledem, autostart + resume) za bariérou; na prvním spuštění PŘED okny o datech
- Žádný banner, dokud není známá odpověď na okna
- ModalQueue invariant: **jedno okno na obrazovce v jeden okamžik**
- Fail-open princip: jeden rozbitý krok nikdy nesmí zablokovat spuštění appky
- Opona: nikdy přes ATT/UMP/úvod, nikdy dvakrát za den, nikdy při prvním spuštění

---

## Device scénáře (po každé změně startu)

1. **Čistá instalace** → uvítání úvodu → kroky (dotaz na oznámení na konci) → Home → asi 5 s klidu →
   ATT → UMP (i „Manage options", i pomalé klikání) → banner. **Nikdy dvě okna přes sebe.** Kdo mezitím
   něco otevře, dostane okna až po návratu na záložku.
2. **Force-quit během ATT promptu, nebo dřív než se zeptal** → další start se zeptá před naším UI.
3. **Letadlový režim** → UMP `prepare()` vyprší → fail-open, appka plně funkční
   offline (local-first).
4. **Smazání + reinstalace** → čistý stav, žádný crash, tutoriál se spustí znovu.
   Opona se ten den neukáže.
5. **Opona** (druhý den po úvodu, studený start) → splash plynule přejde v oponu (žádné
   bliknutí, S se nepohne), noc se zvedne, Domov se poskládá. Ťuknutí přeskočí. Druhý
   studený start téhož dne = bez opony. Návrat z pozadí = bez opony. Snížený pohyb = hned
   Domov. **Android 12+**: systémový splash kreslí ikonu po svém — ověřit, že S nepovyskočí.

---

**GOLDEN RULE**: *„Jedno okno v jeden okamžik, striktně za sebou. Timeout jen na
přípravu — nikdy na uživatele. Nepodmíněná práce (reklamy, Crashlytics) běží vždy.
Naše UI až za bariérou — a poprvé nejdřív přivítat, potom se ptát."*

---

*Tento průvodce je závazná reference pro veškerou práci na startu aplikace.
Vznikl konsolidací specifikace z `projectplan.md` a ověření kódu při super auditu
Fáze 10 (2026-07-20).*
