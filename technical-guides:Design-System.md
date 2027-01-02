# 🎨 SelfRise V2 — Design System Technical Guide

**🏃 CO TOHLE OBSAHUJE:**
- **Tokeny nového vzhledu** (`src/design/tokens.ts`) — barvy po rolích, písmo, mezery, zaoblení, pohyb
- **Stavební prvky** (`src/components/ui/`) — text, karta, tlačítko, pruh, čísla, oblouk dne, plamen, ikony
- **Slovník pocitů** (`feel('<okamžik>')`) — vibrace a zvuky na jednom místě
- **Choreografie posunu** — karty, které vyplouvají a ustupují, a smyčky, které se při posunu zastaví
- **Formulář a klávesnice** — tlačítko na klávesnici, pole nad ním, rozdíly iPhone / Android
- **6 kritických pravidel** a jejich hlídací testy (ráčna, kontrast, písma)
- **Nebezpečné zóny** — jak si plynulost nebo vzhled znovu rozbít

**🔧 KDY TOHLE POUŽÍVAT:**
- Převádíš obrazovku z laboratoře do ostré appky (`design-migration-plan.md`, etapy E3–E23)
- Stavíš cokoli nového v novém vzhledu
- Saháš na `src/design/`, `src/components/ui/`, `src/constants/feel.ts` nebo `src/services/feelService.ts`
- Řešíš „sekání při posunu“, „ikony jako otazníky“, „špatně čitelný text“, „pole nebo tlačítko pod klávesnicí“ nebo „jiná vibrace na stejném místě“

---

## Proč tenhle systém existuje

Nový vzhled vznikl v laboratoři (`src/screens/design-lab/`, smazaná v E26 – je v historii gitu, mapa převodu v `design-lab-PREVOD.md`) za 53 kol a 80 poučení
(`premium-design-plan.md`, kap. 10). Do ostré appky se převádí **1:1** a obrazovka po obrazovce.
Aby se neopisovaly styly a s nimi i jejich chyby, každá převedená obrazovka staví jen z:

1. **tokenů** — jediné místo, kde je napsaná barva, velikost písma, mezera nebo zaoblení;
2. **stavebních prvků** — jediné místo, kde je napsaný pohyb, dotyk a pravidla plynulosti.

Staré obrazovky dál čtou `useTheme().colors` (`src/constants/colors.ts`), dokud nějaká existuje.

Laboratoř byla po dokončeném převodu smazána (E26, Petr 2026-12-10). Vzorem je teď ostrá appka a tento
průvodce; nový vzhled se navrhuje nad ní.

---

## 🚨 6 KRITICKÝCH PRAVIDEL

### Pravidlo 1: V převedeném souboru nic napevno — jen tokeny

```tsx
// ✅ CORRECT
const { c } = useDesign();
<View style={{ backgroundColor: c.surface, borderRadius: radius.lg, padding: space.xl }} />
<View style={{ backgroundColor: withAlpha(fixed.black, 0.32) }} />

// ❌ WRONG
<View style={{ backgroundColor: '#FFFFFF', borderRadius: 24 }} />
<View style={{ backgroundColor: `${c.habit.blue}22` }} />
<Text style={{ fontSize: 14, fontWeight: '600' }} />
```

**Proč:** jen tak se dá vzhled ladit na jednom místě a jen tak hlídá test kontrastu všechno, co
uživatel vidí. Ráčna (`src/design/__tests__/ratchet.test.ts`) projde každý soubor na svém seznamu.
**Po každé etapě do seznamu přidej její soubory — seznam jen roste.** Kruh = `radius.pill` (999 na
čtverci dá kruh), tenký pruh také. Chybí-li token, přidej ho do `tokens.ts` (pojmenovaný po roli).

### Pravidlo 2: Posun jen přes `Animated.event` s nativním ovladačem, karty bez průhlednosti

```tsx
// ✅ CORRECT
const { frame, onScroll, onLayout } = usePageScrollFrame(bottomInset, true);
<ScrollFrameProvider value={frame}>
  <Animated.ScrollView onScroll={onScroll} onLayout={onLayout} scrollEventThrottle={16}>
    <ScrollCard>…</ScrollCard>
  </Animated.ScrollView>
</ScrollFrameProvider>

// ❌ WRONG — styl svázaný s posunem přes Reanimated, průhlednost karty
const style = useAnimatedStyle(() => ({ opacity: interpolate(scrollY.value, …) }));
```

**Proč:** posunem řízený styl v Reanimatedu stál commit ShadowTree v každém snímku a posun se sekal
i s vypnutými efekty (kolo 4–5, P1). Průhlednost karty se stínem a plátnem nutí kreslit mimo obrazovku
v každém snímku (P2). Reanimated zůstává na všechno, co posun neřídí (nájezd, odškrtnutí, oblouk dne).

**Animace v Reanimatedu mimo strom obrazovky (E33b, 2026-12-24).** Bez přepínače zapisuje Reanimated každý snímek
každé animace přes celý strom všech otevřených záložek. `package.json` →
`reanimated.staticFeatureFlags.IOS_SYNCHRONOUSLY_UPDATE_UI_PROPS: true` posílá průhlednost, transformace, barvy
pozadí a okrajů a zaoblení přímo do pohledu. Změřeno (12 rychlých odškrtnutí, simulátor, vývojový režim):
nejhorší zásek JavaScriptu 4456 → 529 ms, ztracený čas obrazu 1200–2200 → ~600–770 ms, zápisy animací do stromu ~1000 → 1.
- Je to **nativní** nastavení: platí až v novém buildu, ne po `npm start`.
- Jediná jiná vlastnost (šířka, výška, `top`, barva textu) ve stylu pošle celý pohled zase přes strom.
- **Panel, který se posouvá a má uvnitř něco na klepnutí, musí mít ve stylu `...TOUCH_TRAVEL`** (`ui/touchTravel.ts`).
  Dotyk Reactu se ptá stromu, kde tlačítko stojí: bez toho se tlačítka otevřeného formuláře hlásila o 900 bodů níž
  a klepnutí s drobným pohybem prstu by se ztratilo. Seznam panelů hlídá `touchTravel.test.ts`; nový panel do něj přidej.
- **Co běží při odškrtnutí, jede na `Animated` z React Native s nativním ovladačem** (`CheckButton`, záře karty
  návyku, řádek na Domů). Zápis Reactu uprostřed animace Reanimatedu vrátí pohledu na jeden snímek starší hodnotu
  a kolečko probliklo; nativní ovladač je proti tomu chráněný. Omezený pohyb ošetři ručně (`useReducedMotion`).
- **🚨 Bez pohybu stojí nový stav rovnou ve vykreslení, které ho přineslo** – nikdy `setValue` v efektu:
  ```typescript
  // ✅ CORRECT
  opacity: reducedMotion ? (done ? 1 : 0) : fade
  // ❌ WRONG
  useEffect(() => { if (reducedMotion) { fade.setValue(done ? 1 : 0); return; } … }, [done]);
  ```
  **Proč:** `setValue` je na obrazovce hned, ale React se o něm dozví až za 48 ms. Zápis, který přijde mezitím, vrátí starou
  hodnotu: číslo cíle bliklo 6 → 5 → 6 i s pruhem a fajfka návyku přišla 35 ms po své kartě (natočeno 2026-12-29).
  Hlídá `oneStep.test.ts` v celé appce.
- **Změna jedním krokem se umí ztratit.** Omezený pohyb dělá z každého `withTiming`/`withSpring` jediný krok, stejně jako
  prosté `x.value = 1`. Zapisuje-li ve stejné chvíli React, vrátí pohledu starou hodnotu a další snímek, který by ji
  opravil, už nepřijde. Drží se do příštího zápisu Reactu, třeba minuty (2026-12-24: s omezeným pohybem chyběl po
  návratu z Trofejí odznak úrovně). Co se mění spolu se zápisem Reactu a nic po něm nenásleduje, nech prolnout i při
  omezeném pohybu: `withTiming(x, { duration: 180, reduceMotion: ReduceMotion.Never })`. Prolnutí není pohyb.
  **Sled ho potřebuje v každém článku i u sebe** (`withSequence(ReduceMotion.Never, withDelay(…, ReduceMotion.Never))`):
  bez něj skočí rovnou na konec, takže co má přijít a zase odejít, není vidět vůbec (štítek LEVEL UP, 2026-12-29).
  Podle zdrojového kódu to tak má i nejnovější verze knihovny (4.9.0). Novou animaci proto vždy zkus s omezeným pohybem.
- **Ztratit se umí i konec krátkého prolnutí (2026-12-28).** React si hodnotu opíše, když zápis připravuje, a vrátí ji
  pohledu, až když ho provede. Staví-li se zrovna celá stránka, je mezi tím i přes 100 ms: odznak úrovně po otevření
  stránky úrovní dojel na nulu a opožděný zápis ho vrátil na 60 %. Zůstal tak, dokud se na stránce nic nepohnulo. Co se
  mění **ve chvíli, kdy se otevírá stránka, a zůstává nad ní**, patří na `Animated` z React Native s nativním ovladačem
  (`LevelBadgeLayer`): takovou průhlednost a transformaci React nepřepisuje. Uvnitř stránky to nevadí, tam za chvíli
  přijde další zápis. Oprava u kořene je pár řádků v nativní části knihovny (po zápisu Reactu znovu poslat hodnoty,
  které mezitím prošly zkratkou) – čeká na příští nativní build, `premium-design-plan.md` 11.11.
- Android má obdobu (`ANDROID_SYNCHRONOUSLY_UPDATE_UI_PROPS`); zapnout až po ověření na Androidu.

```tsx
// ✅ CORRECT – sheet s tlačítky
useAnimatedStyle(() => ({ ...TOUCH_TRAVEL, transform: [{ translateY: (1 - p.value) * 600 }] }));
// ❌ WRONG – tlačítka zůstanou ve stromu 600 bodů pod okrajem
useAnimatedStyle(() => ({ transform: [{ translateY: (1 - p.value) * 600 }] }));
```

### Pravidlo 3: Dotyk a zvuk jen přes slovník pocitů

```tsx
// ✅ CORRECT
import { feel } from '@/src/services/feelService';
feel('saved');
<PressableScale feel="press" onPress={…} />   // výchozí je 'tap'

// ❌ WRONG
impact(ImpactFeedbackStyle.Medium);
notification(NotificationFeedbackType.Success);
```

**Proč:** v laboratoři bylo 32 ručních vibrací a stejný okamžik se jinde cítil jinak. Okamžik má jedno
jméno a jméno rozhoduje o vzoru i zvuku (`src/constants/feel.ts`). Zvuk jen u velkých
okamžiků (`SOUND_MOMENTS`: 6 vzácných oken, nová úroveň, hotový den) — co se děje mnohokrát denně, mlčí,
jinak se to do týdne změní v hluk. **Jediná schválená výjimka:** „Zvuk při odškrtnutí“ v Nastavení, výchozí
stav vypnuto; zní jen při odškrtnutí, zrušení odškrtnutí mlčí. Vypínače uživatele vždy vyhrají.

### Pravidlo 4: Jedna rodina písma na tloušťku, nikdy `fontWeight`

```tsx
// ✅ CORRECT
<AppText variant="bodyStrong">…</AppText>
style={{ fontFamily: fonts.semibold }}

// ❌ WRONG
style={{ fontFamily: 'Figtree-Regular', fontWeight: '600' }}
```

**Proč:** Android u vlastního písma s `fontWeight` potichu přepne na systémové písmo. Písmo ikon
(`SelfRiseIcons`) musí mít PostScript název — bez něj iOS kreslí ikony jako „?“ (P78). Písma se
načítají při startu (`app/_layout.tsx`) a chyba písma start nezablokuje (systémové písmo jako náhrada).

**Výška řádku jde jen přes `typeStyle()`** (`AppText` ho používá). Na iOS přidá výšce řádku hodnotu těsně
nad mřížkou pixelů (`src/design/textGrid.ts`): React Native 0.83 jinak u odstavce dole v dlouhé stránce
(rámeček přes y = 2048 na 3× displeji) zaokrouhlí výšku o vlásek pod potřebnou a iOS poslední řádek
nezalomí, ale ořízne (RN #58970, P81). Ručně psaná celá výška řádku (`lineHeight: 22`) tu rezervu nemá.

### Pravidlo 5: Žádný `Modal` z `react-native`

```tsx
// ✅ CORRECT — okno je View ve vrstvě nad obrazovkou (design-migration-plan.md kap. 6.0)
// ❌ WRONG
import { Modal } from 'react-native';
```

**Proč:** dvě nativní okna přes sebe appku zamrazila (`technical-guides:Startup-Orchestrator.md`).
Okna nového vzhledu jsou View ve vrstvě a ve frontě po jednom (E4, E8). Ráčna to hlídá.

### Pravidlo 6: Kontrast hlídá test, ne oko

```text
✅ CORRECT — po každé změně barvy: npx jest src/design
❌ WRONG — „na mém telefonu to je vidět“
```

**Proč:** test kontrastu (`src/design/__tests__/contrast.test.ts`) při převodu tokenů našel tři chyby,
které v laboratoři nikdo neviděl (P80). Text ≥ 4,5 : 1, velký text a značky ≥ 3 : 1, oba režimy.

---

## Tokeny (`src/design/tokens.ts`)

| Skupina | Co v ní je |
|---|---|
| `palettes.light` / `.dark` (`Palette`) | plocha, povrch, text, tlumený / slabý text, hlavní, odměna, plamen, úspěch, nebezpečí (+ `onDanger`), led, barvy návyků, grafy |
| `fixed` | barvy stejné v obou režimech: bílá, černá (závoj), inkoust, zlato, jiskra |
| `type` (`TypeVariant`) | `display`, `title`, `titleSm`, `number`, `numberMd`, `numberSm`, `body`, `bodyStrong`, `entry` (vlastní slova uživatele v deníku: Fraunces Regular 17/26), `label`, `caption`, `overline` |
| `space`, `radius`, `motion` | mřížka 4/8; 12 / 16 / 24 / 28 (spodní okna a okna oslav) / pilulka; časy a pružiny |
| `rarity`, `tier` | barvy vzácnosti trofejí a šesti stupňů úrovní |
| `sky`, `sun`, `skyGold`, `getDaypart()` | nebe a slunce hrdiny podle denní doby |
| `signatureTones` | dvě barvy každé podpisové ikony |
| `night`, `SPLASH_*`, `curtain` | noční scéna úvodu a spuštění (vždy tmavá); barvy opony při spuštění (ocas noci, světlo obzoru, záře za S) |
| `shadows` | stíny plovoucích vrstev (oznámení, panel, okno trofeje…) |
| `c.shadow`, `c.shadowTile` | stín karty; `shadowTile` pro dlaždice těsně vedle sebe (pás návyků na Home) – drží se pod dlaždicí, stín karty by přes úzkou mezeru ztmavil sousední |
| `withAlpha()`, `onHabitColor()` | průhledná verze barvy (jen `#RGB` / `#RRGGBB`, jinak výjimka); čitelný symbol na barvě návyku |

V komponentě: `const { c, mode } = useDesign();` (`src/contexts/ThemeContext.tsx`).

## Stavební prvky (`src/components/ui/`)

| Prvek | Na co |
|---|---|
| `AppText`, `typeStyle()`, `toneColor()` | každý text; strop zvětšení písma podle varianty; `accessibilityLabel` pro text s ikonou. `maxScale` = nižší strop (popisky spodní lišty 1,3), `fit` = jeden řádek, který se radši trochu zmenší (do 0,75), než aby skončil „…“, `wordFit` = slovo se nikdy nerozdělí mezi písmeny (sekce „Největší systémové písmo“) |
| `TextProbe` (+ `wordFitLogic.ts`) | neviditelná jednořádková kopie textu, která nahlásí svou šířku – rozhodnutí o rozložení dřív, než se slovo rozláme (E27) |
| `Surface` | karta (povrch, okraj, stín, volitelný přechod). Mění-li výšku, dostane `layout`: tentýž přechod jako obal, který posouvá karty pod ní, jinak její hrana skočí v jednom snímku (vzor: karta cíle, `technical-guides:Goals.md`) |
| `PressableScale` | každé ťuknutí: stisk na nativním ovladači + okamžik `feel` (`'tap'` výchozí = jemné ťuknutí z laboratoře, `'press'` pevnější, `null` když si ho volá sám). `hitSlop` = dotyková plocha kolem malé kresby, aby každý cíl měl aspoň 44 pt (ikona 32 pt → `hitSlop={6}`, 36 pt → `4`); mezi sousedy nejvýš polovina mezery, jinak jeden čip krade ťuknutí druhému |
| `Rise` | nájezd ve svém okně společné časové osy (`IntroProvider`, `useIntroWindow`). **Hraje jednou** (R-32): stránka, která spala za jinou záložkou, je po návratu prostě zpátky (nebezpečná zóna 23) |
| `Arrive` (`Arrive.tsx`) | něco přijede: zdola (části formuláře, nový zápis), ze strany (další měsíc), z ničeho (odznáček, kroužek „zpět“). **Jediný způsob, jak smí věc při objevení měnit místo nebo velikost** – viz „Příjezd bez `entering`“ |
| `LaunchProvider`, `LaunchCurtainLayer`, `useLaunch` (`launchCurtain.tsx`) | opona při spuštění (E23): hodiny spuštění v kořeni appky, Domov je čte přes `IntroProvider clock`; okna fronty čekají, dokud je opona nahoře. Import přímo ze souboru (ne z `index`). Pravidla startu: `technical-guides:Startup-Orchestrator.md`, „Výjimka: opona“ |
| `AnimatedNumber`, `RollingNumber` | čísla, která se plní / odvalují; jen tabulkové číslice (Figtree). `RollingNumber`: na `Text` jde **základní** `lineHeight` (systém ho zvětší sám), na `View` (okno sloupce, krok pásu) výška už zvětšená – dvojí zvětšení posadilo číslice pod řádek (E27). **Odvalí se jen číslo stejného tvaru** (`canRoll`): přibude-li číslice nebo se změní slovo („91 %“ → „100 %“, „1 zápis“ → „2 zápisy“), staré zmizí (120 ms) a nové se objeví (200 ms). `align` říká, který okraj u toho stojí: `left` (výchozí), `center` uvnitř kruhu, `right` u pravého kraje |
| `Unfold` (`Unfold.tsx`) | něco přibude **doprostřed** stránky: rozevře se do své výšky a co je pod tím, rovnoměrně ustoupí. `still` = bylo to tam od začátku, nic se nehýbe. Obsah leží **mimo tok** krabice (`position: 'absolute'`): v krabici s nulovou výškou ho Yoga změří jako nulu a nikdy se neotevře (vidět jen na simulátoru) |
| `ProgressBar` | pruh, výplň se posouvá (`translateX`), konce se nemačkají |
| `DayArc`, `MiniArc` | oblouk dne se sluncem; smyčky jen když `ambient` = 1. Slunce se v klidu kreslí 30× za sekundu (`SPIN_FRAMES`): hodnoty běží dál, plátno dostane jen každý nový dílek otáčky. `children` = co se uvnitř vznáší (krystal na Home), leží mezi dotykovou vrstvou značek a bublinou se jménem. Kde má oblouk střed a poloměr, říká `dayArcGeometry(width)` – nikdy to nepočítej podruhé |
| `LevelCrystal`, `CrystalStill`, `CrystalRing` (`Crystal.tsx`) | krystal úrovně jako obrázek a prsten vzácných trofejí. `unlit` = kapitola, která teprve čeká: týž krystal bez světla, ve tmě ztlumený, na bílé z čirého ledu (tmavý by tam přebil i ty dosažené); podobu určuje jediná matice `unlitMatrix` (`crystalUniforms.ts`) pro obrázky i živý krystal. Živý krystal je `src/components/crystal/FloatingCrystal.tsx` (`technical-guides:Home.md`, pravidla 6 a 7); jeho barvy jsou data kresby v `crystalData.ts`, ne tokeny |
| `MonthStill` (`Crystal.tsx`) | kámen měsíční výzvy jako obrázek: kámen podle měsíce, tvar podle hvězd (`monthStone`, `monthStage` v `crystalHue.ts`). Živý má vlastnost `hue`; obrázek i živý kámen čtou tytéž barvy (`stoneColours.ts`), takže se nerozejdou. **Led = úroveň, zlato = hotový den, kámen = měsíc**, jinam se nepůjčují. Text k němu barví `stoneColours(name).text[mode]`; hvězdičky pod ním token `starInk` (zlatá `reward` je na bílé kartě moc světlá) |
| `DarkScene` (`ThemeContext.tsx`) | obal scény, která je tmavá v obou režimech: všechno uvnitř čte tokeny tmavého režimu (zrod kamene měsíce) |
| `PageTopBar` s `back` | stránka uvnitř jiné stránky: šipka zpět vlevo místo křížku vpravo |
| `CheckButton` | odškrtnutí (`feel('check')` / `feel('uncheck')`) |
| `Chip`, `IconBadge`, `Divider` | drobnosti |
| `Ring`, `Stars` | kruh s procenty (jen přes `percentOf`: 100 % až po dosažení cíle); pět hvězd |
| `StreakFlame` | plamen série deníku; stav zvenku, hraje jen na zaměřené obrazovce (`useIsFocused` – musí být uvnitř obrazovky navigace); konec zahřátí hlásí `onWarmed`, při sníženém pohybu hned. Animace (`assets/animations/fire-effect`, `ice-effect`, `ice-to-fire-transition`) jsou živá verze ikony plamene a mění je **jen** `scripts/build-streak-flame.py` (E31b): poslední snímek zahřátí = snímek 0 ohně (výměna bez skoku), celá záře leží uvnitř obrázku 200 × 200 (jinak je dole rovně uříznutá), plamen vyšlehne až na konci (vibrace `ignite` při `onAnimationFinish` na něj padne); jen tvary a přechody, žádné rozmazání ani masky |
| `SignatureIcon`, `InlineIcon` | podpisové ikony ⭐ 🔥 👑 🏆 a záložky z písma `SelfRiseIcons` |
| `ScrollCard`, `usePageScrollFrame`, `useCardSeen`, `useCardInView`, `useScrollRest` | choreografie posunu a klid při posunu. `useCardInView` = karta je právě na obrazovce (plamen mimo ni stojí). Karta odjíždějící nahoru se zmenšuje ke **svému spodnímu okraji, který stojí** (`recedeEnd` v `scrollChoreographyLogic.ts`, test) – nikdy nezajede pod další sekci; dřív se posouvala o 22–35 % výšky a text hrdiny prosvítal mezi dlaždicemi rychlých akcí a pod nadpisy sekcí (E31d). Varianta `row` (pás přes okraje obrazovky) jen najede, nezmenšuje se: zmenšená by ukázala uříznuté kraje |
| `PageEdge`, `EdgeMelt` (`PageEdge.tsx`) | slova, která odjíždějí pod horní řádek, se rozplynou v barvě podkladu, místo aby je okraj uřízl v půlce písmen. `PageEdge` = konec posuvníku záložky (sourozenec za ním, uvnitř `ScrollFrameProvider`), ukáže se až s prvními body posunu. `EdgeMelt` = samotný přechod, stojí pořád; jen tam, kde stránka začíná aspoň 16 body vzduchu (pod hodinami v `PageTopBar`, pod nadpisem obou formulářů); s `up` stojí obráceně na spodní liště s tlačítkem (oba formuláře) – vlasová linka tam řezala písmena. Home předává `ground`: za jejím horním řádkem je nebe, jeho barvu v tom místě říká `homeSky.ts` (`technical-guides:Home.md`) |
| `TabBar` (+ `tabBarLogic.ts`, `glass.ts`) | spodní lišta (E3): vlastní ikony, klouzavá pilulka (visí s ikonou od horního okraje lišty, `PILL_TOP`, takže sedí i s větším písmem); `tabPress` vždy, přepnutí jen nezaměřené záložky; ikona pro každou trasu `app/(tabs)` (test). Pluje **nad** stránkou – sekce „Spodní lišta nad obsahem“ |
| `useTabPageInsets`, `useTabReselect`, `useScrollToTopOnReselect` (`tabPage.ts`) | místo pro lištu a banner na stránkách záložek; ťuknutí na už otevřenou záložku: vyjede nahoru, otevřený panel úrovně jen zavře (`openPanel` v `overlayRegistry.ts`) |
| `TopRow`, `RoundButton` | horní řádek záložky (E3): `insets.top` + `TOP_ROW_OFFSET` (8) + `TOP_ROW_HEIGHT` (48); vrstva odznaku, panel úrovně i přílet trofeje berou **tytéž konstanty** (jinak odznak nesedí s tlačítky); vlevo místo pro odznak (E7), tlačítka vpravo; kulaté tlačítko 44 pt |
| `BottomSheet`, `useKeyboardLift`, `ConfirmSheet`, `PageTopBar` (`sheets.tsx`) | spodní okno (dokud je otevřené, reklamní banner se nekreslí a okno sjede k dolnímu okraji – `bannerGate`, `technical-guides:AdMob.md`; nad klávesnicí, zavírá závoj / zpět / tažení – ne s textovým polem), potvrzení smazání (místo `Alert`, O-14; tlačítko `onDanger`; `tone="primary"` = klidná cesta dál bez ztráty, např. „Otevřít nastavení“, E20), horní řádek karty s křížkem (E4) – od 2026-12-25 **stojí nad posouvaným obsahem** (`topInset`; `raised` = uvnitř `DetailFrame`, kde se zavření ozve samo), obsah začíná dílem `PageTopSpace`; bez `left`/`right`, ty na tabletu posunou sloupec mimo střed. Od 2026-12-28 kreslí i **pruh pod hodinami** s rozplynutím pod ním (`ground` = barva stránky); routa ani detail si vlastní nedělají (nebezpečná zóna 25). Lišta s vrácením (`UndoToast`) smazána 2026-12-11 – potvrzení zápisu je v kartě cíle (`technical-guides:Goals.md`) |
| `DetailFrame` | detail rostoucí z karty a zpět do ní – jeden díl pro deník, návyk i výzvu; obsah přes `children(close, p)` (E4); `ground` = barva pozadí po otevření (`canvas` u stránky s kartami), cestou se přelije z barvy karty |
| `useDragToClose`, `DetailScroll` (+ `dragToCloseLogic.ts`) | zavírání tažením: po puštění zavřít, nebo vrátit celé (E4) |
| `useOverlayCover`, `useOverlayCovered`, `useOverlayBack` (`overlayRegistry.ts`) | „něco je otevřeno“ pro panel úrovně; Android zpět jen na zaměřené obrazovce (E4) |
| `DayDoneSunriseLayer`, `celebrateDay()` (`src/components/moments/DayDoneSunrise.tsx`) | východ slunce hotového dne; barvy `sunrise` v tokenech, pravidla `technical-guides:Home.md`, pravidlo 3 |
| `stage.ts`, `useWindowTurn` (`src/components/moments/`) | kdo má obrazovku: světlo → slunce → okno → jeho XP a štítek úrovně → další okno (`technical-guides:Gamification-UI.md`, „Okno se zařadí hned, otevře se, až je na řadě“) |
| `useWindowMotion`, `PrimaryButton`, `windowStyles` (`windowFrame.tsx`) | rám oken oslav: příjezd, oznámení čtečce, odchod vždy ohlášený (E4; okna E8, E10, E18) |
| `Frame`, `useFrameRoom` (`src/components/moments/MomentWindows.tsx`) | společná karta oken z fronty momentů, **pravidlo „Okno a tlačítko“** níže |
| `Ring` (`Ring.tsx`) | kroužek s procenty. První plnění počká, až stránka stojí; každá další změna odpoví hned a do 700 ms (`RING_CHANGE_MS`), protože okno splněného cíle se otevírá přes plný kroužek |

## Okno a tlačítko (2026-12-28)

```tsx
// ✅ CORRECT – tlačítko zvlášť, vždycky na očích; posouvá se jen obsah
<Frame button={<PrimaryButton … />}>{obsah}</Frame>

// ❌ WRONG
<Frame …>{obsah}<PrimaryButton … /></Frame>                       // s velkým písmem skončí pod okrajem displeje
<ScrollView onContentSizeChange={(_, h) => setContent(h)}>      // výška i s místem, které si rám sám přidal
```

**Proč:** s největším běžným písmem na malém iPhonu tlačítko nebylo vidět a na iOS jiná cesta z okna není.
- **Obvykle se vejde všechno**, nic se neposouvá a záře se neořezává (`overflow: 'visible'`). Teprve když ne, obsah se
  posouvá a pod tlačítkem se rozplývá.
- **Rozhoduje výška samotného obsahu**, ne posuvníku. Rám při posouvání přidá dole místo na rozplynutí, a kdyby se
  počítalo i to, okno by se posouvalo dál, i když krystal mezitím ustoupil (2026-12-29, `windowFrame.test.tsx`).
- Kolik místa rám bere sám, říká `FRAME_TAKES`; okno s krystalem podle toho počítá jeho velikost.
- `TrophyWindow` má vlastní rozložení (medaile přes okraj panelu), ale stejné pravidlo: `trophyStage.ts`.

## „Zpět“ tahem a věci pod prstem (2026-12-28)

iOS 26 bere jako „zpět“ tah doprava **odkudkoli** na stránce. Kde se prstem otáčí krystal, zavřelo jeho otočení celou
stránku (úrovně, Síň trofejí). Taková stránka má v `app/_layout.tsx` `...BACK_FROM_EDGE`: „zpět“ začíná do 44 bodů od
levého kraje.
- ❌ `fullScreenGestureEnabled: false` – s ním v simulátoru nevracel ani tah od kraje.
- Nová stránka s něčím, co se táhne do stran, patří do seznamu v `backFromEdge.test.ts`.

### Náklon v prostoru a světlo přes obrázek (2026-12-29, `TiltMedal.tsx`)

```tsx
// ✅ CORRECT – co se naklání, má vlastní obal a v něm nic vedle sebe
<Stín />
<View collapsable={false}><Animated.View style={naklon}>…</Animated.View></View>

// ❌ WRONG
<Stín /><Animated.View style={naklon}>…</Animated.View>     // odkloněná půlka zajede za stín
uniform float3 jiskry[3];                                    // na telefonu appka spadne
```

**Proč:** iOS řadí sousední vrstvy podle hloubky, takže odkloněná půlka zmizí za sousedem, který leží pod ní. A knihovna
Skia v telefonu bere seznam v shaderu jako jednu položku a vyhodí chybu, i když mimo telefon tentýž shader kreslí správně.
- Obrázek, který nese čísla (směry plošek), potřebuje `colorSpace="srgb"` a `FilterMode.Nearest`: jinak se čísla převedou
  jako barvy nebo smíchají na hranách.
- Shader jde vyzkoušet bez telefonu: `canvaskit-wasm` v testu (`medalShine.test.ts`).
- Barvy světla, stínu a hrany trofejí jsou v tokenu `rarity.*.cut`.

### Světlo a jeho dopad (2026-12-29, `lightClock.ts`, `Bloom.tsx`)

Appka má jeden motiv pro „tohle se počítá“: **světlo doletí na místo, místo odpoví.** Návyk → krystal (Home), zápis →
dílek dne (Deník), zápis u cíle → zářez na pruhu, splněný cíl → kruh v jeho okně.

```tsx
// ✅ CORRECT – jedny nativní hodiny (hodnota = ms od startu); dráha světla i všechno, co rozsvítí, se z nich jen odečítá
useEffect(() => runLightClock(clock, SCENE_MS), [clock]);
opacity: along(clock, [LANDS, LANDS + 50], [0, 1]);           // rozsvícení
transform: [{ scale: swell(clock, LANDS, 1.6) }];             // poskočení
<Bloom clock={clock} at={LANDS} color={color} />              // jedna vlna
<RollingNumber text="+125 XP" on={{ clock, at: REWARD }} />   // číslo se odvalí

// ❌ WRONG
Animated.timing(v, { toValue: 1, delay: LANDS, useNativeDriver: true });   // zpoždění hlídá JavaScript
Animated.sequence([letí, svítí]);                                          // druhá část začne, až se JavaScript uvolní
runLightClock(letu, 620); runLightClock(karty, 1200);                      // dvoje hodiny: rozejdou se
```

**Proč:** v okamžiku dopadu má JavaScript nejvíc práce – ukládá zápis a počítá XP. `delay` i `sequence` v `Animated`
z React Native přes něj jdou i s nativním ovladačem: karta odpovídala o 150 ms později, než světlo dopadlo, a „+000 XP“
stálo 0,7 s, než se odvalilo.
- 🚨 **Jedny, ne „spuštěné zároveň“.** Na iOS jde každé spuštění na hlavní vlákno samo a čas se mu počítá od prvního
  snímku. Co se mezi dvě spuštění vejde (zavírá se okno, klávesnice), o to se rozejdou: bod na cestě svítil dřív, než
  k němu světlo dorazilo (nalezeno na nahrávce 2026-12-29). Letí-li světlo ve vrstvě a odpovídá karta, dostanou stejnou
  `Animated.Value` (`clock` v letu, `habitLights.ts`); natahuje ji ten, kdo odpovídá.
- **Číslo na hodinách** (`RollingNumber` s `on`) se odvalí z toho, co tam stálo, poprvé od nuly. Když světlo skončí a číslo se
  změní bez něj, naváže obyčejná pružina ze stejného místa.
- `SCENE_MS` musí být delší než poslední věc na hodinách. Co po konci hodin nedojelo, tam zůstane stát (`clockRollMs`, test).
- **V takové scéně nic ze Skie, co na obrazovce ještě nebylo.** Pro každý nový druh kresby (přechod, záře) si Skia připraví
  shader na hlavním vlákně při prvním nakreslení; okno splněného cíle kvůli tomu uprostřed oslavy stálo. Obyčejné vrstvy
  (`transform`, `opacity`, `boxShadow`) nic nepřipravují. Vzor: `GoalRing.tsx`.
- Omezený pohyb: hodiny se nenatahují, stojí rovnou na konci. Nativní ovladač ho sám nehlídá.
- Dotek a zvuk spouští časovač na stejný okamžik; zvuk o `lastNote()` dřív, aby na dopad padl jeho poslední tón.
- Hodiny umí říct, že skončily: `runLightClock(clock, ms, over)`. Jen na úklid (odebrat, co už není vidět), nikdy na
  další pohyb.

#### 🚨 Dopad má obrazovku pro sebe (2026-12-29, `src/services/xpDisplay/xpWait.ts`)

```ts
// ✅ CORRECT – kdo pošle světlo, řekne, do kdy je vidět jen to, co rozsvítilo; „+N XP“ i jiskry počkají
holdXpUntil(landing + LOOK_MS);

// ❌ WRONG – světlo dopadá, a ve stejné chvíli vyskočí „+20 XP“, rozletí se jiskry a stránka pod tím poskočí
feel('saved'); showXp(); openRoad();
```
**Proč:** když se na jedno ťuknutí stane všechno najednou, není vidět nic. Nezávislý kritik to jmenoval jako hlavní
rozdíl proti špičce: „tři odpovědi ve stejném snímku“.

- **950 ms od ťuknutí** patří světlu a tomu, co rozsvítí (`BAR_FIRST_MS` = let 460 + pohled 490, `LOOK_MS`). Teprve potom
  okno, „+N XP“ s jiskrami a všechno, co mění rozložení stránky.
- Jeden společný okamžik pro všechna XP, ne pro každý zisk zvlášť: jiskry nesou hodnoty kroužku od svého startu, takže
  musí vyletět v pořadí, v jakém XP přišla. Víc než 2 s dopředu = přetočené hodiny, neplatí.
- **Končí-li krok oknem, jeho XP nečeká na čas, ale na tlačítko okna** (`xpLedger`, `windowXp.ts`,
  `technical-guides:Gamification-UI.md`): v 950 ms se okno otevírá a jiskry by letěly pod ním.
- Slaví-li den slunce, přijde až po dopadu (`celebrateDay(druh, kdy)`) a na ně čeká zbytek: okna fronty (`useWindowTurn`), série
  a bonusová cesta v Deníku (`useDayDone`).
- Bez světla (omezený pohyb, mimo obrazovku) nečeká nic.

## Příjezd bez `entering` (2026-12-28)

```tsx
// ✅ CORRECT
<Arrive delay={80}>{část formuláře}</Arrive>
<Arrive key={měsíc} from={dopředu ? 'right' : 'left'}>…</Arrive>
<Animated.View exiting={FadeOut} layout={LinearTransition}><Arrive>…</Arrive></Animated.View>

// ❌ WRONG – posun nebo zvětšení přes `entering`
<Animated.View entering={FadeInDown.delay(80).duration(260)}>
<Animated.View entering={ZoomIn}>
```

**Proč:** Reanimated na Androidu při zaneprázdněném telefonu ztratí poslední snímky příjezdu a dodatečně vrátí jen
průhlednost (`LayoutAnimationsProxyCommon.cpp`, sami tomu říkají „flaky“). Celý formulář cíle zůstal o 25 bodů níž a
pole, do kterého se psalo, pod tlačítkem (změřeno na emulátoru; jindy 3 body nebo 0,4). `FadeIn` a `FadeOut` smí zůstat,
hýbat se nesmí nic. Hlídá `arrive.test.tsx` v celé appce.

- Co má i odchod (`exiting`) nebo mění místo (`layout`), potřebuje **vlastní obal** kolem `Arrive`.
- `still` = věc je na místě od začátku (seznam cílů, kde přijíždí jen ten nový).

## Formulář a klávesnice (2026-12-28)

Stránka s poli a tlačítkem, které jede na klávesnici: nový návyk, nový cíl, kroky úvodu. Okna (`BottomSheet
keyboardAware`) jedou na klávesnici celá.

```tsx
// ✅ CORRECT
const { lift } = useKeyboardLift(rootRef, bottomInset);              // tlačítko stojí na klávesnici
const { reveal, grown, covered } = useFieldReveal({ rootRef, scrollRef, scrollY, bar });
<ScrollView ref={scrollRef} contentContainerStyle={{ paddingBottom: … + covered }}>
  <TextInput
    onFocus={() => reveal(ref.current)}
    onContentSizeChange={() => grown(ref.current)}                   // jen víceřádkové pole: roste nad tlačítko
    {...fieldColors(c)}
  />

// ❌ WRONG – jeden pokus 320 ms po ťuknutí: klávesnice přijela později a pole zůstalo pod tlačítkem (iPhone SE)
onFocus={() => setTimeout(posunK, 320)}
// ❌ WRONG – React Native posuvník použije znovu pro další stránku a místo pro klávesy v něm nechá
<ScrollView automaticallyAdjustKeyboardInsets>
// ❌ WRONG – na Androidu počítá od spodku stavového řádku, klávesnice od horního okraje obrazovky
view.measureInWindow((x, y) => setLift(y + height - e.endCoordinates.screenY));
```

**Proč:** pole jde změřit, až když má kurzor **a** ví se, kde klávesnice bude, a nikdo neví, co přijde druhé.
`useFieldReveal` proto čeká na obojí a platí poslední pohled.

**Místo pro klávesy si stránka dělá sama, na obou systémech stejně** (`covered` = o kolik musí být obsah delší, jinak
poslední pole nemá kam vyjet; `air` = navíc místo pro tlačítko, když ho stránka sama nemá). Systémové
`automaticallyAdjustKeyboardInsets` je **zakázané** (test `noKeyboardInsets.test.ts`): formulář zavřený s otevřenou
klávesnicí předal svůj posuvník i s 900 prázdnými body další stránce. Ta šla odsunout hluboko do prázdna a v Síni
trofejí iPhone kvůli tomu odvezl hledání za hodiny (nalezeno 2026-12-28 na simulátoru, testy to vidět nemohly).
- Na iPhonu jede stránka nahoru **spolu s klávesnicí**, jedním pohybem.
- Při zavření klávesnice nejdřív plynule sjede do svých mezí a teprve potom se zkrátí, jinak by skočila.

Android se od iPhonu liší dvakrát a pokaždé skončilo tlačítko nebo pole pod klávesami:
- `measureInWindow` je tam proti klávesnici o stavový řádek jinde → jen `measureOnScreen` (`keyboardPlace.ts`);
- o klávesnici, která **zůstala stát** z předchozí stránky, se nová stránka nedozví → `followKeyboard` se zeptá sám
  (`Keyboard.metrics()`).

**Dolů pomaleji než nahoru** (`DOWN_SLOWER` v `keyboardPlace.ts`, jen iPhone): stejná křivka, která nahoru běží těsně před
klávesnicí, dolů spadla za ni a tlačítko na chvíli zapadlo pod klávesy (natočeno po snímcích). Co jede spolu s tlačítkem
(karta v úvodu), má **stejnou křivku i dobu**, jinak do sebe narazí.

**Formulář se pod prsty nehýbe.** Řádek, který by přibyl s prvním znakem, stojí od začátku (náhled cíle: bledý příklad),
pole s názvem je vysoké i na emoji.

Další čtyři věci, na které to narazilo:
- **Stránka, která se s klávesnicí sama přestavuje** (kroky úvodu: dlaždice ustoupí) → `moves`: pole se měří, až
  všechno stojí, a cestu zpátky si stránka řídí sama.
- **Stránku někam poslal kód, když klávesnice už stála** → `lookAgain()`: podívá se, až stránka dojede.
- **iPad se skutečnou klávesnicí** ohlásí prázdnou klávesnici (výška 0) u horního okraje obrazovky – platí za
  „klávesnice není“ (`followKeyboard`). Bez toho vyjelo tlačítko ke stropu.
- **Android neřekne, že stojící klávesnice změnila výšku** (číselník → písmena s nabídkou slov, otočení tabletu).
  Tlačítko je pak o ten kousek vedle, dokud se klávesnice nezavře. Z JavaScriptu to zjistit nejde, chce to
  nativní odsazení (příští build, `premium-design-plan.md` 11.11). Nehledej na to časovač.

**Vzhled pole** (test `textFields.test.tsx` hlídá celou appku):
- `fieldColors(c)` na **každém** poli. Dává kurzor a jeho úchyty (Android by je nakreslil do vlastní tyrkysové) a světlou
  nebo tmavou klávesnici podle appky (`keyboardAppearance`; iPhone by se řídil telefonem a pod světlým formulářem stála
  tmavá). Úvod je noční v obou režimech → `keyboardAppearance="dark"`.
- **Jednořádkové pole má `fieldType(…)`, ne `typeStyle(…)`**: s naší výškou řádku posadí iPhone slova o 3 body níž,
  než je střed políčka. Víceřádkové pole zůstává na `typeStyle`. `fieldType` dává na iPhonu **přirozenou** výšku řádku
  písma (`NATURAL_LINE`: Figtree 1,2, Fraunces 1,233; test ji čte přímo ze souborů písem), na Androidu žádnou.
  ❌ Nechat ji na iPhonu prázdnou (do 2027-01-02): iPhone políčka recykluje, a když hledání v historii dostalo to, do
  kterého se předtím psal zápis, zůstala mu jeho výška řádku a nápověda „Hledat“ seděla o 3–4 body níž.

**Panel s polem bere klávesnici s sebou.** `BottomSheet` to dělá sám; vlastní panel (úprava cíle a návyku) musí v `dismiss`
zavolat `Keyboard.dismiss()` **před** odjezdem, jinak klávesnice stojí nad stránkou, dokud se panel neodpojí
(`composerClose.test.ts`, 2026-12-29).

**Okno otevřené z výsledků hledání** (`BottomSheet` bez `keyboardAware`) klávesnici schová samo. Dřív vyjelo za ní:
stránka ztmavla a jako by se nic nestalo. Seznam s hledáním má `keyboardDismissMode="on-drag"`, jinak poslední nálezy
zůstanou pod klávesami.

**Políčko, ve kterém je vedle textu ještě něco (lupa, počítadlo znaků, křížek), je `FieldBox`** (`FieldBox.tsx`,
test `fieldBox.test.tsx` hlídá celou appku). Pole samo je vysoké jen jako řádek textu, takže ťuknutí na okraj
políčka, na lupu nebo na počítadlo by neudělalo nic.

```tsx
// ✅ CORRECT
<FieldBox fieldRef={ref} style={styles.search}>
  <Ionicons name="search" … />
  <TextInput ref={ref} style={{ flex: 1 }} {...fieldColors(c)} />
</FieldBox>
// ❌ WRONG – píše se jen po ťuknutí přesně na řádek textu
<View style={styles.search}><Ionicons … /><TextInput style={{ flex: 1 }} /></View>
```

Pole, které je v políčku samo, `FieldBox` nepotřebuje: okraj i pozadí nese ono. Tlačítko Zpět na Androidu schová
klávesnici, ale kurzor v poli nechá; `focus()` by pak neudělal nic, `FieldBox` ho proto nejdřív vezme (`blur`).

## Spodní lišta nad obsahem (premium 11.8)

Lišta je `position: 'absolute'` přes stránky na **všech** platformách, takže stránka sahá až k dolnímu
okraji okna. Místo si drží stránka sama, z jediného zdroje – `useTabPageInsets()`:

- `bar` = výška lišty + spodní bezpečná zóna → `bottom` pruhu s reklamou (neprůhledný, těsně nad lištou);
- `bottomInset` = `bar` + `AD_BANNER_ROOM` → `paddingBottom` každého posuvníku a `bottomInset` každého okna.
  Okno vrátí jen místo banneru (`insetWithoutBanner`), jeho pozadí pokračuje pod lištou.

```tsx
// ✅ CORRECT
const { bar, bottomInset } = useTabPageInsets();
// ❌ WRONG – obsah i tlačítka skončí pod lištou
const BANNER_ROOM = 60;
```

**Proč:** sklo má smysl, jen když pod ním něco projíždí. Vrstvy v kořeni appky (`ProblemNote`, panel
úrovně, `OnboardingAsk`) počítají od okraje okna `TAB_BAR_HEIGHT + insets.bottom` – jako dřív.

- **Liquid Glass** jen na iOS 26+ (`useGlassView()`, `expo-glass-effect` se načítá hlídaně – v buildu bez
  modulu se nic nestane). Starší iOS, Android a „Omezit průhlednost“ = plná barva `c.tabBar`.
- **Čitelnost:** přes sklo leží závoj barvy lišty (`GLASS_VEIL`) a popisky jsou `c.text`; test drží 4,5 : 1
  i nad čistě černým (světlý režim) a bílým (tmavý) obsahem. Závoj neubírej bez testu. Otevřenou záložku
  značí plná pilulka, modrá ikona a tučnější popisek.
- **Ťuknutí na otevřenou záložku** (`tabPress`): otevřený `DetailFrame` se zavře svým pohybem, jinak
  stránka odjede nahoru. S otevřeným oknem nebo skladatelem se neděje nic.
- `ReorderableList` má `bottomCover`: samočinný posun při tažení začíná nad lištou, ne pod ní.

## Největší systémové písmo (E27)

Slovo se **nikdy nerozdělí mezi písmeny** („Gratitu|de“, „Comp|leted“, „Yo|ur hab|its“). Když se
nevejde, rozložení se přizpůsobí – jako u špičkových aplikací ve velkých velikostech písma:

| Kde | Co se stane |
|---|---|
| Úzký sloupec s jedním slovem (stat v Cílech, nadpisek výzvy, dlaždice Deníku) | `AppText wordFit` – text se zmenší přesně o tolik, aby se jeho nejdelší slovo vešlo (nejvýš na 0,6) |
| Řádek, kde se nevejdou kousky vedle sebe | změří se a přeskládají: 4 rychlé akce → 2 × 2, přepínač období pod nadpis, tři čísla pod grafem → seznam „popisek vlevo, hodnota vpravo“ (`technical-guides:Home.md`) |
| Jednořádková lišta (spodní lišta, dlaždice režimu) | `fit` (+ u lišty `maxScale`) |
| Čip vedle něčeho, co nesmí odjet (tempo cíle + „i“) | `Chip fit` – popisek se zmenší na jeden řádek, soused zůstane v kartě |

Pravidla v `src/components/ui/wordFitLogic.ts` (čisté funkce, test), měří `TextProbe`. Čtyři
pasti Androidu, kvůli kterým to tak je:

1. **`flexWrap` u textu nevěřit** – Yoga změřila nadpis „Your habits“ moc úzký a nechala ho vedle
   přepínače rozlámat místo zalomení. Proto se měří a rozhoduje `fitsSideBySide` / `fitsColumns`.
2. **Velikost písma se zaokrouhluje NAHORU na celý pixel** – zmenšení o 2 % (35,2 px) se vykreslilo
   jako původních 36 px. Proto `snappedFontSize` (dolů na celý pixel) a rezerva `FIT_SLACK` 2 pt.
3. **Za spojovníkem Android sám nezalomí** („DEZEMBER-HERA|USFORDERUNG“, „Self-pr|aise“) – `wordFit`
   vkládá neviditelný bod zlomu (`breakAfterHyphens`); čtečka čte původní text.
4. **`flex: 1` + `flexBasis` na Fabricu** nechalo dlaždice na nulové šířce – pro polovinu řádku
   pevná `width`.

`wordFit` potřebuje celé místo: v řádku mu dej `flex: 1`, ne jen `flexShrink` (krabice podle
vlastního textu se s ním zužuje a není co měřit).

## Slovník pocitů

- Okamžiky a jejich vzory: `src/constants/feel.ts` (`FEEL`), zvukové jen `SOUND_MOMENTS`. Milník cíle
  (`goalMilestone`) je bez zvuku, ale znatelně těžší než běžný zápis. Světlo i dotek přijdou při každém překročení
  zářezu, věta a XP jen poprvé.
- Přehrání: `feel('<okamžik>')` ze `src/services/feelService.ts` — vibrace přes `hapticsService`
  (vypínač „Haptic feedback“), zvuk přes `expo-audio` (jeden přehrávač na zvuk, hlasitost 0,5, chyba
  zvuku nikdy neshodí okamžik). Ťuknutí, které se neuloží (předchozí se ještě zapisuje), nesmí nic přehrát: `isBusy`.
- **Tichý režim telefonu vyhraje na obou systémech, na Androidu díky vlastnímu modulu** `modules/selfrise-sounds`
  (`MomentSounds.kt`, most `src/services/androidSounds.ts`). `expo-audio` tam hraje jako média: nahlas i v tichém režimu
  a nechá po sobě relaci, která může převzít tlačítka sluchátek. Náš modul hraje jako systémový zvuk (`SoundPool`,
  `USAGE_ASSISTANCE_SONIFICATION`), jeho hlasitost je hlasitost zvonění. Build bez modulu a iOS → `expo-audio`.
  Modul je nativní: změna v něm = nový build. Ověření: `adb shell cmd audio set-ringer-mode VIBRATE`, odškrtni návyk
  a v `adb shell dumpsys audio` nesmí přibýt `event:started`.
- Odchod z appky zvuk ukončí (jinak knihovna přehraje zbytek po návratu). Zvuková relace na iOS zůstává zapnutá
  (`keepAudioSessionActive`), jen se mísí. Po reklamě s videem se náš režim nastaví znovu (`restoreAudioMode`).
- Přehrávače vznikají předem (`preloadSounds()`, 1,5 s po `awaitStartupComplete()`, jeden po druhém), aby se
  první zvuk neopozdil. Se zvuky vypnutými nevznikne nic, tiknutí jen když je zapnuté.
- Zvuky jsou jedna rodina (`scripts/synth-sounds.py`, tabulka a měření v `assets/sounds/README.md`). Klepnutí
  okamžiku se zvukem padají na nástupy jeho tónů (`SOUND_ONSETS_MS`): změna zvuku = změna obojího.
- Bohatší vzory vibrací (AHAP) nejsou: `react-native-haptic-feedback` není závislost appky, jen
  nepovinný doplněk jiného balíčku. Zůstávají časovaná klepnutí přes `expo-haptics`.
- Zvuk při odškrtnutí: `setCheckSoundEnabled()` / `isCheckSoundEnabled()`, `@check_sound_enabled`, událost
  `CHECK_SOUND_CHANGED_EVENT`. Řádek pod „Zvuky“; bez zvuků je přepínač zašedlý a ukazuje vypnuto.
- Vypínač zvuků: `setSoundsEnabled()` / `isSoundsEnabled()`, uložený pod `@sounds_enabled`, načtený
  při startu (`initSounds()` v `app/_layout.tsx`), událost `SOUNDS_CHANGED_EVENT`. Řádek „Zvuky“ v Nastavení
  pod „Haptic feedback“ (E20, `SettingsPage.tsx`); obě přepínače poslouchají své události, takže drží
  stav, i když se hodnota změní jinde.
- Mapa ručních vibrací laboratoře → okamžik: `design-lab-PREVOD.md`, řádek `labFeel.ts`.

---

## ⚠️ NEBEZPEČNÉ ZÓNY

1. **Styl svázaný s posunem v Reanimatedu** → sekání (pravidlo 2).
2. **Animace průhlednosti na kartě** → vykreslování mimo obrazovku v každém snímku.
3. **Smyčka, která běží při posunu nebo mimo obrazovku** (slunce, plamen) → ukradené snímky. Smyčky
   poslouchají `useScrollRest`, `useCardInView` a `ambient` (P79).
4. **Výška, která se mění při běžné změně stavu** → všechny karty pod ní přestaví animace (P79).
5. **Okraj na číslici v `RollingNumber`** → číslice zmizí ze svého sloupce; okraje patří celému číslu (P34).
6. **`fontWeight` u vlastního písma** → Android tiše použije systémové písmo.
7. **Ruční písmo ikon** → písmo se mění jen skriptem `scripts/build-icon-font.py` (P78).
8. **`withAlpha()` na průhlednou barvu** (`primarySoft`…) → výjimka; průhlednost se skládá jen z plné barvy.
9. **Ruční vibrace** → stejný okamžik se cítí jinak na dvou místech (pravidlo 3). Hlídá test `feelOnly.test.ts`.
10. **Ručně psaná `lineHeight` mimo `typeStyle()`** → na iOS může odstavec dole v dlouhé stránce ztratit
    poslední řádek (natlačený a uříznutý vpravo, pod ním prázdno) – P81, `src/design/textGrid.ts`.
11. **Systémový `Alert`** → nejde nastylovat a ukazuje, co dostane (často syrovou chybu); hlídá ho test.
12. **Vrstva nad oponou** → `zIndex` / `elevation` vyšší než `LAUNCH_CURTAIN_Z` (`src/contexts/windowLayer.ts`)
    by se kreslila přes noc, která se zvedá ze splashe; hlídá test `launchCurtainLayer.test.ts`.
13. **Emoji ⭐ 🔥 👑 🏆 v textu nebo v kódu** → na každém telefonu vypadá jinak a láme paletu; odměny
    jsou `SignatureIcon` / `InlineIcon` (R-34). Hlídá test `noRewardEmoji.test.ts`.
14. **Popisek v úzkém sloupci bez `wordFit` / bez měřeného rozložení** → s největším písmem se slovo
    rozlomí mezi písmeny (sekce „Největší systémové písmo“). Zkouška: malý telefon + písmo 200 % + němčina.
15. **`lineHeight` u `Text` vynásobená velikostí systémového písma** → systém ji násobí znovu, text
    sedí pod řádkem (`RollingNumber`, E27). Násob jen výšky `View`.
16. **Ťukací cíl menší než 44 pt bez `hitSlop`** → malé ikony (vymazat hledání, ⋯, šipky kalendáře)
    se netrefují palcem (audit vydání 7.1.0).
17. **Vlastní spodní panel bez `useHoldBannerOff()`** → jeho tlačítka sedí těsně nad reklamou, AdMob to
    zakazuje (náhodná kliknutí). Nový panel = `BottomSheet`, nebo hák + `insetWithoutBanner` (`technical-guides:AdMob.md`).
18. **Okno (`BottomSheet`) uvnitř obsahu pod `TopRow`** → ztmavení začne až pod horním řádkem a tlačítka nahoře
    svítí. Okna patří vedle stránky, na úroveň `TopRow` (`HomePage`, `JournalPage`, `GoalsPage`, `SheetHost` v Nastavení).
19. **`<Switch>` bez `alignSelf: 'center'`** → React Native mu dává `flex-start`, takže v řádku sedí nahoře.
20. **Vodorovný seznam karet bez svislého odsazení** → `ScrollView` uřízne stín. Dej obsahu odsazení a vrať ho
    záporným okrajem (`collectionsScroll` v Síni trofejí).
21. **Procenta ručně (`` `${n} %` ``)** → angličtina píše „75%“, DE/ES „75 %“. Číslo dělá `formatPercent`
    (`src/utils/percent.ts`), věty mají správný tvar v překladech (test `percent.test.ts`).
22. **Pružina bez `mass`** → Reanimated 4 si k zadané tuhosti a tlumení doplní hmotnost 4 (verze 3 měla 1): pohyb je
    dvakrát pomalejší a kmitá. Štítek „LEVEL UP“ kvůli tomu blikal. Piš `mass: 1`; hlídá test `springs.test.ts`.
23. **„Jednou při připojení“ v efektu na záložce** → zmrazená záložka spustí po návratu svoje `useLayoutEffect` znovu.
    Nástup stránky se proto od 2026-12-05 do 2026-12-28 přehrál při každém přepnutí záložky (stránka zmizela a znovu
    se poskládala). Co má proběhnout jednou, si to musí pamatovat v `useRef` (`introTimeline.tsx`, test).
24. **Čas dne napsaný ručně nebo podle jazyka** → `useClock()` (`src/hooks/useClock.ts`): 16:00, nebo 4:00 PM, podle
    přepínače v telefonu. Anglicky se čte obojí.
25. **Pruh pod hodinami nakreslený přes celou stránku** (v routě) → zůstane světlý nad ztmavením okna, které stránka
    otevře (detail cíle, 2026-12-28). Kreslí ho `PageTopBar`, pod okny stránky.
26. **Anglický Popisek Psaný Takhle** → jen první písmeno velké („Create habit“); velké uprostřed patří jménům.
    Hlídá `src/locales/__tests__/sentenceCase.test.ts`, nové jméno patří do jeho seznamu.
27. **Uvozovky a apostrofy z klávesnice** (`'` `"`) → v textech jen tištěné: anglicky ’ “ ”, německy ’ „ “, španělsky
    « ». Nadpis písmem Fraunces s rovným apostrofem vypadá jako překlep. Hlídá `src/locales/__tests__/typography.test.ts`.
    Texty jsou i v `.maestro/*` – tam piš `Let’s go`, nebo tečku za znak.
28. **Obsah, který uvolní místo a vrátí se** (dlaždice úvodu) → rozplynout rychle (120 ms), výšku složit
    `LinearTransition` (250 ms) na kartě s `overflow: 'hidden'`, a teprve pak nový obsah (zpoždění 150 ms). Najednou
    přes sebe prosvítají dva obsahy a barvy lezou z karty. Vzor: `TileGrid`, `ChoiceCard`, `CardMore`
    (`onboarding/parts.tsx`, `technical-guides:Tutorial.md`).
29. **Jedno číslo ve dvou písmech** („3“ bezpatkové a „/5“ patkové) → počet i to, k čemu patří, mají stejné písmo;
    lišit se smí jen velikost a barva. Hlídá `src/design/__tests__/oneNumber.test.ts`.
30. **`delay`, `sequence` nebo druhé hodiny u něčeho, co má padnout na jiný pohyb** → přijde pozdě nebo dřív, právě
    když je appka zaneprázdněná. Všechno na jedny hodiny (`lightClock`, oddíl „Světlo a jeho dopad“).
31. **Víc odpovědí ve stejném snímku** (dopad světla + XP + posun stránky) → každá zabije ostatní. Pořadí a `holdXpUntil`
    v oddílu „Dopad má obrazovku pro sebe“.
32. **Větu, která se mění nad místem dopadu, nechat měnit výšku** → místo se posune, zatímco k němu světlo letí. Drž
    výšku nejvyšší z vět (`Sentence` v `TodayCard.tsx`).

## Testování

| Test | Hlídá |
|---|---|
| `src/design/__tests__/contrast.test.ts` | kontrast AA všech dvojic v obou režimech |
| `src/design/__tests__/fonts.test.ts` | každá varianta má rodinu bez `fontWeight`; každá rodina má soubor a PostScript název |
| `src/design/__tests__/habitPalette.test.ts` | barva návyku má stejný odstín v obou režimech |
| `src/design/__tests__/ratchet.test.ts` | převedené soubory jen z tokenů, bez `measureLabPerf` a bez RN `Modal`; od E26 všechny obrazovky kromě 12 s důvodem (úvod s pevnou paletou nebe, pojistka násobiče, drobné tvary bez tokenu – seznam v plánu, E26) |
| `src/design/__tests__/tokens.test.ts` | `withAlpha`, `onHabitColor`, `getDaypart` |
| `src/design/__tests__/textGrid.test.ts` | výška řádku každé varianty má na 1×/2×/3× rezervu na zaokrouhlení Yogy (P81) |
| `src/design/__tests__/noRewardEmoji.test.ts` | ⭐ 🔥 👑 🏆 se nekreslí jako emoji (kód i texty 3 jazyků); výjimky s důvodem, seznam jen ubývá (E24); od E26 hlídá i zastaralé textové výjimky |
| `src/design/__tests__/feelOnly.test.ts` | surové vibrace jen ve `feelService` / `hapticsService` (od E26 bez dalších výjimek); vypínač smí číst kdokoli (E25) |
| `src/contexts/__tests__/launchCurtainLayer.test.ts` | opona je nad každou vrstvou appky (i nad okny) |
| `src/design/__tests__/noSystemAlerts.test.ts` | v `src/` ani `app/` není systémový `Alert` (chyba = `ProblemNote`, otázka = `ConfirmSheet`) |
| `src/constants/__tests__/feel.test.ts` | zvuk jen u velkých okamžiků, klepnutí na tónech, tiknutí jen na přání, krátké vzory, vypínače |
| `src/services/__tests__/feelService.test.ts` | přehrávač: vzor v čase, jeden přehrávač na zvuk, příprava předem, tiknutí, vypínače, chyba zvuku |
| `src/components/ui/__tests__/rollingNumberLogic.test.ts` | sloupce číslic a okraje celého čísla |
| `src/design/__tests__/springs.test.ts` | každá pružina říká svou hmotnost |
| `src/components/ui/__tests__/lightClock.test.ts`, `rollingNumberClock.test.tsx` | světlo a jeho dopad na jedněch hodinách, bez zpoždění přes JavaScript; číslo dojede do konce hodin |
| `src/services/xpDisplay/__tests__/xpWait.test.ts` | „+N XP“ počká, až je vidět, co světlo rozsvítilo; přetočené hodiny ho nezdrží |
| `src/components/ui/__tests__/unfold.test.tsx` | co přibude doprostřed stránky, rozevře se; co tam bylo, stojí |
| `src/design/__tests__/oneNumber.test.ts` | jedno číslo má jedno písmo |
| `src/components/ui/__tests__/introTimeline.test.tsx` | nástup stránky hraje jednou, návrat na záložku nic nepřehraje |
| `src/components/ui/__tests__/pageEdge.test.tsx`, `pageTopBar.test.tsx` | slova se pod horním okrajem rozplynou; pruh pod hodinami patří stránce, žádná routa si ho nekreslí |
| `src/components/ui/__tests__/keyboardLift.test.tsx`, `useFieldReveal.test.tsx` | tlačítko na klávesnici a pole nad ním, na obou systémech, ať přijde klávesnice kdykoli; rostoucí popis; prázdná klávesnice iPadu |
| `src/design/__tests__/oneStep.test.ts`, `ui/__tests__/checkButton.test.tsx` | bez pohybu stojí stav rovnou ve vykreslení, žádný `setValue` v efektu |
| `src/components/xp/__tests__/levelBadgeLayer.test.tsx` | odznak úrovně mizí a vrací se na nativním ovladači; štítek LEVEL UP a „−N XP“ se s omezeným pohybem prolnou |
| `src/locales/__tests__/sentenceCase.test.ts` | anglické texty jen s velkým prvním písmenem |
| `src/design/__tests__/noKeyboardInsets.test.ts` | žádný posuvník nenechává místo pro klávesy na iOS |
| `src/components/ui/__tests__/arrive.test.tsx` | co přijíždí, dojede přesně na místo; v celé appce se nic nehýbe přes `entering` |
| `src/components/ui/__tests__/fieldBox.test.tsx` | psaní začne po ťuknutí kamkoli do políčka; pole, které políčko s něčím sdílí, stojí ve `FieldBox` (celá appka) |
| `src/components/ui/__tests__/textFields.test.tsx` | klávesnice světlá nebo tmavá podle appky, jednořádkový text uprostřed políčka, nálezy hledání nezůstanou pod klávesnicí (celá appka) |
| `src/locales/__tests__/typography.test.ts` | tištěné uvozovky a apostrofy ve všech třech jazycích |
| `src/components/ui/__tests__/wordFitLogic.test.ts` | nejdelší slovo, bod zlomu za spojovníkem, zmenšení s rezervou a na celý pixel, 4 / 2 dlaždice, vedle sebe / pod sebou, sloupce (E27) |

```bash
PATH="$HOME/.nvm/versions/node/v24.18.0/bin:$PATH" npx jest src/design src/components/ui src/constants src/services/__tests__/feelService
```

## Co se NESMÍ rozbít

- Start appky: písma ani databáze ho nesmí zablokovat (`app/_layout.tsx`).
- Staré obrazovky: `useTheme().colors` zůstává beze změny, dokud ho něco čte.
- Vypínač vibrací: `feel()` ho vždy respektuje.

## Device scénáře (po změně prvku nebo tokenu)

- Světlý i tmavý režim, němčina (nejdelší texty), největší systémové písmo, snížený pohyb.
- Malý telefon s největším písmem (emulátor: `wm size 720x1280`, `wm density 320`, `font_scale 2.0`): žádné slovo rozlomené mezi písmeny.
- Rychlý posun stránky s kartami hned po odškrtnutí (měřilo se v laboratoři, kap. 7.4 plánu).
- Formulář s klávesnicí: první i poslední pole (popis, i když má pět řádků) a tlačítko nad klávesami, iPhone i Android.
- Tichý režim telefonu: velké okno nehraje zvuk, vibruje.
- Snímky před/po: `.maestro/capture.sh` (`.maestro/README.md`).

---

## GOLDEN RULE

> **Obrazovka nového vzhledu se skládá z tokenů a prvků — nikdy z opsaných stylů.**
> Co chybí, přidej jako token nebo prvek (pojmenovaný po roli), a nech to pohlídat testem.
