# 🏠 SelfRise V2 — Home Technical Guide

**🏃 CO TOHLE OBSAHUJE:**
- **Co je „dnes“** na Home: jen návyky naplánované na dnešek, stejná pravidla jako záložka Návyky
- **Hrdina dne**: oblouk se sluncem, pod ním vznášející se krystal úrovně, řádek s úrovní, počet x/y,
  „+N XP“, povzbuzující věta, oslava dokončeného dne
- **Pás dnešních návyků** hned pod krystalem a **světlo**, které z odškrtnuté dlaždice doletí do krystalu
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
- Měníš krystal: jak se hýbe, kdy svítí, kdy zezlátne, kde ještě je (`src/components/crystal/`)
- Měníš pás návyků: pořadí dlaždic, kdy se hotová odsune, světlo do krystalu (`HabitStrip`, `habitLights`)

*Stav: převod designu E11 běží po krocích. **E11b hotová** (2026-11-25): hrdina, pozdrav,
kompaktní hlavička, rychlé akce, dnešní návyky. **E11c hotová** (2026-11-25): karta série se
záchranou. **E11d hotová** (2026-11-25): statistiky návyků. **E11e** (2026-11-25): sedm sekcí, převod
uloženého rozložení, nový sheet přizpůsobení, Přehledy a Pro tebe. Ve staré podobě zbývá jen karta
výzvy měsíce (přijde v E17).*

---

## Proč tenhle systém existuje

Home je první obrazovka po otevření appky. Má odpovědět na jedinou otázku: **„Jak jsem na tom
dnes a jaký je další malý krok?“** Proto je nahoře jeden hrdina (dnešek jako cesta slunce po
obloze), hned pod ním další krok (dnešní návyky, rychlé akce) a teprve potom pomalejší
statistiky. Každé číslo je na obrazovce **jednou** (P60) – „x/y“ jen v hrdinovi a v kompaktním
titulku, série deníku jen ve své kartě. **Číslo úrovně** nese odznak (R-31); řádek pod krystalem říká
to, co odznak neumí: hodnost a kolik XP chybí do další úrovně (Petr 2026-12-24).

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
GamificationService.getTodayXP();          // + znovu po 'xpGained', ještě jednou za 400 ms a o půlnoci (useToday)
registerXpOrigin({ source: 'habit', sourceId: id }, point); // jen ODKUD jiskry letí

// ❌ WRONG – konstanta v obrazovce
setXpToday(x => x + 25);
```

**Proč:** bonus dává jiné XP, násobič ho mění a denní strop ho useká. Číslo musí být to, které
úložiště opravdu připsalo. Číslo drží čip sám (`XpTodayChip`), ne stránka – jinak se po každém odškrtnutí
překreslí celý Home podruhé. Let jisker obstarává vrstva XP (`technical-guides:Gamification-UI.md`).

### Pravidlo 3: Oslava dne jen při přechodu na „vše“ a jen tam, kde den skončil

```ts
// ✅ CORRECT – useDayFinish (oslava, rozzáření oblouku i zlato krystalu na jednom místě, test)
if (finishedHere(prev, done, planned, actedAt, Date.now()) && focused) { celebrateDay('habits'); flare(); }
// prev = { done, planned } z minulého vykreslení; plán se mezi nimi nesmí změnit
// actedAt = kdy padlo poslední zaškrtnutí NA HOME (acted) – oslava jen do 4 s po něm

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

**Odškrtnutí vzaté zpět:** volající zavolá `dayTakenBack('habits')`; „Pro dnešek hotovo“ by jinak svítilo nad nehotovým dnem.
Slunce, které je teprve na cestě, nepřijde a nepočítá se: kdo návyk zase odškrtne, uvidí ho. To, které už svítí, hned
vybledne a oslava dne je tím vyčerpaná.

**Východ slunce hotového dne (`src/components/moments/DayDoneSunrise.tsx`, 2026-12-23):** jediný vstup je
`celebrateDay('habits' | 'journal', at?)`; `at` = kdy má být vidět první obrázek (dopadlo světlo, zavřel se kruh). Vrstva v `app/_layout.tsx` (nad obrazovkami, pod odznakem úrovně) na
2,6 s rozední horní část obrazovky; dotyky nebere. **`feel('dayDone')` hraje jen ona**, obrazovky ho
u hotového dne nevolají. Kdo volá, sám ručí za to, že den dokončila akce na jeho obrazovce: Home
a Návyky přes `finishedHere`, Deník přes `completedTheDay`. Oslava je jednou za den a druh (paměť +
`day_done_celebrated`), takže odškrtnutí zpět a znovu už nic nepřehraje; místní rozzáření oblouku
zůstává. Zvuk zazní **s prvním nakresleným obrázkem**, ne dřív; nerozjede-li se plátno, zvuk se nepřehraje. **Okna téže akce na
slunce čekají** (trofej, nová kapitola, měsíční výzva, série v Deníku), od zavolání `celebrateDay` do jeho konce (`stage.ts`;
`technical-guides:Gamification-UI.md`, „Okno se zařadí hned, otevře se, až je na řadě“). Pod oknem, které už je otevřené,
nevyjde; nově otevřený sheet má přednost (slunce do 180 ms zmizí), v úvodu appky nehraje vůbec. Omezený pohyb = nehybný obraz, který se jen prolne. Pravidla a časy: `dayDoneLogic.ts` (test).
**Hodiny východu pouští až nakreslený obrázek** (`Ready`, poslední prvek uvnitř `<Canvas>`). Plátno Skia dostává obsah
na vlákně JS a to má po posledním odškrtnutí nejvíc práce: hodiny puštěné zvenku utekly napřed a nápis stál na stránce
bez oblohy (Android 2026-12-24).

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

### Pravidlo 6: Krystal – tvar je úroveň, světlo je den, zlato jen hotový den

```tsx
// ✅ CORRECT – co se stalo, říkají data; jak se to pohne, rozhodne crystalMotion.ts
<HeroCrystal doneIds={doneIds} planned={total} gold={gold} lights={lights} running={crystalAwake} … />
if (await celebrateDay('habits')) setTimeout(() => setGold(true), SUNRISE_TIMELINE.melt[0]); // useDayFinish

// ❌ WRONG
<HeroCrystal gold={done > 0} … />         // zlato za cokoli jiného než hotový den
motion.spin += 1;                         // odškrtnutí roztočí krystal
<HeroCrystal xp={xp} … />                 // stránka drží XP a s každou jiskrou se celá překreslí
```

**Proč:** tohle si Petr určil 2026-12-24 (`premium-design-plan.md` 11.6) a hlídají to testy:
- **Otáčení je stálé (12 °/s)**, odškrtnutí ho nezmění. Změní ho jen prst a nová úroveň; pak se samo vrátí.
- **Pod krystalem žádné kroužky.** Dvě magnetické záře, jedna shora, druhá od země: čím blíž, tím jasnější.
- **Každé odškrtnutí je stejně silné:** pole krystal nejdřív stlačí na 10 pt od země a pak vyhodí vzhůru.
- **Zlato = hotový den.** Roste od země po ploškách a s ledem se v jednom bodě nikdy nemíchá (azurová
  s jantarovou dá šedou). Přijde, **až východ slunce odplyne**; když slunce nehraje (dnes už hrálo, běží jiné
  okno), hned. `celebrateDay` proto odpoví „ano“ až ve chvíli, kdy slunce **opravdu vyjde** (zaneprázdněný
  telefon ho nakreslí později; nejdéle se čeká 1,5 s, aby zlato nikdy neuvázlo).
  **Přinesl-li týž návyk i okno, zlato a nová úroveň počkají, až se zavře** (`windowComes` v `HeroCrystal.tsx`, test): mezi
  sluncem a oknem je jen okamžik a zlato by začalo pod zatmavením. Světlo návyku krystal přijme i tak.
- **Nová úroveň** (`levelUp`, 2026-12-27): pole krystal stlačí a rozžhaví, vyhodí ho vzhůru a on se jednou otočí. Platí to
  i pro úplně první úroveň (0 → 1), té si nový uživatel všimne nejvíc. Dokončí-li stejné odškrtnutí i den, **úroveň počká
  na zlato** (`goldFirst`: slunce vychází dvě vteřiny, XP jsou tu dřív) a záblesk přijde 1,1 s po něm (`AFTER_GOLD_S`),
  na světlé kartě teplý místo modrého (`goldVeil`). Nová kapitola má záblesk v sobě, proto se `levelUp` s `changeStage`
  nikdy nehraje naráz.
- **Záblesk počká, až krystal doroste.** Přijde-li úroveň do krystalu, který teprve vyrůstá (okno otevřené pomalu),
  nezahodí se ani se nepřehraje do nehotového (`step`: `grown >= 1`; `arrange` ho nechá čekat, test).
- **Rozrostlý krystal se nikdy nepřestřihne.** Chce-li někdo další kapitolu uprostřed proměny (rychlé ťukání na stránce
  úrovní), jen se změní cíl, dokud nový tvar ještě neroste (0,1 s při prohlížení, 0,36 s u opravdové nové kapitoly).
  Později se další proměna naváže, až ten starý zmizí (`next`, test).
- **Omezený pohyb prolíná jen to, co je vidět.** Odškrtnutí, po kterém krystal vypadá stejně (tep v okně nové
  kapitoly), neprolíná nic – jinak krystal bez důvodu blikne.
- XP si čte krystal i řádek s úrovní sám (`useKnownXp`). Dokud XP není známé, krystal **není vidět** –
  jinak by po startu na okamžik blikla první úroveň.

### Pravidlo 7: Krystal kreslí na UI vlákně a nic si při tom nevytváří

```ts
// ✅ CORRECT – plochy a obrázky vzniknou jednou, snímek je jen znovu naplní
r.painter ??= createPainter(kit, k, density, scale);
picture.value = paintCrystal(r.painter, kit, pose, m.dust, light);

// ❌ WRONG – nová plocha nebo snímek plochy v každém snímku
const image = surface.makeImageSnapshot(); image.dispose();   // dispose() na telefonu nic neuvolní
```

**Proč:** paměť grafiky by rostla 30× za vteřinu a appka by po chvíli spadla. Proto také:
- V klidu stačí **30 snímků/s** (hrana se pohne o méně než bod); 60 jen když se něco děje (`isLively`).
- **Kreslí se, jen když se někdo dívá:** `running` (Home vpředu, stránka stojí, hrdina na obrazovce) a `paused`
  (přes Home je okno z fronty). Co se stalo mezitím, se přehraje po návratu.
- **Pod úvodem appky odpočívá** (`crystalHandover.ts`, test): `covered` = úvod leží přes Home, `joining` = krystal úvodu
  sem právě letí a ten na Home se neviditelně kreslí v přesně stejné podobě, `free` = všechno ostatní. Pod úvodem si
  krystal **úroveň vezme potichu** (oslavil ji ten v úvodu) a zlato si nechá na přistání. Při letu zahodí všechno vlastní
  (nastřádané odškrtnutí by ho vyhodilo vzhůru) a zkopíruje letícího: natočení, výšku i světlo (`twinOf` → `follow`).
  **Home, kterou poprvé otevře až úvod, nemá vlastní nástup** (`useHomeEntrance`, test): její karta by se teprve sunula
  na místo a krystal by přistál o 16 bodů vedle, na chvíli by byly vidět dva. **Krok 4 úvodu appku
  nezakrývá**, takže kdo se jde mezitím podívat na Home, musí krystal najít živý. Odjetou stránku si úvod před přeletem
  vrátí nahoru (`registerPage`). Let sám popisuje `technical-guides:Tutorial.md`, „Závěr“.
- **První kreslení po instalaci překládá programy grafiky** (měřeno 333 ms). `crystalWarmUp.ts` je proto jednou
  nakreslí předem na vlastním vlákně; pro obrazovku pak zbývá 93 ms, dál 20 ms.
- Telefon, který nestíhá, dostane menší plochu krystalu (`QUALITY`), nikdy trhání. Rozhoduje **podíl opožděných
  snímků, ne průměr** (`crystalPace.ts`, test): pár záseků při startu by jinak rozmazalo krystal na celý den i rychlému
  telefonu.
- Když kreslení selže, nebo telefon krystal neumí (`makeKit` = null: program či tabulka kterékoli kapitoly
  nevznikla), stojí na jeho místě obrázek téhož krystalu (`CrystalStill`). Home nesmí spadnout. **Smyčka tím končí
  nadobro** (`broken`): zkoušet to znovu v každém snímku by jen hřálo telefon.
- **Čísla pro shader mají pevné pořadí** (`crystalUniforms.ts` ↔ `crystalData.ts`). O jedno víc nebo jinde
  = nesmysl na obrazovce bez chyby; `crystalUniforms.test.ts` proto čte pořadí ze shaderu a u **každého jména**
  hlídá jeho hodnotu.

### Pravidlo 8: Dlaždice návyku čeká na prst a krystal čeká na světlo

```ts
// ✅ CORRECT – nejdřív světlo, potom zápis; krystal se o návyku dozví, až světlo dorazí
lights.launch(id, { from, to, color });
void onToggleHabit(id);
const done = doneIds.filter(id => !waiting.has(id)).length;     // HeroCrystal

// ❌ WRONG
setOrder(todoFirst);                       // hotová dlaždice odskočí hned, pod prstem je najednou jiná
setTimeout(() => land(id), FLIGHT_MS);     // čas od ťuknutí: vytížený telefon světlo nakreslí později a to zhasne hned nad dlaždicí
place.x.setValue(slot * step);             // dlaždice je jinde, ale dotyk ji hledá na starém místě
```

**Proč:** Petr má i deset návyků denně. Pod sebou je musel hledat dole na stránce a krystal, který na ně
odpovídá, zůstal nahoře mimo obrazovku (2026-12-24, `premium-design-plan.md` 11.6b). Proto:
- **Pás je hned pod kartou s krystalem** a jede do strany, takže stránka se kvůli odškrtnutí neposouvá.
- **Hotový návyk nezmizí:** zůstane zelený a odsune se na konec pásu. Jedním ťuknutím jde vrátit.
- **Dokud člověk odškrtává, nic se nehne.** Dlaždice odejde 1,5 s po posledním ťuknutí (počítá se od chvíle, kdy je
  odškrtnutí **vidět**), ne když je na pásu prst nebo když dojíždí, a až **odletí její „+25 XP“** – to se ukazuje nad
  dlaždicí a jinak by svítilo nad sousedem. Když XP nepřijde (denní strop), čeká se nejdéle 4 s (`settleIn`, test).
- **Odškrtnuto a vráceno = nic se nestalo**, dlaždice nemá kam jít (`hold` si pamatuje stav před **prvním** ťuknutím).
- **Hotový den:** všechny dlaždice jsou zelené a zůstanou stát.
- **Co se změnilo jinde** (záložka Návyky, nový den), je rovnou na svém místě bez představení. Totéž po návratu na
  Home: dokud je záložka schovaná, nic se nepřesouvá, a po návratu stojí všechno rovnou tam, kde má, i pás odsunutý doprava, když vlevo čeká neodškrtnutý návyk
  (`away`, test).
- **Čas světla běží od chvíle, kdy je na obrazovce** (`drawn`), a dopad hlásí časovač, ne konec animace: krystal se
  o návyku dozví vždycky. Světlo, které nikdo nenakreslil (odchod ze záložky), se do 1,5 s bere jako doručené.
  Jeho vrstvy zůstanou ještě o `LINGERS_MS` déle: na vytíženém telefonu začne nativní animace později než časovač a
  světlo by zmizelo ve vzduchu. Na konci letu zhasne samo (test).
- **Vrstva světel (`HabitLightLayer`) není jen pro Home:** používá ji i konec úvodu a okno splněné měsíční výzvy; tam je
  světlo malá hvězda (`star`). Na Home zůstává jiskra, hvězda patří výzvě (test). Deník jí posílá nové zápisy
  (`technical-guides:My-Journal.md`) s `toTheEnd`: na tenký dílek svítí až do konce, do krystalu se světlo vpije dřív.
  Tři další vlastnosti cesty (`LightWay`) Home nepoužívá: `into` = odkud světlo do pruhu vpluje (ve směru, kterým se
  pruh plní), `turns` = v jaké barvě dopadne (zlatý bod bonusové cesty), `clock` = hodiny, na kterých visí i odpověď
  místa, kam letí (`technical-guides:Design-System.md`, „Světlo a jeho dopad“).
  Vlastní záře nejdřív zhasne, na okamžik zůstane jen bílá jiskra, a teprve v posledních 90 ms se rozsvítí druhá, jiskra
  i celý ohon na stejném místě: modrá a zlatá záře přes sebe dají šedou (nahrávka 2026-12-29, test
  `HabitLightLayer.test.tsx`).
- **Světlo letí, jen když je krystal vidět** a pohyb není omezený. Jinak návyk prostě platí a krystal odpoví, až se
  k němu člověk vrátí.
- Dlaždice i světlo hýbe `Animated` z React Native, ne Reanimated: s odškrtnutím přijde vykreslení a to na iOS uprostřed
  animace Reanimated ukáže starší snímek. Na konci si RN místo dlaždice samo zapíše, takže ji dotyk najde. Platí to jen
  pro **animaci**; `setValue` nic nezapíše, proto je i skok animace s délkou 0. Schovaná záložka je zmrazená
  (`freezeOnBlur`) a konec přesunu nezapíše ani tak, proto se po každém návratu místa zapíšou znovu.
- **Pás nesmí vzít stránce ťuknutí na stavový řádek:** každá další `ScrollView` na obrazovce potřebuje
  `scrollsToTop={false}`, jinak iOS nevyjede žádnou. Konec toho vyjetí hlásí iOS jen v `onScrollToTop`; bez něj krystal
  zůstane spát.
- **Odmítnuté ťuknutí nesmí vypadat jako přijaté:** dokud se minulé odškrtnutí zapisuje (`isHabitBusy`), není ani haptika,
  ani světlo.
- **Přes okraj stránky sahá karta** (`ScrollCard bleed`), ne pás uvnitř: Android pošle dotyk jen dítěti uvnitř všech rodičů.
  Na tabletu s Androidem proto tažení začaté mimo střední sloupec pásem nehne (ťuknutí funguje); vědomě necháno.
- **Dlaždice jiné velikosti je nová dlaždice** (`key` s velikostí, `places` podle velikosti), nikdy posunutá stará. Když se
  prvku změní rozměr, iOS mu vrátí polohu, kterou naposledy znal React (`RCTViewComponentView updateLayoutMetrics`), a konec
  přesunu spuštěného ve stejné chvíli už nezapíše. Po přidání čtvrtého návyku zůstaly dlaždice na starých místech
  přes sebe (2026-12-25).
- **Se čtečkou obrazovky se nehýbe nic**, dlaždice by s sebou odnesla její kurzor. Dlaždice se s ní zapisují v pořadí, ve
  kterém stojí: Android je předává čtečce podle zápisu, ne podle `translateX` (emulátor 2026-12-25).

---

## Stavba stránky

| Část | Soubor | Poznámka |
|---|---|---|
| Obrazovka (data, okna, pořadí sekcí) | `app/(tabs)/index.tsx` | horní řádek: Síň trofejí, přizpůsobení (`openHomeCustomization`) |
| Stránka: pozdrav, hrdina, kompaktní titulek, sekce | `src/components/home/HomePage.tsx` | `IntroProvider kind="settle"`; pod oponou (první studený start dne, E23) `kind="launch"` na **hodinách opony** (`useLaunch().clock`) + jemné ťuknutí za každý hotový návyk, který stoupající slunce mine. Rozhodne se jednou, při připojení stránky, a **hraje jednou**: návrat na záložku nic nepřehrává (`technical-guides:Design-System.md`, nebezpečná zóna 23) |
| Pravidla hrdiny | `src/screens/home/homeHeroLogic.ts` | `greetingKey`, `encouragementOf`, `sentencesOf`, `arcOrder`, `finishedTheDay` (test) |
| Hotový den na Home | `src/components/home/useDayFinish.ts` | oslava, rozzáření oblouku a zlato krystalu (pravidla 3 a 6, test) |
| Krystal pod obloukem a řádek s úrovní | `src/components/home/HeroCrystal.tsx` | `HeroCrystal`, `LevelLine`; ťuk na oba = panel úrovně (`emitAppEvent('openLevelPanel')`) |
| Živý krystal | `src/components/crystal/` | `FloatingCrystal` (smyčka, prst), `crystalMotion` (pohyb, test), `crystalUniforms` (čísla pro shader, test), `crystalPace` (stíhá telefon?, test), `crystalPainter` (kreslení), `crystalWarmUp`, `crystalHandover` (předání z úvodu, test), `crystalData` (**generovaný**: `scripts/crystal-float/export_app.py`) |
| Pás dnešních návyků | `src/components/home/HabitStrip.tsx` | dlaždice se překreslí jen při změně svého návyku; pořadí, časy a velikosti: `habitStripLogic.ts` (test) |
| Světlo do krystalu | `src/components/home/HabitLightLayer.tsx` | přes celou stránku, dotyky nebere; dráha a seznam světel: `habitLights.ts` (test) |
| Nebe za horní částí | `src/components/home/homeSky.ts` | `skyAt(c, y)` = jeho barva v daném místě, `skyColours` = přechod (test). **Plné barvy, nikdy záře do průhledna**: iPhone a Android míchají přechod do průhledné každý jinak (na Androidu sahala níž a svítila víc). Z téže funkce si bere barvu okraj pod horním řádkem (`PageEdge ground`), ve kterém se rozplývají odjíždějící slova |
| Rychlé akce | `src/components/home/QuickActions.tsx` | jeden nízký pruh, čtyři v řadě; když se nejširší slovo popisku nevejde (největší písmo), 2 × 2 – změří `TextProbe`, rozhodne `quickTileColumns` (E27) |

### Pozdrav
`greetingKey(hour)`: ráno 5–12, odpoledne 12–18, večer 18–5 (rozhodnutí E11/1). „Dobrou noc“
není – v jednu ráno je člověk pořád vzhůru. **Barva nebe** se dál řídí `getDaypart()` z tokenů
(čtyři části dne); jen slova mají vlastní hranice. Čas se znovu přečte při každém návratu na Home.

### Hrdina
- Oblouk (`DayArc`): jedna značka na naplánovaný návyk, hotové první (`arcOrder`), slunce = podíl
  hotových. Uvnitř se vznáší krystal úrovně (pravidla 6 a 7), kreslí se **mezi** dotykovou vrstvou značek
  a bublinou se jménem návyku.
- Pod obloukem: řádek s úrovní („Novice V · 213 XP do úrovně 6 ›“), počet „3/4 hotové návyky“ + štítek „+N XP“
  a nápověda. Nápověda u hotového dne zmizí, její místo zůstane.
- XP jsou vždy **celá čísla** (`wholeXp`, test): násobič 2,5× nechává v součtu půlky. Co člověk má, se zaokrouhlí dolů,
  co mu chybí, nahoru, takže „zbývá 0“ znamená opravdu dosaženou úroveň. Stejně panel úrovně, stránka úrovní i „+N XP“, které vyskočí u odškrtnutí.
- **Krystal a prst:** tah do strany ho otáčí, ťuk otevře panel úrovně. Dotyková plocha končí 28 pt před obloukem,
  aby nebrala značky. Čtečka krystal přeskočí, tlačítkem je pro ni řádek s úrovní.
- **Nová kapitola:** první jde její okno. Otevře se 1,6 s po odškrtnutí (`CHAPTER_WAIT_MS`, až XP doletí a odznak
  vzplane), krystal proto drží starou podobu ještě o 0,4 s déle (`CHAPTER_HOLD_MS`). Bylo-li okno už před XP (trofej),
  nečeká (`chapterShownLately`). Za oknem zůstane, jaký byl, a do nové podoby se promění 100 ms po jeho zavření
  (`AFTER_WINDOW_MS`: fronta pustí okno, až když opravdu zmizí). S omezeným pohybem totéž, jen se prolne.
  Úroveň uvnitř kapitoly okno nemá: krystal se rozzáří hned (pravidlo 6).
- Nebe zezlátne, jak se den plní (průhlednost se mění jen při odškrtnutí). V tmavém režimu je to celé
  vlastní svítání (`skyGold.dark`: indigo → fialová → růžová, jantar jen v posledních bodech pod textem);
  zlato přes tmavě modrou dávalo hnědou. Čitelnost textu na něm hlídá `contrast.test.ts`.
- Povzbuzení (`encouragementOf`): nic v plánu → věta o volném dni (žádná pochvala za nic,
  rozhodnutí E11/2a), vše → pochvala, nic → nový začátek, jinak „zbývá N“. Věta má pořád místo **nejdelší
  věty toho dne** (`sentencesOf` + `TextProbe`: jeden řádek, nebo dva), aby její změna nezměnila výšku hrdiny (P79).
  Nová věta se rozsvítí, **až když je na místě**; časovač na vytíženém telefonu znovu rozsvítil tu starou.
  Dokud nejsou návyky po startu přečtené, neříká nic (`planKnown`): prázdný seznam tehdy neznamená volný den a věta
  „Nothing planned today“ tam při každém startu na okamžik svítila (nalezeno 2026-12-28).
- Den bez plánu: oblouk bez značek, bez „0/0“ a bez nápovědy oblouku; krystal svítí napůl, štítek je celý
  („+N XP dnes“); při 0 XP se štítek neukáže nikde (`XpTodayChip`), první XP dne ho rozsvítí a počet se plynule
  odsune; v kompaktním titulku jen pozdrav.

### Kompaktní titulek (E31e, Petr 2026-12-16: „rozhodně to zúžit“)
Horní řádek (odznak vlevo, tlačítka vpravo) je pevný jako na všech záložkách. Kompaktní titulek
= **malý oblouk + x/y** vyjede zespodu **do středu horního řádku** (`TopRow` prop `center`, ořezaný) –
jeden řádek, ne druhé patro pod ním (to bralo ~64 bodů obsahu). Vyjede **přesně ve chvíli, kdy velký
oblouk hrdiny zajíždí pod horní řádek** (35–75 % výšky oblouku; poloha z `ScrollCard onPlaced` + rozvržení
oblouku), takže den není na obrazovce dvakrát a malý oblouk na velký navazuje. Pozdrav v kompaktním
titulku není – vedle oblouku se nevejde a viděl ho uživatel velký o vteřinu dřív; jen den bez plánu
(žádný oblouk) ukáže pozdrav.

### Smyčky slunce a krystal
Paprsky a dýchání slunce i krystal běží jen když: Home je vpředu (`useIsFocused`), stránka stojí (ne táhnutí,
ne dojezd) a hrdina je na obrazovce (posun < 460). Jinak plátno, na které nikdo nekouká, krade
snímky rolování. **Krystal usíná dřív, když jeho střed zajíždí pod horní řádek** (`crystalUntil`): do 2026-12-24 tam
odpovídal na odškrtnutí schovaný a po návratu nahoru už nebylo nic vidět. Teď odpoví, až je na něj vidět.

### Pás dnešních návyků (11.6b, Petr 2026-12-24)
Pravidla chování jsou v pravidle 8, tady podoba:
- **Celá dlaždice je tlačítko** (`checkbox`, jméno návyku). Kroužek má barvu návyku a prsten = „k odškrtnutí“; hotový
  je zelený s fajfkou. Prsten a barva ho odlišují od rychlých akcí pod ním.
- **Na konci vždy vykukuje kus další dlaždice** (`PEEK`), aby bylo poznat, že pás pokračuje. Vejdou-li se všechny,
  rozdělí si šířku a pás se nehýbe. Kde je na to šířka (jeden nebo dva návyky, na tabletu i víc), stojí jméno vedle kroužku.
- Jméno má dva řádky, delší se zkrátí; celé je v záložce Návyky.
- Pás zastavuje vždy na celé dlaždici. Když se hotové odsunou a na obrazovce nezbude nic k odškrtnutí, vrátí se na začátek.
- Stín dlaždice je `shadowTile`: běžný stín karty (rozptyl 32) přes 8bodovou mezeru ztmavil sousední dlaždici.
- `key={today}`: nový den začíná novým pásem od začátku. Den bez plánu pás nemá.

### Rychlé akce
Od 11.6b **jeden nízký pruh** ikon s popiskem, bez kroužků: hlavní řada na Home jsou návyky.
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
- Jinak: tři tečky dnešních záznamů (denní cíl 3 = pravidlo série v úložišti), ⭐🔥👑 (první dny ne: `bonusesOpen`) a „Napsat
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
  **bez čísla** – „o 27 bodů méně“ zní jako výtka (2026-12-23); u roku „Nejlepší měsíc: listopad“.
- **Srovnání jen poctivé:** předchozí období musí celé ležet v datech uživatele (`comparable`), jinak
  věta řekne jen „X z Y“. Bez toho by nový uživatel četl „o 8 bodů lépe“ ze srovnání měsíce s jedním dnem.
- **7 a 30 dní = sloupce:** plán stojí vzadu jako tichý sloupec, splněné ho plní, bonus sedí nahoře
  zlatě; vynechaný den je nevyplněný sloupec – **žádná červená**. Ťuknutí na den ukáže jeho čísla pod grafem.
- **Rok = dvanáct měsíců, jeden sloupec na měsíc** (Petr 2027-01-02; `YearMonths.tsx`, pravidla `yearlyOverviewLogic.ts`,
  test). Do té doby kalendář 365 odstínů: na telefonu zbyly na den 4 body, šum bez odpovědi a bez ťuknutí. Dny zůstávají
  v „30 dnech“ – **do roku se nevracejí** (kritik zamítl i proužek dnů, malé kalendáře a křivku).
  - Okno = tento kalendářní měsíc a jedenáct před ním (`yearWindow`); počítá se až po přepnutí. Kdo je tu kratší dobu,
    začíná prvním sloupcem a měsíce po tomto jsou jen slabá písmena (nejdou ťuknout, žádné nulové sloupce).
  - **Výška = podíl z plánu**, ne počet: plná výška je všechno naplánované, modrá je míra i s bonusy (nejvýš plná).
    Jedna barva, proto bez zlaté a bez legendy; bonus je číslo dole.
  - **Běžící měsíc roste se svými dny** (`monthColumn`): obrys je celý měsíc, výplň jen uplynulá část. Jako plný sloupec
    stál 2. ledna nejvýš z celého roku, i když splněné byly dva dny.
  - **Nejlepší měsíc jen z celých měsíců** a jen jsou-li aspoň dva (`bestMonth`); jinak nahoře stojí „Od 21. října“.
  - Ťuknutí na měsíc (i na mezeru a písmeno) řekne pod grafem jeho počet a míru; třetí číslo dole jsou aktivní dny.
  - **Prvního v měsíci platí celý plán dneška**, od druhého dne jen jeho splněná část (`yearMonths`, `daySoFar`). Bez toho
    první ráno hlásilo „Nic v plánu“ a po jednom návyku ze čtyř 100 %. Dokud není splněno nic, procenta chybí (žádné „0 %“).
  - **„Splněno“ v roce počítá i bonusy**, stejně jako měsíce – součet měsíců musí dát totéž číslo.
  - **Čtečka:** měsíce jsou tlačítka se jménem, počtem a mírou, budoucí jsou skryté; souhrn čte řádek s velkým číslem. Obal
    grafu proto v roce nesmí být `accessible` (iOS by měsíce spolkl do jednoho prvku).
  - **Volba Rok se nabízí od 31 dní dat** (`yearIsOpen`): dřív by ukázala totéž co 30 dní.
- **Počty dne beze změny proti starým grafům** (`countDay`, Smart Bonus Conversion). Míra = všechna
  splnění vč. bonusů / plán. **Z dneška se do míry počítá jen to, co je splněné** (`daySoFar`, test): nedokončené ráno
  jinak srazilo 92 % na 83 %. Výjimka je úplně první den, a nejlepší den týdne z rozdělaného dneška nevzejde. Nebylo-li splněno nic, je nejlepší den „–“ (`bestWeekday` → `null`; „Nejlepší den: po“ stálo vedle „0 z 27“). Dnešní sloupec se pohne hned po odškrtnutí.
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
Bez doporučení karta zmizí. **„Set a new goal“ jen tomu, kdo nemá žádný aktivní cíl** (2027-01-01; dřív při méně než dvou,
takže ho Home radil i člověku, který si cíl právě založil; test `recommendationEngine.newGoal.test.ts`).

### Chybový pruh (`ProblemNote`, vrstva 2b)
`src/components/ui/ProblemNote.tsx`: `ProblemNoteProvider` kolem navigátoru, `<ProblemNoteLayer />`
v `app/_layout.tsx` mezi odznakem a úvodem. `useProblemNote().showProblem({ message, retry? })`:
jedna věta z locales (nikdy `error.message`), „Zkusit znovu“ jen když pomůže, sám zmizí po 6 s,
nový pruh nahradí starý. Na záložkách sedí nad spodní lištou a místem pro reklamu, na stránkách mimo
záložky (Historie, Statistiky deníku) jen nad místem pro reklamu (`useSegments`, stejně jako odznak úrovně). To místo je
**vnější okraj** pruhu: jako vnitřní by leželo přes spodní lištu a ta by 6 s nebrala ťuknutí (`problemNote.test.tsx`). Home je první obrazovka, která
ho používá (chyby záchrany série); další obrazovky ho převezmou ve svých etapách (plán 7.9).
**Od E22c (2026-12-08) je to jediná podoba chyby akce v appce:** poslední živé `ErrorModal` (stránka
Návyků) je pryč a test `src/design/__tests__/noSystemAlerts.test.ts` hlídá, že v `src/` ani `app/` není
systémový `Alert` (import ani volání).

### Sekce a jejich pořadí (E11e)
Osm sekcí pod hrdinou (`defaultHomeComponents` v `src/types/homeCustomization.ts`): **dnešní návyky,
cíl, rychlé akce** (v tomhle pořadí od 11.6b a 11.14), série deníku, výzva měsíce, statistiky návyků, Přehledy, Pro tebe. Hrdina je pevně
nahoře a v přizpůsobení není (R-4b). Stránka sama kreslí `quickActions`, `todayHabits`, `goal`,
`journalStreak`, `habitStats`; ostatní dodá `renderSection` z `index.tsx`.

**Uložené rozložení = jedno pravidlo** `mergeHomeComponents` (`src/utils/homeComponents.ts`, test
`src/utils/__tests__/homeComponents.test.ts`); `migrateHomeSections` z laboratoře ho jen volá:
- staré sekce se přeloží (`LEGACY_HOME_SECTIONS`): `xpProgressBar`, `xpMultiplier`, `streakHistory`
  zmizí; `habitPerformance` + `habitTrends` → `insights`, vidět, když byla vidět aspoň jedna;
- viditelnost je vždy uživatelova; **pořadí jen když uživatel řadil** (`hasCustomOrder`), jinak
  aktuální výchozí; sekce, kterou nikdy neumístil, jde na konec – dnešní návyky těsně **před** rychlé akce
  (`STANDS_BEFORE`) a cíl hned **za** dnešní návyky (`STANDS_AFTER`). Kdo si Home sám přeskládal, má tedy dál své pořadí; nové dostane přes „Obnovit výchozí“;
- rozložení uložené už v novém tvaru (s `todayHabits`, `insights`) projde beze změny – skrytá sekce
  zůstane skrytá (test „the trap“).

**Sheet přizpůsobení** (`src/components/home/HomeCustomizeSheet.tsx`, otevírá ho tlačítko horního
řádku s ikonou `grid-outline` – ne posuvníky, ty má záložka Nastavení – přes `openHomeCustomization`): přetažení za úchyt + přepínač u každé sekce. Sekce se jmenuje
přesně jako nadpis své karty (E11/4). Při přetažení se posílají **všechna** id, i skrytá – chybějící
by se vrátilo jako nová viditelná sekce. Neuložená změna = přepínač zůstane a pruh `ProblemNote`
„Změna Home se neuložila“ (akce kontextu vracejí `true`/`false`); „Obnovit výchozí“ se neptá.

**Nový člověk nemá graf návyků** (`HIDDEN_FOR_NEWCOMERS`, 2027-01-01): první dny má jeden sloupec, místo
něj stojí řádek cíle. Pozná se při prvním načtení Home, když není uložené rozložení a úvod ještě nezačal
(`introAhead`), a hned se **uloží**: po úvodu už by se to poznat nedalo. ✅ Kdo appku má a nikdy nic
neukládal, graf si nechá. ❌ Dát `habitStats` výchozí `visible: false` – graf by s aktualizací zmizel všem.
Úvod puštěný znovu z Nastavení nového člověka nedělá (`RESTARTED`). „Obnovit výchozí“ graf ukáže každému.
Test `src/services/__tests__/homePreferences.newcomer.test.ts`.

### Řádek cíle (2027-01-01)
Jeden nízký řádek hned pod návyky (`src/components/home/GoalRow.tsx`): ikona, název, `1/6`, pruh, „+1“. Bez
aktivního cíle se nekreslí a nenechá mezeru.
- **Který cíl** (`goalRowLogic.ts`): nejbližší termín, který ještě neprošel; bez termínů ten, na který se
  nejdéle nesáhlo (poslední zápis, jinak založení; ne `updatedAt`, to mění i přerovnání).
- **Vybírá se na den** a znovu při změně cílů nebo termínů (`choiceKey`). ❌ Vybírat po každém zápisu: cíl, na
  který se právě kleplo, by odjel zpod prstu i s „Vrátit“.
- **Zápis je `useGoalActions`**, pruh `GoalTrack`, tlačítko `QuickButton`, splněný cíl drží `useFinishing`. ❌ Vlastní
  zápis na Home: rozešel by se strop XP, milníky i okno „Cíl splněn“.
- Zápisem se na stránce nic neposune: „Vrátit“ stojí 5 s místo ikony, milník a „XP zase zítra“ místo názvu
  (`home.goalRowNoXp`; věta ze záložky Cíle se do řádku nevejde). Řádek slov má pevnou výšku názvu; zpráva v něm má
  `fit` (španělský milník se na malém telefonu usekl).
- Vrstva kolem „Vrátit“ zůstává připojená i bez něj. ❌ Odpojit ji s ním: odchod kroužku se pak nepřehraje a zmizí skokem.
- Cíl typu měření nemá „+1“, otevře list pro zápis hodnoty (`GoalLogSheet`), a ten kreslí `HomePage`, ne řádek.
- Testy `GoalRow.test.tsx`, `goalRowLogic.test.ts`.

### Odškrtnutí
`handleHabitToggle` v `index.tsx`: jeden zápis na návyk naráz (druhé ťuknutí během ukládání se
ignoruje – úložiště čte a pak píše, dva zápisy naráz by mohly dát XP dvakrát). `isBonus` je
`false`, protože Home ukazuje jen naplánované. Před zápisem pošle `toggleHere` (`HomePage`) světlo (pravidlo 8).

---

## ⚠️ NEBEZPEČNÉ ZÓNY

1. **Vlastní definice „dnes“ nebo „hotovo“** → Home a Návyky ukážou jiné x/y.
2. **Oslava bez `focused`** → vibrace z neviditelné záložky.
3. **Reanimated styl podle rolování** → zadrhávání na Androidu (P1–P3).
4. **Průhlednost na kompaktním titulku** → skládání mimo obrazovku v každém snímku.
5. **Povzbuzení bez místa pro nejdelší větu dne** → poslední návyk posune všechny karty pod hrdinou.
6. **Konstanta XP v obrazovce** → lže při bonusu, násobiči i stropu.
7. **Smazání posluchače `openHomeCustomization`** → tlačítko přizpůsobení přestane fungovat.
8. **Plamen bez paměti „zahřátí už hrálo“** → `justUnfrozeToday` platí celý den, každá návštěva by led roztála znovu.
9. **Platba bez `refreshStats`** → Home a Deník ukážou jiný stav dluhu.
10. **Okno místo pruhu u chyby záchrany** → rozhodnutí E11/6: potvrzením je plamen, chyba je pruh.
11. **Vlastní počítání dne ve statistikách** → čísla se rozejdou s kalendářem návyku (vždy `countDay`).
12. **Rok počítaný při každém vykreslení** → rok dní × návyky při každém odškrtnutí; jen po přepnutí.
13. **Druhý filtr rozložení vedle `mergeHomeComponents`** → dvě pravidla se rozejdou; vždy jen to jedno.
14. **Přetažení, které pošle jen viditelné sekce** → skryté se vrátí jako nové a viditelné.
15. **Řádek Přehledů bez faktu** (např. „zlepšení“ při poklesu, „nejslabší“ návyk na 100 %) → laskavost a pravda jdou první.
16. **Nová plocha nebo snímek plochy v každém snímku krystalu** → paměť grafiky roste, appka spadne.
17. **Zlato ve chvíli odškrtnutí** → krystal zezlátne pod vycházejícím sluncem a nikdo to neuvidí.
18. **Úprava `crystalData.ts` rukou** → přepíše ji příští export. Měň zdroj ve `scripts/crystal-float/`.
19. **Krystal bez `paused` pod oknem** → kreslí se dva najednou a nová kapitola se přehraje tam, kde ji nikdo nevidí.
20. **Hodiny scény puštěné mimo plátno, které ji kreslí** → text a krytí běží, obrázek ještě není.
21. **Zápis návyku před `lights.launch`** → krystal poskočí hned a světlo doletí k něčemu, co už proběhlo.
22. **Přeskládání pásu hned po ťuknutí** → druhé rychlé ťuknutí odškrtne jiný návyk, než na který člověk mířil.
23. **Box na jméno přesně na dva řádky** → iOS má řádek o vlásek vyšší a jméno uřízne po prvním (`NAME_SLACK`).
24. **Posouvat transformací prvek, kterému se ve stejném kroku mění velikost** → na iOS zůstane, kde byl; testy to neuvidí.
25. **Další `ScrollView` bez `scrollsToTop={false}`** → ťuknutí na horní okraj iPhonu přestane fungovat na celé stránce.
26. **Čekat, že konec animace doběhne i na opuštěné záložce** → dlaždice je vidět jinde, než kde bere dotyk.
27. **`covered`, i když úvod Home nezakrývá** → krystal tam stojí zmrzlý a na odškrtnutí neodpoví (krok 4 úvodu; revize
    kódu i testy to 2026-12-25 minuly, ukázal to až simulátor).

---

## Testování

```bash
PATH="$HOME/.nvm/versions/node/v24.18.0/bin:$PATH" npx jest src/screens/home src/screens/habits src/components/home src/components/crystal src/locales/__tests__/homeCopy
```

- `src/contexts/__tests__/habitsLoadingFirst.test.tsx` – „žádné návyky“ platí, až když jsou přečtené
- `src/screens/home/__tests__/homeHeroLogic.test.ts` – pozdrav na hranicích, povzbuzení, pořadí
  značek, kdy je den dokončený.
- `src/components/crystal/__tests__/crystalMotion.test.ts` – Petrova pravidla krystalu jedno po druhém: stálé otáčení,
  stejně silné odškrtnutí, zlato od země, vrácení, nová úroveň (počká, až doroste), nová kapitola i rychlé přepínání
  kapitol, převzetí podoby letícího krystalu, omezený pohyb.
- `src/components/crystal/__tests__/crystalUniforms.test.ts` – každé číslo pod svým jménem v pořadí samotného
  shaderu, celý krystal uvnitř kreslené plochy, záblesky nejvýš dva a jen na něm.
- `src/components/crystal/__tests__/crystalPace.test.ts` – menší plocha jen pro telefon, který se opožďuje většinou.
- `src/components/crystal/__tests__/FloatingCrystal.test.tsx` – selhání kreslení = obrázek a konec smyčky; omezený
  pohyb neblikne bez důvodu; nová úroveň se rozzáří jednou, i ta první, a po zlatu až potom.
- `src/components/crystal/__tests__/crystalHandover.test.ts` – místo na Home se vezme, až krystal stojí; odjetá stránka se
  nejdřív vrátí nahoru; nic nezdrží konec úvodu a Home nikdy nezůstane bez krystalu.
- `src/components/home/__tests__/useDayFinish.test.tsx` – zlato až po východu slunce počítaném od jeho skutečného
  začátku, vrácený návyk ho zruší, den dokončený jinde neslaví.
- `src/components/home/__tests__/HeroCrystal.test.tsx` – krystal za oknem drží podobu, změna se přehraje po něm;
  na odškrtnutí odpoví jednou, až světlo dorazí, a zezlátne až s posledním. Okno, které teprve čeká, ho nezastaví, zlato ano.
- `src/components/moments/__tests__/stage.test.ts`, `dayDoneSunrise.test.tsx`, `src/contexts/__tests__/modalQueueOutlet.test.tsx`
  – kdo má obrazovku: slunce v čase `at`, vzaté zpět, okno až po něm, a že nikdo nečeká navždy.
- `src/components/home/__tests__/useHomeEntrance.test.tsx` – kdy má Home vlastní nástup a kdy stojí hned na místě (úvod, odkaz zvenčí).
- `src/components/home/__tests__/HabitStrip.test.tsx` – kdy se dlaždice hne a kdy ne: poslední ťuknutí, prst na pásu,
  vlastní XP, hotový den, změna odjinud, omezený pohyb, čtečka.
- `src/components/home/__tests__/habitStripLogic.test.ts` – pořadí, čekání, návrat na začátek, velikosti na všech šířkách.
- `src/components/home/__tests__/habitLights.test.ts`, `HabitLightLayer.test.tsx` – dráha světla, jeho čas od vykreslení,
  dopad i bez kreslení.
- `src/screens/habits/__tests__/habitListLogic.test.ts` – `scheduleLabel`, `splitHabits`, `doneToday`.
- `src/locales/__tests__/homeCopy.test.ts` – texty Home ve třech jazycích.
- `src/hooks/__tests__/useStreakWarmUp.test.tsx` – reklama = den, obnova po platbě, tichá oprava, pruhy.
- `src/hooks/__tests__/useJournalFlame.test.ts` – led / zahřátí jednou / oheň.
- `src/screens/home/__tests__/homeChartsLogic.test.ts` – míra, srovnání, počítání dne, poctivé srovnání.
- `src/components/home/__tests__/yearlyOverviewLogic.test.ts`, `HabitStatsCard.test.tsx` – rok: okno, nejlepší měsíc, výška sloupce, kdy se Rok nabízí, ťuknutí na měsíc.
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
- Krystal se otáčí stále stejně (jen s novou úrovní se jednou otočí navíc), zlatý je jen v hotový den a při posouvání
  stránky stojí.
- Odškrtnutí na pásu je vidět i s odpovědí krystalu bez posouvání stránky; hotový návyk jde jedním ťuknutím vrátit.

---

## Device scénáře

1. **Ráno / odpoledne / večer / po půlnoci** → správný pozdrav, nebe podle denní doby.
2. **Odškrtni návyky jeden po druhém** → dlaždice zezelená a vyletí z ní světlo do krystalu; slunce jde dál, krystal se
   se světlem stlačí, poskočí a přibude v něm světla, číslo roluje, čip XP roste, věta se prolne; poslední → východ
   slunce + jedna vibrace, a když odplyne, krystal od země zezlátne. Vrať návyk → zase led.
   **Rychle tři za sebou** → nic se nehne, dokud neskončíš; pak se hotové odsunou na konec pásu.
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
13. **Krystal:** otoč ho prstem → drží rychlost prstu a vrátí se; ťukni na něj → panel úrovně. Ťukni na značku
    oblouku → jméno návyku nad krystalem.
14. **Omezit pohyb** (nastavení telefonu) → krystal stojí, změny se jen prolnou. Otevři Trofeje a vrať se → odznak
    úrovně je hned zpátky.
15. **Největší písmo** → řádek s úrovní na dvou řádcích, štítek XP pod počtem, nic uříznuté.
16. **Pás:** 1, 2, 4 a 10 návyků (vejdou se / vykukuje další); přejeď doprava, odškrtni poslední → pás se vrátí na začátek.
    Odškrtni a do dvou vteřin přepni záložku a zpět → dlaždice je na konci a na ťuknutí reaguje.
    Sjeď dolů, ťukni na čas nahoře → stránka vyjede a krystal na další odškrtnutí odpoví.
    V Návycích přidej čtvrtý ke třem a vrať se → dlaždice jsou užší a stojí vedle sebe, žádná přes druhou.
17. **Posuň stránku, až krystal zajede nahoru, a odškrtni** → bez světla; vrať se nahoru → krystal poskočí teď.
18. **Nová úroveň** (chybí pár XP, odškrtni návyk) → krystal se stlačí, rozžhaví, vyletí a jednou se otočí. Dokončí-li ten
    návyk i den → nejdřív slunce, pak krystal zezlátne a nakonec se teple rozzáří. Přinese-li i okno (nová kapitola, měsíční
    výzva, trofej) → celé slunce, pak okno, a teprve po jeho zavření krystal zezlátne a promění se.
19. **Restart úvodu a v kroku 4 přepni na Home** → krystal se točí a na odškrtnutí odpoví. **První spuštění** (Home ještě
    nikdo neotevřel) → krystal z úvodu dosedne přesně, ani na chvíli nejsou vidět dva.
10. **Statistiky:** přepni 7 / 30 / Rok; ťukni na sloupec; odškrtni návyk a vrať se – dnešní sloupec vyrostl. Rok: ťukni na měsíc; účet mladší než 31 dní volbu Rok nemá.
    Nový uživatel (pár dní dat) → žádné „o X bodů lépe“, jen „X z Y“.

---

**GOLDEN RULE**: *„Home jen čte – plán, hotovo i XP říkají pravidla appky. Každé číslo jednou,
každý pohyb přes nativní driver, oslava jen tam, kde se uživatel dívá.“*

---

*Průvodce vznikl při převodu designu, etapa E11 (D-12, 2026-11-25). Zdroj návrhu:
`HomeConcept.tsx` z laboratoře (smazaná v E26, v historii gitu); mapa dat: `design-migration-datamaps.md`, kap. E11.*
