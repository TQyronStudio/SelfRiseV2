# 🏠 SelfRise V2 — Home Technical Guide

**🏃 CO TOHLE OBSAHUJE:**
- **Co je „dnes“** na Home: jen návyky naplánované na dnešek, stejná pravidla jako záložka Návyky
- **Hrdina dne**: oblouk se sluncem, počet x/y, „+N XP dnes“, povzbuzující věta, oslava dokončeného dne
- **Pozdrav podle denní doby** (vlastní hranice 5 / 12 / 18 h, odděleně od barvy nebe)
- **Kompaktní hlavička** při rolování a pravidla plynulosti (P1–P3, P79)
- **Rychlé akce** a jejich odkazy `?quickAction=…`
- **Karta série deníku se záchranou** zamrzlé série přímo na Home (plamen, vločky → slunce, pruh chyb)
- **Statistiky návyků** (7 dní / 30 dní / Rok) a odkud berou čísla
- **Přehledy** (fakta posledních 4 týdnů) a **Pro tebe** (jedno doporučení naráz)
- **Pořadí sekcí** (uživatelovo, `HomeCustomizationContext`)
- **Nebezpečné zóny**: jak si Home rozbít

**🔧 KDY TOHLE POUŽÍVAT:**
- Saháš na `app/(tabs)/index.tsx` nebo cokoli v `src/components/home/`
- Měníš, co se na Home počítá jako „dnešní návyk“ nebo „hotovo“
- Přidáváš nebo přesouváš sekci Home, měníš přizpůsobení Home
- Řešíš zadrhávání při rolování Home nebo „slunce se točí, i když se nedívám“

*Stav: převod designu E11 běží po krocích. **E11b hotová** (2026-11-25): hrdina, pozdrav,
kompaktní hlavička, rychlé akce, dnešní návyky. **E11c hotová** (2026-11-25): karta série se
záchranou. **E11d hotová** (2026-11-25): statistiky návyků. **E11e** (2026-11-25): sedm sekcí, převod
uloženého rozložení, nový sheet přizpůsobení, Přehledy a Pro tebe. Ve staré podobě zbývá jen karta
výzvy měsíce (přijde v E17).*

---

## Proč tenhle systém existuje

Home je první obrazovka po otevření appky. Má odpovědět na jedinou otázku: **„Jak jsem na tom
dnes a jaký je další malý krok?“** Proto je nahoře jeden hrdina (dnešek jako cesta slunce po
obloze), hned pod ním další krok (rychlé akce, dnešní návyky) a teprve potom pomalejší
statistiky. Každé číslo je na obrazovce **jednou** (P60) – „x/y“ jen v hrdinovi a v kompaktním
titulku, série deníku jen ve své kartě, úroveň jen na odznaku (R-31).

Home nic nerozhoduje: co je naplánované, co je hotové a kolik XP padlo, říkají pravidla appky
(úložiště návyků, `GamificationService`). Home je jen čte.

---

## 🚨 KRITICKÁ PRAVIDLA

### Pravidlo 1: „Dnes“ = naplánované dnes, stejně jako v Návycích

```ts
// ✅ CORRECT – stejné funkce jako záložka Návyky
const planned = splitHabits(habits, today).planned;
const done = doneToday(habit.id, completions, today);

// ❌ WRONG – všechny aktivní návyky, nebo vlastní výpočet „hotovo“
const planned = habits.filter(h => h.isActive);
```

**Proč:** hrdina Home a karta „Dnes“ v Návycích musí ukázat stejné „x/y“. Návyk Po·St·Pá ve
čtvrtek v plánu není – kdyby ho Home počítala, uživatel by ve čtvrtek nikdy neměl hotovo.
Nenaplánované (bonusové) návyky na Home nejsou: odškrtnutí mimo plán je bonus nebo náhrada a to
rozhodnutí patří do Návyků, kde jsou jeho pravidla vidět (rozhodnutí E11, 2026-11-25).
Pravidla: `src/screens/habits/habitListLogic.ts` (`splitHabits`, `doneToday`, `scheduleLabel`).

### Pravidlo 2: XP na Home se jen čte, nikdy nepočítá

```ts
// ✅ CORRECT – čip z deníku XP, obnova po události
GamificationService.getTodayXP();          // + znovu po 'xpGained' a ještě jednou za 400 ms
registerXpOrigin({ source: 'habit', sourceId: id }, point); // jen ODKUD jiskry letí

// ❌ WRONG – konstanta v obrazovce
setXpToday(x => x + 25);
```

**Proč:** bonus dává jiné XP, násobič ho mění a denní strop ho useká. Číslo musí být to, které
úložiště opravdu připsalo. Číslo drží čip sám (`XpTodayChip`), ne stránka – jinak se po každém odškrtnutí
překreslí celý Home podruhé. Let jisker obstarává vrstva XP (`technical-guides:Gamification-UI.md`).

### Pravidlo 3: Oslava dne jen při přechodu na „vše“ a jen tam, kde den skončil

```ts
// ✅ CORRECT
if (finishedHere(prevDay, done, planned, actedAt, Date.now()) && focused) { celebrateDay('habits'); flare(); }
// prevDay = { done, planned } z minulého vykreslení; plán se mezi nimi nesmí změnit
// actedAt = kdy padlo poslední zaškrtnutí NA HOME (toggleHere) – oslava jen do 4 s po něm

// ❌ WRONG – při každém vykreslení s done === planned, nebo i když je Home skrytá
if (done === planned) celebrateDay('habits');
```

**Proč:** záložky zůstávají připojené (R-32). Kdo dokončí den v Návycích, by jinak dostal
zavibrování od neviditelné Home. Plán se navíc nesmí mezi dvěma vykresleními změnit: návyky se
po startu načtou o chvilku později (0/0 → 3/3) a kdo měl den hotový už dřív, by jinak dostal
oslavu za pouhé otevření appky. Den s nulovým plánem není „vše hotovo“ a odškrtnutí zpět
oslavu nespustí (`src/screens/home/homeHeroLogic.ts`, `finishedTheDay`, test).

**Zmrazené záložky (Z-1, 2026-12-05):** skrytá záložka se nepřekresluje (`freezeOnBlur` v
`app/(tabs)/_layout.tsx`). Den dokončený v Návycích proto Home uvidí až po návratu – jako skok
„ne vše → vše“, tedy stejně jako dokončení. Podmínka „Home je vidět“ to nerozezná (po návratu vidět
je), proto platí přísnější: **den dokončilo zaškrtnutí udělané na Home** (`finishedHere`,
`HOME_ACT_WINDOW_MS` = 4 s, test). Jinak by oslava i vibrace proběhly podruhé.

**Východ slunce hotového dne (`src/components/moments/DayDoneSunrise.tsx`, 2026-12-23):** jediný vstup je
`celebrateDay('habits' | 'journal')`. Vrstva v `app/_layout.tsx` (nad obrazovkami, pod odznakem úrovně) na
2,6 s rozední horní část obrazovky; dotyky nebere. **`feel('dayDone')` hraje jen ona**, obrazovky ho
u hotového dne nevolají. Kdo volá, sám ručí za to, že den dokončila akce na jeho obrazovce: Home
a Návyky přes `finishedHere`, Deník přes `completedTheDay`. Oslava je jednou za den a druh (paměť +
`day_done_celebrated`), takže odškrtnutí zpět a znovu už nic nepřehraje; místní rozzáření oblouku
zůstává. Okno z fronty nebo nově otevřený sheet má přednost (slunce do 180 ms zmizí), v úvodu appky
nehraje vůbec. Omezený pohyb = nehybný obraz, který se jen prolne. Pravidla a časy: `dayDoneLogic.ts` (test).

### Pravidlo 4: Pohyb vázaný na rolování jen přes nativní driver

```ts
// ✅ CORRECT – usePageScrollFrame + Animated.event({ useNativeDriver: true }), interpolace
// ❌ WRONG – useAnimatedScrollHandler / Reanimated styl podle scrollY (commit za snímek)
```

**Proč:** nejdražší lekce laboratoře (P1–P3). Hlavička, kompaktní titulek i karty se hýbou bez
JS za snímek (`src/components/ui/scrollChoreography.tsx`).

### Pravidlo 5: Kompaktní titulek vyjíždí, nikdy se neprolíná

**Proč:** posunem řízená průhlednost nutí systém skládat vrstvu mimo obrazovku v každém snímku rolování
(malý oblouk je navíc plátno Skia). Titulek proto jen posouvá `translateY`
v ořezaném středu horního řádku.

---

## Stavba stránky

| Část | Soubor | Poznámka |
|---|---|---|
| Obrazovka (data, okna, pořadí sekcí) | `app/(tabs)/index.tsx` | horní řádek: Síň trofejí, přizpůsobení (`openHomeCustomization`) |
| Stránka: pozdrav, hrdina, kompaktní titulek, sekce | `src/components/home/HomePage.tsx` | `IntroProvider kind="settle"`; pod oponou (první studený start dne, E23) `kind="launch"` na **hodinách opony** (`useLaunch().clock`) + jemné ťuknutí za každý hotový návyk, který stoupající slunce mine. Rozhodne se jednou, při připojení stránky |
| Pravidla hrdiny | `src/screens/home/homeHeroLogic.ts` | `greetingKey`, `encouragementOf`, `arcOrder`, `finishedTheDay` (test) |
| Dnešní návyky | `src/components/home/TodayHabits.tsx` | řádek se překreslí jen při změně svého návyku |
| Rychlé akce | `src/components/home/QuickActions.tsx` | čtyři v řadě; když se nejširší slovo popisku nevejde do dlaždice (největší písmo), 2 × 2 – změří `TextProbe`, rozhodne `quickTileColumns` (E27) |

### Pozdrav
`greetingKey(hour)`: ráno 5–12, odpoledne 12–18, večer 18–5 (rozhodnutí E11/1). „Dobrou noc“
není – v jednu ráno je člověk pořád vzhůru. **Barva nebe** se dál řídí `getDaypart()` z tokenů
(čtyři části dne); jen slova mají vlastní hranice. Čas se znovu přečte při každém návratu na Home.

### Hrdina
- Oblouk (`DayArc`): jedna značka na naplánovaný návyk, hotové první (`arcOrder`), slunce = podíl
  hotových. Číslo uprostřed roluje se sluncem.
- Nebe zezlátne, jak se den plní (průhlednost se mění jen při odškrtnutí). V tmavém režimu je to celé
  vlastní svítání (`skyGold.dark`: indigo → fialová → růžová, jantar jen v posledních bodech pod textem);
  zlato přes tmavě modrou dávalo hnědou. Čitelnost textu na něm hlídá `contrast.test.ts`.
- Povzbuzení (`encouragementOf`): nic v plánu → věta o volném dni (žádná pochvala za nic,
  rozhodnutí E11/2a), vše → pochvala, nic → nový začátek, jinak „zbývá N“. Věta má vždy **dvě
  řádky místa** (P79), aby změna věty nezměnila výšku hrdiny.
- Den bez plánu: oblouk bez značek, bez „0/0“ a bez nápovědy oblouku; v kompaktním titulku jen pozdrav.

### Kompaktní titulek (E31e, Petr 2026-12-16: „rozhodně to zúžit“)
Horní řádek (odznak vlevo, tlačítka vpravo) je pevný jako na všech záložkách. Kompaktní titulek
= **malý oblouk + x/y** vyjede zespodu **do středu horního řádku** (`TopRow` prop `center`, ořezaný) –
jeden řádek, ne druhé patro pod ním (to bralo ~64 bodů obsahu). Vyjede **přesně ve chvíli, kdy velký
oblouk hrdiny zajíždí pod horní řádek** (35–75 % výšky oblouku; poloha z `ScrollCard onPlaced` + rozvržení
oblouku), takže den není na obrazovce dvakrát a malý oblouk na velký navazuje. Pozdrav v kompaktním
titulku není – vedle oblouku se nevejde a viděl ho uživatel velký o vteřinu dřív; jen den bez plánu
(žádný oblouk) ukáže pozdrav.

### Smyčky slunce
Paprsky a dýchání slunce běží jen když: Home je vpředu (`useIsFocused`), stránka stojí (ne táhnutí,
ne dojezd) a hrdina je na obrazovce (posun < 460). Jinak plátno, na které nikdo nekouká, krade
snímky rolování.

### Rychlé akce
`/(tabs)/habits?quickAction=addHabit`, `/(tabs)/journal?quickAction=addGratitude` / `addSelfPraise`,
`/(tabs)/goals?quickAction=addGoal` – cílové záložky na ně poslouchají. Bublina nápovědy
`home.quickActions` zanikla (plán 7.10, `technical-guides:Help-Tooltips.md`). Ikony = ikony Deníku
(pochvala `sparkles`, ne hvězda); barvy dlaždic se liší záměrně (vděčnost růžová).

### Karta série deníku (E11c)
`src/components/home/JournalStreakCard.tsx` nad `useStreakWarmUp` a `useJournalFlame`
(pravidla obou: `technical-guides:My-Journal.md`, „Zahřátí zamrzlé série“).
- **Plamen** vypráví příběh: oheň; zamrzlá série = led a karta zledovatí (`iceSoft` / `iceRing`);
  zahřáto = led praskne a chytne – **jednou** (paměť na den, sdílená). Smyčka stojí při rolování (`rest`).
- **Zamrzlá série se zachraňuje přímo tady** (5c): věta `journal.warmUp.frozenMessage` (`count` =
  zbývající reklamy), vločka za každý zmeškaný den (zaplacený = slunce), „Zahřát (x/y)“ a tiché
  „Začít znovu“ s potvrzením (`ConfirmSheet` kreslí stránka, aby překryl celou plochu). Psaní je
  v tu chvíli skryté – Deník zamrzlé sérii záznamy nebere.
- Jinak: tři tečky dnešních záznamů (denní cíl 3 = pravidlo série v úložišti), ⭐🔥👑 a „Napsat
  záznam“ (`/(tabs)/journal?quickAction=addGratitude`). Série 0 → čip „Začni dnes“, ne „aktivní“.
- **Věta pod tečkami** (`entriesTodayText`, `src/screens/home/journalCardText.ts`): do cíle „2 of 3
  entries today“, nad cíl „3 of 3 + 10 bonus“ (`home.journalCard.entriesTodayBonus_*`, `count` = počet
  bonusů). Do 2026-12-12 tu stálo „13 of 3 entries today“ – vypadalo to jako rozbité počítadlo.
  Hlídá `src/screens/home/__tests__/journalCardText.test.ts`.
- Každá návštěva Home obnoví sérii (`refreshStats` na fokus) – tam se taky ruší dluh nad 3 dny.
- **Čtečka:** karta je celá tlačítko (otevře Deník), proto vnořená tlačítka nabízí jako své akce
  (Zahřát / Začít znovu / Napsat) – na iOS by je jinak čtečka neviděla.
- **Přesměrování z Deníku** (`?openDebtModal=true`, posílá `GratitudeInput` při zamrzlé sérii):
  Home už neotevírá okno, ale dorolluje ke kartě série (`reveal` v `HomePage`). Parametr se po
  použití smaže, takže další přesměrování zafunguje znovu.

### Statistiky návyků (E11d)
`src/components/home/HabitStatsCard.tsx`, čísla z `src/screens/home/homeChartsLogic.ts` (test).
- **Jedna karta, tři období** s přepínačem. Nahoře míra období a **jedna věta, co znamená** – o kolik
  bodů lépe než období předtím; slabší období se jen laskavě pojmenuje („klidnější než minulý týden“),
  **bez čísla** – „o 27 bodů méně“ zní jako výtka (2026-12-23); u roku „N z M dní aktivních“.
- **Srovnání jen poctivé:** předchozí období musí celé ležet v datech uživatele (`comparable`), jinak
  věta řekne jen „X z Y“. Bez toho by nový uživatel četl „o 8 bodů lépe“ ze srovnání měsíce s jedním dnem.
- **7 a 30 dní = sloupce:** plán stojí vzadu jako tichý sloupec, splněné ho plní, bonus sedí nahoře
  zlatě; vynechaný den je nevyplněný sloupec – **žádná červená**. Ťuknutí na den ukáže jeho čísla pod grafem.
- **Rok = kalendář odstínů** na jednom plátně Skia; počítá se až po přepnutí (365 dní × návyky), jen
  dostupná data a nejvýš posledních 365 dní (`yearWindow`).
- **Počty dne beze změny proti starým grafům** (`countDay`, Smart Bonus Conversion). Míra = všechna
  splnění vč. bonusů / plán. Dnešní sloupec se pohne hned po odškrtnutí.
- **Největší písmo (E27):** nadpis a přepínač období na jednom řádku, dokud se vejdou; jinak přepínač
  pod nadpisem (`fitsSideBySide`). Tři čísla pod grafem ve sloupcích, dokud se každý popisek a hodnota
  vejde na řádek třetiny; jinak seznam „popisek vlevo, hodnota vpravo“ (`fitsColumns`). Pravidla:
  `technical-guides:Design-System.md`, „Největší systémové písmo“.
- **Barvy grafu** jsou paleta `chart` v tokenech (ověřená pro obě plochy) – ne UI zlatá.
- Karta se **skryje**, dokud v posledních 30 dnech není žádný naplánovaný den (rozhodnutí E11/2c).

### Přehledy (E11e)
`src/components/home/InsightsCard.tsx`, fakta `src/screens/home/homeInsightsLogic.ts` (test) – stejné
výpočty jako dřív `HabitTrendAnalysis` (týdenní míry, míra návyku za 28 dní přes
`calculateHabitCompletionRate`). Nejvýš tři řádky, **každý jen když jeho fakt existuje**, bez faktů
karta zmizí:
- **trend jen při růstu** (opravený `overallTrend`, práh 10 bodů) – pokles pokryje laskavý řádek níž;
- **nejsilnější návyk**: zavedený (14+ dní), nejvyšší míra, aspoň 50 %;
- **stojí za pohled**: zavedený návyk s nejnižší mírou pod 50 % – teplou barvou, nikdy červeně.
  Nový návyk se nehodnotí. Období v záhlaví („Posledních 4 týdnů“) je to, které výpočet opravdu bere.

### Pro tebe (E11e)
`src/components/home/ForYouCard.tsx` nad `RecommendationEngine.generateRecommendations` (nejvýš 4,
podle priority, texty z klíčů enginu). **Jedno doporučení naráz**, „Další návrh“ jde dokola.
Tlačítko **udělá akci** (`actionRoute`): nový návyk / cíl otevře tvorbu, deník otevře psaní (pochvala
u „zkus pochvalu“), ostatní otevře záložku. Konkrétní návyk / cíl otevřít zatím nejde (není trasa).
Bez doporučení karta zmizí.

### Chybový pruh (`ProblemNote`, vrstva 2b)
`src/components/ui/ProblemNote.tsx`: `ProblemNoteProvider` kolem navigátoru, `<ProblemNoteLayer />`
v `app/_layout.tsx` mezi odznakem a úvodem. `useProblemNote().showProblem({ message, retry? })`:
jedna věta z locales (nikdy `error.message`), „Zkusit znovu“ jen když pomůže, sám zmizí po 6 s,
nový pruh nahradí starý. Na záložkách sedí nad spodní lištou a místem pro reklamu, na stránkách mimo
záložky (Historie, Statistiky deníku) jen nad místem pro reklamu (`useSegments`, stejně jako odznak úrovně). Home je první obrazovka, která
ho používá (chyby záchrany série); další obrazovky ho převezmou ve svých etapách (plán 7.9).
**Od E22c (2026-12-08) je to jediná podoba chyby akce v appce:** poslední živé `ErrorModal` (stránka
Návyků) je pryč a test `src/design/__tests__/noSystemAlerts.test.ts` hlídá, že v `src/` ani `app/` není
systémový `Alert` (import ani volání).

### Sekce a jejich pořadí (E11e)
Sedm sekcí pod hrdinou (`defaultHomeComponents` v `src/types/homeCustomization.ts`): rychlé akce,
dnešní návyky, série deníku, výzva měsíce, statistiky návyků, Přehledy, Pro tebe. Hrdina je pevně
nahoře a v přizpůsobení není (R-4b). Stránka sama kreslí `quickActions`, `todayHabits`,
`journalStreak`, `habitStats`; ostatní dodá `renderSection` z `index.tsx`.

**Uložené rozložení = jedno pravidlo** `mergeHomeComponents` (`src/utils/homeComponents.ts`, test
`src/utils/__tests__/homeComponents.test.ts`); `migrateHomeSections` z laboratoře ho jen volá:
- staré sekce se přeloží (`LEGACY_HOME_SECTIONS`): `xpProgressBar`, `xpMultiplier`, `streakHistory`
  zmizí; `habitPerformance` + `habitTrends` → `insights`, vidět, když byla vidět aspoň jedna;
- viditelnost je vždy uživatelova; **pořadí jen když uživatel řadil** (`hasCustomOrder`), jinak
  aktuální výchozí; sekce, kterou nikdy neumístil, jde na konec – dnešní návyky hned za rychlé akce;
- rozložení uložené už v novém tvaru (s `todayHabits`, `insights`) projde beze změny – skrytá sekce
  zůstane skrytá (test „the trap“).

**Sheet přizpůsobení** (`src/components/home/HomeCustomizeSheet.tsx`, otevírá ho tlačítko horního
řádku s ikonou `grid-outline` – ne posuvníky, ty má záložka Nastavení – přes `openHomeCustomization`): přetažení za úchyt + přepínač u každé sekce. Sekce se jmenuje
přesně jako nadpis své karty (E11/4). Při přetažení se posílají **všechna** id, i skrytá – chybějící
by se vrátilo jako nová viditelná sekce. Neuložená změna = přepínač zůstane a pruh `ProblemNote`
„Změna Home se neuložila“ (akce kontextu vracejí `true`/`false`); „Obnovit výchozí“ se neptá.

### Odškrtnutí
`handleHabitToggle` v `index.tsx`: jeden zápis na návyk naráz (druhé ťuknutí během ukládání se
ignoruje – úložiště čte a pak píše, dva zápisy naráz by mohly dát XP dvakrát). `isBonus` je
`false`, protože Home ukazuje jen naplánované.

---

## ⚠️ NEBEZPEČNÉ ZÓNY

1. **Vlastní definice „dnes“ nebo „hotovo“** → Home a Návyky ukážou jiné x/y.
2. **Oslava bez `focused`** → vibrace z neviditelné záložky.
3. **Reanimated styl podle rolování** → zadrhávání na Androidu (P1–P3).
4. **Průhlednost na kompaktním titulku** → skládání mimo obrazovku v každém snímku.
5. **Povzbuzení bez `minHeight`** → poslední návyk posune všechny karty pod hrdinou.
6. **Konstanta XP v obrazovce** → lže při bonusu, násobiči i stropu.
7. **Smazání posluchače `openHomeCustomization`** → tlačítko přizpůsobení přestane fungovat.
8. **Plamen bez paměti „zahřátí už hrálo“** → `justUnfrozeToday` platí celý den, každá návštěva by led roztála znovu.
9. **Platba bez `refreshStats`** → Home a Deník ukážou jiný stav dluhu.
10. **Okno místo pruhu u chyby záchrany** → rozhodnutí E11/6: potvrzením je plamen, chyba je pruh.
11. **Vlastní počítání dne ve statistikách** → čísla se rozejdou s kalendářem návyku (vždy `countDay`).
12. **Rok počítaný při každém vykreslení** → 365 dní × návyky při každém odškrtnutí; jen po přepnutí.
13. **Druhý filtr rozložení vedle `mergeHomeComponents`** → dvě pravidla se rozejdou; vždy jen to jedno.
14. **Přetažení, které pošle jen viditelné sekce** → skryté se vrátí jako nové a viditelné.
15. **Řádek Přehledů bez faktu** (např. „zlepšení“ při poklesu, „nejslabší“ návyk na 100 %) → laskavost a pravda jdou první.

---

## Testování

```bash
PATH="$HOME/.nvm/versions/node/v24.18.0/bin:$PATH" npx jest src/screens/home src/screens/habits src/locales/__tests__/homeCopy
```

- `src/screens/home/__tests__/homeHeroLogic.test.ts` – pozdrav na hranicích, povzbuzení, pořadí
  značek, kdy je den dokončený.
- `src/screens/habits/__tests__/habitListLogic.test.ts` – `scheduleLabel`, `splitHabits`, `doneToday`.
- `src/locales/__tests__/homeCopy.test.ts` – texty Home ve třech jazycích.
- `src/hooks/__tests__/useStreakWarmUp.test.tsx` – reklama = den, obnova po platbě, tichá oprava, pruhy.
- `src/hooks/__tests__/useJournalFlame.test.ts` – led / zahřátí jednou / oheň.
- `src/screens/home/__tests__/homeChartsLogic.test.ts` – míra, srovnání, počítání dne, poctivé srovnání.
- `src/screens/home/__tests__/homeInsightsLogic.test.ts` – trend jen při růstu, nejsilnější, stojí za pohled.
- `src/utils/__tests__/homeComponents.test.ts` – převod rozložení (starý `homeLayoutLogic` i jeho test smazal E26).
- `src/design/__tests__/ratchet.test.ts` – nové soubory Home jen s tokeny.

---

## Co se NESMÍ rozbít

- Stejné „x/y“ na Home i v Návycích.
- Rychlé akce otevírají správné okno v cílové záložce.
- Přizpůsobení Home (pořadí, viditelnost, událost `openHomeCustomization`); staré uložené rozložení
  se přeloží beze ztráty skrytých sekcí.
- `?openDebtModal=true` dorolluje ke kartě série se záchranou (do E12).
- Zaplacený den na Home je hned zaplacený i v Deníku (jeden stav).
- Jiskry XP letí z odškrtnutí k odznaku.

---

## Device scénáře

1. **Ráno / odpoledne / večer / po půlnoci** → správný pozdrav, nebe podle denní doby.
2. **Odškrtni návyky jeden po druhém** → slunce jde dál, číslo roluje, čip XP roste, věta se
   prolne; poslední → záblesk na konci oblouku + jedna vibrace.
3. **Dokonči den v záložce Návyky** a vrať se → Home ukazuje vše hotovo, **bez** vibrace.
4. **Den bez naplánovaného návyku** → věta o volném dni, žádné „0/0“.
5. **Rychle roluj nahoru a dolů** → bez zadrhnutí; až velký oblouk zajede pod horní řádek, vyjede v jeho středu malý oblouk + x/y, nic pod ním.
6. **Ťukni na každou rychlou akci** → správná záložka a správné okno.
7. **Zamrzlá série** (vynech den deníku) → karta zledovatí; „Zahřát“ → reklama → vločka se změní ve
   slunce; poslední den → led praskne a chytne jednou; při dalším otevření Home už jen oheň.
8. **Zavři reklamu dřív** → pruh „Reklama nedoběhla…“ se „Zkusit znovu“, série dál zamrzlá.
9. **Začít znovu** → potvrzení → série 0, čip „Začni dnes“.
11. **Přizpůsobení:** skryj sekci, přetáhni jinou, zavři a otevři appku → zůstalo; „Obnovit výchozí“.
12. **Pro tebe:** „Další návrh“ a tlačítko akce (otevře správné okno v záložce).
10. **Statistiky:** přepni 7 / 30 / Rok; ťukni na sloupec; odškrtni návyk a vrať se – dnešní sloupec vyrostl.
    Nový uživatel (pár dní dat) → žádné „o X bodů lépe“, jen „X z Y“.

---

**GOLDEN RULE**: *„Home jen čte – plán, hotovo i XP říkají pravidla appky. Každé číslo jednou,
každý pohyb přes nativní driver, oslava jen tam, kde se uživatel dívá.“*

---

*Průvodce vznikl při převodu designu, etapa E11 (D-12, 2026-11-25). Zdroj návrhu:
`HomeConcept.tsx` z laboratoře (smazaná v E26, v historii gitu); mapa dat: `design-migration-datamaps.md`, kap. E11.*
