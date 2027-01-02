# Trofeje (Achievements) – průvodce

*Přepsáno 2026-12-13 po přestavbě trofejí E29 (katalog 51). Starší verze žije v historii gitu.*

## 🏃 CO TOHLE OBSAHUJE

- Jak trofeje fungují: katalog, kdy se kontrolují, jak se vyhodnocují, kde se ukládají a jak se slaví.
- Pravidla, která nesmíš porušit, a proč každé vzniklo.
- Síň trofejí, sbírky, úklid vyřazených trofejí, simulaci uživatelů.
- Přehled všech 51 trofejí pro majitele.

## 🔧 KDY TOHLE POUŽÍVAT

- Měníš nebo přidáváš trofej, její podmínku, XP nebo text.
- Řešíš „trofej se neodemkla“, „odemkla se moc brzy“ nebo „čísla v Síni nesedí“.
- Sahás na data, ze kterých trofeje čtou: návyky a jejich série, deník (⭐🔥👑), cíle, XP, věrnostní dny.
- Měníš oslavu trofeje nebo Síň trofejí. (Fronta oken a XP animace: `technical-guides:Gamification-UI.md`;
  XP a úrovně: `technical-guides:Gamification-Core.md`.)

---

## Proč tenhle systém existuje

Trofej je dlouhodobá odměna: říká „tohle jsi dokázal“. Funguje jen tehdy, když jí uživatel věří – když
přijde za skutečný výkon, ve chvíli, kdy ho vidí i jinde v appce (série na kartě návyku = série v trofeji),
a když vzácnost něco znamená. Přestavba E29 (schválená 2026-10-31, `achievements-rework-plan.md`) proto
zkrátila katalog ze 75 na 51 trofejí a přiřadila vzácnost podle času, který trofej stojí:

| Vzácnost | Kdy ji typický uživatel získá | XP | Jak se ukáže | Počet |
|---|---|---|---|---|
| Common | první týden | 50 | tiché oznámení | 8 |
| Rare | týdny | 100 | tiché oznámení (delší) | 15 |
| Epic | měsíce | 200 | velké okno | 14 |
| Legendary | půl roku a déle | 500 | velké okno | 14 |

První den jde získat jen běžná trofej – i přehnaně aktivní uživatel (hlídá simulace, viz Testování).

---

## 🚨 KRITICKÁ PRAVIDLA

### 1. Katalog je jediný zdroj a XP určuje vzácnost

```typescript
// ✅ CORRECT – XP vždy z vzácnosti, počty z katalogu
xpReward: ACHIEVEMENT_XP_REWARDS[AchievementRarity.EPIC],   // 200 XP
roomCount(all).total                                       // = CORE_ACHIEVEMENTS.length
// ❌ WRONG – vlastní částka u jedné trofeje, „/51“ napsané v kódu nebo v textu
xpReward: 750,
```
**Proč:** vzácnost je jediná řeč, kterou uživatel vidí (barva, oslava). Když dvě epické trofeje platí jinak,
vzácnost lže. Před E29 platily trofeje 75/125/750/1500/2000 XP. Katalog: `src/constants/achievementCatalog.ts`;
hlídá `src/constants/__tests__/achievementCatalog.test.ts` (počty 8/15/14/14, XP, texty v EN/DE/ES).

### 2. Vyřazené id se nikdy nevrací a počítá se jen to, co katalog zná

```typescript
// ✅ CORRECT
AchievementStorage.getUserAchievements()   // → onlyKnownTrophies(): přeskočí neznámá id, vzácnosti z katalogu
AchievementStorage.getUnlockEvents()       // → jen události trofejí z katalogu
// ❌ WRONG – délka uloženého seznamu, by_rarity z achievement_stats_cache, „oživené“ vyřazené id
```
**Proč:** E29 vyřadila 24 trofejí (`RETIRED_TROPHY_IDS`) a změnila vzácnosti (Century Club byla epická, teď
je vzácná). Uložená data starších verzí ta id i staré počty mají. Staré id s novým významem by odemklo
trofej, kterou uživatel nezískal; zastaralý počet by rozbil počítadlo, Trophy Collector i sbírky.

### 3. Každý `source` v katalogu musí mít výpočet

```typescript
// ✅ CORRECT – nový source dostane case v AchievementIntegration (count / streak dispatcher)
// ❌ WRONG – source, který spadne do `default: return 0`
```
**Proč:** v červenci 2026 se ~35 podmínek nikdy nemohlo splnit – jejich source nikdo nepočítal
(⭐🔥👑 počty, série s aktivitními názvy, procenta). Chyba byla tichá: trofej jen věčně ukazovala 0 %.
Hlídá `src/services/__tests__/achievementEvaluation.test.ts` – jeden test na každou trofej katalogu.

### 4. Počty ze stavu úložiště, ne z XP transakcí

```typescript
// ✅ CORRECT
'goal_completion'  → getCompletedGoalsCount()      // status 'completed' (+ stáří cíle, pravidlo 5)
'habit_completion' → getHabitCompletionsCount()    // skutečné řádky splnění
'journal_entry'    → getTotalJournalEntries()      // všechny zápisy
// ❌ WRONG – počítat kladné XP transakce
```
**Proč:** odškrtnutí nebo vrácení zapíše zápornou transakci, kterou počet nikdy neodečetl – legendární
„Achievement Unlocked“ šla vytočit opakovaným splněním jednoho cíle. A bonusové zápisy deníku 4–13 nesou
jiný zdroj XP, 14+ žádný. (`habit_creation` je záměrně kumulativní – „vytvořeno celkem“, i smazané.)

### 5. Splněný cíl se počítá, až je starý aspoň týden

```typescript
// ✅ CORRECT – AchievementIntegration.getCompletedGoalsCount()
goal.status === 'completed' && isGoalOldEnoughForTrophies(goal.createdAt, today())
// ❌ WRONG – každý splněný cíl / stáří měřené v okamžiku splnění
```
**Proč:** jinak jde „splnit“ cíl o hodnotě 1 za pár vteřin a vybrat Goal Getter až Achievement Unlocked
během minuty (Petr 2026-10-31). Stáří se měří **dnes** v kalendářních dnech: cíl splněný 2. den se započítá
v den, kdy mu je 7 dní (Petr 2026-12-12). Týká se jen 4 trofejí za splněné cíle (Goal Getter 1, Dream Fulfiller 3,
Goal Champion 5, Achievement Unlocked 10) a jejich popisy to říkají. **XP za cíl se nemění** – tuhle funkci
čtou jen trofeje. Cíl bez čitelného data založení se počítá (jen stará data). Pravidlo:
`src/services/achievements/goalAge.ts` (`GOAL_TROPHY_MIN_AGE_DAYS = 7`).

### 6. Série návyku = nejlepší série v NAPLÁNOVANÝCH dnech, stejná jako v detailu návyku

```typescript
// ✅ CORRECT – AchievementIntegration.getMaxHabitStreak()
applySmartBonusConversion(habit, completions)   // src/utils/smartBonusConversion.ts (pravidlo záchran)
  → dayStatuses(...) → planStreaks(...).best    // src/screens/habits/habitListLogic.ts
// ❌ WRONG – vlastní počítání po kalendářních dnech v trofejích
```
**Proč:** do 2026-12-13 počítaly trofeje sérii vlastním výpočtem, který **nikdy nepřesáhl 2** – Weekly Warrior,
Habit Streak Champion, Monthly Master, Centurion a návyková část Triple Crown nešly získat. Kalendářní dny by
navíc návyku Po/St/Pá nikdy nedovolily 7. Uživatel vidí sérii v plánovaných dnech (`Habits.md`, E6): splněný
nebo zachráněný plánovaný den +1, vynechaný ji ukončí, dny mimo plán a pauza ji nepřeruší. Bere se
**nejlepší** série: trofej odměňuje, že jsi tam došel, a postup v Síni po přerušení neklesá.
Výpočet prochází celou historii všech návyků, proto se jeho výsledek **sdílí**: jedna kontrola se ptá až 6× za
sebou, a dokud se nezmění data návyků (otisk 4 tabulek `HABIT_DATA_FINGERPRINT_SQL`) ani den, počítá se jednou
(nejvýš 5 s, `streakMemo`). Návyk s menším počtem splnění, než je dosud nejlepší série, se přeskočí.

### 7. Jedna akce = jedna oslava

```typescript
// ✅ CORRECT – AchievementContext sbírá trofeje jednoho okamžiku (400 ms) → routeTrophyBatch → JEDEN moment
// ❌ WRONG – okno za každou trofej, nebo vlastní okno pro kombo trofejí
```
**Proč:** dřív jedna akce otevřela tři okna za sebou a uživatel je odklikával. Podrobně v sekci Oslava.

### 8. Tajná trofej je tajná všude, dokud není odemčená

```typescript
// ✅ CORRECT
const name = isHiddenTrophy(x) ? t('achievements.room.secret') : t(x.achievement.nameKey);
// ❌ WRONG – skutečné jméno v hledání, v popisku pro čtečku nebo na věrnostní cestě
```
**Proč:** kouzlo tajné trofeje je překvapení. Revize E19 našla únik tam, kde ho nikdo nečekal – věrnostní
cesta četla jméno i cíl tajné `loyalty-master`. Tajné jsou 4: Triple Crown, Ultimate SelfRise Legend,
SelfRise Legend, Loyalty Master (`isSecret` v katalogu).

### 9. Bonus sbírky je vyplacený, když existuje jeho XP transakce

```typescript
// ✅ CORRECT – transakce se source_id `trophy_collection:<id>` JE platba
// ❌ WRONG – zvláštní příznak „vyplaceno“ v AsyncStorage nebo jiné tabulce
```
**Proč:** transakce se zapíše atomicky s XP a reset dat smaže obojí, takže se stav „vyplaceno“ nemůže
rozejít s XP. Trofeje se neodebírají (ani vyřazené – XP zůstává), takže se bonus nikdy nevrací.

### 10. Věrnostní milníky se odvozují z katalogu

```typescript
// ✅ CORRECT
LoyaltyService.LOYALTY_MILESTONES   // = trofeje se source 'loyalty_total_active_days', seřazené podle dnů
// ❌ WRONG – druhý ručně psaný seznam milníků s vlastními XP a názvy
```
**Proč:** dřív žily dva seznamy vedle sebe s jinými XP; vyřazení trofeje v jednom nechalo ve druhém milník,
který nic neodemkne.

### 11. V úložišti trofejí `require()`, ne `await import()`

```typescript
// ✅ CORRECT
const { GamificationService } = require('./gamificationService') as typeof import('./gamificationService');
// ❌ WRONG
const { GamificationService } = await import('./gamificationService');
```
**Proč:** v Jestu dynamický import padá; služby trofejí chyby polykají, takže test tiše dostane 0 nebo prázdná
data a hlídá vzduch. Tak se v E29e málem schovala série cílů v simulaci. Platí pro `achievementStorage.ts`
a `achievementIntegration.ts`.

---

## Jak to funguje

### Katalog

`src/constants/achievementCatalog.ts` – `CORE_ACHIEVEMENTS` (51) a `RETIRED_TROPHY_IDS` (24). Každá trofej má
`id` (kebab-case, nikdy znovu nepoužité), kategorii (habits 5, journal 17, goals 5, consistency 6, mastery 8,
special 10), vzácnost, `xpReward` = vzácnost, `isSecret`, klíče textů a podmínku:

| `type` | Co znamená | Příklad |
|---|---|---|
| `count` | počet za období (`timeframe`) | Century Club – 100 splnění návyků |
| `streak` | série dní | Grateful Heart – 10 dní deníku v řadě |
| `value` | největší hodnota | Deep Thinker – zápis o 200+ znacích |
| `level` | úroveň | Level Up – úroveň 10 |
| `combination` | všechny podpodmínky naráz | Triple Crown – 14 dní série ve všech třech oblastech |

Texty: `achievements.*` v `src/locales/{en,de,es}` – názvy i popisy jsou přeložené, anglicky zůstávají jen
názvy vzácností (Common, Rare…). Popis říká přesně to, co výpočet počítá (série = u jednoho návyku, ⭐🔥👑 =
den se 4+/8+/13+ zápisy). Nová
trofej = katalog + texty ve 3 jazycích + výpočet jejího `source` (pravidlo 3) + řádek v přehledu níže.

**Prsten (E33, 2026-12-23):** běžné a vzácné mají hladký prsten, **epické a legendární prsten z broušeného krystalu**
(`CrystalRing`, obrázky ze `scripts/render-crystal.py`), v síni i ve velkém okně. Emoji uvnitř zůstává.

**Obrázek (`icon`):** emoji v prstenu vzácnosti (`TrophyMedal`) – Petrova volba 2026-12-13 (E31a) proti
vlastním medailím. Každá trofej má **jiné** emoji a žádná nenese ⭐🔥👑🏆 (to jsou ikony appky, E24) – hlídá
`achievementCatalog.test.ts`. Jen emoji z Unicode ≤ 9 (Android 7 z nich jiné neumí a ukázal by čtvereček);
série jedné rodiny (hvězdy, plameny, koruny) mají příbuzné obrázky, stupeň říká prsten.

### Kdy se trofeje kontrolují

Appka trofeje kontroluje po akci uživatele, ne průběžně:

| Spouštěč | Kde | Co zkontroluje |
|---|---|---|
| Vytvoření návyku / cíle | `HabitsContext` / `GoalsContext` (`runBatchAchievementCheck`) | všechny |
| Každé připsané XP | `GamificationService.addXP` → `queueCheckAfterXPAction` (fronta níže; v Jestu vypnuté) | trofeje související se zdrojem XP |
| Start appky | `appInitializationService` → `checkLoyaltyAchievements` | věrnostní |
| Otevření Síně trofejí | `useTrophyRoom` → `dueForUnlock` | jen zamčené se 100 % |

XP za trofeje (`ACHIEVEMENT_UNLOCK`) další kontrolu nespouští (ochrana proti smyčce). Trofej, jejíž podmínka
se splní bez akce (cíl dozraje na 7 dní, laťka klesla pod to, co uživatel má), se odemkne při nejbližší akci
nebo při otevření Síně.

**Jedna kontrola na sérii akcí (E33b, 2026-12-24).** Petr: „čím více jsem označoval návyky, tím více se aplikace
sekala“. Jedna kontrola čte celou historii a dřív běžela po každém ťuknutí znovu, uprostřed animací. Teď:
- `achievements/checkQueue.ts` počká, až se akce na 0,7 s utiší (nejdéle 3 s od první), a pro každý zdroj XP
  pustí **jednu** kontrolu. Podmínky čtou uložený stav, takže jedna kontrola po pěti odškrtnutích vidí všech pět.
  Co přijde během běhu, čeká na další. Fronta žije jen v paměti: při odchodu z appky (`background`) se pustí hned (`flush`).
- `AchievementIntegration.withSharedReads` – v rámci jedné kontroly se každá tabulka načte **jednou**.
  Nová podmínka čte přes `allHabits()`, `allCompletions()`, `allEntries()`, `journalStreak()`, `allGoals()`,
  `allTransactions()`, nikdy přímo `this.habitStorage.getAll()`. Sdílené pole se nemění na místě (před `sort`
  kopie). Mezi kontrolami se nepamatuje nic.
  **Kontroly se nepřekrývají, střídají se** (fronta, ta na pozadí, `runBatchAchievementCheck` i pokrok pro Síň trofejí):
  kdo by se přidal k běžící, posoudil by nové odškrtnutí podle starších tabulek a trofej by přišla až s další akcí
  (2026-12-25). Proto `withSharedReads` nikdy nevolej zevnitř kontroly – čekala by sama na sebe.
  Nejdelší série návyku se uvnitř kontroly počítá z jejích tabulek; paměť na pár sekund (`streakMemo`) platí jen mimo ni.
- Zápis pokroku (`updateAchievementProgress`) je jeden příkaz a odemčení nikdy nemění.
- Testy: `checkQueue.test.ts`, `achievementSharedReads.test.ts`.

### Vyhodnocení

`AchievementService.evaluateCondition` podle `type` zavolá `AchievementIntegration`, která čte skutečná data:
návyky a jejich splnění (`getHabitStorageImpl`), deník (`getGratitudeStorageImpl`; ⭐🔥👑 počty ze stavu série),
cíle (`getGoalStorageImpl` – vždy přes tyhle pomocníky, nikdy `new GoalStorage()`), XP transakce, věrnostní dny
(`LoyaltyService`). Postup v Síni počítá `calculateAllProgressRealTime()` stejnými funkcemi, takže 100 % v Síni
= splněná podmínka.

**Výpočty, u kterých na detailu záleží** (audit 2026-12-13, testy v `achievementEvaluation.test.ts`):

| Trofej | Co se počítá |
|---|---|
| Progress Tracker, Triple Crown (cíle) | dny v řadě, kdy XP za pokrok v cílech dá **v součtu víc než 0** – zápis i bližší měření ano, zápis vrácený přes Zpět (+35 −35) nebo odečet ne. Poslední série; data se porovnávají jako řetězce (`subtractDays`), ne přes `Date.parse` ± 24 h (to na západ od UTC skákalo o dva dny a série tam nikdy nepřesáhla 1 – test `goalProgressStreak.tz.test.ts` se kvůli tomu pouští ve vlastním procesu s `TZ`). |
| Persistence Pays | pauza = **3 celé dny** bez aktivity (po → pá); aktivita = jen to, co uživatel udělal (`COMEBACK_ACTIVITY_SOURCES`: návyk, bonus návyku, zápis, bonusový zápis, pokrok a splnění cíle). XP za trofeje, výzvu ani bonus za návrat pauzu nepřeruší a nezapočítá se. |
| Balance Master, Perfect Month | den, kdy existuje splnění návyku, zápis v deníku **a** záznam u cíle; Perfect Month bere posledních 31 dní („v jednom měsíci“). |
| Triple Crown | návyk = nejlepší série (pravidlo 6), deník = aktuální série, cíle = poslední série. Nevyžaduje, aby všechny tři běžely ve stejný den – proto text neříká „současně“. |

### Úložiště

SQLite (`USE_SQLITE_GAMIFICATION` natvrdo `true`): `achievement_progress` (stav a odemčení),
`achievement_unlock_events` (kdy a za kolik XP), `achievement_stats_cache` (už jen zápis, nikdo z něj nečte).
XP za trofeje leží v `xp_transactions` jako každé jiné XP. AsyncStorage větev zůstala jen jako pojistka
s ochranou při čtení.

**Úklid vyřazených (E29b):** `removeRetiredTrophies()` v `src/services/database/init.ts` při **každém** startu
databáze smaže řádky `RETIRED_TROPHY_IDS` z `achievement_progress` a `achievement_unlock_events` v jedné
transakci a zahodí `achievement_stats_cache`. Je idempotentní, levný a chytí i vyřazené id vrácené později
(obnova ze staré zálohy). Selhání start nezastaví – ochrana při čtení (pravidlo 2) platí dál.
- **XP se nemění:** co vyřazená trofej vyplatila, zůstává; stejně tak bonusy sbírek (i zrušené Time Master).
- **Zvednutá laťka:** kdo má Trophy Collector z doby, kdy stačilo 10 trofejí, má ji dál (Petr 2026-12-12).
- **Snížená laťka** (Balance Master 10 → 9): trofej se odemkne sama, jakmile se kontroluje – nejpozději v Síni.

### Oslava (E8 + L-8)

Služba hlásí trofeje po jedné (`achievementUnlocked`, k tomu `multipleAchievementsUnlocked`) a XP za celou
dávku platí jedním `addXP`. **`AchievementContext` sbírá události jednoho okamžiku (400 ms)** a
`routeTrophyBatch` (`src/services/moments/trophyBatch.ts`) z nich udělá **jeden moment**:
- epic / legendary v dávce → **jedno okno** (`TrophyWindow`, fronta `ModalQueueContext`, typ `achievement`)
  pro nejvzácnější, ostatní uvnitř („Also unlocked“), jedno číslo XP;
- jen common / rare → **tiché oznámení** u odznaku úrovně (`XpDisplay` → `NoteHost` přes `noteBus.ts`), drží
  2,6 s (rare 3,4 s), ťuknutí otevře Síň; čekající oznámení se slučují;
- otevře-li XP dávky novou kapitolu úrovní, jde trofej do **okna kapitoly** (L-8, `Gamification-UI.md`);
- **úvod:** závěr úvodu ukazuje získané trofeje sám (`first-habit`, `first-goal`, `first-journal`), žádné
  další okno nevyskočí;
- číslo XP = skutečně připsané (událost `xpGained` zdroje `ACHIEVEMENT_UNLOCK` přichází těsně před
  trofejemi, sběrač ji drží 1,5 s); kombo trofejí jede uvnitř momentu, vlastní okno nemá.

`TrophyWindow` (`src/components/achievements/TrophyWindow.tsx`) je `View` ve vrstvě oken, ne RN `<Modal>` –
nepere se s nativním dialogem a jiskry XP létají nad ním. Po „Continue“ vyletí přidržené XP do odznaku – **jen to, které
zaplatily trofeje tohoto okna** (`payers`, 2027-01-01); oznámení další trofeje z téhož ťuknutí si nechá svoje.
Medaile letí k tlačítku trofejí **jen na Domů**, kde tlačítko je; jinde se v okně usadí.
- **Tlačítko je vidět vždycky** (`trophyStage.ts`, test, 2026-12-29): medaile stojí ve třetině obrazovky; vyšší panel ji
  posune nahoru, nejvýš tak, aby se nadpis nedostal pod hodiny; co se nevejde ani pak, posouvá se nad tlačítkem.
  Dřív na malém iPhonu s velkým písmem (německy skoro i s běžným) skončilo tlačítko pod okrajem a jinak zavřít nešlo.

### Trofej v ruce (B4, 2026-12-29)

Odemčená trofej se ve svém listu a ve velkém okně **naklání pod prstem a leskne se** (`TiltMedal.tsx`). Styl medailí je
Petrova volba a nemění se: přidává se jen pohyb a světlo.

- **V klidu se nepřidává nic.** Shader (`medalShine.ts`) počítá pět lamp kolem medaile a maluje jen *rozdíl* proti klidu.
  `medalShine.test.ts` ho opravdu vykreslí a v klidu musí být každý bod průhledný.
- **Broušený prsten:** kam která ploška míří, je v obrázku `ring-*-cuts.png` a v seznamu `medalFacets.ts`. Obojí píše
  `scripts/render-crystal.py` ze stejné geometrie jako prsten – prsten a mapa se mění **vždycky spolu**. Tři nejjasnější
  plošky dostanou jiskru; její jas se počítá od čtvrté, takže při přeskoku na jinou plošku je zrovna zhasnutá.
- **Hladký prsten** (běžné a vzácné) má lesk spočítaný bez obrázku. Znak leží pod sklem, přes které přejede šikmý odlesk,
  a vznáší se kousek nad medailí (`lift` v `TrophyMedal`; na zdi se nepoužívá, tam zůstává obyčejný text).
- **Kdo neví, že jde vzít do ruky, to uvidí:** v listu se jednou zhoupne (`sway="once"`), ve velkém okně se houpe pořád
  (`"always"`; nahradilo bílý pruh, který jezdil přes znak).
- Naklání se **pryč od místa, kde se tiskne**, nejvýš o 24° (`MOST_TILT`), a po puštění se vrátí pružinou.
- **Stažení listu dolů patří listu**, i když začne na medaili (`failOffsetY(10)` a do stran od 6 bodů, list bere
  tah od 12; test). Tah do 30° od svislice zavírá list, šikmější naklání: 4 body braly i křivý tah dolů,
  10 nechalo listu i tah pod 45°.
- První dotek ve velkém okně pořád přeskočí příjezd (`onTouch`).
- **Na bílém podkladu nesmí nic zbělat docela:** čistě bílá ploška vypadala jako díra v prstenu a bílý odlesk na bílé
  jako vybledlý znak. Proto má světlý režim vlastní míru (`ON` v `medalShine.ts`): záblesk nejvýš 45 %, sklo i trochu
  tmavne a střed jiskry je jen bod (test to měří na skutečném prstenu).
- Při náklonu je vidět **hrana** medaile (kopie jejího tvaru vzadu v barvě `rarity.*.cut.edge`); v klidu je schovaná.
- Telefon, který shader neumí, nechá medaili bez světla (`MedalLight.test.tsx`): knihovna tam vyhodí chybu, nevrací null.
- `sparksOf` běží v každém snímku na UI vlákně: jen čísla v jedné řadě (`facetsAtRest`), žádné objekty.
- **Omezený pohyb:** nehoupe se ani nenaklání, na prst odpovídá jen světlo.
- Zamčená a tajná trofej zůstává plochá: za světlem se jde.

### Síň trofejí (E19)

Obrazovka `/achievements` = `TrophyRoomPage` (`src/components/achievements/`). Shora: počet a vzácnosti,
Nedávné, **police „Your months“** (kameny měsíčních výzev, „See all“ vede do místnosti `/months`; `technical-guides:Monthly-Challenges.md` → „Kámen měsíce“),
Blíží se, Sbírky, Věrnostní cesta, zeď všech trofejí s hledáním a filtry, list trofeje (`TrophySheet`,
spodní list). Pravidla: `src/services/achievements/trophyRoom.ts`, data: `useTrophyRoom`.
- **Zpět tahem jen od levého kraje** (`BACK_FROM_EDGE` v `app/_layout.tsx`, test): v listu měsíce se krystal otáčí prstem
  a iOS 26 bere jako „zpět“ tah doprava odkudkoli, takže otočení zavřelo celou Síň.
- **Datum odemčení** = první událost odemčení. Trofej odemčená dřív, než appka data ukládala, je bez data.
- **Nadpis zdi bez počtu:** jen při hledání nebo filtru ukáže „12 shown“ (`shown`). „51 z 51“ vedle „23/51“
  odemčených se četlo jako postup.
- **Hledání vyjede nahoru** (`useSearchOnTop.ts`, test, 2026-12-28): řádek stojí hluboko ve stránce, a tak si s kurzorem
  stoupne pod horní řádek a nálezy jsou vidět nad klávesnicí. Android ho nechal pod klávesami, iPhone ho posadil těsně
  nad ně a z nálezů nebylo vidět nic. Stránka se přitom nezkrátí (`minHeight`), i když se najde jediná trofej – jinak by
  se s každým písmenem svezla zpátky. `automaticallyAdjustKeyboardInsets` sem nepatří. Počet nálezů stojí hned **vedle
  nadpisu**: na konci jeho řádku je v tu chvíli křížek stránky. Psaní začne po ťuknutí kamkoli do políčka (`FieldBox`).
- **„Kdy“:** dnes / včera / 2–6 dní / týdny (7–34 dní) / starší = datum (`whenUnlocked`).
- **Blíží se** = zamčené s průběhem > 0, nikdy tajná; bez nich sekce není. Popis až na **3 řádky** (na malém telefonu je němčina potřebuje; jeden
  řádek usekl i krátké podmínky).
- **Věrnostní cesta:** číslo = `LoyaltyService.getLoyaltyData().totalActiveDays`; dosažená zastávka = odemčená trofej.
- **Obnova:** při návratu na obrazovku a po `achievementUnlocked`; otevřený list drží id, takže ukáže čerstvý stav.
- **Splněná, ale zamčená (E29d):** `dueForUnlock` = zamčené se 100 %. Místnost je po načtení pošle do
  `runBatchAchievementCheck({ achievementIds, forceUpdate: true })` bez čekání; odemknou se s běžnou oslavou
  a událost místnost obnoví. Podmínka, která ve skutečnosti splněná není, zůstane zamčená – bez odemčení
  žádná událost, takže žádná smyčka.
- Texty `achievements.room.*` (EN/DE/ES); názvy vzácností zůstávají anglicky.

### Sbírky

`src/constants/trophyCollections.ts` – jediný zdroj pro obrazovku i výplatu. Bonus vyplácí
`TrophyCollectionService.payCompletedCollections()`, volaná z `AchievementService.updateUserAchievements`
(tudy projdou všechny cesty odemčení); kdo sbírku dokončil dávno, dostane bonus při další kontrole.
E29: Time Master zrušena (vyplacený bonus zůstává), Epic Hunter má `loyalty-century-user`. Každé id ve sbírce
musí být v katalogu (test).

---

---

## ⚠️ NEBEZPEČNÉ ZÓNY

- **Tiché nuly.** `AchievementIntegration` i `calculateAllProgressRealTime` chyby polykají a vrací 0 / `{}`.
  Rozbitý výpočet se neprojeví pádem, ale trofejí, která se nikdy neodemkne (Síň pak ukáže 0 % a skryje
  „Blíží se“). Po každé změně výpočtu spusť simulaci a `achievementEvaluation.test.ts`.
- **Vlastní výpočet série nebo počtu.** Cokoli, co uživatel vidí jinde (série návyku, počet zápisů, stav cíle),
  musí trofej číst ze stejného pravidla. Dva výpočty se rozejdou – přesně tak vznikla série „max 2“.
- **Pravidlo záchran** (`src/utils/smartBonusConversion.ts`) sdílí obrazovky návyků i trofeje. Změna v něm
  změní série na kartách, v detailu i v trofejích naráz.
- **Změna podmínky existující trofeje.** Zvednutá laťka: kdo trofej má, má ji dál. Snížená: odemkne se sama
  při nejbližší kontrole. Změna významu: nová trofej s novým id, staré id do `RETIRED_TROPHY_IDS`.
- **Vyřazení trofeje** = id do `RETIRED_TROPHY_IDS`, smazat texty ve 3 jazycích, projít sbírky
  (`trophyCollections.ts`) a demo data (`marketingDemoDataService.ts`). Úklid pak proběhne sám při startu.
- **Datum a stáří.** Stáří cíle i série se počítají v místních kalendářních dnech (`today()`,
  `formatDateToString`); `toISOString()` (UTC) posune den kolem půlnoci.
- **`getMaxHabitStreak` prochází každý den od vzniku každého návyku.** 15 návyků × 2 roky: původně 231 ms
  v Node na jedno volání (na telefonu násobky, a kontrola se ptá až 6×), teď ~100 ms a jednou za kontrolu
  (sdílený výsledek, zrychlené pravidlo záchran). Nové čtené tabulky návyků musí přibýt do otisku
  `HABIT_DATA_FINGERPRINT_SQL`, jinak se sdílí zastaralý výsledek.
- **Souběh kontrol.** Akce, kontrola po XP a Síň trofejí mohou běžet naráz. Odemčení hlídá databáze:
  `storeUnlockEvent` vrátí `true` jen tomu, kdo řádek skutečně změnil (`UPDATE … WHERE unlocked = 0`
  i `INSERT OR IGNORE` kontrolují `changes`); jen ten vyplatí XP a ukáže oslavu.
- **„XP earned“ v Síni** = součet XP katalogu za odemčené trofeje (`roomCount`). U trofejí odemčených před E29
  za jinou částku se liší od skutečně vyplaceného – vědomě ponecháno (týká se jen několika uživatelů z doby
  před přestavbou).
- **Hlavička zdi v Síni** je prvek v `ListHeaderComponent`, ne komponenta (jinak hledání ztrácí kurzor);
  buňka zdi má přesnou šířku čtvrtiny; na zdi se nic neanimuje po buňkách (slabší Android).

---

## Testování

| Test | Co hlídá |
|---|---|
| `src/services/__tests__/trophySimulation.test.ts` | 3 typy uživatelů × 30 dní přes skutečná úložiště, XP, věrnost a kontrolu trofejí: první den jen běžné, žádná záplava (≤ 6 za den, ≤ 3 neběžné), žádná legendární v 1. měsíci, cíl 1. dne → trofej 8. den, série 7/21/30, Po/St/Pá návyk se záchranou, sdílený výsledek série |
| `src/services/__tests__/achievementEvaluation.test.ts` | každá trofej katalogu má živý výpočet; počty ze stavu úložiště; pauza a aktivity u Persistence Pays; série pokroku v cílech bez vrácených zápisů |
| `src/services/__tests__/goalProgressStreak.tz.test.ts` | série pokroku v cílech v Los Angeles a Tokiu (spouští sám sebe s `TZ`, ~5 s na pásmo) |
| `src/constants/__tests__/achievementCatalog.test.ts` | 51 trofejí, 8/15/14/14, XP = vzácnost, texty EN/DE/ES, vyřazené se nevrací |
| `src/services/__tests__/retiredTrophies.test.ts` | úklid nad daty staré verze, XP beze změny, opakované spuštění, ochrana při čtení |
| `src/services/achievements/__tests__/goalAge.test.ts` | stáří cíle (hranice 7 dní, místní den) |
| `src/services/achievements/__tests__/trophyRoom.test.ts` | pravidla Síně, `dueForUnlock` |
| `src/services/__tests__/trophyCollections.test.ts` | sbírky: id v katalogu, výplata jednou i při souběhu |
| `src/services/__tests__/storageSplitBrain.test.ts` | trofeje čtou stejné úložiště, do kterého appka píše |
| `src/services/moments/__tests__/trophyBatch.test.ts` | jedna akce = jeden moment |
| `src/services/__tests__/trophyUnlockOnce.test.ts` | dvě kontroly naráz odemknou trofej jednou (jedno XP, jedna oslava) |
| `src/components/achievements/__tests__/medalShine.test.ts` | světlo trofeje kreslené skutečným enginem: v klidu nic, jiskra nikdy viditelně nepřeskočí, na bílém listu žádná ploška nezbělá, shader nemá seznamy |
| `src/components/achievements/__tests__/TiltMedal.test.tsx` | první dotek, směr náklonu, návrat, stažení listu, omezený pohyb |
| `src/components/achievements/__tests__/MedalLight.test.tsx` | telefon, který shader neumí, nespadne; velikost světla podle prstenu |
| `src/utils/__tests__/smartBonusConversion.test.ts` | zrychlené pravidlo záchran = původní na 3 000 náhodných historiích |

Simulace běží nad skutečnou SQLite a mění jen datum (`jest.useFakeTimers` jen pro `Date`); úložiště si drží
spojení, proto se mezi uživateli tabulky vrací do stavu čerstvé instalace, nezavírají se.

---

## Co se NESMÍ rozbít

- První den jen běžné trofeje; úvod končí přesně třemi (First Steps, First Vision, First Reflection).
- Série v trofeji = nejlepší série, kterou uživatel vidí v detailu návyku.
- Splněný cíl se do trofejí započítá až po 7 dnech; XP za cíl tím nedotčené.
- Vyřazené trofeje se nikdy neukážou ani nezapočítají; XP, které vyplatily, zůstává.
- XP každé trofeje = její vzácnost; bonus sbírky se vyplatí právě jednou.
- Tajná trofej nikde neprozradí jméno ani cíl, dokud není odemčená.
- Jedna akce = jedna oslava.
- Trofej v klidu vypadá v listu i v okně stejně jako na zdi.

---

## Device scénáře

1. **Nová instalace** (ověřeno 2026-12-13, Android): úvod → návyk, cíl, vděčnost, odškrtnutí → závěr ukáže
   3 trofeje, žádné další okno; Síň 3/51, 3/8 Common, 150 XP.
2. **Stávající uživatel po aktualizaci** (ověřeno 2026-12-12): data staré verze + vyřazené trofeje → po startu
   jen trofeje katalogu, XP beze změny, Síň s novými vzácnostmi.
3. **Snížená laťka / splněno bez akce:** smazat odemčení Balance Master v DB → otevřít Síň → odemkne se
   s datem „Today“ (ověřeno 2026-12-12).
4. **Série:** denní návyk 7 dní v řadě → Weekly Warrior; návyk Po/St/Pá → počítá jen plánované dny, sobota
   jako náhrada zachrání vynechanou středu.
5. **Cíl:** založit a splnit cíl hned → Goal Getter se neodemkne; 7. den po založení při libovolné akci ano.
6. **Síň:** hledání (kurzor zůstává; tajnou nenajdeš jejím jménem), filtry a řazení, list trofeje (zamčená
   s průběhem, odemčená s datem, tajná „?“), list sbírky, konec věrnostní cesty („?“), tmavý režim.
7. **Trofej v ruce** (ověřeno 2026-12-29 v simulátoru, světle i tmavě): list se otevře → medaile se jednou zhoupne a zatřpytí;
   prst po ní jede → naklání se za ním; puštěná se zhoupne zpět; tah dolů z medaile zavře list; s omezeným pohybem se
   hýbe jen světlo. Plynulost na skutečném telefonu a Android zatím nikdo neviděl.

---

## GOLDEN RULE

**Trofej musí říkat pravdu: přijde za skutečný výkon, ve chvíli, kdy ho uživatel vidí i jinde v appce,
a její vzácnost odpovídá času, který stála.**

---

# 📋 PŘÍLOHA: PŘEHLED VŠECH TROFEJÍ – PRO MAJITELE

*51 trofejí od E29 (2026-12-12). Odpovídá `src/constants/achievementCatalog.ts` a anglickým textům –
při změně katalogu upravit podle nich. 🔒 = tajná, dokud není odemčená.*

## Common – první kroky (8 × 50 XP)

| | Trofej | id | Co musí udělat |
|---|---|---|---|
| 🌱 | **First Steps** | `first-habit` | Create your very first habit and begin your journey to self-improvement |
| 🏗️ | **Habit Builder** | `habit-builder` | Create 5 different habits to diversify your personal development journey |
| 📝 | **First Reflection** | `first-journal` | Write your first gratitude journal entry and start practicing mindfulness |
| 🤔 | **Deep Thinker** | `deep-thinker` | Write a journal entry with at least 200 characters - show your thoughtfulness |
| 🎯 | **First Vision** | `first-goal` | Set your first goal and define where you want your journey to lead |
| ⚔️ | **Weekly Warrior** | `weekly-warrior` | Maintain a 7-day streak in any habit - prove your dedication |
| 🐣 | **First Week** | `loyalty-first-week` | 7 active days total - beginning of your loyalty journey |
| ✨ | **First Star** | `first-star` | Get your first star - a day with 4 or more journal entries |

## Rare – týdny (15 × 100 XP)

| | Trofej | id | Co musí udělat |
|---|---|---|---|
| 💯 | **Century Club** | `century-club` | Complete 100 habit tasks - join the elite ranks of consistent achievers |
| 🔗 | **Habit Streak Champion** | `streak-champion` | Achieve a 21-day streak with any single habit - building lasting change |
| 💝 | **Grateful Heart** | `grateful-heart` | Maintain a 10-day journal writing streak - consistency builds gratitude |
| ✅ | **Goal Getter** | `goal-getter` | Complete a goal that is at least a week old - your first big win |
| 📈 | **Progress Tracker** | `progress-tracker` | Make progress on goals for 12 consecutive days - consistency leads to success |
| 🛡️ | **Gratitude Guardian** | `journal-streaker` | Write in your journal for 25 consecutive days |
| 🚀 | **Level Up** | `level-up` | Reach level 10 "Beginner V" - you are growing stronger |
| ⚖️ | **Balance Master** | `balance-master` | Check off a habit, write in your journal and log goal progress on the same day - on 9 different days |
| 🏵️ | **Trophy Collector** | `trophy-collector-basic` | Unlock 15 trophies - you are building an impressive collection |
| 🌅 | **Persistence Pays** | `persistence-pays` | Come back after 3 or more days away and complete 7 activities - comeback champion |
| 💪 | **Two Weeks Strong** | `loyalty-two-weeks-strong` | 14 active days total - your dedication grows |
| 🗺️ | **Month Explorer** | `loyalty-month-explorer` | 30 active days total - exploring your potential |
| 🕯️ | **Flame Achiever** | `flame-achiever` | Earn 3 flames (days with 8+ entries) - days of intense gratitude and reflection |
| 🌟 | **Star Collector** | `star-collector` | Collect 25 stars (days with 4+ entries) - going the extra mile is becoming a habit |
| 💍 | **Crown Achiever** | `crown-achiever` | Earn 3 crowns (days with 13+ entries) - royal days of reflection |

## Epic – měsíce (14 × 200 XP)

| | Trofej | id | Co musí udělat |
|---|---|---|---|
| 📚 | **Journal Enthusiast** | `journal-enthusiast` | Write 200 journal entries - you are building a beautiful habit of reflection |
| 🧘 | **Gratitude Guru** | `gratitude-guru` | Achieve a 45-day journal writing streak - you are a master of daily reflection |
| 🏁 | **Goal Champion** | `goal-champion` | Complete 5 goals, each at least a week old - you are becoming a master of achievement |
| 📅 | **Monthly Master** | `monthly-master` | Reach a 30-day streak with any habit - you are truly building lasting habits |
| 🌈 | **Dream Fulfiller** | `goal-achiever` | Complete 3 goals, each at least a week old - you turn dreams into reality |
| 💎 | **Perfect Month** | `perfect-month` | Check off a habit, write in your journal and log goal progress on the same day - on 28 days within one month |
| 🔱 | **Triple Crown** 🔒 | `triple-crown` | Reach a 14-day streak in a habit, in your journal and in goal progress |
| 🥇 | **Trophy Master** | `trophy-collector-master` | Unlock 30 trophies - your trophy room is legendary |
| 🌿 | **Two Month Veteran** | `loyalty-two-month-veteran` | 60 active days total - experienced in personal growth |
| ⏳ | **Century User** | `loyalty-century-user` | 100 active days total - among the elite users |
| 🌻 | **Golden Bonus Streak** | `golden-bonus-streak` | At least 3 bonus entries a day, 18 days in a row - weeks of deep reflection |
| 💫 | **Star Champion** | `star-champion` | Collect 100 stars (days with 4+ entries) - extra gratitude is part of who you are |
| 🏮 | **Flame Accumulator** | `flame-accumulator` | Collect 10 flames (days with 8+ entries) - exceptional days of gratitude |
| 🦄 | **Crown Master** | `crown-master` | Collect 10 crowns (days with 13+ entries) - master of royal reflection |

## Legendary – dlouhá cesta (14 × 500 XP)

| | Trofej | id | Co musí udělat |
|---|---|---|---|
| 🏔️ | **Consistency King** | `consistency-king` | Complete 1000 habit tasks - you are the master of consistency |
| 🕊️ | **Eternal Gratitude** | `eternal-gratitude` | Maintain a 150-day journal streak - your gratitude practice is legendary |
| 🎖️ | **Achievement Unlocked** | `achievement-unlocked` | Complete 10 goals, each at least a week old - you are a legendary goal achiever |
| 🏛️ | **Centurion** | `hundred-days` | Reach a 100-day streak with any habit - join the elite ranks of habit masters |
| 🎓 | **SelfRise Expert** | `selfrise-expert` | Reach level 25 "Adept V" - you have mastered the fundamentals |
| 🏅 | **SelfRise Master** | `selfrise-master` | Reach level 50 "Specialist V" - you are a true master of self-improvement |
| 🐉 | **Ultimate SelfRise Legend** 🔒 | `ultimate-selfrise-legend` | Reach level 100 "Mythic V" - you have achieved the ultimate mastery of self-improvement |
| 🦁 | **SelfRise Legend** 🔒 | `legendary-master` | Achieve mastery in all areas: 10 goals completed, 500 habits done, 365 journal entries |
| 🦅 | **Half Year Hero** | `loyalty-half-year-hero` | 183 active days total - your commitment is legendary |
| 🎆 | **Year Legend** | `loyalty-year-legend` | 365 active days total - you have reached legendary status |
| 🌳 | **Loyalty Master** 🔒 | `loyalty-master` | 1000 active days total - you have achieved ultimate loyalty |
| 🌠 | **Star Legend** | `star-legend` | Collect 200 stars (days with 4+ entries) - a legend of extra gratitude |
| 🌋 | **Flame Champion** | `flame-champion` | Collect 50 flames (days with 8+ entries) - champion of deep reflection |
| 🏰 | **Crown Champion** | `crown-champion` | Collect 25 crowns (days with 13+ entries) - champion of royal gratitude days |

## 📊 Souhrn

- **Celkem**: 51 trofejí · 11 700 XP (bez bonusů sbírek)
- **Vzácnost = XP**: Common 50 · Rare 100 · Epic 200 · Legendary 500 (`ACHIEVEMENT_XP_REWARDS`), bez výjimek
- **Vyřazeno v E29**: 24 trofejí (`RETIRED_TROPHY_IDS`) – nesmí se vrátit
