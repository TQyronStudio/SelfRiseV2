# 🎨 SelfRise V2 — Design System Technical Guide

**🏃 CO TOHLE OBSAHUJE:**
- **Tokeny nového vzhledu** (`src/design/tokens.ts`) — barvy po rolích, písmo, mezery, zaoblení, pohyb
- **Stavební prvky** (`src/components/ui/`) — text, karta, tlačítko, pruh, čísla, oblouk dne, plamen, ikony
- **Slovník pocitů** (`feel('<okamžik>')`) — vibrace a zvuky na jednom místě
- **Choreografie posunu** — karty, které vyplouvají a ustupují, a smyčky, které se při posunu zastaví
- **6 kritických pravidel** a jejich hlídací testy (ráčna, kontrast, písma)
- **Nebezpečné zóny** — jak si plynulost nebo vzhled znovu rozbít

**🔧 KDY TOHLE POUŽÍVAT:**
- Převádíš obrazovku z laboratoře do ostré appky (`design-migration-plan.md`, etapy E3–E23)
- Stavíš cokoli nového v novém vzhledu
- Saháš na `src/design/`, `src/components/ui/`, `src/constants/feel.ts` nebo `src/services/feelService.ts`
- Řešíš „sekání při posunu“, „ikony jako otazníky“, „špatně čitelný text“ nebo „jiná vibrace na stejném místě“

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
- **Změna jedním krokem se umí ztratit.** Omezený pohyb dělá z každého `withTiming`/`withSpring` jediný krok, stejně jako
  prosté `x.value = 1`. Zapisuje-li ve stejné chvíli React, vrátí pohledu starou hodnotu a další snímek, který by ji
  opravil, už nepřijde. Drží se do příštího zápisu Reactu, třeba minuty (2026-12-24: s omezeným pohybem chyběl po
  návratu z Trofejí odznak úrovně). Co se mění spolu se zápisem Reactu a nic po něm nenásleduje, nech prolnout i při
  omezeném pohybu: `withTiming(x, { duration: 180, reduceMotion: ReduceMotion.Never })`. Prolnutí není pohyb.
  Podle zdrojového kódu to tak má i nejnovější verze knihovny (4.9.0). Novou animaci proto vždy zkus s omezeným pohybem.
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
| `Surface` | karta (povrch, okraj, stín, volitelný přechod) |
| `PressableScale` | každé ťuknutí: stisk na nativním ovladači + okamžik `feel` (`'tap'` výchozí = jemné ťuknutí z laboratoře, `'press'` pevnější, `null` když si ho volá sám). `hitSlop` = dotyková plocha kolem malé kresby, aby každý cíl měl aspoň 44 pt (ikona 32 pt → `hitSlop={6}`, 36 pt → `4`); mezi sousedy nejvýš polovina mezery, jinak jeden čip krade ťuknutí druhému |
| `Rise` | nájezd ve svém okně společné časové osy (`IntroProvider`, `useIntroWindow`) |
| `LaunchProvider`, `LaunchCurtainLayer`, `useLaunch` (`launchCurtain.tsx`) | opona při spuštění (E23): hodiny spuštění v kořeni appky, Domov je čte přes `IntroProvider clock`; okna fronty čekají, dokud je opona nahoře. Import přímo ze souboru (ne z `index`). Pravidla startu: `technical-guides:Startup-Orchestrator.md`, „Výjimka: opona“ |
| `AnimatedNumber`, `RollingNumber` | čísla, která se plní / odvalují; jen tabulkové číslice (Figtree). `RollingNumber`: na `Text` jde **základní** `lineHeight` (systém ho zvětší sám), na `View` (okno sloupce, krok pásu) výška už zvětšená – dvojí zvětšení posadilo číslice pod řádek (E27) |
| `ProgressBar` | pruh, výplň se posouvá (`translateX`), konce se nemačkají |
| `DayArc`, `MiniArc` | oblouk dne se sluncem; smyčky jen když `ambient` = 1. Slunce se v klidu kreslí 30× za sekundu (`SPIN_FRAMES`): hodnoty běží dál, plátno dostane jen každý nový dílek otáčky. `children` = co se uvnitř vznáší (krystal na Home), leží mezi dotykovou vrstvou značek a bublinou se jménem. Kde má oblouk střed a poloměr, říká `dayArcGeometry(width)` – nikdy to nepočítej podruhé |
| `LevelCrystal`, `CrystalStill`, `CrystalRing` (`Crystal.tsx`) | krystal úrovně jako obrázek a prsten vzácných trofejí. Živý krystal je `src/components/crystal/FloatingCrystal.tsx` (`technical-guides:Home.md`, pravidla 6 a 7); jeho barvy jsou data kresby v `crystalData.ts`, ne tokeny |
| `CheckButton` | odškrtnutí (`feel('check')` / `feel('uncheck')`) |
| `Chip`, `IconBadge`, `Divider` | drobnosti |
| `Ring`, `Stars` | kruh s procenty (jen přes `percentOf`: 100 % až po dosažení cíle); pět hvězd |
| `StreakFlame` | plamen série deníku; stav zvenku, hraje jen na zaměřené obrazovce (`useIsFocused` – musí být uvnitř obrazovky navigace); konec zahřátí hlásí `onWarmed`, při sníženém pohybu hned. Animace (`assets/animations/fire-effect`, `ice-effect`, `ice-to-fire-transition`) jsou živá verze ikony plamene a mění je **jen** `scripts/build-streak-flame.py` (E31b): poslední snímek zahřátí = snímek 0 ohně (výměna bez skoku), celá záře leží uvnitř obrázku 200 × 200 (jinak je dole rovně uříznutá), plamen vyšlehne až na konci (vibrace `ignite` při `onAnimationFinish` na něj padne); jen tvary a přechody, žádné rozmazání ani masky |
| `SignatureIcon`, `InlineIcon` | podpisové ikony ⭐ 🔥 👑 🏆 a záložky z písma `SelfRiseIcons` |
| `ScrollCard`, `usePageScrollFrame`, `useCardSeen`, `useCardInView`, `useScrollRest` | choreografie posunu a klid při posunu. `useCardInView` = karta je právě na obrazovce (plamen mimo ni stojí). Karta odjíždějící nahoru se zmenšuje ke **svému spodnímu okraji, který stojí** (`recedeEnd` v `scrollChoreographyLogic.ts`, test) – nikdy nezajede pod další sekci; dřív se posouvala o 22–35 % výšky a text hrdiny prosvítal mezi dlaždicemi rychlých akcí a pod nadpisy sekcí (E31d). Varianta `row` (pás přes okraje obrazovky) jen najede, nezmenšuje se: zmenšená by ukázala uříznuté kraje |
| `TabBar` (+ `tabBarLogic.ts`, `glass.ts`) | spodní lišta (E3): vlastní ikony, klouzavá pilulka (visí s ikonou od horního okraje lišty, `PILL_TOP`, takže sedí i s větším písmem); `tabPress` vždy, přepnutí jen nezaměřené záložky; ikona pro každou trasu `app/(tabs)` (test). Pluje **nad** stránkou – sekce „Spodní lišta nad obsahem“ |
| `useTabPageInsets`, `useTabReselect`, `useScrollToTopOnReselect` (`tabPage.ts`) | místo pro lištu a banner na stránkách záložek; ťuknutí na už otevřenou záložku: vyjede nahoru, otevřený panel úrovně jen zavře (`openPanel` v `overlayRegistry.ts`) |
| `TopRow`, `RoundButton` | horní řádek záložky (E3): `insets.top` + `TOP_ROW_OFFSET` (8) + `TOP_ROW_HEIGHT` (48); vrstva odznaku, panel úrovně i přílet trofeje berou **tytéž konstanty** (jinak odznak nesedí s tlačítky); vlevo místo pro odznak (E7), tlačítka vpravo; kulaté tlačítko 44 pt |
| `BottomSheet`, `useKeyboardLift`, `ConfirmSheet`, `PageTopBar` (`sheets.tsx`) | spodní okno (dokud je otevřené, reklamní banner se nekreslí a okno sjede k dolnímu okraji – `bannerGate`, `technical-guides:AdMob.md`; nad klávesnicí, zavírá závoj / zpět / tažení – ne s textovým polem), potvrzení smazání (místo `Alert`, O-14; tlačítko `onDanger`; `tone="primary"` = klidná cesta dál bez ztráty, např. „Otevřít nastavení“, E20), horní řádek karty s křížkem (E4) – od 2026-12-25 **stojí nad posouvaným obsahem** (`topInset`; `raised` = uvnitř `DetailFrame`, kde se zavření ozve samo), obsah začíná dílem `PageTopSpace`; bez `left`/`right`, ty na tabletu posunou sloupec mimo střed. Lišta s vrácením (`UndoToast`) smazána 2026-12-11 – potvrzení zápisu je v kartě cíle (`technical-guides:Goals.md`) |
| `DetailFrame` | detail rostoucí z karty a zpět do ní – jeden díl pro deník, návyk i výzvu; obsah přes `children(close, p)` (E4); `ground` = barva pozadí po otevření (`canvas` u stránky s kartami), cestou se přelije z barvy karty |
| `useDragToClose`, `DetailScroll` (+ `dragToCloseLogic.ts`) | zavírání tažením: po puštění zavřít, nebo vrátit celé (E4) |
| `useOverlayCover`, `useOverlayCovered`, `useOverlayBack` (`overlayRegistry.ts`) | „něco je otevřeno“ pro panel úrovně; Android zpět jen na zaměřené obrazovce (E4) |
| `DayDoneSunriseLayer`, `celebrateDay()` (`src/components/moments/DayDoneSunrise.tsx`) | východ slunce hotového dne; barvy `sunrise` v tokenech, pravidla `technical-guides:Home.md`, pravidlo 3 |
| `useWindowMotion`, `PrimaryButton`, `windowStyles` (`windowFrame.tsx`) | rám oken oslav: příjezd, oznámení čtečce, odchod vždy ohlášený (E4; okna E8, E10, E18) |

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

- Okamžiky a jejich vzory: `src/constants/feel.ts` (`FEEL`), zvukové jen `SOUND_MOMENTS`.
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
- Tichý režim telefonu: velké okno nehraje zvuk, vibruje.
- Snímky před/po: `.maestro/capture.sh` (`.maestro/README.md`).

---

## GOLDEN RULE

> **Obrazovka nového vzhledu se skládá z tokenů a prvků — nikdy z opsaných stylů.**
> Co chybí, přidej jako token nebo prvek (pojmenovaný po roli), a nech to pohlídat testem.
