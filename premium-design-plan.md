# ✨ SelfRise – Prémiový vzhled (design systém + pohyb) – plán

*Založeno 2026-10-22. Zdroj zadání: vzkaz z jiného chatu Claude (celý v Příloze A) + referenční snímky.*
*Stav: 🔨 **Směr rozhodnut 2026-10-22** – dnešní barvy, doladěné; těžiště je v tom, jak appka
**působí** (písmo, klid, povrchy, pohyb). **Běží F1 – Design Lab** (testovací obrazovka
v Nastavení, návrh Home + úvod při spuštění, kolo 2). Otevřená rozhodnutí: R-3 až R-9.*

> **Jak číst:** kapitoly 1–3 jsou podklad (námitky, audit, co pomůže nejvíc), 4 je rozhodnutý
> směr, 5–6 technický základ, **7 rozhodnutí**, **8 plán s odškrtávacími body**.
> Hotové body se hned odškrtávají `[x]`. `projectplan.md` na tento soubor jen odkazuje.
>
> **Nejnovější plán (2026-12-23): kapitola 11 – Cesta do TOP 5 %** (hodnocení hotové appky a co dál).
>
> **Reference** (mimo repo, cizí snímky do repa nepatří): `~/Desktop/SelfRise/Desing - reference/`
> (13× „Bloom", 5× „Forest"). Berou se jako inspirace pro **pocit**, ne jako předloha.

---

## 0. SHRNUTÍ NA JEDNU OBRAZOVKU

- **Cíl (Petr, 2026-10-22):** nejde o nové barvy, ale o to, **jak appka působí**: plynulost,
  hmatatelnost, klid, „prémiovost".
- **Kde se ten pocit bere (od nejvíc po nejmíň):** písmo a hierarchie → klid a místo →
  povrchy (vrstvy, zaoblení, hloubka) → pohyb a dotyk → barvy.
- **Barvy:** identita zůstává (modrá, zlatá pro odměny…). Jen se doladí: méně syté tóny,
  zklidněná hlavička (dnes sytě modrý pruh), oprava chyby v barvách návyků a kontrast
  podle WCAG AA.
- **T-Qyron** (modro-fialový „kvantový" vzhled studia) = budoucí třetí režim, odemyká se na
  **úrovni 20**. **Teď se jím nezabýváme.** Je ale důvod, proč dělat barvy přes tokeny:
  bez nich by T-Qyron přebarvil jen část appky. Detaily @projectplan-future-updates.md
  (Phase 2.1).
- **Laboratoř designu:** v Nastavení (jen ve vývojové verzi) tlačítko „Design Lab", které
  otevře samostatnou obrazovku. Na ní se ladí vzhled bez reálných dat. Skutečné obrazovky se
  mění až po schválení návrhu.
- **Doporučené pořadí vydání:** nejdřív 7.0.2 a měření trychtýře na současném vzhledu, redesign
  pak vyjde **celý najednou** (R-5).

---

## 1. NÁMITKY PŘED STAVBOU (pravidlo 1)

### 1.1 Jak se tahle třída problému řeší běžně
Zavedené produkty (Headspace, Calm, Duolingo, Finch, Things) nedělají „hezčí obrazovky", ale
**design systém**: sémantické tokeny (barva podle *role*, ne podle odstínu), typografická škála,
mřížka mezer, sada primitiv (text, povrch, tlačítko, ukazatel) a **pohybový jazyk** (pár
pevných časování a pružin). Obrazovky se pak skládají z primitiv. Migruje se postupně a
nový kód hlídá automatická pojistka, aby se staré hodnoty nevracely (tzv. „ráčna"). Pro ladění
vzhledu bez rizika se používá izolované hřiště (Storybook, „playground"). U nás je to
**Design Lab** přímo v appce: Petr ho vidí na telefonu a nepotřebuje žádný další nástroj.

### 1.2 Kde má zadání slabiny
1. **Reference jsou prototypy, ne aplikace.** Na snímcích je vidět kurzor myši. Nemají reálná
   data, reklamu, tři jazyky, velké písmo ani prázdné stavy a půlku dojmu dělají fotky.
   **Přenositelné je:** písmo s povahou, klid a místo, měkké vrstvy, záře u důležitého,
   plynulý pohyb.
2. **„Žádné změny funkcí" vs. hierarchie.** Největší skok přinese uklidnění obrazovek (jeden
   hrdina, méně ikon na řádek). Hraničí to s „funkcemi": například pauza, úprava a smazání
   návyku v nabídce „⋯". Bez svolení ne (R-4).
3. **Postupné vydávání po obrazovkách** by ukázalo napůl předělanou appku a zkreslilo měření
   trychtýře prvního dne (R-5).
4. **Marketing:** videa s Mendem natočená teď by za pár týdnů ukazovala starý vzhled (R-5).
5. **Emoji odměn (⭐🔥👑)** vypadají na iOS a Androidu jinak. Teď zůstávají (jsou to jazyk
   odměn), vlastní ikony jsou volitelný krok ve F5.
6. **Průvodce je v rozporu s cílem:** `technical-guides.md` (Theme & Color System) zakazuje
   stíny v tmavém režimu a předepisuje dvě šedé vrstvy. Změnu musí Petr schválit (R-8).

### 1.3 Jak by vypadala špičková verze
- **Jeden hrdina na obrazovku:** Home = „dnešek" (pozdrav + **oblouk dne**: slunce putuje po
  oblouku nad obzorem s každým splněným návykem – vizuální „Self**Rise**"), Návyky = dnešní
  pokrok, Deník = dnešní 3 záznamy.
- **Hmatatelnost:** každý dotyk má odezvu (zmenšení + haptika), odškrtnutí má pružinu,
  čísla se plní a nepřeskakují. Velká oslava jen při splnění dne nebo levelu.
- **Klid:** víc místa, menší paleta, výrazný přechod jen u hlavní akce, pokroku a oslavy.
- **Nic se nerozpadne:** DE nejdelší texty, největší systémové písmo, snížený pohyb, banner,
  prázdné a načítací stavy, tablet.

### 1.4 Jak toho reálně dosáhnout u nás (ověřeno 2026-10-22)
| Potřeba | Jak | Ověření |
|---|---|---|
| Fonty | `expo-font` přes `useFonts`. Funguje s `npm start` bez nového buildu; pro vydání lze vložit do buildu config pluginem (Expo ho doporučuje). **Android:** každá tloušťka = vlastní rodina, nikdy `fontWeight` u vlastního fontu, jinak potichu spadne na systémové písmo. | [Expo Fonts docs](https://docs.expo.dev/versions/v55.0.0/sdk/font) |
| Pohyb | **Reanimated 4** (máme 4.2.1). Výchozí `ReduceMotion.System` = animace samy respektují systémový „snížený pohyb" (ověřeno ve zdrojovém kódu knihovny). Staré RN `Animated` to neumí. | [Software Mansion – Reanimated 4](https://swmansion.com/blog/reanimated-4-is-new-but-also-very-familiar-b926dd59aa40), [freeCodeCamp – Reanimated v4](https://www.freecodecamp.org/news/how-to-create-fluid-animations-with-react-native-reanimated-v4/) |
| Stíny stejné na iOS i Androidu | `boxShadow` (Nová architektura, kterou máme), Android 9+. Přechody přes `expo-linear-gradient`, **ne** `experimental_backgroundImage` (oficiálně „nepoužívat v produkci"). | [RN 0.83 View style props](https://reactnative.dev/docs/0.83/view-style-props), [RN 0.79 View style props](https://reactnative.dev/docs/0.79/view-style-props) |
| „Glass" | Nativní Liquid Glass (iOS 26) na Androidu spadne na obyčejný View → porušuje paritu. Jen gradient, průsvitnost a okraj. | [Expo glass-effect](https://docs.expo.dev/versions/v54.0.0/sdk/glass-effect), [Expo native tabs](https://docs.expo.dev/router/advanced/native-tabs.md) |
| Snímky před/po | iOS simulátory (iPhone SE 3, 16 Pro Max) a Android emulátory (Pixel 7, Pixel Tablet) na Macu jsou. Automatizace přes **Maestro** (`assertScreenshot` od v2.2.0) – zatím nenainstalovaný (R-7). | [Maestro – visual testing](https://maestro.dev/blog/visual-testing), [RN testing tools 2026](https://quashbugs.com/blog/best-react-native-testing-tools) |
| Skilly v prostředí | `frontend-design`, `theme-validator`, `design:accessibility-review`, `design:design-system`, `dataviz` (grafy), `i18n-auditor`, `app-store-screenshots` | seznam skillů v session |
| Zvažováno a nedoporučeno | **Unistyles 3** = nová nativní závislost, nový audit R8, přepsání všech stylů. Zůstáváme u `useTheme()` + memoizovaných stylů. | – |

---

## 2. AUDIT SOUČASNÉHO UI (čísla z kódu 2026-10-22)

*Měřeno skriptem nad `app/`, `src/`, `components/` (147 souborů `.tsx`, bez testů).
Vizuálně podle marketingových snímků z května 2026.*

| Oblast | Stav | Proč to vadí |
|---|---|---|
| **Paleta** | Světlý režim = Bootstrap 4 (`#28A745`, `#DC3545`, `#17A2B8`, `#FFC107`, `#6C757D`, `#212529`…), hlavní barva systémová modrá iOS `#007AFF`. Tmavý režim = systémové barvy iOS. | Dojem „obecné appky". |
| **Kontrast** | `#007AFF` jako text na bílé má **4,02 : 1**. Norma AA pro běžný text je 4,5. | Modré odkazy a popisky jsou hůř čitelné. |
| **Barvy návyků** | Ve světlém režimu „zelená" = modrá `#45B7D1`, „oranžová" = růžová `#FD79A8`, „růžová" = žlutá `#FDCB6E`. V tmavém sedí. Mapa barev zkopírovaná v ≥ 3 komponentách. | Uživatel vybere zelenou a vidí modrou. Po přepnutí režimu návyk změní odstín. |
| **Barvy natvrdo** | **427** hex literálů v **58** souborech (87 různých) + 52 `rgba`. Nejvíc: XP lišta 34, XP bublina 20, oslava deníku 18. | Nejde je řídit z jednoho místa. Část nereaguje na tmavý režim a třetí režim (T-Qyron) by je nepřebarvil. |
| **Písmo** | Jen systémové. **597×** `fontSize` natvrdo, **24 různých velikostí** (7–80). Přes tokeny 156×. `'bold'` 197× vs `'700'` 14×. Titul úrovně v `Times New Roman`/`serif` (na iOS a Androidu jiné písmo). | Hierarchie není čitelná na první pohled. |
| **Velké písmo** | Nikde `maxFontSizeMultiplier` | Při největším systémovém písmu hrozí rozpadlé řádky |
| **Zaoblení** | **25 různých hodnot** (1–60), nejčastěji 12/8/16/20 | Karty, tlačítka a čipy nepůsobí jako jedna rodina |
| **Mezery** | 25 různých hodnot, ale tokeny `Layout.spacing` 561× | Nejlepší oblast |
| **Stíny** | 17 souborů, průhlednost 0–0,8 bez systému | Hloubka je náhodná |
| **Tmavé pozadí** | Token `background` = čistě černá `#000`, ač to průvodce zakazuje | Nekonzistence |
| **Hlavička** | Sytě modrý pruh na všech záložkách | Nejvíc „generický" prvek |
| **Pohyb** | Staré RN `Animated` ve **23** souborech, Reanimated v **8**, Skia v 1. Snížený pohyb respektuje 9 souborů. | Nejednotné časování |
| **Dotyk** | `TouchableOpacity` v **74** souborech (jen zprůhlednění), haptika ve 12 | Dotyk není „hmatatelný" |
| **Modaly** | `<Modal>` ve **33** souborech, každý vlastní vzhled | Oslavy a formuláře nepůsobí jako jeden svět |
| **Hierarchie** | Home až 10 bloků stejné váhy. Řádek návyku má 4 ikonová tlačítka. Deník má dvě sytá tlačítka vedle sebe. | Vizuální šum, žádný hrdina |
| **Mrtvé věci** | Lottie + 3 animace nikdo nepoužívá, pozůstatky šablony Expo (`HelloWave`, `ParallaxScrollView`…). `SafeLinearGradient` místo přechodu kreslí jednu barvu (obcházel varování SDK 53, které na SDK 55 už není). | Úklid ve F5, jen se svolením |

---

## 3. ZÁSADY, KTERÉ Z AUDITU PLYNOU

- **Barva podle role, ne podle odstínu:** `surface`, `textMuted`, `accent`, `reward`.
- **Jedna škála od každého:** písmo ~8 stupňů, mezery 4/8 mřížka, zaoblení 4 stupně.
- **Ráčna:** převedený soubor nesmí obsahovat hex, `fontSize` ani `borderRadius` natvrdo.
  Hlídá to test se seznamem převedených souborů, seznam může jen růst.
- **Nový pohyb jen Reanimated.** Staré `Animated` se převádí jen v komponentě, kterou
  zrovna přestylováváme. XP bublina dostane jen nový vzhled, ne nové časování
  (@technical-guides:Gamification-UI.md).

---

## 4. ROZHODNUTÝ SMĚR: „DNEŠNÍ BARVY, DOLADĚNÉ" (Petr, 2026-10-22)

**Identita zůstává, mění se dojem.** Modrá zůstává hlavní barvou a zlatá barvou odměn. Mění
se písmo, místo, povrchy a pohyb. Barvy se jen zklidní a opraví.

### 4.1 Paleta (první návrh, kontrast ověřen výpočtem WCAG 2026-10-22)

| Role | Světlý | Tmavý | Poznámka |
|---|---|---|---|
| Plátno | `#F3F5F9` | `#0E1014` | tmavý už ne čistě černý |
| Povrch / zvýšený | `#FFFFFF` / `#F6F8FB` | `#171A21` / `#1F232C` | |
| Okraj | `rgba(16,24,40,0.07)` | `rgba(255,255,255,0.07)` | + v tmavém světlá horní hrana karty |
| Text / tlumený / slabý | `#1A2233` / `#5D6678` / `#7C8598` | `#F3F5F9` / `#A0A8B8` / `#737C8E` | 15,9 / 5,8 / 3,7 : 1 (sv.), 16,0 / 7,3 / 4,2 : 1 (tm.) |
| Hlavní (text, ikony) | `#0A62D8` | `#5A9DFF` | 5,6 : 1 / 6,4 : 1 (dnes `#007AFF` 4,0 : 1) |
| Hlavní přechod (tlačítko, pokrok) | `#1E6CEB` → `#0A57C7` | `#2370EA` → `#1A5AD6` | bílý text ≥ 4,6 : 1 |
| Odměna (XP) | výplň `#F4B63F` + text `#3B2A05`; samostatný zlatý text `#9A6400` | `#F6C350` | zlatá na bílé jen jako výplň (1,8 : 1) |
| Série (plamen) | `#C2541A` | `#FF9A4D` | |
| Splněno | `#1E9E5A` (text `#15804A`) | `#3CCB7F` | |

**Barvy návyků:** stejný odstín v obou režimech (jen jas doladěný), jedna sdílená mapa.

### 4.2 Písmo (kandidáti, v laboratoři se dají vyměnit)
- **Nadpisy: Fraunces** (měkký, laskavý serif; řezy SemiBold + SemiBold Italic). Pokrývá
  DE/ES včetně ẞ (ověřeno). Nemá tabulkové číslice → na **plnící se čísla nepoužívat**.
- **Text a čísla: Figtree** (čistý, přátelský; Regular/Medium/SemiBold/Bold). Pokrývá DE/ES,
  **má tabulkové číslice** → čísla při plnění neposkakují.
- Obě písma mají licenci SIL OFL 1.1 (licence leží vedle souborů v `assets/fonts/`).

### 4.3 Tvary a pohyb
- Karty zaoblení 24, tlačítka a čipy jako pilulka, malé prvky 12.
- Hloubka: ve světlém měkký dvouvrstvý stín, v tmavém světlejší povrch + tenká horní hrana
  + střídmý stín.
- Pohyb: náběh 8–12 px + průhlednost, rozestup 50 ms; stisk 0,97 + lehká haptika;
  odškrtnutí pružina; čísla a oblouk dne se plní 400–1000 ms (plnění pokroku je „hlavní pohyb"
  obrazovky).

### 4.4 Co se s původními směry stalo
- **Směr A „Krystal"** (indigo, ledová azurová, fialová) → **základ budoucího T-Qyron
  režimu (úroveň 20)**, viz @projectplan-future-updates.md Phase 2.1. Teď se neřeší.
- **Směr B „Úsvit"** → vyřazen (blízko referenci Bloom).

---

## 5. TECHNICKÝ ZÁKLAD (fáze F2 – bez viditelné změny)

- **Tokeny** (nová složka `src/design/`): sémantické barvy pro oba režimy (a později třetí
  režim T-Qyron jako další sada), typografie, mezery, zaoblení, povrchy, pohyb. Staré
  `colors` zůstávají, dokud je něco čte. Výchozí bod jsou **laboratorní tokeny**
  (`src/screens/design-lab/labTokens.ts`) po Petrově schválení.
- **Přístup:** rozšířit `useTheme()` o nové tokeny (žádná nová knihovna). Styly převedených
  komponent přes memoizovanou továrnu, která se přepočítá jen při změně režimu.
- **Fonty:** `assets/fonts` (v laboratoři už jsou), načtení v `app/_layout.tsx`, rodina pro
  každou tloušťku. Velikost appky zhruba +0,4 MB (6 řezů).
- **Primitiva:** `AppText` (varianty + strop zvětšení písma), `Surface`, `PressableScale`
  (pružina + haptika přes `hapticsService`, který respektuje přepínač v Nastavení), `Button`,
  `ProgressBar`, `DayArc` (Skia), `AnimatedNumber`, `CheckButton`, `ScreenHeader`, `EmptyState`,
  náběh. Laboratoř je má v první verzi (`src/screens/design-lab/labPrimitives.tsx`).
- **Pohybové tokeny:**

  | Token | Hodnota |
  |---|---|
  | rychlý (stisk, přepnutí) | 150 ms |
  | základ (náběh, změna stavu) | 250 ms |
  | pomalý (plnění pokroku, přechod) | 400 ms (oblouk dne až 1000 ms) |
  | stisk | 0,97 + lehká haptika |
  | náběh | 8–12 px + průhlednost, rozestup 40–60 ms, nejvýš 6 položek postupně |
  | snížený pohyb | `ReduceMotion.System` (výchozí v Reanimatedu): skočí na konečný stav |

- **Animuje se jen `transform` a průhlednost** na UI vlákně. Žádný blur v seznamech. Skia jen
  pro oblouk dne, oslavu a pozadí hrdiny.
- **Nový průvodce `technical-guides:Design-System.md`** (kostra podle pravidla 10, po R-8).

---

## 6. CO TEĎ FUNGUJE A NESMÍ SE POKAZIT

- **Logika beze změny:** XP a limity, série, pauzy, Smart Bonus Conversion, dluh deníku a
  reklamy za odměnu, měsíční výzvy, trofeje.
- **Fronta oslavných oken** (@technical-guides:Gamification-UI.md,
  `modalQueueOrdering.test.ts`): mění se vzhled oken, ne fronta.
- **Úvod** (@technical-guides:Tutorial.md): žádný RN `<Modal>`. Pulz zaškrtávátka návyku
  z obrazovky 1 (`highlight` v `HabitCompletionButton`) je přímo na obrazovce Návyky.
- **XP bublina a souhrnná lišta:** „jedna časová osa", „počítat entity", „neurychlovat".
- **Barevné stupně úrovní** (šedá → zelená → modrá → fialová → zlatá → červená) mají význam.
- **Reklamy:** banner na 11 obrazovkách, skrytý během úvodu. Podle pravidel AdMob se reklama
  nesmí přestylovat ani posadit těsně k ovládacím prvkům.
- **Analytika** beze změny, **velké obrazovky** (`contentColumn`, `getModalWidth`,
  `useWindowDimensions`), **řazení** přes úchyt, **i18n**, **R8** (fonty jsou jen assety).
- **Design Lab se nikdy nesmí objevit v obchodní verzi** (hlídá test `designLab.test.ts`).

---

## 7. ROZHODNUTÍ

| # | Otázka | Stav / doporučení |
|---|---|---|
| **R-1** | Směr vzhledu | ✅ **Rozhodnuto 2026-10-22:** dnešní barvy, doladěné. Těžiště v písmu, klidu, povrchách a pohybu (kap. 4). |
| **R-2** | Náhled před rozhodnutím | ✅ **Rozhodnuto 2026-10-22:** Design Lab v Nastavení. Samostatná obrazovka bez reálných dat, první návrh = Home. |
| **R-3** | Pilot na skutečné obrazovce: **Návyky + hlavička + spodní lišta**, nebo Home? | Doporučuji Návyky + chrome (uzavřená obrazovka, děje se na ní první odškrtnutí). Rozhodne se po schválení návrhu v laboratoři. |
| **R-4** | Rozsah „vzhled": (a) vzhled hlavičky a lišty (trasy beze změny), (b) hrdina dne nahoře na Home (pořadí ostatních bloků zůstává uživatelovo), (c) pauza, úprava a smazání návyku do nabídky „⋯" | Doporučuji a, b, c ano. (c) je nejcitlivější. Laboratoř ukazuje (a) a (b). |
| **R-5** | Pořadí vydání: nejdřív 7.0.2 + měření trychtýře, redesign ve větvi `design-v2` a vydat celý najednou; UI pro marketing natáčet až po vydání | Doporučuji ano |
| **R-6** | Pozdrav podle denní doby (EN/DE/ES, bez jména) | Doporučuji ano. Laboratoř ukazuje návrh, finální texty ke schválení ve F4. |
| **R-7** | Instalace **Maestro CLI** (jen nástroj na Macu) na automatické snímky před/po | Doporučuji ano |
| **R-8** | Nahradit kapitolu „Theme & Color System" v `technical-guides.md` novým `Design-System.md` | Doporučuji ano (pravidla 3.4 a 10) |
| **R-9** | Úvod při spuštění ve skutečné appce (pravidla v kap. 8 pod F1) | Doporučuji ano, za uvedených podmínek; rozhodnout po prohlídce v laboratoři |
| **R-10** | Nový XP systém (odznak úrovně vlevo nahoře na každé obrazovce + jiskry místo souhrnné lišty) ve skutečné appce; velký modal level-upu jen u milníků? | Doporučuji ano; modal jen u milníkových úrovní, jinak stačí odznak |
| **R-11** | Dny návyku: barva = identita návyku (libovolná, i žlutá/červená), stav = tvar (● ○ ★ × ━) – i ve skutečném kalendáři a grafech | Doporučuji ano (srozumitelnost u každé barvy návyku, WCAG 1.4.1, laskavý tón) |
| ~~R-12~~ | ~~Barvy RED/YELLOW zobrazovat jinak~~ | **Zrušeno (kolo 19)** – stav nese tvar, barvy uživatelům zůstávají |
| **R-13** | Deník: splnění dne (3. záznam) **na místě** – zezelenání, jedno rozzáření, haptika, série naskočí – **místo gratulačního modalu**; modal (jedno okno z fronty) zůstává jen pro ⭐🔥👑 s XP a pro milníky série | Doporučuji ano – denní modal se opakuje každý den a nic nového neříká (Petr: „kostrbaté a o ničem") |
| **R-14** | Deník: zmrzlá série zamkne psaní **dřív, než uživatel začne psát**, a ohřátí (reklamy / Začít znovu) je přímo v Deníku; dnes appka nechá napsat celý text, při uložení ho zahodí a pošle na Home | Doporučuji ano – zahozený text je nejhorší chvíle deníku; pojistka v ukládání (Debt Gate) zůstává beze změny |
| **R-15** | Historie deníku jako **měsíční kalendář** (stav dne tvarem, stuha série) místo listování po dni (‹ › zůstává v panelu dne) + ve Statistikách nový graf **posledních 30 dní** | Doporučuji ano – jen jiné zobrazení existujících dat, žádná nová logika |
| **R-16** | Cíle: **dva druhy** – „Hochzählen“ (přičítá se: knihy, peníze, hodiny) a „Messen“ (zapisuje se naměřená hodnota od startu k cíli, i směrem dolů: váha 84,6 → 78 kg). Dnes si uživatel u hubnutí musí odečítat sám | ✅ **Schváleno 2026-10-26 (Petr):** **mění data** (počáteční hodnota + druh), potřebuje migraci (stávající cíle = „Hochzählen“, start 0) a úpravu @technical-guides:Goals.md |
| **R-17** | Cíle: **tempo na každé kartě** („v plánu / o 6 dní napřed / o 10 dní pozadu“, kolik je potřeba za týden, kdy to vyjde) místo záložek Trendy + Předpovědi s pěti metodami; jedna funkce v `goalCalculations.ts` | ✅ **Schváleno 2026-10-26 (Petr):** laskavý tón („pozadu“ v teplé, ne červené barvě) |
| **R-18** | Cíle: **zápis jedním ťuknutím** (+1, +50 $, „Jiné“ = panel s vlastní klávesnicí; u „Messen“ dnešní hodnota) + **Zpět** místo potvrzovacího okna; zápis zůstává přes `addProgress` se všemi pravidly XP | ✅ **Schváleno 2026-10-26 (Petr)** – zápis dál přes `addProgress` se všemi pravidly XP |
| **R-19** | Cíle: **termín** předvolbami (1/3/6 měsíců, konec roku, bez termínu) + kalendář přímo v okně místo třístupňového výběru rok → měsíc → den; šablony jako „Začni z nápadu“ v okně místo zvláštního tlačítka a okna | ✅ **Schváleno 2026-10-26 (Petr):** @technical-guides:Goals.md kapitolu „Target Date Step-by-Step Selection Modal“ pak přepsat (pravidlo 3.4) |
| **R-20** | Cíle: **žádný umělý strop hodnot** (dnes cíl ≤ 999 999, zápis ≤ 1 000 000 – kontroluje je jen `GoalForm` a `ProgressEntryForm`, úložiště ani výpočty je nepotřebují) a u „Messen“ **smí být cíl i start 0** (dluh 5 000 000 Kč → 0). Zůstává jen pojistka proti nesmyslu (bilion) | ✅ **Strop hotov v ostré appce 2026-10-31** (`MAX_GOAL_VALUE`; cíl 0 u „Messen“ až s R-16). Schváleno 2026-10-26 (Petr): „důležitá je flexibilita, aby si to lidi z různých zemí mohli nastavit, jak potřebují“. **Vedlejší oprava:** trofeje `mega-dreamer` (cíl ≥ 1 000 000) a `million-achiever` (dokončit takový cíl) jsou s dnešním stropem 999 999 **nedosažitelné** – od 2026-10-31 dosažitelné. **Otevřené:** bonus za „velký cíl“ (cíl ≥ 10 000 → 350 místo 250 XP) pak závisí na měně – 10 000 Kč je malý cíl. Návrh do převodu: počítat „velký“ jinak (např. podle délky cíle ve dnech), rozhodne Petr |
| **R-21** | Sbírky trofejí – **2 chyby v ostré appce:** (a) 4 z 8 sbírek (`habits-master`, `journal-sage`, `epic-hunter`, `time-master`) odkazují na smazané trofeje (`habit-collector`, `completion-machine`, `journal-master`, `perfect-week`, `weekend-warrior`, `early-bird`) a **nejdou dokončit**; (b) „Bonus XP“ se ukazuje a sčítá, ale **žádná služba ho nevyplácí**. Laboratoř navrhuje náhrady v `trophiesMock.ts` | ✅ **Hotovo v ostré appce 2026-10-31 (Petr):** odkazy opravené (`trophyCollections.ts`), bonus se vyplácí jednou (`trophyCollectionService`, vyplaceno = XP transakce) |
| **R-22** | Síň trofejí jako **jedna místnost** místo dvou záložek: počet + rarity, Nedávné, Blíží se, Sbírky (klepnutí otevře sadu – dnes prázdné TODO), Věrnostní cesta, zeď všech 75 s hledáním a filtry; pryč statistické tabulky a Spotlight rotující po 30 s; vstup z Home | ✅ **Schváleno 2026-10-31 (Petr):** „nová síň se mi velice líbí“ |
| **R-23** | Nastavení: náhledy vzhledu místo 3 přepínačů, jazyk jedním řádkem, čas připomínky hned u přepínače, verze dole. Logika beze změny | Doporučuji ano |
| **R-24** | Onboarding: **uvítání jako první krok** bez brány tří otázek. Jazyk a vzhled jsou předvybrané podle zařízení a leží pod tlačítkem jako dva tiché štítky | ✅ **Schváleno 2026-10-31 (Petr):** „líbí se mi, jak jsi to udělal“. Pozor při převodu: `onb_language`/`onb_theme` se pošlou s výchozí hodnotou |
| **R-25** | Onboarding: **dotaz na připomínky až po návyku a cíli**, ne před nimi (dnes se ptáme, když ještě není o čem připomínat) | ✅ **Schváleno 2026-10-31 (Petr):** dotaz až ke konci, kdy je uživatel víc motivovaný. Přesné místo se dořeší s krokem vděčnosti (R-27). Změna pořadí proti systémovému oknu – ověřit se Startup Orchestratorem, `onb_notifications` se přesune |
| **R-26** | Onboarding: **východ slunce** napříč kroky a „Tvůj první den" se třemi políčky místo teček; po dlaždici živý náhled a „Přizpůsobit" místo otevřeného formuláře | ✅ **Schváleno 2026-10-31 (Petr):** „postupný východ je sympatický“ |
| **R-27** | Onboarding podle psychologie (rozbor 2026-10-31): (1) „Přeskočit“ jen daného kroku, ne celého úvodu; (2) ~~„Kdy?“ po dlaždici návyku~~ **odstraněno, Petr 2026-10-31**: výběr nikde nezůstal a ne každý si chce čas určovat; (3) závěr jako vrchol: vlastní návyk, cíl a slova z vděčnosti, trofeje najednou (mění pravidlo 3 v Tutorial.md); (4) krok vděčnosti před odškrtnutím; (5) první políčko hotové po „Let's go“; (6) podnadpis „začni malým“; (7) připomínky úplně nakonec, skutečným obecným textem (skutečné připomínky žádný návyk nejmenují). Vědomě NE: falešný počet uživatelů, odpočty, vina za přeskočení, otázka „proč jsi tady“ (zatím) | ✅ **Schváleno 2026-10-31 (Petr):** „postav to celé v laboratoři“. Hotovo v kolech 31 a 32. Při převodu: mění pravidlo 3 v Tutorial.md a význam `onb_skip`, nová událost pro vděčnost |
| **R-28** | Trofeje: nový katalog, 75 → 51, vzácnost podle času, první den jen běžné trofeje, cíl se do trofejí počítá až po 7 dnech. Katalog a simulace: @achievements-rework-plan.md | ✅ **Schváleno 2026-10-31 (Petr):** vyřazené zmizí úplně i těm, kdo je získali, XP zůstávají. V ostré appce samostatný krok po novém vzhledu, včetně povinného vyčištění uložených trofejí (počet se bere z délky seznamu) |
| **R-29** | Jedna oslava na jednu akci: běžné a vzácné tiše (oznámení vyjede z odznaku úrovně, XP se do něj vrátí), velké okno jen pro epic a legendary a ostatní z té akce v něm („Also unlocked“, jedno XP). Nová úroveň nikdy jako samostatné okno. Žádné časové pauzy mezi okny | ✅ Petr 2026-11-10: „pusť se do R-29“. Postaveno v kole 33, na zařízení neviděno. Milníkové úrovně (R-10) navazují |
| **R-30** | Části dne: návyky po ráno, odpoledne, večer a „Kdykoliv“, volitelné, ne v tutoriálu. Ruční řazení uvnitř části, bonusové návyky zůstávají zvlášť | Petr zvažuje („zajímavější, ale ne každý to ocení“). Vyzkoušet v laboratoři, v ostré appce samostatný krok (nový údaj v databázi). Plná časová osa zůstává v @projectplan-future-updates.md Phase 12 |
| **R-31** | Úroveň na Home: karta Úroveň pryč z výchozího Home, stačí připnutý odznak s kroužkem. **Ťuknutí na odznak vysune panel úrovně** (název úrovně, XP, kolik chybí do další, odkaz na přehled úrovní) | ✅ **Schváleno 2026-11-10 (Petr):** jeho nápad s panelem z odznaku. Postavit v laboratoři; při převodu ošetřit uloženou volbu sekce Úroveň v přizpůsobení Home |
| **R-32** | Nájezd obrazovky jen při **prvním zobrazení záložky** po otevření appky; další přepnutí je okamžité a záložka si drží stav i polohu rolování (mění kolo 4: „settle při každém přepnutí“) | ✅ **Schváleno 2026-11-10 (Petr)** |
| **R-33** | Detaily, sheety a oslavy jdou **zavřít tažením** a v půlce vrátit (dnes jen tlačítkem); Android „zpět“ a křížek zůstávají | ✅ **Schváleno 2026-11-10 (Petr)** |
| **R-34** | **Vlastní podpisové ikony** (plamen, hvězda, koruna, trofej, slunce, spodní lišta) místo emoji a obecné sady; už ne „volitelně“ | ✅ **Schváleno 2026-11-10 (Petr)** |
| **R-35** | Smysly: **zvuk** (víc než jeden volitelný) a **složené hmatové vzory** u oslav, obojí vypínatelné; potřebuje nativní build | ✅ **Schváleno 2026-11-10 (Petr)** – rozsah a knihovnu hmatu ověřit před stavbou |
| **R-36** | Měsíční výzva: detail jako jedna stránka místo tří záložek, obecné tipy nahrazuje věta o tempu („stíháš“ / „chybí ti X za Y dní“). Kalendář ve čtyřech odstínech bez procentní legendy | ✅ **Schváleno 2026-11-11 (Petr: „nechám to na tvé profesionalitě“)** |
| **R-37** | Měsíční výzva: milníky 25/50/75 % jako tiché oznámení z odznaku místo oken, XP zůstává | ✅ Schváleno 2026-11-11 (Petr) |
| **R-38** | Měsíční výzva: splnění a povýšení hvězdy v jednom okně; nesplnění a sesazení v jednom klidném okně „Tvůj měsíc“ s novou výzvou | ✅ Schváleno 2026-11-11 (Petr) |
| **R-39** | Nová úroveň: okno jen při vstupu do nového stupně (úrovně 11/21/41/61/81 – „Nová kapitola“), jinak jen záblesk odznaku a štítek „LEVEL UP“. Kulaté úrovně 10/25/50/100 slaví trofej, kterou odemknou. Upřesňuje R-10 („modal jen u milníků“) | ✅ Schváleno 2026-11-14 (Petr: „dám na tvé doporučení“) |
| **R-40** | Série deníku: appka slaví 17 délek a každou oknem. Okno zůstane pro 7, 30, 100, 365 a 1000 dní, ostatní (14, 21, 50, 60, 75, 90, 150, 180, 200, 250, 500, 750) jako tiché oznámení u odznaku | ✅ Schváleno 2026-11-14 (Petr) |
| **R-41** | Série deníku nevyplácí žádné XP, i když pro ni v appce existují konstanty (75/100/150/250/500 XP za 7/21/30/100/365 dní), které nikdo nepoužívá. Rozhodnout: začít vyplácet, nebo konstanty smazat | ✅ **Petr 2026-11-14: „je to opravdu nedodělané, takže vyplácet“.** V ostré appce hotovo (`awardStreakReward`, tabulka `journal_streak_rewards`, 15 testů), laboratoř XP ukazuje |
| **T-Qyron** | Třetí režim | ✅ **Rozhodnuto 2026-10-22:** úroveň **20**, základ = bývalý směr A, **teď se neřeší** (@projectplan-future-updates.md Phase 2.1) |

---

## 8. PLÁN PO FÁZÍCH

*Každý krok: `npx tsc --noEmit` + `npm test` zelené, snímky před/po, malý commit (jen na Petrův
pokyn, pravidlo 12). Snímky před/po mimo repo: `~/Desktop/SelfRise/Design - pred-po/`.*

### F0 – Rozhodnutí (Petr)
- [x] R-1 směr: dnešní barvy, doladěné (2026-10-22)
- [x] R-2 náhled: Design Lab v Nastavení (2026-10-22)
- [x] T-Qyron: úroveň 20, později (2026-10-22)
- [x] R-3 pilot → rozhodnuto 2026-11-22, postaveno (E5–E6)
- [x] R-4 rozsah (a / b / c) → rozhodnuto 2026-11-22, postaveno (E3, E5, E11)
- [x] R-5 pořadí vydání + marketing → rozhodnuto 2026-11-22, postaveno (větev `design-v2`)
- [x] R-6 pozdrav → rozhodnuto 2026-11-22, postaveno (E11)
- [x] R-7 Maestro → rozhodnuto 2026-11-22, postaveno (E0)
- [x] R-8 průvodce → rozhodnuto 2026-11-22, postaveno (E2)
- [x] R-9 úvod při spuštění ve skutečné appce → rozhodnuto 2026-11-22, postaveno (E23)
- [x] R-10 nový XP systém + level-up modal jen u milníků → rozhodnuto 2026-11-22, postaveno (E7, E10)
- [x] R-11 dny návyku: barva = identita, stav = tvar (● ○ ★ × ━) → rozhodnuto 2026-11-22, postaveno (E5–E6)
- [x] ~~R-12~~ zrušeno v kole 19 (tvar místo vyhrazených barev)

### F1 – Design Lab: testovací prostředí (2026-10-22)
*Samostatná obrazovka bez reálných dat. Nic z ní neovlivní skutečné obrazovky, data,
analytiku ani reklamy. Texty laboratoře nejsou v překladech (vývojový nástroj, jako
„Marketing Demo"). Ukázkové texty Home jsou EN + DE, aby šlo zkoušet délky.*
- [x] Pojistka: tlačítko jen ve vývojové verzi (`__DEV__`) nebo s `EXPO_PUBLIC_ENABLE_DESIGN_LAB=true`;
      test, že se v obchodní verzi nikdy neukáže (+ negativní kontrola)
- [x] Nastavení → sekce „Design Lab" → tlačítko „Test design" → nová obrazovka `design-lab`
- [x] Ovládání laboratoře: zpět, světlý/tmavý (jen pro laboratoř, nastavení appky se nemění),
      EN/DE (délky textů), měřič FPS (Reanimated `PerformanceMonitor`, JS i UI vlákno),
      přehrát animace znovu, ukazatel „snížený pohyb"
- [x] Laboratorní tokeny (`labTokens.ts`) podle kap. 4 + primitiva (`labPrimitives.tsx`: text,
      povrch, stisk s haptikou, oblouk dne ve Skia, pruh, plnící se čísla, odškrtávátko)
- [x] Fonty Fraunces + Figtree (6 řezů, OFL) načtené jen v laboratoři
- [x] **Návrh Home** (`HomeConcept.tsx`): pozdrav podle denní doby místo modrého pruhu, hrdina
      dne (oblouk se sluncem + počet + série + XP dnes + vlídná věta), rychlé akce, dnešní návyky
      (odškrtnutí naživo posune slunce, počet i XP), úroveň s XP pruhem, série deníku, měsíční
      výzva, týden v grafu, místo pro banner, návrh spodní lišty
- [x] Ověřeno: `tsc` 0 chyb, 62 sad / 997 testů, lint nových souborů čistý, bundle pro iOS se
      sestaví (Metro export). Na zařízení zatím neviděno – simulátorový build na Macu není.
- [x] Petr 2026-10-22: „vypadá to opravdu lépe, všechny potřebné položky zachované" → kolo 2
- [x] **Kolo 2 – úvod při spuštění** (`introTimeline.tsx`): jedna časová osa na UI vlákně
      (`t` 0→1), každý prvek má své okno; ťuknutí kamkoli přeskočí. Varianta `launch` (2,2 s):
      noc = přesně dnešní splash (`#07051A`, krystalové S 200 bodů) se rozzáří a zvedne jako
      opona s měkkým okrajem a zlato-modrým „prvním světlem" na obzoru; pod ní se poskládá den
      (pozdrav slovo po slově → hrdina → oblouk se nakreslí → vyjde slunce a počet tiká s ním →
      čipy → karty). Varianta `settle` (0,95 s) pro každé další otevření a přepnutí záložky.
- [x] **Kolo 2 – Home o úroveň výš:** obloha hrdiny podle denní doby (ráno/den/večer/noc, v noci
      měsíc místo slunce), slunce pomalu „dýchá", splnění posledního návyku = jediná velká
      oslava (záblesk + prstenec světla na konci oblouku + haptika úspěchu), řádek návyku se po
      odškrtnutí jemně rozzáří a ikona radostně poskočí, XP v čipu se přičítá plynule, vlídná
      věta se prolne místo skoku, velký pozdrav při rolování zpomaleně odplouvá a předá místo
      kompaktní hlavičce, karty úrovně a výzvy reagují na stisk
- [x] **Kolo 2 – přechody:** ukazatel ve spodní liště klouže pružinou na zvolenou záložku,
      stránky se prolínají (ostatní záložky zatím jen zástupná stránka); v liště laboratoře
      ▶ = celé spuštění, ↻ = rychlý náběh
- [x] Ověřeno (kolo 2): `tsc` 0 chyb, lint čistý, 62 sad / 997 testů, bundle pro iOS i Android
      se sestaví. Na zařízení zatím neviděno.
- [x] Petr 2026-10-22: „velice pěkné, úhledné, značně prémiovější" → kolo 3 „koruna"
- [x] **Kolo 3 – oprava:** plnění pod okrajem obrazovky (XP úrovně, pruh výzvy, sloupce týdne) se
      přehrávalo hned po otevření, kdy ho nikdo neviděl → teď startuje, až je karta na obrazovce
- [x] **Kolo 3 – koruna** (vše ve stejném příběhu „den"; v liště laboratoře ✨ = zapnout/vypnout pro
      srovnání s klidnou verzí):
  - rolování (`scrollChoreography.tsx`): karty se zespodu vynoří zpoza banneru a nahoře odplují
    do hloubky (menší, tlumenější, pomalejší), další karta se přes ně přesune jako balíček;
    hrdina se při rolování stáhne a den žije dál jako **malý oblouk se sluncem v kompaktní
    hlavičce** (stejná hodnota → odškrtnutí ho posune i tam)
  - na oblouku **značka za každý návyk** – rozsvítí se a krátce zvětší, když kolem projde slunce
  - kolem slunce **pomalu se otáčející paprsky** (jedna otáčka za 30 s; v noci u měsíce ne)
  - při spuštění appky **jemné ťuknutí haptiky za každý splněný návyk**, kolem kterého slunce projde
- [x] Záměrně NE (méně je víc, viz kap. 1): poletující částice, nepřetržitě se hýbající pozadí,
      přichytávání rolování, vlastní „gumové" přetažení (na Androidu by se chovalo jinak než na iOS)
- [x] Ověřeno (kolo 3): `tsc` 0 chyb, lint čistý, 62 sad / 997 testů, bundle pro iOS i Android se
      sestaví. Na zařízení zatím neviděno.
- [x] Petr 2026-10-22: „koruna dobrá na zpestření, ale trhá se to, když roluju" → kolo 4 (plynulost)
- [x] **Kolo 4 – příčiny trhání a opravy:**
  - karty při rolování měnily průhlednost → systém musel každou kartu (stín, přechod, u hrdiny
    Skia) v každém snímku skládat mimo obrazovku → **jen posun a zmenšení, žádná průhlednost**
  - tři karty při objevení zapsaly stav celé obrazovky → uprostřed rolování se překreslil celý
    Home → **stav „karta je vidět" drží každá karta sama** (`useCardSeen`)
  - plátno oblouku se překreslovalo každý snímek (dýchání, paprsky) i během rolování a mimo
    obrazovku, navíc s filtrem rozostření → **záře a paprsky radiálním přechodem bez rozostření;
    smyčky se zastaví, když se roluje nebo je hrdina mimo obrazovku**
  - kompaktní hlavička s plátnem Skia se objevovala průhledností → **vysune se shora**
- [x] Petr 2026-10-22: „pořád trhavé, i s vypnutou korunou; chybí plynulé prémiové flow" + „chci pocit
      144Hz monitoru, na iPhonu i Androidu" → kolo 5
- [x] **Kolo 5 – skutečná příčina:** i bez koruny se v každém snímku rolování přepočítávalo 17 věcí
      (posouvající se pozdrav, kompaktní hlavička, 7 karet, 7 hlídačů „vidět", pauza oblouku) přes
      Reanimated. Ten v naší verzi (4.2.1, výchozí přepínače) propisuje každou změnu přes commit
      celého stromu nové architektury → 60× za vteřinu. **Všechno navázané na rolování teď jede
      přes nativní ovladač React Native** (`Animated.event` + `useNativeDriver`): posun jde rovnou
      do nativních pohledů, bez JS a bez commitů. Reanimated zůstal jen tam, kde rolování nehraje
      roli (úvod, odškrtnutí, oblouk). Kontrola: v laboratoři už žádný Reanimated kód nečte
      pozici rolování.
- [x] **120 Hz – iPhone:** `CADisableMinimumFrameDurationOnPhone = true` už je v projektu (šablona
      Expa, vzniká při každém buildu) → na iPhonech Pro s ProMotion appka smí 120 Hz. Na běžných
      iPhonech je strop 60 Hz (hardware).
- [ ] **120 Hz – Android** (F2, nový nativní build): o frekvenci rozhoduje systém a výrobce
      (Samsung, Pixel…); appka si o ni může říct jen nativně – podle Androidu přes `setFrameRate()`,
      ne `preferredDisplayModeId` (developer.android.com/media/optimize/performance/frame-rate).
      Nejdřív změřit: na Androidu se 120Hz displejem zapnout v laboratoři měřič FPS – drží-li UI
      kolem 60, appka je zastropovaná a má smysl config plugin. Pozor na baterii (jen během pohybu).
- [x] Petr 2026-10-22 po kole 5: „je to značně lepší" (vývojový režim přes `npm start`)
- [ ] Petr: ověřit plynulost i v „produkčním" JS
- [x] Petr 2026-10-22: „tvoje nápady jsou super, chci to tam všechno" → **kolo 6 – šperky**:
  - **číslice jako počítadlo kilometrů** (`RollingNumber.tsx`): mění se jen číslice, které se mění,
    každá ve svém sloupci; počet v oblouku se protáčí přesně se sluncem; XP v čipu, XP úrovně,
    „3/5", „73 %"
  - **živý oblouk**: ťuknutí na značku ukáže návyk a stav; tah prstem po oblouku prochází návyky
    s haptickým cvaknutím u každého (vodorovný tah – svislý dál roluje)
  - **plamen série** z vlastních Lottie animací projektu (`StreakFlame.tsx`): oheň; ťuknutí =
    ukázka zmrzlé série (led); další ťuknutí = zahřátí (praskne led → kapka → pára → zažehnutí)
    + haptika úspěchu
  - ~~**cvaknutí** v momentě, kdy se hrdina při rolování předá hlavičce~~ → **odebráno (kolo 7,
    Petr: „působí, jako bych na něco kliknul")** – pravidlo: **haptika jen jako odpověď na dotyk**,
    nikdy při samotném rolování
  - **karta deníku se rozroste do detailu** (`JournalDetailConcept.tsx`) a při zavření se do ní
    vrátí; Android „zpět" zavírá. Ve skutečné appce = přechod do záložky Deník → rozhodnutí R-4
  - **obloha hrdiny se s pokrokem dne otepluje** do zlatova
- [x] **Kolo 8 – gratulace k trofeji** (Petr 2026-10-22: „kostrbaté a o ničem, jen se objeví";
      `AchievementCelebrationConcept.tsx`, v liště laboratoře 🏆 = další vzácnost common → legendary):
      skutečné texty trofejí z překladů (EN/DE); medaile **vystoupá jako slunce**, kolem ní se
      dokreslí prstenec světla v barvě vzácnosti → záblesk + výbuch světla + haptika podle vzácnosti;
      nadpis nad medailí, název slovo po slově, popis, XP se protočí; **žije**: paprsky se točí,
      medaile se vznáší, po líci přejede odlesk; „Pokračovat" → medaile **odletí do ikony trofejí**
      v hlavičce Home (= uložila se do síně trofejí). Ťuknutí během náběhu přeskočí, Android
      „zpět" zavírá, snížený pohyb = vše hned na místě, oznámení pro čtečku obrazovky.
      Ve skutečné appce zůstává jedním oknem z `ModalQueueContext` (invariant fronty platí).
- [x] **Kolo 9 – XP, které je vidět přiletět** (Petrův nápad, 2026-10-22; `xpFlight.tsx`):
  - **odznak úrovně vlevo nahoře na každé obrazovce**: číslo úrovně + zlatý kroužek, který se plní
    (skutečná křivka z `levelCalculation.ts`); zůstává, i když se stránka roluje
  - u odškrtnutí vyskočí **„+25 XP"**, chvíli podrží, **praskne na zlaté jiskry** a ty odletí do
    odznaku; každá jiskra, která dopadne, ho „nasaje" (pulz, záře, kroužek povyroste o svůj díl)
  - gratulace k trofeji připíše XP **až po „Continue"** a jiskry vyletí z toho tlačítka
  - **přechod na další úroveň**: kroužek se uzavře, zableskne, číslo se protočí, vyjede štítek
    „LEVEL UP · 17", haptika úspěchu (laboratoř startuje 237 XP pod úrovní 17 → legendární trofej
    ji předvede)
  - pravidla: odškrtnutí zpět nic neposílá, kroužek jen ubyde; XP mimo obrazovku letí ze středu;
    víc zisků najednou = víc vln, každá jiskra se počítá jednou; snížený pohyb = bez letu
  - ve skutečné appce by nahradilo souhrnnou lištu XP nahoře (`XpAnimationContext`, pravidla v
    @technical-guides:Gamification-UI.md – počítání entit, dávkování) a změnilo hlavičku
    (odznak místo trofeje vlevo) → **rozhodnutí R-10** (+ zda zůstane velký modal level-upu,
    nebo jen u milníkových úrovní 10/25/50/75/100)
- [x] **Kolo 10 – oprava letu XP** (Petr: „z trofeje letí nahoru doprostřed, ne do kroužku; každá tečka
      má narazit do kroužku a kroužek má reagovat na každou"): ohyb dráhy byl nahoře uprostřed (u dlouhých
      letů i nad obrazovkou) → teď mezi výbuchem a odznakem, jiskra vystoupá a zahne přímo do kroužku;
      **dopadá NA kroužek** z té strany, odkud letí; **reakce na každý zásah běží na UI vlákně v tom
      samém snímku** (dřív JS časovač → ve vývojovém režimu se rozcházel s letem): rozsvítí se kousek
      kroužku v místě dopadu, záblesk, pulz a kroužek povyroste o díl té jiskry
- [x] **Kolo 11 – druhá oprava letu** (Petr: „pořád jde přímo nahoru, nárazy nevidím"): skutečné příčiny –
      (1) jiskra se rozjížděla pomalu a zrychlovala až na konci, takže u dlouhé cesty většinu letu jen
      stoupala a do odznaku se stočila v posledním zlomku vteřiny → teď souvislý oblouk mířící k odznaku
      od začátku, mírné zrychlení; (2) záblesk nárazu byl téměř bílý na bílém odznaku → teď sytě zlatý
      (světlý režim) se září, vlnka z místa dopadu („vsákne se") a odznak dostane štulec od zásahu;
      (3) zásahy po 38 ms se slévaly → 70 ms od sebe, méně a větší jiskry, každý náraz je vlastní úder
- [x] **Kolo 12 – jiskry se netrefovaly** (Petr: „oblouk tam je, ale netrefuje se"): měřil se celý řádek
      odznaku včetně skrytého štítku „LEVEL UP" → střed vycházel ~70 bodů vpravo od kroužku. Teď se měří
      jen kroužek (48×48) a všechny body se převádí do souřadnic vrstvy, ve které jiskry létají
      (odolné vůči stavovému řádku / navigaci, hlavně na Androidu)
- [x] Petr 2026-10-22 po kole 12: „tak, to je ono" – let XP do odznaku schválen v laboratoři
- [x] **Kolo 13 – obrazovka Návyky + kalendář návyku** (`HabitsConcept.tsx`, `HabitDetailConcept.tsx`,
      mock + pravidla párování `habitsMock.tsx`; záložka „Habits" v laboratoři):
  - **týden** = 7 dní s kroužkem „kolik z plánu dne se splnilo", dnešek zvýrazněný
  - **dnes** = počet + pruh z dílků, jeden dílek na dnešní návyk, vybarví se barvou návyku; XP dnes
  - karty návyků: ikona, název, série, **mini-týden ze 7 teček** (stejné barvy jako kalendář), „⋯",
    zaškrtnutí s „+25 XP" a jiskrami do odznaku (sdílené s Home)
  - **Bonus** = návyky mimo dnešní plán: zlaté zaškrtnutí, +15 XP; když bonus nahradí vynechaný den
    tohoto týdne, karta to hned napíše („Make-up · covers Tue")
  - **Pozastavené** dole, ztlumené, s „Fortsetzen/Resume"
  - „⋯" = nabídka Kalendář & statistika / Upravit / Pozastavit / Smazat (návrh R-4c)
  - **kalendář** se rozroste z karty: série, nejlepší série, úspěšnost 30 dní; měsíc s posunem;
    dny: splněno, **make-up (zelená ↺)**, **bonus (zlatá ★)**, vynecháno, **nahrazeno (zelený kroužek)**,
    pauza (⏸), plánováno, dnes; **tenký zelený oblouček spojí make-up s dnem, který nahradil**;
    ťuknutí na den řekne slovy, co se stalo; legenda ze skutečných textů appky; vysvětlení make-up
  - ověřeno dočasným testem: párování jen v rámci týdne Po–Ne, jen minulé vynechané dny, pauza nikdy
    jako vynechaný den (9 párů za 8 týdnů)
- [x] **Kolo 14** (Petr: „nechápu barvy teček u Workoutu; z kalendáře nejde odejít křížkem; dodělej řazení"):
  - **křížek nešel stisknout**: připnutý odznak úrovně měl obal přes celou šířku horního řádku a polykal
    ťuknutí (blokoval i tlačítka vpravo nahoře na Home) → obal jen kolem odznaku a průchozí; zavírací
    křížek detailů (kalendář, deník) je v horním řádku vpravo, obsah začíná pod odznakem
  - **tečky mini-týdne**: pod každou písmeno dne; **nahrazovací pár propojený zelenou čárkou** (plná
    tečka = den navíc, který zachránil; kroužek = zachráněný vynechaný den) – stejná řeč jako
    oblouček v kalendáři
  - **řazení** (`HabitsReorderConcept.tsx`): skutečná `ReorderableList` appky (pravidla z průvodce
    platí beze změny), karty se zúží na řádky s pořadovým číslem a úchytem, po puštění se čísla
    protočí na nové pozice, „Done" s haptikou; nové pořadí se hned propíše do seznamu
- [x] **Kolo 15 – barvy dnů** (Petr: „červený návyk je červený, když ho splním i když ho vynechám; zachráněný
      den je zelený, i když návyk sleduji v červené"): míchaly se dva jazyky – barva návyku (identita) a barva
      stavu. Teď **barva = jen identita návyku, stav = tvar**: plná = splněno / den navíc, který zachránil;
      prázdný kroužek v barvě návyku = zachráněný den (spojený čárou/obloučkem v barvě návyku); plná se
      zlatým lemem = bonus; šedý prázdný kroužek (v kalendáři s ×) = vynecháno, **žádná červená**; šedá
      čárka = pauza. Nespoléhá na barvu jako jediný nositel informace (WCAG 1.4.1) a sedí na „laskavého
      průvodce". Platí v mini-týdnu karet i v kalendáři; i podbarvení odškrtnuté karty je v barvě návyku.
- [x] **Kolo 16 – překrývající se páry** (Petr: „Po, St, Pá; Po i St vynechám, splním ve Čt – spojnice by
      protnula středu"): párování je chronologické (Čt zachrání **Po**), takže spojnice nesmí vypadat, že se
      dotýká St. **Mini-týden**: spojnice je **závorka pod tečkami** └──┘ se zarážkami jen na dvou dnech páru;
      překrývající se páry jdou do další řady závorek. **Kalendář**: překrývající se páry v jednom týdnu mají
      různé dráhy – první oblouček nad dny, druhý pod nimi (řádky kalendáře rozestoupené). Ukázka na návyku
      **Read** (Po · St · Pá) v posledních 2 týdnech; odškrtnutí Read v sobotu přidá druhý pár (So zachrání St)
      – ověřeno dočasným testem
- [x] **Kolo 17 – barvy podle Petra**: vynechaný den **sytě rudý** (šedá působila, „jako bych to ani nemusel
      dělat"), bonus zpět **zlatý**; **podmínka: stavové barvy nesmí být v nabídce barev návyku** → změřeno
      ΔE2000: oranžová byla od zlaté jen 15 (hraniční), v tmavém režimu růžová/korálová splývaly s rudou →
      nová paleta: oranžová `#EE6E1F` / `#F57A2E`, růžová tmavá `#F57AD0`, vynecháno `#B0102C` / `#E0213D`;
      každá barva návyku ≥ ΔE 20 od rudé i zlaté, mezi sebou ≥ 12 (světlý i tmavý)
- [x] **Kolo 17 – tvorba návyku** (`HabitComposerConcept.tsx`, tlačítko „+" na obrazovce Návyky): jeden sheet
      bez kroků – **živý náhled karty** nahoře (mění se s názvem, barvou, ikonou a dny), velké pole názvu,
      **„Začni z nápadu"** = skutečné předvolby appky (`HABIT_PRESETS` + texty z úvodu), barvy jen z povolené
      palety (8, RED/YELLOW jako korálová/limetková), ikony ze sdílené `HABIT_ICON_MAP`, dny jako kulaté
      přepínače + rychlá volba Každý den / Pracovní dny / Víkend, popis; **stejná validace a chybové texty
      jako `HabitForm`** (2–50 znaků, aspoň 1 den, popis ≤ 200), chyba = zatřesení pole + haptika; „Create"
      se rozsvítí až při platném formuláři; po vytvoření se karta přidá na konec (jako v appce), stránka
      k ní dojede a karta 2× zazáří barvou návyku
- [x] **Kolo 18 – tvary stavů podle Petra**: **vynecháno = rudý prázdný kroužek s ×** (v mini-týdnu jen rudý
      kroužek – × se do 9 bodů nevejde), **bonus = barva návyku uvnitř + zlatý lem** (★ v kalendáři);
      pulzování jen **jednou** ve chvíli, kdy bonus dnes vznikne (trvalé pulzování desítek dnů = neklid,
      baterie, porušení „jeden hlavní pohyb na obrazovku") – na přání jedna změna
- [x] Petr 2026-10-24 k tvorbě návyku: „nemám co vytknout, vypadá skvěle"
- [x] **Kolo 19 – stav = TVAR, barva patří uživateli** (Petr: „uživatel, co chce žlutou, má mít žlutou; musíme
      odlišit naše bonusy"): rezervace rudé/zlaté z kola 17 **zrušena**. Každý stav má vlastní tvar nezávislý na
      barvě: ● splněno / den navíc, který zachránil; ○ zachráněný den (+ závorka/oblouček); **★ bonus**;
      **× vynecháno** (rudý křížek; v kalendáři na neutrálním podkladu bez kroužku, aby se nepletl se
      zachráněným dnem červeného návyku); ━ pauza; tenký neutrální kroužek = plánováno / dnes. Barvy návyku
      RED a YELLOW jsou zase pravá červená a žlutá. Symbol na barvě návyku (✓, ★, ↺, výběr barvy, dny
      v tvorbě) má **čitelnou barvu podle jasu** (tmavý na žluté, bílý na tmavších) – `onHabitColor()`
- [x] **Kolo 20 – Můj deník** (`JournalConcept.tsx` + `JournalHistoryConcept.tsx` + `JournalStatsConcept.tsx`,
      díly v `journalParts.tsx`, kulisy `journalMock.tsx`) – všechny prokliky ostré verze:
      - **Hlavní obrazovka** v pořadí podle průvodce (citát dne vždy nad dnešními záznamy): „Dnes" = počet,
        3 díly, plamen série (ťuknutí = náhled zmrzlé série); po 3. záznamu se otevře **bonusová cesta**
        4→13 s ⭐ 🔥 👑; milníkové odznaky celkem; dvě dlaždice (vděčnost / sebechvála), každá ukazuje, kolik
        XP přinese **další** záznam (podle pozice); citát dne ze skutečných citátů appky + „jiný citát";
        dnešní záznamy číslované 1..N s ⋯ = upravit / smazat, prázdný stav = skutečný text appky
      - **Psaní** = sheet nad klávesnicí: přepínač typu, otázka ze skutečných nápověd appky (Fraunces
        kurzíva) + „jiná otázka", 200 znaků, validace a texty jako `GratitudeInput`, chyba = zatřesení;
        XP vyletí z tlačítka Přidat; 3. záznam = splnění dne na místě (R-13); 4./8./13. = okno ⭐🔥👑 s XP
        až po „Pokračovat"; nový záznam stránka dorolí a 2× zazáří; úprava ve stejném sheetu
      - **Smazání** = potvrzení se skutečnými texty; den se přečísluje (čísla se odrolují) a vrací se XP
        **poslední pozice** (průvodce My-Journal; ověřeno dočasným testem i negativní zkouškou: Petrův
        příklad 4 záznamy → smazání 2. → −33 XP)
      - **Zmrzlá série** (náhled): psaní zamčené předem, ohřátí reklamami přímo v Deníku (simulace), led →
        oheň, „Začít znovu" s potvrzením (R-14)
      - **Historie** = měsíční kalendář: ● splněno, ●★ bonusový den, přerušovaný kroužek = začato,
        ❄ = zmrzlý den zachráněný reklamou, stuha spojuje dny série; panel dne s ‹ › a záznamy (upravit /
        smazat); hledání nahradí kalendář a zvýrazní nalezené slovo (R-15)
      - **Statistiky**: série s plamenem a nejlepší sérií, 4 čísla, která se dopočítají, graf 30 dní
        s čarou denního cíle (ťuknutí na sloupec = hodnota), poměr vděčnost / sebechvála, ⭐🔥👑 s významem,
        povzbuzení appky. Barvy grafu ověřené validátorem skillu `dataviz` (pravidlo 13)
      - Home a Deník sdílejí stav (dnešní počet, série, odznaky)
- [x] **Kolo 21 – Deník podle Petrova snímku**: opravena rozbitá čísla u ⭐🔥👑 (příčina v `RollingNumber`,
      opraveno u zdroje); pryč zdvojená tlačítka Historie / Statistiky na konci stránky; **graf 30 dní
      předělán** – nahoře „26 z 30 dní s denním cílem“ + průměr, sloupek na jemné stopě, zaoblený jen
      nahoře, čára cíle přerušovaná s položkou v legendě (ne popisek pod odznakem úrovně), týdenní
      vodítka a data pondělků, měřítko do 8 (vyšší den nese číslo), ťuknutí nebo tažení prstem =
      bublina s datem, počtem a ⭐🔥👑, ostatní sloupky se ztlumí, opětovné ťuknutí bublinu zavře
- [x] **Kolo 22 – Cíle** (`GoalsConcept.tsx`, `GoalDetailConcept.tsx`, `GoalComposerConcept.tsx`, díly
      `goalParts.tsx`, kulisy `goalsMock.tsx`) – Petr: „počítadla a zapisování progresu jsou neohrabané“:
      - **Přehled**: aktivní / v tempu / splněné + **čára termínů** (dnes vlevo, každý cíl tečkou na svém datu,
        „Další: … za N dní“)
      - **Karta cíle**: hodnota (odroluje se), pruh se **zářezy 25/50/75 %** (rozsvítí se, když se zaplatí
        jejich XP – dnes se platí potichu) a **ryskou „kde je dnes plán“**, tempo slovy, počet dní,
        **rychlé zápisy** (+1 kniha, +50/100/250 $, +0,5/1/2 h, „Jiné“), u váhy „Zapsat hodnotu“
      - **Zápis**: ťuknutí = zapsáno, XP vyletí z tlačítka, lišta **Zpět** 4 s (XP se vrátí); milník zaplatí
        ze svého zářezu; 100 % = jedno okno s bonusem 250/350 XP až po „Pokračovat“; po 3 zápisech
        za den se ukládá bez XP s vysvětlením (pravidlo appky)
      - **Panel zápisu**: Přidat / Odečíst / Nastavit na (jako dnes), vlastní číselná klávesnice, rychlé
        částky, náhled „10 → 11 knih · 92 %“, poznámka; u váhy ± 0,1 a dnešní hodnota
      - **Detail**: kruh s %, fakta (dní zbývá, kolik je potřeba / týden, tvoje tempo, kdy to vyjde),
        **graf „Ty a plán“** (tvoje čára, přerušovaný plán, tečkovaný odhad, terč; tažením prstu hodnota),
        milníky s datem dosažení a XP, historie se smazáním (potvrzení), úprava
      - **Nový cíl**: živý náhled, nápady = skutečné šablony appky, druh (R-16), cíl + jednotka (rychlé
        jednotky), kategorie, **termín** (R-19) + „to je asi 0,5 knihy týdně“, popis; validace a texty
        z `GoalForm`
      - Ověřeno dočasným testem kulis (strop 3 XP zápisů / den, milník nikdy podruhé, dokončení a jeho
        zrušení, tempo všech 5 stavů) + negativní zkouškou; 83 klíčů textů v EN i DE vykresleno bez `{…}`
- [x] Petr 2026-10-26 k Cílům: „celkově se mi tvoje nápady líbí“ → **R-16 až R-19 schváleno**
- [x] *(E16, 2026-11-29)* Při převodu Cílů (F4): **R-16** = změna dat – nové pole počáteční hodnota + druh cíle, migrace
      (stávající cíle = „Hochzählen“ od 0), testy úložiště; **R-19** + R-16 = přepsat
      @technical-guides:Goals.md (výběr termínu, typy zápisu, tempo) ve stejném commitu (pravidlo 10)
- [x] *(dodrženo; části dne zrušené, trofeje E29)* **Pořadí v ostré appce (Petr 2026-10-31, doporučení):** 1. nový vzhled bez nové logiky, 2. části dne jako
      vlastní krok, 3. nové trofeje jako vlastní krok. Nic z toho v jednom vydání, aby šlo poznat, co způsobilo chybu
- [x] **Co v laboratoři ještě chybí (soupis proti obrazovkám a oknům appky, 2026-10-31), v pořadí podle dopadu:**
  - [x] **Onboarding** – kola 30 až 32
  - [x] **Trofeje (R-29)** – pravidlo jedné oslavy, kolo 33 (na zařízení neviděno)
  - [x] ~~**Části dne (R-30)** – vyzkoušet na obrazovce Návyků~~ zrušeno (Petr 2026-11-21, O-13)
  - [x] **Měsíční výzva v komplexní verzi** (Petr 2026-11-11, R-36 až R-38 schváleny; podklad:
        @technical-guides:Monthly-Challenges.md; logika a čísla výzev se nemění, jen vzhled a počet oken)
    - [x] **Kolo 36 – Detail výzvy jako jedna stránka** (na zařízení neviděno)
    - [x] **Kolo 37 – Momenty během měsíce** (na zařízení neviděno)
    - [x] **Kolo 38 – Přelom měsíce** (na zařízení neviděno)
    - Při převodu opravit průvodce `Monthly-Challenges.md`: uvádí milníky 50/75/100 XP, kód vyplácí
          50/100/150 XP (a k tomu násobí za vytrvalost); sekce „XP Reward Structure“ popisuje starý výpočet
          (+20 % za splnění, +100 XP za měsíc série) – skutečně se vyplácí základ podle hvězd + podíl za
          sérii měsíců (`completeMonthlyChallenge`). Šablony výzev nesou texty „bonusů“ (víkendový bonus
          apod.), které appka nevyplácí; nikde se neukazují, při převodu je smazat
  - [x] **Zbylé oslavy** – kolo 39 (na zařízení neviděno); R-39 až R-41 schváleny
  - [x] **Přehled úrovní** (`levels-overview`) – kolo 35 (na zařízení neviděno)
  - [x] **Home – chybějící sekce a přizpůsobení** (dluh L-2 v @design-migration-plan.md)
    - [x] **Statistiky návyků (grafy)** – kolo 41 (na zařízení neviděno)
    - [x] Historie série – na Home **zrušena** (stejný graf je ve Statistikách deníku, P35); kolo 42, Petr
          potvrdil 2026-11-21. Karta série na Home zůstává a zamrzlou sérii zachrání na místě (kolo 43)
    - [x] Doporučení, výkon a trendy návyků – karta **Přehledy** a karta **Pro tebe**, kolo 42 (na zařízení
          neviděno)
    - [x] Okno přizpůsobení Home, horní řádek (vstup do Síně trofejí, přizpůsobení) – kolo 42. Ukazatel
          násobiče do horního řádku nepatří, je na odznaku (O-4, dluh L-10)
  - [x] **Násobič na odznaku** (dluh L-10, O-4) – kolo 44 (na zařízení neviděno)
  - [x] **Stavy karty měsíční výzvy** (dluh L-7) – kolo 45 (na zařízení neviděno)
  - [x] **Spojení momentů** (dluh L-8) – kolo 46 (na zařízení neviděno)
  - [x] **Jak SelfRise funguje** (`how-it-works`, dluh L-3) – kolo 47 (na zařízení neviděno)
  - [x] *(E11–E22: systémová okna i stará trasa pryč, hlídá test)* **Drobnosti** (dluh L-4) – bublinky nápovědy ✅ kolo 48; chybové okno, „nenalezeno“, chyba databáze
        ✅ kolo 49; zbývá systémová okna `Alert.alert` a trasa `habit-stats` (potřebuje Petrovo rozhodnutí)
- [ ] **Revize s nadhledem (2026-11-10, Petr: „se vším souhlasím“ kromě pohledu „den 1“)** – jen čtení, nic se
      neměnilo. Zdroje ověřené ten den: průvodce výkonem a přepínači Reanimatedu, changelog 4.3.0, npm
  - **Laboratoř (vzhled a pocit):**
    - [x] **Panel úrovně z odznaku (R-31)** – kolo 34 (na zařízení neviděno). Odkaz „Všechny úrovně“ vede
          zatím na dnešní přehled; jeho nový vzhled je bod „Přehled úrovní“ výše
    - [x] **Nájezd jen při prvním zobrazení záložky (R-32)** – kolo 40 (na zařízení neviděno)
    - [x] **Tažné zavírání (R-33)** – kolo 40: stránky, sheety, detail deníku, návyku a výzvy (na zařízení
          neviděno). Detail cíle i okna oslav ověřeny 2026-11-21 (L-9): detail cíle je stránka s tahem od
          okraje už od kola 40, okna se zavírají jen tlačítkem (O-3) – nic dalšího se nestavělo
    - [x] **Vlastní podpisové ikony (R-34)** – kolo 51 (⭐ 🔥 👑 🏆 a spodní lišta) ·
          [x] **zvuk + hmatové vzory (R-35)** – kolo 50 (O-12)
  - **Na pozadí (před převodem první obrazovky):**
    - [x] *(E0; bez 120 Hz na Androidu, viz 11.12)* **Jeden nativní build pro všechno najednou:** přepínač `USE_COMMIT_HOOK_ONLY_FOR_REACT_COMMITS`
          (jde zapnout už na 4.2.1; pozor na hlášení #10444 – probliknutí průhlednosti při přechodu obrazovek),
          120 Hz na Androidu, `expo-audio`, knihovna hmatových vzorů
    - [x] *(E0: poučení 46 zrušeno)* **Přeměřit sondou a rozhodnout o poučení 46.** Laboratoř je nejednotná: na Reanimated stále běží
          `CheckButton`, `ProgressBar`, rozzáření a poskok řádku návyku (Home i Návyky), sloupce týdne, věta
          průvodce a pohyb slunce. Podle výsledku buď sjednotit na nativní ovladač, nebo poučení 46 zrušit
    - [ ] **Měřit s ostrou zátěží:** každá převedená obrazovka s 20+ návyky na slabším Androidu (laboratoř má
          5 vymyšlených návyků, žádné ukládání, XP výpočty ani reklamu)
    - [x] *(karty s `memo`, skryté záložky zmrazené – Z-1)* **Odškrtnutí překreslí jen dotčenou kartu:** dnes celé Home a každá karta v Návycích (čtou společný
          stav dne). Výběr podle návyku, nebo React Compiler (`experiments.reactCompiler`, v SDK 55 dostupný,
          u nás vypnutý) – ověřit, jestli jde zapnout jen pro nové obrazovky
    - [x] *(týdenní pruh má jedno plátno; `RollingNumber` vědomě ponechán, E2)* Drobnosti: `RollingNumber` má 11 textů na číslici (Home ~150–200 prvků); týdenní pruh v Návycích
          má 7 kreslicích ploch místo jedné
    - [ ] **Po převodu, ne dřív:** Expo 55 → aktuální (2026-11-10 je venku 58; Reanimated 4.3 až 4.6 podle
          npm podporují i naše RN 0.83)
  - **Zamítnuto (Petr):** pohled „nový účet / den 1“ v laboratoři – první den řeší tutoriál
  - **Bez rozhodnutí, jen zaznamenáno:** trvalý reklamní pruh je strop prémiového dojmu (obchodní věc)
  - [x] **Vymyšlené odměny za milníky úrovní odstraněny z ostré appky (Petr 2026-11-11: „odstraň je“).** Okno
        nové úrovně slibovalo „Custom Color Theme“, „Prestige System“, „Mentor Mode“… – nic neexistovalo. Pryč je
        seznam v okně, funkce `getMilestoneRewards`, pole `rewards` a texty EN/DE/ES; průvodce
        `Gamification-UI.md` má nové pravidlo, hlídá to test `levelMilestonePromises.test.ts` (+ negativní
        zkouška). Skutečné odměny zůstávají: trofeje za úroveň 10, 25, 50 a tajná za 100. Přehled úrovní
        v laboratoři je u milníků jmenuje (kromě tajné)
- [x] **Rozhodnutí 2026-11-21 (O-10 až O-15):** bonus za zapnutí násobiče zrušit (hotovo v appce), trasa
      `habit-stats` zrušit, zvuk = vibrace + pár jemných zvuků u velkých okamžiků, části dne ne, všechna
      `Alert.alert` na nová okna (mapa v plánu převodu 7.9), vlastní ikony ano
- [x] **Oprava v appce: zapnutí násobiče harmonie nedává XP** (O-10; `xpMultiplierService.ts`, test
      v `xpMultiplier.loyalty.test.ts` + negativní zkouška, průvodce `Gamification-Core.md`). Dosud 240 XP,
      které se samy zdvojily na 480 a žádná obrazovka o nich neříkala. Ostatní bonusy (návrat po
      neaktivitě, kombo trofejí, splněná výzva) zůstávají – ty se také připisují až po zapnutí násobiče,
      takže se zdvojovaly – **Petr 2026-11-21 (O-16): kombo a výzva bez bonusu, bonus za návrat se připíše
      před zapnutím násobiče** (hotovo, 2 testy + negativní zkouška). Okno zapnutí (`MultiplierActivationModal`)
      dlaždici s bonusem při nule skryje – revize našla, že by jinak ukázalo „+0 bonusových XP“
- [x] **Oprava textů: den harmonie** – appka ho počítá až od **tří** záznamů v deníku (+ jeden návyk + jeden
      krok cíle); věta v panelu úrovně i na stránce pravidel to teď říká a laboratoř to tak počítá
- [x] **Kolo 53 – Násobiče, které se zapnou samy** (`boostOf`, `boostMoment` v `multiplierLogic.ts`,
      `MomentBoost` v `celebrationDirector.tsx`, `AchievementCelebrationConcept.tsx`, `multiplierMock.tsx`; dluh
      L-11 z finální kontroly, Petr souhlasil s návrhem). Dnes kombo trofejí (2,5× / 6 h) a splněnou výzvu
      (1,5× / 12 h) oznamuje okno, které řadí sekce násobiče na Home – ta v novém designu zaniká; návrat po
      neaktivitě (2× / 48 h + 25 XP) dnes neoznámí nic. Nově **žádný samo zapnutý násobič nemá vlastní okno**
      (jedna akce = jeden moment): výzva = řádek v okně „Výzva splněna“ (už byl), kombo = zlatý štítek „2,5×
      XP“ v tiché pilulce trofeje, resp. řádek „2,5× XP na dalších 6 hodin“ ve velkém okně, návrat = tiché
      „Vítej zpět · 2× XP na 48 hodin“ z odznaku a 25 XP do odznaku. Odznak hned ukazuje, co běží. Tlačítko
      trofejí na Home má podpisovou trofej. Přepínače: 3 scénáře v liště. Ověřeno: 2 nové testy + 3 negativní
      zkoušky, `tsc`, lint, celá sada; na zařízení neviděno
- [x] **Kolo 52 – Plynulost posunu Home (Petr: „po odškrtání návyků a hned posunu se to trhalo“)**
      (`HomeConcept.tsx`, `StreakFlame.tsx`, `useScrollRest` v `scrollChoreography.tsx`, `JournalConcept.tsx`).
      Prověřeno, co při posunu běží na pozadí: smyčky slunce už stály (v pořádku), plátno letů XP existuje
      jen během letu (v pořádku), skryté záložky jsou jen průhledné (krátké animace po změně – v pořádku).
      Dva skutečné nálezy: (1) **plamen série** (Lottie, na Androidu ho kreslí procesor snímek po snímku)
      běžel pořád, i během posunu – teď se při posunu pozastaví a v klidu pokračuje (pauza/pokračování,
      žádné přestavění; na Home i v Deníku); (2) **po posledním návyku se změní povzbuzující věta** na delší
      („All done for today. Be proud of yourself.“), zalomí se na dva řádky, hrdina povyroste a všech sedm
      karet pod ním v tu chvíli přestaví své animace posunu – přesně když uživatel začne posouvat. Věta má
      teď pevně dva řádky místa, výška hrdiny se při odškrtávání nemění. Ověřeno: `tsc`, lint, celá sada;
      na zařízení neviděno
- [x] **Kolo 51 – Vlastní ikony místo emoji ⭐ 🔥 👑 🏆** (`SignatureIcon.tsx`, `assets/fonts/SelfRiseIcons.ttf`,
      `scripts/build-icon-font.py`; dluh L-5, O-15). Emoji vypadají na každém telefonu jinak a lámou paletu.
      Nová hvězda, plamen, koruna a trofej jsou **písmo s ikonami** – ostré v každé velikosti, lehké i ve
      dlouhých seznamech (je to text, ne plátno pro každou ikonu) a **nepotřebuje nativní build** (knihovna
      na SVG v appce není). Každá ikona je **dvoubarevná**: podklad a světlejší jádro v barvách appky,
      zvlášť pro světlý a tmavý režim – hloubka jako u emoji, ale v naší paletě. Ve větách („+20 XP ⭐“,
      „Ještě 2 do 🔥“, štítek BONUS) jednobarevný znak, který teče s textem. Nahrazeno všude v laboratoři:
      cesta bonusů v deníku, odznaky na kartě série, moment ⭐🔥👑 (světlá ikona na zlaté medaili),
      statistiky deníku, stránka pravidel. Tvary jsem kontroloval na vykresleném náhledu (oprava: světlá
      jádra byla posunutá kvůli metrikám písma; úchyty trofeje měly zářez – obrysy teď mají stejný směr).
      **Spodní lišta** má vlastních pět ikon podle obrazů appky: Dnes = slunce vycházející nad obzorem (jako
      hrdina dne), Návyky = háček v kruhu, Deník = stránka se záložkou, Cíle = vlajka, Nastavení =
      posuvníky. Otevřená záložka je v barvě appky se zlatým jádrem (slunce, záložka), ostatní tlumené –
      **stejný tvar v obou stavech**, mění se jen barva, takže při přepnutí nic neposkočí. Ověřeno: `tsc`,
      lint, celá sada; nezávislá revize kol 50–51 + opravy v appce (opraveno: okno násobiče by ukázalo
      „+0“; ikony uvnitř textu teď čtečka přečte slovem – „Ještě 2 do hvězdy“); na zařízení neviděno
- [x] **Kolo 50 – Pocit z appky: jeden slovník dotyku a zvuku** (`labFeel.ts` + test, `feelPlayer.ts`,
      přepínač „Zvuky“ v Nastavení, `assets/sounds/`; dluh L-6, O-12). V laboratoři bylo 32 ručních
      vibrací a stejný okamžik se jinde cítil jinak. Teď má každý okamžik jedno jméno (18: ťuknutí, uložení,
      chyba v poli, tiché oznámení, hotový den, zapálení série, nová kapitola…) a jméno určuje vzor i zvuk.
      **Zvuk jen u šesti vzácných oken:** velká trofej, okno série deníku, nová kapitola, splněná výzva,
      zapnutý násobič, dosažený cíl. Každodenní věci tiché (po týdnu by byly hlukem), varování nikdy se
      zvukem, vzor nejvýš 400 ms a jeden těžký tap; vypínače uživatele a ztlumený telefon vždy vyhrají.
      Čtyři kandidátní zvuky (marimba a skleněný zvon, tiché, 0,75–1,7 s) jsou syntetizované návrhy –
      **zatím se nepřehrávají**, přehrávač (`expo-audio`) je nativní a přijde s buildem E0; do té doby se
      jen zapíše do logu, kdy by zazněly. Vibrace už fungují. Ověřeno: 4 testy + 6 negativních zkoušek,
      `tsc`, lint, celá sada; na zařízení neviděno
- [x] **Kola 41–49 schválena na zařízení** (Petr 2026-11-21: „prošel jsem to, všechno vypadá skvěle“) –
      poznámky „na zařízení neviděno“ u nich tím neplatí
- [x] **Kolo 49 – Když se něco nepovede** (`systemScreens.tsx`; část dluhu L-4). **Neúspěšná akce:** dnes
      `ErrorModal` se surovým textem výjimky (`error.message`, anglicky, z kódu) a okno, které se musí
      zavřít. Nově klidný pruh nad spodní lištou: jedna věta, co se nestalo a co je v bezpečí („Návyk se
      neuložil. Co jsi napsal, tam zůstalo.“), „Zkusit znovu“, když to může pomoct, sám zmizí po 6 s, nový
      nahradí starý (nikdy dva nad sebou); teplá barva a obrys, žádná červená, žádná omluva. Kontrola polí
      zůstává u pole, jak ji laboratoř už má. **„Nenalezeno“:** dnes „Oops! This screen does not exist.“
      s odkazem; nově klidná stránka s jedinou smysluplnou cestou „Zpět na dnešek“ (i systémové zpět).
      **Chyba databáze:** texty appky jsou dobré a zůstávají; nový vzhled, štít „data jsou v bezpečí“ jako
      první, stav „Zkouším znovu…“, po úspěchu se sama zavře. Přepínače: 4 scénáře v liště. Ověřeno: `tsc`,
      lint, celá sada; na zařízení neviděno
- [x] **Kolo 48 – Nápověda na místě místo jedenácti `?`** (`labHelp.tsx`; část dluhu L-4). Dnes 11 bublin
      `?`; tři vysvětlují tlačítka, která říkají, co dělají (rychlé akce, doporučení, „vytvoř jakýkoli
      cíl“ – vlastní test appky v `helpTopics.ts` je ze stránky vyřadil), takže **zanikají**, s nimi i
      plánování dnů v návyku (je vidět); dvěma zaniká hostitel (lišta XP na Home, pět metod předpovědí).
      Zůstává **tiché „i“ jen tam, kde se ukazuje skryté pravidlo**: kalendář návyku (zlatý háček), karta
      „Dnes“ v deníku (tři záznamy, ⭐ 🔥 👑), zamrzlá série (zahřátí), tempo cíle, řádek harmonie
      v panelu úrovně (násobič – dřív `?` u lišty XP), hvězdy v detailu výzvy. Ťuknutí otevře spodní okno
      se **stejným textem jako stránka „Jak SelfRise funguje“** (jeden text na dvou místech, jak chtěl
      `helpTopics.ts`; pravidla jsou v jednom háčku `useHowItWorksSections`), s obrázkem, pokud ho pravidlo
      má, a „Všechna pravidla“ otevře stránku rovnou na správném oddílu. Okno je nad záložkami, takže funguje
      i z panelu úrovně (panel se nejdřív schová). Ikona je šedá „i“ s plochou 44 pt, ne `?`, které zní jako
      otázka, na kterou uživatel neumí odpovědět. Ověřeno: `tsc`, lint, celá sada; nezávislá revize kol 47–48
      (opraveno: **věta o hvězdách byla špatně** – appka bere hvězdu po dvou měsících v řadě bez dokončení,
      když druhý skončí pod 70 %, ne „dva měsíce pod 70 %“; strop cíle jsou 3 výplaty XP denně včetně
      milníků, číslo se teď bere z `xpLimits`; počet dnů harmonie v nadpisu z konstanty; „víc“ na konci úvodu
      už neztratí XP z úvodu (chyba byla i dřív); okno nápovědy se posouvá a nemá dvojitý okraj); na
      zařízení neviděno
- [x] **Kolo 47 – „Jak SelfRise funguje“ nově** (`HowItWorksConcept.tsx`; dluh L-3). Dnešní stránka má
      věcné chyby: série deníku prý „sleduje návyky, cíle i deník“ (je jen deníková), XP odkazuje na lištu,
      která zmizela (R-31), „předpovědi“ cílů jsou věštec místo tempa; a chybí přesně to, na co se lidé
      ptají – násobič, hvězdy výzvy, ⭐ 🔥 👑. Nová stránka: jen skryté mechaniky, sedm oddílů v pořadí, jak
      je uživatel potká (návyky, deník, cíle, XP a level, násobič, měsíční výzva, trofeje); každé pravidlo =
      krátký nadpis + jedna dvě věty, co se děje a co s tím. **Všechna čísla jsou konstanty appky
      předané do textu** (XP_REWARDS, XP_MULTIPLIERS, CHALLENGE_MILESTONES, KEEP_LEVEL_SHARE,
      ACHIEVEMENT_XP_REWARDS, JOURNAL_STREAK_REWARDS), takže stránka nemůže zastarat. Čtyři malé tiché
      obrázky tam, kde vysvětlí rychleji (týden s nahrazeným dnem, cesta 13 záznamů, sedm dnů harmonie,
      šest kapitol) – pro čtečku skryté, význam nese věta. Otevírá se z Nastavení i z konce úvodu jako
      stránka laboratoře (dřív vedla na starou obrazovku). Použit skill `frontend-design` (bez nadpisů
      velkými písmeny nad každým oddílem, bez animace po oddílech). Ověřeno: `tsc`, lint, celá sada;
      fakta ověřena v průvodcích (Habits, My-Journal, Monthly-Challenges) a v konstantách; na zařízení
      neviděno
- [x] **Kolo 46 – Momenty, které nesmí jít po sobě** (`chapterOfAction` v `momentRules.ts`,
      `milestonesCrossed` a `warmUpStepDown` v `challengeLogic.ts`, `otherMoments.tsx`, `challengeMoments.tsx`;
      dluh L-8). Tři místa, kde by jedna akce vyvolala dvě věci za sebou:
      (1) **Trofej + nová kapitola:** když XP z odemčených trofejí přenese uživatele do nového stupně, je
      jedno okno – kapitola (pětkrát za život účtu, proto vede) a trofeje uvnitř jako „Také odemčeno“
      s jejich XP; XP letí z tlačítka jako u okna trofeje. Následný level-up stejnou kapitolu znovu
      neukáže. (2) **Víc milníků jedním záznamem** (45 % → 80 %): jedno tiché oznámení „50 % a 75 % …“
      se součtem XP – appka dnes posílá událost za každý milník. (3) **Třetí zahřívací výzva po sobě:**
      appka sníží kategorii s nejvyšší hvězdou o jednu (při shodě Konzistence; nikdy pod 1★) – dosud nebylo
      nikde nakreslené. Teď je to klidný řádek ve stejném okně „Výzva splněna“ (měkké varovné cvrnknutí,
      šipka dolů, „další budou sedět líp“), nikdy samostatné okno. Přepínače: v detailu výzvy (Lab ·
      momenty) dva nové, v liště scénář kapitoly. Ověřeno: 9 nových testů + 6 negativních zkoušek (jedna
      prošla – podmínka „nic nezískáno“ byla zbytečná a je pryč), `tsc`, lint, celá sada; nezávislá revize kol
      45–46 (opraveno: scénář „nová kapitola“ se při druhém průchodu neotevřel – potlačení teď platí jen
      jednou, pro level-up z téže akce; snížení hvězd se počítá jednou); na zařízení neviděno
- [x] **Kolo 45 – Karta měsíční výzvy, než má výzvu** (`ChallengeCardStates.tsx`, `challengeCardState`
      v `challengeLogic.ts`; dluh L-7). Tři podoby, všechny ve tvaru karty (nadpis s měsícem, titulek, dva
      řádky, místo pro pruh), takže Home neposkočí: **načítání** = tichá kostra, která se ukáže až po 250 ms
      (rychlé načtení nic neblikne), bez třpytu – na Home se samo hýbe jen slunce; **příprava** = „Tvoje výzva
      je na cestě“ + věta, že se objeví sama, místo pruhu přerušovaný obrys, žádné tlačítko (není co dělat);
      **chyba** = co se nestalo, že je pokrok v bezpečí, a jedno tlačítko „Zkusit znovu“ (během pokusu
      „Načítá se…“) – žádný surový text chyby, žádné ⚠️. Výzva, která přijde po čekání, se jemně objeví.
      **Pravidlo proti dnešní appce:** známá data vždy vyhrají – dnešní karta při každém obnovení přepne
      celou kartu na „Loading…“ a při neúspěšném obnovení ukáže chybu, i když výzvu zná. Dnešní texty mají
      emoji a v němčině useknutá slova („Keine aktive“, „Fehler“) – nové jsou v `mockCopy`. Přepínač:
      tlačítko scénářů v liště (3 nové). Ověřeno: 3 nové testy + 4 negativní zkoušky, `tsc`, lint; na
      zařízení neviděno
- [x] **Kolo 44 – Násobič XP na odznaku úrovně** (`multiplierLogic.ts`, `multiplierMock.tsx`, `xpFlight.tsx`,
      `levelPanel.tsx`, `celebrationDirector.tsx`; dluh L-10, O-4). Použit skill `frontend-design` (odvaha
      na jednom místě – zlatý štítek –, kolem ticho; pohyb jen jako odpověď na akci). **Běží:** zlatý štítek
      s faktorem na okraji odznaku („2ד, ale i „1,5ד výzvy nebo „2,5ד komba – štítek ukazuje, co opravdu
      běží), v panelu faktor a zbývající čas; štítek se při otevírání panelu rozplyne. **Připraven:** tichá
      zlatá tečka na odznaku, jednou vyjede z odznaku tiché oznámení s tlačítkem „Zapnout“ (drží 5 s místo 3);
      v panelu sedm dílků a jediné zlaté tlačítko panelu „Zapnout 2× XP na 24 h“ → zapne a přehraje schválené
      okno (R-41). **Sbírá se:** v panelu sedm dílků (sled dnů), dnešní tři (návyky, deník, cíle – co dnes
      udělat, ne jen kolik zbývá) a věta, co dělá den harmonie; během pauzy po násobiči „Další za N dní“.
      **Upřesnění proti O-4:** (1) oznámení se může přehlédnout, proto tečka a tlačítko v panelu zůstávají;
      (2) oznámení se ukáže **jednou pro každé připravení**, i když se připravil přes noc a appka se teprve
      otevřela – ne „jen při změně za běhu“ (to byl můj první návrh a byl špatně: ranní uživatel by ho nikdy
      neviděl). Ověřeno: 10 testů pravidel + 8 negativních zkoušek, `tsc`, lint, celá sada; nezávislá revize
      (opraveno: dvojí ťuknutí na oznámení zapnulo násobič dvakrát a okno se ukázalo dvakrát – zapnout jde
      jen připravený násobič a mizející oznámení už nic neudělá; drobnost s poskočením tečky); na zařízení
      neviděno. **Nález v ostré appce (neopraveno, k rozhodnutí):** bonus za zapnutí (24 × 10 = 240 XP) se
      připisuje AŽ po uložení násobiče, takže se sám zdvojí na 480 XP; okno o bonusu nic neříká
- [x] **Kolo 43 – Zamrzlá série se zachraňuje přímo na Home** (`journalMock.tsx`, `journalParts.tsx`,
      `HomeConcept.tsx`; Petr: „když má zamrznutou řadu, hned si toho všimne a je tam tlačítko pro
      reklamu“). Laboratoř to neuměla: karta na Home ukázala jen štítek a o zamrznutí v Deníku nevěděla.
      Teď mají Home a Deník **jeden stav série** (zamrznutí, placení, zahřátí, „Začít znovu“). Zamrzlá karta
      na Home zledovatí, řekne, kolik dní chybí, ukáže dny dluhu a hlavní tlačítko na reklamu; po posledním
      dni se led rozpraskne a plamen chytne – na Home i v Deníku. „Začít znovu“ je tichý odkaz s potvrzením.
      Ovládání je **jedna sdílená komponenta** (`WarmUpControls`) pro obě místa; detail série z Home ukazuje
      stejný stav. Plamen mimo obrazovku teď stojí i při zahřátí – jinak by se zapálil a zavibroval dvakrát.
      Ověřeno: `tsc`, lint, celá sada; nezávislá revize (2 drobnosti opraveny: štítek „aktivní“ v detailu
      u zamrzlé série, přeplacení dne dvěma reklamami z obou záložek); kulisy bez vlastního testu (skutečná
      pravidla jsou v `GratitudeContext` a mají testy); na zařízení neviděno
- [x] **Kolo 42 – Home: zbytek sekcí a přizpůsobení** (`HomeSectionsConcept.tsx`, `homeLayoutLogic.ts`;
      dokončení dluhu L-2, Petr: „ať je celý hotový“). Z deseti sekcí dnešního Home je sedm: **Přehledy**
      nahrazují Výkon i Trendy (dvě karty říkaly totéž) – nejvýš tři věty, které na kartě statistik nejsou:
      směr za čtyři týdny, nejsilnější návyk a ten, který stojí za pohled (laskavě, teplou barvou, nikdy
      červeně). **Pro tebe** místo řady doporučení ukáže vždy jedno s jednou akcí a tichým „další“; texty
      jsou dnešní texty appky. **Historie série na Home není** – stejný graf je ve Statistikách deníku
      (P35). Karty Úroveň a Násobič zmizely už dřív (R-31, O-4). Tlačítko přizpůsobení v horním řádku
      otevře sheet: každá sekce jde skrýt a přetáhnout za úchyt, hrdina dne zůstává nahoře (R-4b), dole
      „Obnovit výchozí“. Sheet se tažením nezavírá (tahají se v něm řádky). **Převod uloženého rozložení**
      (`migrateHomeSections`): pořadí i skryté sekce uživatele zůstanou, sloučená karta stojí na místě první
      ze svých částí a je vidět, když byla vidět aspoň jedna; dnešní návyky přibudou hned za rychlé akce.
      Ověřeno: 11 testů pravidel + 6 negativních zkoušek (jedna napoprvé prošla, test byl doplněn), `tsc`,
      lint, celá sada; nezávislá revize bez nálezu (drobnost – uložený název „constructor“ prošel jako
      sekce – opravena i s testem); na zařízení neviděno
- [x] **Kolo 41 – Home: statistiky návyků jako jedna karta se třemi obdobími** (`HabitStatsConcept.tsx`,
      `homeChartsLogic.ts`; první část dluhu L-2, Petr: „především grafy“). Nahrazuje tři grafy pod jedním
      přepínačem (týden, 30 dní, rok) i starou kartu „This week“. Nahoře číslo období a **jedna věta, co
      znamená** („4 body lepší než týden předtím“); 7 a 30 dní jako sloupce – plán stojí vzadu jako tichý
      sloupec, splněné ho vyplní, bonus sedí nahoře zlatě; vynechaný den je jen nevyplněný sloupec, žádná
      červená. Rok jako kalendář odstínů jedné barvy na jednom plátně. Ťuknutí na den řekne jeho čísla pod
      grafem; dnešní sloupec roste, když na Home odškrtneš návyk. Pod grafem tři fakta (splněno, bonus,
      nejlepší den). Použit skill `dataviz`: barvy řad i stupně roku prošly jeho validátorem pro světlý
      i tmavý povrch (první návrh stupňů neprošel – nejsvětlejší byl pod 2:1 – a je opravený), text nikdy
      nenese barvu řady, legenda u dvou řad. Míra je vzorec appky (všechna splnění včetně bonusů / plán,
      může být nad 100 %). Ověřeno: 13 testů pravidel + 5 negativních zkoušek, `tsc`, celá sada; bez
      nezávislé revize; na zařízení neviděno
- [x] **Kolo 40 – Pocit z ovládání: záložky žijí dál (R-32) a tažné zavírání (R-33)** (`DesignLabScreen.tsx`,
      `dragToClose.tsx`, `dragToCloseLogic.ts`). **Záložky:** stránka se postaví při první návštěvě, přehraje
      nájezd jednou a pak už je přepnutí okamžité – záložka si drží stav i polohu rolování. Skryté záložky
      vědí, že jsou skryté (`useLabPageActive`): slunce na Home i plamen deníku odpočívají a otevřený detail
      ve skryté záložce se nepočítá jako „něco je otevřeno“. Tlačítko „refresh“ v panelu laboratoře přehraje
      nájezd právě zobrazené záložky. **Tažení:** stránka, která přijela zprava, se vrací tažením od levého
      okraje; sheet jde stáhnout dolů (ne ten s textovým polem – nesmí zahodit rozepsaný text); detail, který
      vyrostl z karty (deník, návyk, výzva), se při tažení dolů od začátku obsahu vrací do karty, a když je
      obsah odrolovaný, tažení roluje. Prst vždy posouvá tu samou hodnotu, která věc otevírá a zavírá, takže
      jde v půlce pustit zpět. Při omezení pohybu tažení není, křížek a tlačítko zpět zůstávají. Ověřeno:
      9 testů pravidel tažení + 5 negativních zkoušek, `tsc`, celá sada; na zařízení neviděno – gesta je
      nutné vyzkoušet na iOS i Androidu. **Nezávislá revize našla, opraveno:** gesto běželo přes vlákno
      JavaScriptu (funkce gesta musí mít `'worklet'` samy, doplněk je přidá jen řetězci začínajícímu
      `Gesture.Pan()`); detail mohl zůstat napůl zmenšený, když se prst během tažení vrátil a obsah začal
      rolovat; přerušené gesto mohlo zavřít; tlačítko zpět na Androidu zavíralo neviditelné okno ve skryté
      záložce (`useLabBack`); tutoriál po předání na Návyky nerozsvítil nový návyk, když už byly Návyky
      otevřené; systémové gesto zpět by na iOS opustilo celou laboratoř místo stránky; klávesnice ze skryté
      záložky zůstávala nahoře. **Vědomě ponecháno:** první návštěva záložky ji teprve staví, takže okamžité
      je až každé další přepnutí; v Síni trofejí se tažení od levého okraje může přetahovat s vodorovnými
      pásy; detail na iOS nemá pružení ani dole
- [x] **Kolo 39 – Zbylé oslavy** (`otherMoments.tsx`, `momentRules.ts`, `labScenarios.tsx`). Tři momenty ve
      stejném jazyce a stejnou frontou jako trofeje a výzva. **Nová kapitola** (R-39): jediné okno za novou
      úroveň – při vstupu do nového stupně; kruh v barvě stupně s číslem úrovně, název stupně, „Level 11 ·
      Learner I“ a pruh cesty z přehledu úrovní s právě začatým dílem. **Série deníku** (R-40): pro 7, 30,
      100, 365 a 1000 dní okno s živým plamenem, číslem dní a texty appky (bez emoji na konci); ostatní
      délky tiché oznámení v barvě plamene. Pět délek platí XP (7/21/30/100/365 – R-41, v appce se vyplácí
      od 2026-11-14); okno ho ukáže a po „Continue“ odletí z tlačítka, ostatní délky XP nemají. **Násobič**: jedno
      okno „2× XP for 24 hours“ při zapnutí násobiče za 7 dní harmonie (čísla přímo z konstant appky).
      Spouští se tlačítkem trofeje v panelu laboratoře (scénáře 6–10). Tiché oznámení umí být bez XP.
      Ověřeno: 9 testů pravidel + 5 negativních zkoušek (jedna odhalila nadbytečný řádek – odstraněn),
      `tsc`, celá sada; bez nezávislé revize; na zařízení neviděno.
      **XP za sérii návyku: Petr 2026-11-16 rozhodl nevyplácet** („to jsem původně nezamýšlel“) – konstanty
      `XP_REWARDS.HABIT.STREAK_*` se smažou při úklidu, průvodce je opravený. Další rozhodnutí z téhož dne
      (násobič na odznaku, bonus za velký cíl podle úsilí, „dnešní XP“, jeden velký update, velká okna jen
      tlačítkem, karta deníku vede do Deníku) jsou v @design-migration-plan.md kap. 4.3.
      **Otevřené pro převod:** vstup do stupně a velká trofej ze stejné akce mají být jeden moment (dnes by
      šly po sobě); běžící násobič není mimo panel úrovně nikde vidět; tlačítko pro zapnutí násobiče nemá
      v novém Home místo (patří k bodu „Přizpůsobení Home“)
- [x] **Kola 37 a 38 – Momenty měsíční výzvy (R-37, R-38)** (`challengeMoments.tsx`, rozšířený
      `celebrationDirector.tsx`). Místo až pěti oken tři momenty, každý je jedna věc a všechny jdou jednou
      frontou oslav (R-29), takže se nic neskládá přes sebe. **Milník 25/50/75 %** = tiché oznámení u odznaku
      („50 % of Consistency Master · +100 XP“), XP odletí do kroužku, obrazovku nic nezakryje. **Splnění** =
      jedno okno: pohár, název výzvy, pět hvězd, do kterých za okamžik „dopadne“ nová (silná haptika),
      „Next month: 4-star · Expert“, rozpis XP (základ podle hvězd, bonus za sérii měsíců, součet) a řádek
      o násobiči 1,5× XP na 12 hodin, který appka po splnění skutečně zapíná; XP se připíše až na
      „Continue“ a odletí z tlačítka. Zahřívací výzva hvězdy nemění, na 5 hvězdách žádná nepřibývá.
      **Konec měsíce bez splnění** = jedno klidné okno: kruh s dosaženým procentem, „You made it 78 % of the
      way.“, hvězdy (zůstaly, nebo poslední zhasne po druhém měsíci po sobě pod 70 %; varovná haptika jen
      tehdy), konec série měsíců a hned nová výzva na nové úrovni hvězd. O XP se nemluví, žádné se nevyplácí.
      Pravidlo hvězd je opsané ze `StarRatingService` (`starAfter`) a hlídá ho test. Momenty se v laboratoři
      spouštějí tlačítky dole v detailu výzvy. Ověřeno: 26 testů pravidel výzvy (čísla se porovnávají
      s konstantami appky) + 14 negativních zkoušek, `tsc`, celá sada; na zařízení neviděno.
      **Nezávislá revize kol 36–38** potvrdila shodu čísel a pravidla hvězd s appkou a našla, opraveno:
      laboratoř slibovala „příští měsíc N hvězd“, ale hvězdy patří kategorii a další výzva bývá z jiné
      (teď „tvoje úroveň pro Návyky stoupne“; okno konce měsíce ukazuje novou výzvu na úrovni její vlastní
      kategorie); hotová výzva ukazovala texty „dokonči a…“; věta o tempu neuměla říct, že výzvu už nejde
      stihnout (nový stav „mimo dosah“: co ještě udrží hvězdy, tj. 70 %); okno by při přerušené animaci
      zablokovalo frontu (pojistka); řádek násobiče jen u plné výzvy; okna se ohlásí čtečce.
      **Nálezy v ostré appce – opraveno 2026-11-12 (Petr: „ty 2 ostré chyby oprav“):**
      (1) **Bonus za sérii měsíců se nikdy nevyplácel** – četl se z pole, které bylo vždy 0. Série se teď
      počítá z uložených výzev (měsíc + výsledný stav, `src/services/monthlyStreak.ts`), bonus +5/10/15/25 %
      se vyplácí a okno splnění hlásí skutečný počet měsíců. (2) **Milníky vyplácejí přesně 50/100/150 XP**
      (dřív většinou 55/110/165). Test `monthlyStreak.test.ts` (16 testů, 5 negativních zkoušek), průvodce
      `Monthly-Challenges.md` opraven (pravidlo série, skutečná struktura odměn, milníky).
      **Zbývá pro převod:** víc milníků najednou dnes pošle víc událostí – udělat z nich jedno oznámení;
      tři zahřívací výzvy po sobě sesadí hvězdu v nejvyšší kategorii a laboratoř to nekreslí
- [x] **Kolo 36 – Měsíční výzva: detail jako jedna stránka (R-36)** (`ChallengeDetailConcept.tsx`,
      `challengeLogic.ts`, `challengeMock.tsx`). Roste z karty výzvy na Home a vrací se do ní. Shora: která
      výzva to je, kruh s procenty, hvězdy s názvem stupně a „zbývá 10 dní“; **jedna věta o tempu** („Stíháš.
      Ještě 16 za 10 dní.“ / „Trochu pozadu… asi 1 denně a stihneš to.“) místo záložky s obecnými tipy;
      požadavky s vlastními pruhy a milníky 25/50/75 % s XP; kalendář měsíce ve čtyřech odstínech bez
      procent; co splnění vynese (XP podle hvězd, bonus za sérii měsíců, součet) a co bude příští měsíc;
      hvězdy podle kategorií. Čtyři situace (stíhá, pozadu, zahřívací, hotovo) se přepínají dole na stránce
      (ovladač laboratoře). Karta na Home čte stejnou výzvu a texty skutečných šablon appky. Čísla odpovídají
      kódu appky (XP 5 000–25 000, zahřívací 500–2 532, série +5/10/15/25 %, milníky 50/100/150 XP, prahy
      kalendáře 10/51/91 %); tempo je nové pravidlo. Ověřeno trvalým testem (14 testů) + 6 negativních
      zkoušek, `tsc`, celá sada; nezávislá revize proběhne po kole 38 najednou; na zařízení neviděno
- [x] **Kolo 35 – Přehled úrovní jako cesta** (`LevelsOverviewConcept.tsx`, `levelsJourney.ts`; Petr: „když se
      prokliknu, je to staré“). Místo tabulky 100 stejných řádků: nahoře „Level 16 z 100“, název úrovně
      a celá cesta jako pruh šesti barev stupňů vyplněný po místo, kde uživatel stojí, plus příští milník.
      Pod tím šest kapitol (stupně). Kapitola uživatele je zaostřená: úroveň těsně za ním, jeho úroveň se
      zlatým kroužkem odznaku a „237 XP do další“, úrovně před ním ztlumené s potřebným XP. Hotové kapitoly
      jsou jeden řádek, budoucí ukazují svůj milník (zlatá hvězda), ťuknutí otevře kteroukoli celou. Stránka
      vyjede z panelu úrovně (jako Síň trofejí, odznak zůstává) a seznam sám dojede na řádek uživatele.
      Barvy stupňů jsou nové tokeny `labTier` (kontrast spočítán; dvě barvy ztmaveny, číslo sedí na plné
      tmavší barvě, ne na přechodu). Milník jmenuje jen skutečnou trofej z katalogu (10, 25, 50), vymyšlené odměny ne.
      Ověřeno trvalým testem (20 testů) + 9 negativních zkoušek (jedna odhalila test, který nic nehlídal –
      doplněn), `tsc`, celá sada. Nezávislá revize tohoto kola neproběhla; na zařízení neviděno
- [x] **Kolo 34 – Panel úrovně z odznaku (R-31, Petrův nápad)** (`levelPanel.tsx`, `levelPanelLogic.ts`).
      Ťuknutí na připnutý odznak a z kroužku vyroste panel: kroužek se zvětší a stane se jeho hlavičkou
      (odznak se nekopíruje), vedle něj úroveň a její název, pod tím zlatý pruh, celkové XP a kolik chybí do
      další úrovně, dnešní zisk, běžící násobič a odkaz „Všechny úrovně“. Celý přechod řídí jedna hodnota;
      zavírá se ťuknutím vedle, na kroužek, tlačítkem zpět, přepnutím záložky a **tažením** nahoru i dolů –
      panel se pod prstem vrací do odznaku a v půlce ho jde pustit zpět (první okno s R-33). Pravidla:
      z odznaku vyjíždí jen jedna věc (během tichého oznámení je ťuknutí na odznak ťuknutím na oznámení,
      štítek „LEVEL UP“ ustoupí a sám jde ťuknout – tak uživatel zjistí, že odznak reaguje), nad otevřeným
      detailem, sheetem ani oslavou se panel neotevře (`labCover.ts`, jen pro laboratoř) a oslava, která
      přijde, ho zavře. **Home:** karta Úroveň pryč, počet hotových už jen v hrdinovi a kompaktní hlavičce.
      Násobič je v laboratoři kulisa (vždy běží), v appce se řádek ukáže jen při běžícím násobiči. Ověřeno
      trvalým testem pravidel (17 testů) + 6 negativních zkoušek, `tsc`, celá sada testů. Nezávislá revize
      našla a je opraveno: „LEVEL UP“ mohl vyjet přes otevřený panel, okno „⋯“ v Návycích nebylo zapojené do
      pravidla „ne nad oknem“, panel zavřený odjinud během tažení zůstal viset, chvění prstu rušilo zavření.
      **Na zařízení ověřit:** že panel roste ze středu odznaku na iOS i Androidu (pevný počátek + nativně
      řízená změna velikosti), stín na Androidu, a ostrost zvětšeného kroužku. Vědomě ponecháno: po postupu
      na úroveň „za letu“ panel dožene kroužek o necelou vteřinu později; „Dnes“ v panelu počítá všechno XP
      z laboratoře, čip na Home jen návyky (kulisy – v appce jeden zdroj). **Po Petrově zkoušce
      (2026-11-11):** vypadá dobře, kroužek je ostrý; asi vteřinu po otevření byl měkký – pružina dobíhala
      skoro vteřinu a kroužek mezitím seděl o zlomek bodu vedle, teď se usadí za necelou půlvteřinu (znovu
      ověřit na zařízení). „Všechny úrovně“ je tiché tlačítko laboratoře místo holého řádku. Cíl odkazu je
      pořád stará obrazovka → bod „Přehled úrovní“
- [x] **Kolo 33 – Jedna oslava na jednu akci (R-29)** (`celebrationDirector.tsx`, testeři: „vyskakují moc po sobě“).
      Pravidlo `momentFor`: v akci je epic nebo legendary → jedno velké okno pro nejvzácnější, ostatní uvnitř
      („Also unlocked“) a jedno XP za všechny. Jinak tiché oznámení, které vyjede z odznaku úrovně (stejný
      jazyk jako „LEVEL UP“): medaile, název, XP. Vzácná déle, silnější haptika a barva; víc najednou = jedno
      oznámení. Ťuknutí otevře Síň trofejí, XP odletí do odznaku, když oznámení odchází. Momenty z různých
      akcí čekají ve frontě, tiché čekající se slučují, to na obrazovce se nikdy nemění. Tlačítko trofeje
      v panelu laboratoře prochází 5 scénářů se skutečnými trofejemi a vzácností podle R-28 (mimo jiné
      souběh 7. a 30. dne). Ověřeno dočasným testem (14 testů EN/DE) + 5 negativních zkoušek; na zařízení
      neviděno
- [x] **Kolo 32 – „Kdy?“ pryč z onboardingu** (Petr): „Dám si čtení večer, ale dostanu se k tomu odpoledne“,
      štítek by neměl význam, a uživatel by zmateně hledal funkci, která neexistuje. Odstraněn výběr, věta
      plánu i údaj na závěru. Dotaz na připomínky používá skutečný obecný text, protože skutečné připomínky
      žádný návyk nejmenují. Cesta: 9 ťuknutí a pár vlastních slov. Části dne a časová osa jsou v
      @projectplan-future-updates.md Phase 12. Ověřeno
      dočasným průchodem EN/DE + 2 negativní zkoušky; na zařízení neviděno
- [x] **Kolo 31 – Onboarding podle psychologie (R-27)**: pět políček „Tvůj první den“ (Start je hotový po
      „Let's go“, pak návyk, cíl, vděčnost, odškrtnutí; právě získané políčko na další obrazovce doskočí).
      „Přeskočit“ opouští jen daný krok. Po dlaždici návyku jedno ťuknutí „Kdy?“ a věta plánu (v kole 32 odstraněno).
      Nový krok vděčnosti se skutečnými otázkami z Deníku (zápis se objeví v laboratorním Deníku). Trofeje
      během toku nevyskakují, všechny přijdou najednou na závěru spolu s vlastním návykem, cílem a slovy.
      Připomínky jsou úplně poslední (jmenování plánu v kole 32 odstraněno). XP doletí do odznaku až po zavření. Cesta: 10 ťuknutí a
      pár vlastních slov. Ověřeno dočasným průchodem (24 testů, všechny texty EN/DE ve všech závěrech)
      + 11 negativních zkoušek; na zařízení neviděno
- [x] **Kolo 30 – Onboarding** (`OnboardingConcept.tsx`, spouští se z Nastavení → Restart Tutorial). Měřítko
      Petra: noví uživatelé musí mít **chuť to proklikat**. Každé ťuknutí něco udělá: nebe se rozednívá od noci
      z úvodu po první den, slunce se pohne už při výběru dlaždice, „Tvůj první den" se plní vlastním
      návykem, cílem a odškrtnutím. Skutečné texty, předvolby, šablony a pravidla (`goalDraft`,
      `firstCheckCopy`). Odškrtnutí proběhne na skutečném seznamu Návyků (pulzující zaškrtávátko), závěr
      „hotovo" i poctivé „později". Cesta: 10 ťuknutí proti dnešním 12. Ověřeno dočasným testem průchodu
      (38 textů EN/DE, Přeskočit, brána trofejí, závěry) + 4 negativní zkoušky; na zařízení neviděno
- [x] **Kolo 29 – 4 chyby v ostré appce opravené + Nastavení bez karty úrovně** (Petr: sekce s úrovní
      a prokliknutím do trofejí je zbytečná, Síň trofejí zůstává na Home): sbírky jdou dokončit, bonus se
      vyplácí, Mega Dreamer a Million Achiever jsou dosažitelné (`MAX_GOAL_VALUE`), `goalDraft` sdílí stejný
      limit. **Poučení:** stav trofejí je v SQLite, ne v AsyncStorage – první návrh výplaty s vlastním
      příznakem odhalil až test; vyplaceno je teď samotná XP transakce
- [x] **Kolo 28 – Nastavení a Síň trofejí** (`SettingsConcept.tsx`, `TrophyRoomConcept.tsx`, kulisy
      `trophiesMock.ts` nad **skutečným katalogem 75 trofejí**): v laboratoři je tím všech 5 záložek.
      Vzhled a jazyk v Nastavení opravdu přepínají laboratoř; Síň trofejí se otevírá z Home i z Nastavení.
      Ověřeno dočasným testem (ID v katalogu, 228 textů EN/DE bez holých klíčů, vykreslení obou obrazovek,
      tajná trofej nejde najít hledáním – negativní zkouška: bez pojistky test padá). Na zařízení neviděno
- [x] **Kolo 27 – sekání při zápisu pokroku** (Petr: „jakmile doběhly procesy, je to plynulé“): zmáčknutí
      (`PressableScale`, celá laboratoř), odvalování číslic (`RollingNumber`, kromě řízení sluncem na Home),
      pruh cíle, zářezy, lišta Zpět a odskok odznaku přešly na nativní ovladač (P46); `useLabXpAward`
      (P47); sonda `labPerf.tsx` (P48). **Na zařízení ověřeno 2026-11-10 (Petr): „v pohodě“**; Skia let jisker
      zůstal beze změny a nevadí
- [x] *(`package.json`, `staticFeatureFlags`)* **F2:** statické přepínače Reanimatedu (`USE_COMMIT_HOOK_ONLY_FOR_REACT_COMMITS` aj.) potřebují nový
      nativní build – po kole 27 je jejich přínos menší, ale ověřit při převodu
- [x] **Kolo 26 – „seká se úplně všechno, každý screen“** (Petr): příčina v kole 25 – `RollingNumber` četl
      `position.value` z JS (blokující volání UI vlákna u každé číslice) → nahrazeno `useRef` (P45)
- [x] **Kolo 25 – Cíle znovu: sekání + klávesnice** (Petr): vysoká sekce (seznam cílů) už nemá žádný styl
      navázaný na rolování (i stálý posun se na obří prvek posílal každý snímek); čísla na kartách cílů
      se při otevření záložky neodvalují od nuly (~30 pružin naráz), rolují jen při změně (`RollingNumber`
      `rollIn={false}`, pružina „z 9 na 9“ se přeskakuje); **tlačítko Create** v okně cíle i návyku teď jede
      nad klávesnicí (dřív bylo pod ní) a pole, do kterého se píše, se posune nad lištu
      (`useKeyboardLift` – sdílené se spodním panelem Deníku)
- [x] **Mimo laboratoř – opraveno 2026-10-26 (Petr: „jestli je to rychlovka, oprav“):** varování Firebase v logu – `crashReportingService.ts` volá Crashlytics
      starým „namespaced“ API (`default()`, `setCrashlyticsCollectionEnabled`), RNFB 23 ho označilo za
      zastaralé a v další hlavní verzi zmizí → přepsat ten jeden soubor na modulární API
      (`getCrashlytics(getApp())`, `setCrashlyticsCollectionEnabled(crashlytics, …)`), dnes funguje
- [x] **Kolo 24 – Cíle podle Petrova testu**: „Messen“ přijme cíl i start **0** (dluh → 0), **bez stropu
      999 999 / 1 000 000** (R-20), klávesnice zápisu až 13 číslic, čísla se při psaní seskupují
      („4 500 000“), ± u „Messen“ krokuje podle velikosti cíle (váha 0,1, dluh 1 000); **varování Reanimatedu**
      („transform … may be overwritten by a layout animation“) – zatřesení pole bylo na stejném prvku
      jako animace vjezdu (okno cíle i návyku) → vnořený prvek; **sekání Cílů**: karty bez animace
      rozvržení (jen nově vytvořený cíl vjede), karty si nepřekreslují všechny ostatní (memo + datum jako
      vlastnost, ne z kontextu), zmáčknutí karty se zpožděním 110 ms (začátek rolování nespustí pružinu);
      k tomu oprava z kola 23 (dlouhý seznam se při rolování zmenšoval = drahé překreslování)
- [x] **Kolo 23 – překrytí na Cílech** (Petrův snímek): seznam aktivních cílů odplouval při rolování přes
      sekci Splněné (příčina a oprava v P39); týká se i dlouhých seznamů v Návycích a Deníku – ty teď
      při rolování jen najedou
- [x] *(opraveno, hlídá `pluralFormat.test.ts`)* **Chyba v ostré appce (mimo laboratoř), nalezeno v kole 20:** Statistiky deníku → „Aktivní dny"
      ukazují **syrový text `{count, plural, one {# day} other {# days}} with entries`** v EN, DE i ES –
      klíč `journal.stats.daysWithEntries` používá zápis ICU, ale i18next nemá ICU plugin zapnutý
      (ověřeno vykreslením). Oprava = přepsat klíč na `_one`/`_other` ve 3 jazycích (rozhodnutí Petra)
- [x] ~~**R-12**: appka dnes nabízí barvy návyku **RED** a **YELLOW** (a předvolba „Cvičení" v úvodu je RED) →
      zobrazovat je jako **korálovou** (`#FF6F61` / `#FFA08C`) a **limetkovou** (`#7FB800` / `#9ED11F`);
      uložená hodnota se nemění (žádná migrace dat), mění se jen kreslení; při převodu přidat test ΔE~~
      → **zrušeno v kole 19**: stav nese tvar, uživatel si barvu nechává
- [x] *(Habits.md, E5)* **R-11**: změnit pravidla barev v @technical-guides:Habits.md („UI Display Rules": zelená make-up,
      zlatá bonus, červená vynecháno, modrá tečka) na „barva = identita, stav = tvar" – ve skutečné appce
      se to týká kalendáře návyku, týdenního/měsíčního grafu na Home i statistik
- [x] *(texty nápovědy přepsané, E22)* **Nesoulad v appce (mimo laboratoř):** nápověda „Smart Make-up System" (EN/DE…) píše, že nahrazený
      den má **zlatou** fajfku – podle @technical-guides:Habits.md i kalendáře je make-up **zelený**,
      zlatý je čistý bonus → opravit text nápovědy (rozhodnutí Petra)
- [x] *(E10, E18)* Další gratulace ve stejném jazyce (level up, splněný cíl, měsíční výzva, série deníku,
      násobič XP) – po schválení trofeje
- [x] *(E33b)* Zvuk při splnění celého dne (volitelný, výchozí vypnutý) – potřebuje novou nativní knihovnu
      (`expo-audio`) → až s novým buildem (F2); do té doby zastupuje haptika
- [x] Ověřeno (kolo 6): `tsc` 0 chyb, lint čistý, 62 sad / 997 testů, bundle pro iOS i Android se
      sestaví. Na zařízení zatím neviděno. (`npx expo start --no-dev --minify --clear`
      + v `.env` `EXPO_PUBLIC_ENABLE_DESIGN_LAB=true`, protože bez vývojového režimu je laboratoř
      jinak skrytá); měřič FPS ukáže, jestli padá UI, nebo JS vlákno
- [x] *(viz výše)* Pro skutečnou appku (F2, vyžaduje nový nativní build + test R8): statické přepínače
      Reanimatedu podle jeho průvodce výkonem – `USE_COMMIT_HOOK_ONLY_FOR_REACT_COMMITS`
      („nižší FPS při rolování"), `IOS_/ANDROID_SYNCHRONOUSLY_UPDATE_UI_PROPS` (pozor: s nimi
      `Pressable` z react-native uvnitř animovaného transformu umí „ztratit" ťuknutí → tlačítka
      z react-native-gesture-handler). Zvážit i upgrade Reanimatedu (od 4.3 je první přepínač
      výchozí). Zdroj: docs.swmansion.com/react-native-reanimated/docs/guides/performance
- [x] Petr: prohlédnout na telefonu (světlý i tmavý, EN i DE, snížený pohyb) → připomínky
- [x] Doladit podle připomínek → schválení návrhu Home
- [x] Další návrhy v laboratoři podle potřeby (Návyky, Deník…) před převodem na skutečné obrazovky

### Úvod při spuštění ve skutečné appce – pravidla (návrh, schvaluje Petr; R-9)
Laboratoř ukazuje *jak* to vypadá. Do skutečné appky jen za těchto podmínek (tak to dělají
špičkové appky – krátké předání ze splashe, ne „intro", které se musí přetrpět):
- **Celé spuštění jen při prvním otevření dne** (od místní půlnoci), jen ze studeného startu.
  Každé další otevření = rychlý náběh pod 1 s. Návrat z pozadí = nic.
- **Ťuknutí kamkoli přeskočí**, snížený pohyb = rovnou hotová obrazovka.
- **Navazuje na nativní splash bez švu:** `SplashScreen.preventAutoHideAsync()` → první snímek
  opony je pixelově stejný jako splash → `hideAsync()` → animace.
- **Nesmí se potkat se startovními okny ani úvodem:** při prvním spuštění vede úvod (onboarding),
  opona se nehraje; ATT/souhlas (Startup Orchestrator) musí počkat, až opona doběhne, nebo
  opona čeká na ně (@technical-guides:Startup-Orchestrator.md, pravidlo „nikdy dva modaly").
- **Nikdy neprodlouží čekání na data:** opona se zvedá, až je databáze načtená; nic se kvůli ní
  nezpomalí.

> **Převod do ostré appky má od 2026-11-15 vlastní úplný plán: @design-migration-plan.md** – pořadí
> etap E0–E30, brány, karty etap se soubory, co chybí v laboratoři (L-1 až L-10) a tabulka stavu.
> Fáze F2–F6 níže zůstávají jako původní osnova; postupuje se podle nového plánu a **kde se liší, platí
> nový plán** (např. F5 „převést RN `Animated` → Reanimated“ neplatí – rozhoduje brána B1; Lottie se nemaže).

*Fáze F2–F5 jsou hotové jako etapy E0–E26 v @design-migration-plan.md (Petr prošel appku 2026-12-12).*

### F2 – Základ: tokeny, fonty, primitiva (bez viditelné změny; 1–2 posezení)
- [x] Větev `design-v2` (pokud R-5 = ano)
- [x] Snímky „před": hlavní obrazovky, EN/DE/ES × světlý/tmavý, iPhone SE 3 + 16 Pro Max + Pixel 7,
      marketingová demo data
- [x] Tokeny v `src/design/` (z laboratoře) vedle starých `colors`
- [x] Jednotná paleta barev návyků + jedna sdílená mapa (oprava „zelená = modrá")
- [x] Fonty v `app/_layout.tsx`, strop zvětšení písma
- [x] Primitiva přesunutá z laboratoře do sdílených komponent
- [x] Testy: kontrast WCAG AA všech dvojic, ráčna, typografie (rodina u každé varianty),
      negativní kontrola
- [x] `technical-guides:Design-System.md` + odkaz z `technical-guides.md` (po R-8)
- [x] Nezávislá revize (`theme-validator` nahradily testy kontrastu a ráčna barev)

### F3 – Pilot na skutečné obrazovce (podle R-3; 1–2 posezení)
- [x] Hlavička bez sytého pruhu, spodní lišta v novém stylu, místo pro banner podle AdMob
- [x] Hrdina obrazovky, plynulé plnění pokroku
- [x] Řádek návyku: povrch, klidnější dny, akce podle R-4c
- [x] Odškrtnutí: pružina + haptika, **pulz z úvodu zachován**
- [x] Postupný náběh, prázdný a načítací stav, řazení, pauza, bonus a make-up barvy
- [x] Ověření: DE texty, největší písmo, snížený pohyb, tablet, Android emulátor
- [x] Snímky před/po + video, nezávislá revize (skilly `theme-validator` a `design:accessibility-review` se nespouštěly;
  kontrast a dotykové plochy hlídají testy, čtečka obrazovky zbývá – 11.12 C)
- [x] **Petr: záznam na telefonu → připomínky → schválení pilotu**

### F4 – Další obrazovky, vždy po jedné (každá = snímky před/po + commit)
- [x] Home (podle schváleného návrhu z laboratoře; grafy podle skillu `dataviz`)
- [x] Deník + historie + statistiky
- [x] Cíle + statistiky + formuláře
- [x] Nastavení
- [x] Trofeje, přehled úrovní, „Jak SelfRise funguje"
- [x] Oslavná okna (10 typů ve frontě, jen vzhled) + potvrzovací a chybová okna
- [x] Úvod (brána, uvítání, 3 obrazovky, závěr). Pozor na 5 pravidel a trychtýř.
- [x] Chybová obrazovka databáze, soulad splashe

### F5 – Úklid (jen se svolením, pravidlo 6)
- [x] Odstranit staré `colors`, až je nic nečte – vědomě zůstávají, čte je `ThemeContext` (E26)
- [x] ~~Převést zbývající RN `Animated` → Reanimated v přestylovaných komponentách~~ neplatí (E0)
- [x] Mrtvé pozůstatky (šablona Expo, Lottie, `SafeLinearGradient`)
- [x] Vlastní podpisové ikony místo emoji ⭐🔥👑 a obecné sady (R-34, od 2026-11-10 už ne „volitelně“)
- [x] Aktualizovat dotčené průvodce
- [x] *(smazán, E26)* Rozhodnout, jestli Design Lab zůstane (ladění dalších obrazovek, T-Qyron), nebo se smaže

### F6 – Vydání
*Aktuální soupis: 11.12.*
- [ ] Device test: iOS + Android, EN/DE/ES, světlý/tmavý, malý telefon, tablet, snížený pohyb,
      největší písmo
- [ ] Nové snímky do obchodů (`app-store-screenshots`) + popis novinky
- [ ] Předat marketingu (nový vzhled pro videa s Mendem)
- [ ] Po vydání: srovnat D1/D7 retenci a trychtýř před/po redesignem

### Hotovo, když (z původního zadání)
- [x] Pilotní obrazovka je plynulá, jednotná a vizuálně jasně posunutá, ve světlém i tmavém režimu
- [x] Nejdelší německé texty se vejdou, funguje snížený pohyb
- [x] Testy projdou, k pilotu jsou snímky před/po

---

## 9. RIZIKA

| Riziko | Opatření |
|---|---|
| Rozsah (147 souborů) | větev, fáze, ráčna, jedna obrazovka = jeden commit |
| Smíšený vzhled v obchodě | vydat až celé jádro (R-5) |
| Dlouhá němčina + velké písmo | laboratoř EN/DE, strop zvětšení na nadpisech, zalamování místo zmenšování |
| Výkon na slabém Androidu | jen transform/průhlednost, žádný blur v seznamech, test na emulátoru Pixel 7 |
| Zkreslení měření trychtýře | pořadí vydání R-5 |
| Fonty potichu spadnou na systémové (Android) | rodina pro každou tloušťku + test |
| Design Lab unikne do obchodní verze | pojistka `__DEV__`/příznak + test |
| Rozbití úvodu nebo fronty oken | kap. 6, stávající testy + device scénáře z průvodců |

---

## 10. POUČENÍ Z LABORATOŘE – PRAVIDLA PRO OSTRÝ PŘEVOD

*Petr 2026-10-24: „všechny poznatky poctivě zapisuj, ať je naostro neřešíme 2×". Každé pravidlo
vzniklo z konkrétního problému v laboratoři (kolo v závorce). Při převodu do skutečné appky se
s touto kapitolou kontroluje každá obrazovka. Pravidla se po schválení přesunou do
`technical-guides:Design-System.md` (F2).*

> **Převod 1:1 – kde začít:** `design-lab-PREVOD.md` (soubor laboratoře → cíl v appce,
> co převést a co ne) + blok `GOING LIVE (1:1)` v hlavičce každého souboru laboratoře (pasti
> konkrétně toho místa s čísly pravidel níže). **Nové poučení se zapisuje na obě místa** – sem
> pravidlo, do souboru odkaz na něj.

### 10.1 Plynulost
1. **Pohyb navázaný na rolování = nativní ovladač React Native** (`Animated.event` +
   `useNativeDriver`), ne Reanimated. Reanimated 4.2.1 s výchozími přepínači propisuje každou změnu
   commitem celého stromu → rolování se trhalo i s vypnutými efekty (kolo 4–5). Reanimated zůstává
   pro to, co není řízené rolováním (náběh, odškrtnutí, oblouk, gratulace).
2. **Karty se při rolování jen posouvají a zmenšují, nikdy nemění průhlednost** – karta se stínem,
   přechodem nebo plátnem Skia by se v každém snímku skládala mimo obrazovku (kolo 4).
3. **Stav „karta je vidět" drží karta sama**, ne celá obrazovka – jinak se uprostřed rolování
   překresluje celý Home (kolo 4).
4. **Plátna Skia s nepřetržitou animací se zastaví, když se roluje nebo jsou mimo obrazovku**;
   záře přes radiální přechod, ne přes filtr rozostření (kolo 4).
5. **Plnění a počítání pod okrajem obrazovky startuje, až je karta vidět** (kolo 3).
6. Ve vývojovém režimu (`npm start`) je všechno pomalejší – plynulost se posuzuje i v produkčním JS
   (`npx expo start --no-dev --minify`); 120 Hz: iPhone Pro ano (Info.plist), Android → F2 (kolo 5).

### 10.2 Haptika
7. **Haptika jen jako odpověď na dotyk** (odškrtnutí, ťuknutí, tažení po oblouku, úchyt řazení).
   Nikdy při samotném rolování – působí jako omylem stisknuté tlačítko (kolo 7).
8. Výjimka jen pro skutečnou událost vyvolanou uživatelem: odemčení trofeje, nová úroveň, splněný den.

### 10.3 Vrstvy a dotyk
9. **Prvek připnutý přes stránku (odznak úrovně) musí mít obal jen kolem sebe a být průchozí**
   (`pointerEvents="box-none"`, `alignSelf: 'flex-start'`) – obal přes celou šířku polykal ťuknutí
   na křížky a tlačítka pod ním (kolo 14).
10. **Obsah detailů/sheetů začíná pod řádkem s odznakem**; zavírací křížek je v tom řádku vpravo (kolo 14).
11. **Sheety a překryvy počítají s banerem a spodní lištou** (odsazení = výška chromu), jinak spodní
    řádky zajedou pod ně (kolo 13).

### 10.4 Létající XP a měření polohy
12. **Měřit přesně ten prvek, na který se míří** – měřil se řádek odznaku i se skrytým štítkem
    „LEVEL UP" a jiskry letěly ~70 bodů vedle (kolo 12).
13. **Souřadnice převádět do soustavy vrstvy, ve které se kreslí** (stavový řádek, navigace) (kolo 12).
14. **Reakce cíle na dopad běží na UI vlákně ve snímku dopadu**, ne přes JS časovač (kolo 10).
15. **Dráha míří k cíli od začátku** (oblouk vedle přímky, rovnoměrné tempo) – pomalý rozjezd a
    stočení až na konci čte oko jako „letí rovně nahoru" (kolo 11).
16. **Jednotlivé zásahy musí být rozlišitelné** – ~70 ms od sebe, záblesk kontrastní vůči podkladu
    (bílá na bílém odznaku nebyla vidět) (kolo 11).
17. XP se připisuje až po potvrzení (Continue); odebrané XP nic neposílá, kroužek jen ubyde (kolo 9).

### 10.5 Barvy a stavy návyků
18. **Barva návyku patří uživateli a je jen identita; STAV DNE NESE TVAR** – nezávisle na barvě, aby
    fungovala jakákoli barva (i žlutá a červená) a barvoslepí: ● splněno / den navíc, který zachránil;
    ○ zachráněný den (+ spojnice); **★ bonus**; **× vynecháno** (rudý, v kalendáři bez kroužku); ━ pauza;
    tenký neutrální kroužek = plánováno / dnes (kolo 15–19).
19. **Nevyhrazovat barvy a neměnit uživatelům jejich barvy** – pokus s rezervací rudé/zlaté a ΔE měřením
    (kolo 17) ukázal, že s pravou žlutou nebo červenou by se stav rozpadl; řešením je tvar, ne zákaz barev
    (kolo 19, Petr).
20. **Vynechaný den nesmí být šedý** – působí, „jako by na tom nezáleželo" → rudý × (kolo 17–19).
20b. **Žádné trvalé pulzování stavů** – animace jen v okamžiku vzniku (bonus se rozvlní jednou) (kolo 18).
20c. **Symbol na barvě návyku volí kontrastní barvu podle jasu** (tmavý na žluté, bílý jinde) –
    `onHabitColor()`; pevná bílá na žluté mizí (kolo 19). **Bílá zůstává, jen dokud má aspoň 3 : 1** (hranice jasu 0,3,
    ne 0,4): s původní hranicí byla bílá fajfka v tmavém režimu na fialové, oranžové, růžové a červené
    jen 2,4–3,0 : 1 – našel ji test kontrastu v E1 (2026-11-23, P80).
21. **Nikdy jen barva** – stav nese i symbol (×, ★, ↺) nebo tvar (WCAG 1.4.1).
22. **Nahrazování se ukazuje jako vztah**: spojnice mezi dnem navíc a zachráněným dnem; párování je
    chronologické (nejstarší vynechaný ↔ nejstarší den navíc v týdnu Po–Ne), takže spojnice nesmí vést
    přes dny mezi nimi → **v mini-týdnu závorka pod tečkami**, **v kalendáři oblouček nad / pod dny**;
    překrývající se páry dostanou vlastní dráhu (kolo 16).
23. U teček mini-týdne **písmeno dne** – bez něj tečky nejdou přečíst (kolo 14).

### 10.5b Formuláře
- Tvorba/úprava = **jeden sheet s živým náhledem výsledku**, ne průvodce po krocích; předvolby jako
  „Začni z nápadu"; validace a chybové texty **přesně podle existujícího formuláře** appky; chyba =
  zatřesení pole, ne dialog; hlavní tlačítko se rozsvítí až při platném vstupu (kolo 17).

### 10.6 Navigace a přechody
24. Detail roste z karty, ze které se otevřel, a vrací se do ní; původní karta je mezitím skrytá
    (jedna karta, ne dvě) (kolo 6, 13).
25. Android „zpět" zavírá detail, gratulaci i sheet.
26. Odznak úrovně je na **každé** obrazovce na stejném místě (kolo 9). Ťuknutí na něj vysune panel úrovně;
    karta Úroveň proto na Home není (R-31).
26b. **Nájezd obrazovky jen při prvním zobrazení záložky** po otevření appky. Co je hezké jednou, je po
    dvacáté za den čekání; záložka si drží stav i polohu rolování (R-32, revize 2026-11-10).

### 10.7 Texty a data
27. Laboratoř bere skutečné texty z překladů, kde existují (trofeje, legenda kalendáře) – ověřit klíče
    v EN i DE (kolo 8, 13).
28. **Nalezený nesoulad v appce:** nápověda „Smart Make-up System" píše „zlatá fajfka" pro nahrazený
    den – po kole 17 je bonus zlatý a nahrazení v barvě návyku → text nápovědy přepsat (kolo 13, 17).
29. **Ověřit vykreslený text, ne jen existenci klíče** – `journal.stats.daysWithEntries` existuje ve všech
    jazycích, a přesto uživatel čte syrový zápis ICU (kolo 20). Test textů má volat `t()` s parametry
    a hledat `{`, `}` a název klíče ve výsledku.
81. **Odstavec, který na iOS přijde o poslední řádek, není chyba textu.** Na 3× displeji (React
    Native 0.83, Fabric) text, jehož rámeček v dlouhé stránce překročí y = 2048 (4096…), Yoga zaokrouhlí
    o krok float pod potřebnou výšku a TextKit poslední řádek nezalomí, ale ořízne – slova se natlačí
    na řádek nad ním, uříznutá vpravo, pod nimi prázdno (RN #58970, opraveno až v 0.88.1). Řešení
    jednou pro všechny texty: `typeStyle` dává na iOS výšku řádku těsně nad mřížkou pixelů
    (`src/design/textGrid.ts`, test `textGrid.test.ts`) – v appce i v laboratoři. Celá výška řádku
    (22, 20…) nemá žádnou rezervu; nepsat ji ručně do `Text` mimo `typeStyle`. Zjištěno na stránce
    „Jak SelfRise funguje" (E22a, 2026-12-07); po přechodu na RN ≥ 0.88.1 lze odstranit.

### 10.8 Deník
30. **Sheet s textovým polem se zvedá o skutečný překryv klávesnice se stránkou** (změřit stránku
    a `endCoordinates.screenY`), ne o pevnou výšku – pak funguje na iOS i na Androidu, ať se okno
    zmenšuje, nebo ne. Reklamní pruh za klávesnicí zmizí (stejně jako dnes v `journal.tsx`) (kolo 20).
31. **Zámek dřív než práce** – co uživatel nesmí uložit, nesmí ani začít psát (zmrzlá série). Pojistka
    v ukládání zůstává, zámek je navíc (kolo 20, R-14).
32. **Barvy grafu jsou vlastní stupně, ověřené validátorem** (skill `dataviz`, `validate_palette.js`)
    pro světlý i tmavý povrch: UI zlatá `#F4B63F` má jako výplň na bílé jen 1,8:1 → graf používá
    `#B97F0E` / `#BE8A1A`; sloupce rostou od základny, zaoblené jen nahoře, 2 px mezera mezi díly,
    popisky v barvě textu, legenda u 2+ řad. Měřítko končí na 8 záznamech a vyšší den nese
    svou hodnotu („13“) – jinak jeden rekordní den smáčkne celý měsíc na pahýly (kolo 20–21).
33. **Pořadí obrazovky deníku je Petrovo rozhodnutí** (průvodce 2026-10-04): citát dne vždy nad
    dnešními záznamy, prázdný stav = vysvětlení, co psát – citát ho nenahrazuje (kolo 20).
34. **Rolující číslo nedostává okraje do stylu číslic** – každá číslice je ve výřezu a okraj ji
    vysune ven (⭐🔥👑 ukazovaly jen půlky „9 / 4 / 1“). Opraveno u zdroje: `RollingNumber` okraje
    přesouvá na celé číslo (kolo 21, Petrův snímek).
35. **Jedna cesta na jedno místo** – Historie a Statistiky jsou vpravo nahoře; stejná tlačítka
    znovu na konci stránky jsou šum (kolo 21, Petr).

### 10.9 Cíle
36. **Častá akce = jedno ťuknutí + Zpět**, ne formulář a potvrzovací okno. Formulář jen pro „jiné“
    množství; vratné akce se nepotvrzují, nabízí se jejich vrácení (kolo 22).
37. **Tempo z jednoho místa** – „napřed / v plánu / pozadu“ počítá jedna funkce (přímka start → termín
    proti skutečnosti); karta, detail i přehled ji jen zobrazují. Bez termínu tempo není, jen odhad (kolo 22).
38. **Barva kategorie jako čára grafu** prošla kontrastem ≥ 3:1 na obou površích (validátor skillu), ale
    kategorie mezi sebou nejsou rozlišitelné pro barvoslepé (modrá × fialová) → **jeden cíl = jeden graf**;
    kde je víc cílů vedle sebe (čára termínů), nese identitu ikona a název, ne barva (kolo 22).
39. **Efekt „odplutí“ při rolování patří jedné kartě, ne seznamu.** Sekce s celým seznamem cílů se
    posouvala o 22 % své výšky (~330 bodů) přes sekci Splněné a zmenšovala se (kolo 23, Petrův snímek).
    Opraveno u zdroje: sekce vyšší než 60 % obrazovky jen najede, neodplouvá (`ScrollCard`); karta
    „hero“ zůstává beze změny. Při převodu: dlouhé seznamy nikdy do jedné animované karty.
40. **Animace vjezdu/odjezdu a animovaný `transform` nikdy na jednom prvku** – Reanimated varuje, že
    se přepíšou (zatřesení pole + vjezd v okně cíle i návyku). Vjezd na obal, zatřesení na vnořený prvek
    (kolo 24).
41. **Žádné umělé stropy u čísel uživatele.** Měny a jednotky se liší o řády (Kč, jeny, forinty); strop
    jen jako pojistka proti nesmyslu. Nula je platný cíl (dluh, zůstatek). Každé pravidlo „> 0“ musí mít
    důvod – u „Hochzählen“ má (nejde počítat k nule), u „Messen“ ne (kolo 24, R-20).
42. **Seznam karet: animace rozvržení (`layout`) ne na každý řádek** – zdražuje každou změnu na obrazovce;
    řádky `React.memo` se stabilními funkcemi a **bez čtení sdíleného kontextu uvnitř karty** (kontext
    obejde memo a překreslí všechny karty). Velká karta v rolovacím seznamu: zmáčknutí se zpožděním,
    ať začátek rolování nespouští animaci (kolo 24).
43. **Hlavní tlačítko formuláře jede nad klávesnicí** a pole, do kterého se píše, se posune nad něj
    (změřený překryv klávesnice, ne pevná výška). Lišta „pevně dole“ bez toho zmizí pod klávesnicí –
    stalo se v okně cíle i návyku (kolo 25, Petr).
44. **Seznam mnoha čísel se při otevření obrazovky neodvaluje** – jen při změně. Třicet pružin naráz při
    otevření záložky = zadrhnutí. Na prvek bez pohybu se nenapojuje žádný styl řízený rolováním (kolo 25).
45. 🚨 **Nikdy nečíst `sharedValue.value` z JavaScriptu** (v efektu, v obsluze ťuknutí, při renderu).
    V Reanimated 4 je to **blokující skok na UI vlákno** (`runOnUISync`). Kontrola „už tam je?“ v rolujícím
    čísle to dělala u každé číslice každé obrazovky → **sekala se celá laboratoř** (kolo 26, Petr). Co
    JS potřebuje vědět, si drží v `useRef`; `.value` se z JS jen zapisuje, číst se smí jen ve workletu.
46. 🚨 **Běžné reakce UI = nativní ovladač React Native, ne Reanimated** (zmáčknutí, odvalení čísla, plnění
    pruhu, toast, odskok odznaku). Důvod přímo ve zdroji Reanimated 4.2 (`ReanimatedCommitHook.cpp`): každý
    snímek animovaného stylu je zápis do ShadowTree a **každý zápis z Reactu znovu aplikuje vlastnosti všech
    animovaných prvků a animace pozastaví** (`pauseReanimatedCommits`). Akce, která zároveň mění stav
    a animuje (zápis pokroku), se proto sekala a po doběhnutí byla zase plynulá (kolo 27, Petr). Reanimated
    jen tam, kde je potřeba: sdílený hodinový signál úvodu, řízení z jiné animace, Skia, gesta.
    ⚠️ **Revize 2026-11-10:** laboratoř tohle pravidlo plní jen napůl (`CheckButton`, `ProgressBar`, rozzáření
    řádku návyku aj. jsou stále na Reanimated) a příčinu řeší přepínač `USE_COMMIT_HOOK_ONLY_FOR_REACT_COMMITS`
    (od 4.3 výchozí). **Před převodem první obrazovky zapnout, přeměřit a pravidlo buď dotáhnout, nebo zrušit**
    – nepřenášet do ostré appky smíšený stav.
    ✅ **Rozhodnuto 2026-11-22 (E0, nový build s přepínačem a 120 Hz):** sonda `[LabPerf]` na iPhonu – odškrtnutí
    návyku na Home i zápis cíle: UI vlákno ~116 snímků/s, nejhorší snímek 17 ms, **0 snímků nad 25 ms**; Petr:
    „jednoznačně plynulejší“. **Pravidlo se ruší** – primitiva zůstávají na Reanimated, nic se nepřevádí na
    nativní ovladač. Zbývá JS vlákno: špičky až 305 ms po odškrtnutí (vývojový režim) – pohybu nevadí, ale
    v E5/E11 změřit překreslení po odškrtnutí (P42, P47) a ve finálním JS přeměřit (kap. 7.4 plánu převodu).
47. **Spotřebitel kontextu obchází `React.memo`, a kontext s `settledXp` se mění po každé vlně XP** → kdo
    jen utrácí XP, bere `useLabXpAward()` (stálá funkce ve vlastním kontextu). Překreslení se **měří**,
    ne odhaduje: zápis = 1 karta z 5, bez memo všech 5 (dočasný test + negativní zkouška, kolo 27).
48. **Sekání se měří sondou, ne dojmem:** `measureLabPerf('…')` vypíše do logu `[LabPerf]` – nejhorší snímek
    a počet záseků zvlášť pro UI a JS vlákno (kolo 27). Před ostrým převodem sondu odstranit.
51. **Text přes barevné pozadí: kontrast spočítat a překryv vyloučit rozložením.** Slunce by jelo za bílý
    text (1,7:1) → obsah končí nad spodním pásem a slunce vychází jen v něm. Neplatí „ono se to nepotká",
    ale „nemůže se to potkat" (kolo 30).
52. **Onboarding: každé ťuknutí má viditelný výsledek** a postup je vidět na vlastním obsahu uživatele,
    ne na anonymních tečkách. Povinné pole žádné, předvolba je start, ne zámek (kolo 30, Petr).
53. **Přeskočitelný krok = každý další text musí unést, že se nestal.** Výpis textů všech závěrů odhalil
    „odškrtni svůj návyk“ pro člověka bez návyku, připomínku v čase, který si nikdo nevybral, a „Level 0“
    jako odměnu. Běžné testy na tlačítka to nechytí, u toku s více výstupy projít každý konec a číst ho
    (kolo 31).
54. **Laboratorní součty nepatří do pohledu nového uživatele.** Úroveň 16 z kulis by v onboardingu vypadala
    jako hotová věc. Závěr počítá jen to, co se stalo v toku; v ostré appce je to shodou okolností totéž,
    protože nový uživatel nic jiného nemá (kolo 31).
55. **Neptej se na nic, co appka potom nepoužije, a neslibuj, co neumí.** „Kdy?“ znělo jako nejlepší
    doložená technika, ale bez trvalého místa v appce je to prázdné ťuknutí a čekání na funkci, která
    neexistuje. Výzkum neomlouvá chybějící funkci: u každého vstupu a slibu nejdřív ověřit, kde se projeví
    druhý den (kolo 32, Petr).
56. **Hromadění oslav se řeší významem, ne pauzami.** Pauza mezi okny jen roztáhne stejné vyrušování a oslava,
    která přijde pozdě, ztratí účinek. Co patří k jedné akci, je jeden moment, a velikost oslavy určuje
    vzácnost, ne pořadí. Malé věci nesmí blokovat obrazovku (kolo 33).
57. **Jedna hodnota řídí celý přechod a tažení ji jen posouvá.** Ztmavení stránky, růst panelu i zvětšení
    kroužku visí na jediné hodnotě 0–1 a prst ji při tažení přímo nastavuje. Vratnost v půlce (R-33) tak
    není zvláštní režim, ale vlastnost stavby, a nic se nemůže rozejít. Puštění „na cestě zpět“ nezavírá
    (kolo 34, `levelPanel.tsx`).
58. **Co je připnuté na každé obrazovce, se do okna nekopíruje – okno se postaví kolem toho.** Velký kroužek
    v panelu úrovně je odznak sám. XP, které doletí při otevřeném panelu, dál dopadá do něj a nic se
    nezdvojuje (kolo 34).
59. **Z jednoho místa vyjíždí vždy jen jedna věc a okno se neotevírá nad oknem.** Panel, tiché oznámení
    a „LEVEL UP“ sdílejí odznak: ťuknutí během oznámení patří oznámení, štítek ustoupí panelu, nad otevřeným
    detailem zůstává odznak jen ukazatelem. Ťuknutí, které nic neudělá, nezavibruje (kolo 34).
60. **Stejný údaj jen jednou na obrazovce.** Úroveň byla na Home dvakrát (odznak a karta) a počet hotových
    třikrát. Co je vidět pořád, nepotřebuje vlastní kartu; podrobnosti patří na ťuknutí (R-31, kolo 34).
61. **Dlouhý seznam stejných řádků není obrazovka, ale tabulka.** Přehled úrovní odpovídá na dvě otázky –
    kde jsem a co mě čeká. Zaostřit na „teď“ (kapitola uživatele od úrovně za ním), hotové sbalit, z dálky
    ukázat jen milníky a po otevření dojet na řádek uživatele (kolo 35).
62. **Text na barevném přechodu se počítá proti jeho světlejšímu konci.** Bílé číslo prošlo na tmavém konci
    a propadlo na světlém; číslo proto sedí na plné tmavší barvě. Kontrast nových barev spočítat hned,
    ne od oka (kolo 35, `labTier`).
63. **Místo obecných rad jedna věta o tom, co zbývá.** Záložka „Tipy“ radila všem totéž; uživatel chce
    vědět, jestli stíhá a kolik má denně udělat. Tempo se počítá proti rovnoměrnému měsíci, dnešek se
    počítá ve prospěch uživatele a mluví se o požadavku, který je nejvíc pozadu (kolo 36).
64. **Před kreslením odměny dohledat kód, který ji vyplácí – ne průvodce.** Průvodce výzev popisoval dva
    různé výpočty a šablony slibovaly bonusy, které nikdo nevyplácí. Pravda je v jedné funkci
    (`completeMonthlyChallenge`); čísla na obrazovce jsou opsaná odtud a hlídá je test (kolo 36).
65. **Co k sobě patří, je jeden moment – i když to dnes hlásí dvě služby.** Splnění výzvy a nová hvězda,
    nesplnění a ztracená hvězda: uživatel to prožívá jako jednu událost, dvě okna po sobě ji rozbijí.
    Při převodu se událost změny hvězd musí vložit do okna téhož měsíce, ne řadit vlastní (kola 37–38).
66. **Špatná zpráva končí tím, co je dál.** Okno o nesplněné výzvě neříká „neuspěl jsi“, ale kam uživatel
    došel a jaká výzva ho čeká; trest (hvězda dolů) se řekne jednou, věcně a s důvodem (kolo 38).
67. **Okno si zaslouží to, co se stane párkrát za život účtu.** Nová úroveň přijde stokrát, nový stupeň
    pětkrát; série deníku má 17 slavených délek, zapamatovatelných je pět. Zbytek patří tichému oznámení
    – jinak okna zevšední a přestanou něco znamenat (kolo 39).
68. **Záložka, která žije dál, musí vědět, že ji nikdo nevidí.** Držet stav a polohu rolování je levné,
    ale skryté smyčky (slunce, plamen) by běžely dál a otevřený detail ve skryté záložce by blokoval ostatní.
    Ve skutečné appce to řeší navigace sama; pravidlo „nájezd jen při prvním zobrazení“ platí stejně (kolo 40).
69. **Tažení a rolování se dělí podle polohy obsahu.** U začátku obsahu patří tah dolů oknu, jinde seznamu;
    okno s textovým polem se tažením nikdy nezavírá. Jedna sdílená pravidla pro stránky, sheety i detaily
    (`dragToCloseLogic.ts`) – ne vlastní prahy v každé komponentě (kolo 40).
70. **Graf bez věty „a co z toho“ je ozdoba.** Tři grafy pod sebou říkaly třikrát totéž; jeden graf
    s přepínačem období a nad ním číslo s jednou větou (lepší / horší než minule) říká víc. Stav dne v grafu
    nese výška a tvar, ne červená; barvy grafu se ověřují validátorem, ne okem (kolo 41, skill `dataviz`).
71. **Sloučit sekce smí návrh, ne uživatelova data.** Když se z deseti sekcí stane sedm, uložené pořadí
    a skryté sekce se převádějí pravidlem s testem (sloučená karta na místě první části, vidět, když byla
    vidět aspoň jedna) – nikdy návrat k výchozímu rozložení (kolo 42).
72. **Záchrana patří tam, kde je vidět ohrožení.** Zamrzlá série na Home bez tlačítka znamená cestu navíc
    a část lidí ji neujde. Jeden stav pro všechna místa, kde se série ukazuje, a jedna komponenta záchrany –
    nikdy dvě kopie, které se rozejdou (kolo 43).
73. **Oznámení se dá přehlédnout, nabídka ne.** Co tiché oznámení nabízí, musí zůstat dosažitelné tam, odkud
    vyjelo (tečka na odznaku + tlačítko v panelu). A „ukázat jednou“ se počítá na připravení, ne na změnu za
    běhu – jinak ho nikdy neuvidí ten, komu se to stalo přes noc (kolo 44).
74. **Prázdný stav není „Loading…“ přes známá data.** Obnovení na pozadí nikdy neschová, co uživatel už
    vidí; kostra až po chvilce a ve tvaru karty; chyba řekne, co se nestalo a co s tím, jedním tlačítkem –
    bez surového textu a bez ⚠️ (kolo 45).
75. **Dvě věci z jedné akce = jedna věc na obrazovce, i když přijdou různými kanály.** Trofej a kapitola,
    dva milníky, výzva a snížení hvězd – služby je posílají zvlášť, obrazovka je skládá. Vede vzácnější;
    druhé jede uvnitř (kolo 46).
76. **Nápověda patří ke skrytému pravidlu, ne ke každému prvku.** Tlačítko, které říká, co dělá, nápovědu
    nepotřebuje; pravidlo, které na obrazovce vidět není, ji potřebuje přesně tam, kde se projeví – a jeden
    text pro bublinu i stránku pravidel, jinak se rozejdou (kolo 48).
77. **Zvuk jen u vzácného, dotyk všude stejně.** Jeden slovník okamžiků (jméno → vzor + zvuk) místo ručních
    vibrací; co se děje denně, zní ticho (kolo 50).
78. **Ikona, která není emoji, je písmo.** Bez nativní knihovny, ostrá, levná v seznamu; dvě vrstvy dají
    hloubku. Tvary kontrolovat na vykresleném náhledu – chyby metrik a směru obrysů jsou okem vidět hned,
    v kódu ne (kolo 51). **Písmo musí mít úplnou tabulku názvů včetně PostScript názvu** (nameID 6): iOS
    podle něj písmo hledá – bez něj se ikony kreslily jako „?“ v rámečku, i když kód hlásil písmo jako
    načtené (Petr 2026-11-22; opraveno ve `scripts/build-icon-font.py`).
79. **Při posunu nesmí nic měnit výšku ani nic nesmí běžet ve smyčce.** Karty s animací posunu se při změně
    výšky nad nimi přestavují všechny; běžná změna stavu (odškrtnutí, nová věta) proto drží výšku a smyčky
    (slunce, plamen) se při posunu zastaví (kolo 52).
80. **Kontrast nehlídá oko, ale test.** Každá dvojice text/podklad a symbol/barva má v
    `src/design/__tests__/contrast.test.ts` svůj řádek; po každém doladění barvy se pustí. Při převodu tokenů
    (E1, 2026-11-23) našel tři chyby, které v laboratoři nikdo neviděl: nadpis zamrzlé série (ledová na
    ledovém podkladu 4,05 : 1 → tmavší led `#216DB3`, 4,69), bílý symbol na čtyřech tmavých barvách návyků
    (→ P20c) a tlumený bílý text úvodu na nejsvětlejším místě denního nebe (4,32 : 1 → průhlednost
    0,72 → 0,76, 4,62). Opraveno v laboratoři i v tokenech.
49. **Co obrazovka slibuje, musí kód plnit.** Sbírky ukazovaly bonus XP, který nikdo nevyplácí, a čtyři z nich
    čekaly na neexistující trofeje; dvě trofeje blokoval strop formuláře. Při převodu ke každému slibu
    dohledat kód, který ho plní, a odkazy na katalog hlídat testem (kolo 28).
50. **Zeď mnoha položek = `FlatList` bez animace na položku.** Filtry jako prvek v `ListHeaderComponent`
    (ne funkce, jinak hledání ztratí fokus); tajné trofeje skrýt i ve vyhledávání, včetně popisu (kolo 28).

## 11. CESTA DO TOP 5 % – revize hotové appky (2026-12-23)

*Zdroj: revize ostré appky 7.1.0 na simulátoru iPhonu 17 Pro Max (iOS 26.5) s ukázkovými daty: záložky
světle i tmavě, detaily, okna, animace z videa po snímcích, zvuky změřené.*
*Neviděno: velké okno trofeje, úvod za uvítací obrazovkou, Android, tablet; zvuky a vibrace jen
z měření a kódu.*

### 11.1 Hodnocení: celkem 7,5 / 10

| Téma | Body | Proč |
|---|---|---|
| Přitažlivost | 7 | čisté, ale bílé karty na šedé má každý |
| Prémiový vzhled | 8 | vzdušné, klidné, jednotné |
| Barvy a tmavý režim | 8,5 | tmavý je hezčí než světlý; zlatá hotového dne v něm vychází hnědě |
| Písmo | 8,5 | Fraunces dává osobnost |
| Ikony a trofeje | 6,5 | ikony výborné, emoji trofejí dojem sráží |
| Funkčnost a přehlednost | 8,5 | nejsilnější je detail cíle |
| Animace | 8 | jiskry XP do odznaku jsou špičkové |
| Vibrace | 7,5 | promyšlené, jen systémové vzory |
| Zvuky | 4,5 | 4 generované tóny, mono, −26 až −29 LUFS a k tomu hlasitost 0,6 |
| Preciznost | 7 | viditelné chybičky (11.2) |

**Co chybí do špičky:** jeden výrazný vlastní motiv, zvuk a pár silných okamžiků. Odhad: body 1–3 → ~8,3,
krystal (bod 4) → ~9.

### 11.2 Bod 1 – chybičky (před vydáním 7.1.0) – HOTOVO 2026-12-23

- [x] Odznak úrovně sedí v jedné řadě s tlačítky vpravo (jedna společná konstanta) a pod ním je víc vzduchu.
- [x] Přepínače v Nastavení a v úpravě Home jsou na středu řádku (React Native je zarovnával nahoru).
- [x] Ztmavení pod panelem úrovně sahá až k liště, reklama se po tu dobu nekreslí.
- [x] Horní řádek se pod okny ztmaví taky (Home, Deník, Cíle; Návyky a Nastavení to už uměly).
- [x] Stín kolekcí v Síni trofejí už není uříznutý.
- [x] Angličtina „75%“ a „1 book“. Vlastní slovo uživatele („pages“) appka skloňovat neumí.
- [x] Slabší týden: „Klidnější než minulý týden“ bez čísla (EN, DE, ES).
- [x] Křížek v detailu návyku a výzvy je ve stejné výšce jako jinde (nález nezávislé kontroly).

*Ověřeno na simulátoru iPhonu 17 Pro Max světle i tmavě, na malém iPhonu SE jen Home; křížek jen v kódu. Pravidla: `technical-guides:Design-System.md`,
nebezpečné zóny 18–21.*

*Petr 2026-12-23: „před vydáním to uděláme celé“ → body 2–7 postavené téhož večera (E33b), čekají na jeho oči a uši.*

### 11.3 Bod 2 – oslava hotového dne

- [x] Východ slunce přes horní část obrazovky (2,6 s, neblokuje dotyk) v Návycích, na Home i po třetím zápisu; jednou denně pro návyky a jednou pro deník.
- [x] Tmavý „hotový den“ na Home: úsvit od indigové po jantarovou místo hnědé.

### 11.4 Bod 3 – zvuky

- [x] 7 zvuků z jedné rodiny (skleněné zvonky), stereo, vyrovnaná hlasitost; nové pro hotový den, novou úroveň a odškrtnutí.
- [x] Vibrace sladěné s tóny (časované ťuky; bohatší vzory AHAP by chtěly novou nativní knihovnu).
- [x] Zvuk odškrtnutí v Nastavení, výchozí stav vypnuto.
- [ ] **Petr poslechne na telefonu** (zvuky jsou zkontrolované jen měřením).

### 11.5 Bod 4 – krystal

- [x] Šest podob krystalu podle kapitol úrovní; panel úrovně, stránka úrovní, okno nové kapitoly.
- [x] Krystal i v dalších velkých oslavách: splněná výzva ano (B2), cíl ne (nejdřív se doplní pruh, pak okno).

### 11.6 Bod 5 – trofeje

- [x] Epické a legendární mají prsten z broušeného krystalu, emoji uvnitř zůstává.
- [x] **Krystal na Home (postaveno 2026-12-24).** Krystal se vznáší pod obloukem slunce. Během dne se od středu
  rozsvěcí, hotový den ho promění ve zlato, po kapitolách roste. Stejný krystal je v panelu úrovně, na stránce úrovní
  a v okně nové kapitoly. Pravidla: `technical-guides:Home.md` 6 a 7. Zdroj tvarů a barev: `scripts/crystal-float/README.md`.

  **Petrovo zadání 2026-12-24 (závazné pro stavbu):**
  - Podoba A, ale vznáší se, houpe se a světelně pulzuje.
  - Otáčení je plynulé a stálé (12 °/s), **ani odškrtnutí návyku ho nezrychlí**.
  - Pod krystalem **žádné kroužky**, ale magnetická záře: jedna jde od krystalu dolů, druhá od země nahoru. Čím blíž
    si jsou, tím víc se rozzáří, jako by si kladly větší odpor.

  **Jak se návrh chová:**
  - Odškrtnutí: pole krystal stlačí na 10 pt od země a vyhodí ho vzhůru, pokaždé stejně silně.
  - Poslední návyk dne: zlato vyroste od země po jednotlivých ploškách, vrácený návyk ho stáhne. Zlato = jen hotový den.
  - Nová kapitola: krystal klesne, rozžhaví se, vystřelí a vyroste z něj nový.
  - Omezený pohyb: nic se nehýbe, stavy se za 0,25 s prolnou.
  - Dva styly: **Ledová záře** (doporučuje kritik i Claude) a Žhavé srdce. Polární záře vyřazená.
  - Počet hotových návyků se přesune z oblouku pod krystal, přibude řádek s úrovní.

  **Nezávislý kritik (laťka TOP 5 %):** 1. kolo NE (10 vad), 2. kolo NE (4 vady), 3. kolo **ANO** (známky 8,5–9 z 10).
  Platí pro ukázku ve stylu Ledová záře, ne pro telefon. Tři drobnosti z 3. kola jsou doplněné po verdiktu.

  **Ověřené:** nová nativní knihovna není potřeba. Stejný krystal nakreslí Skia, kterou appka už má (rozdíl pod 1 z 255,
  `skia_proof.py`).

  **Petr k výsledku 2026-12-24:** „to je brutální“ a pak „proč to v apce pořád nevidím?“ – vzato jako pokyn ke stavbě.

  **Stavba:**
  - [x] a) Krystal ve Skii. Simulátor iPhonu, vývojová verze: v klidu 30 snímků/s, 2–4 ms procesoru na snímek, obrazovka
    drží tempo i při odškrtnutí. Úplně první kreslení po instalaci se připraví předem (333 → 93 ms).
  - [x] b) Home: krystal pod obloukem, počet a řádek s úrovní pod ním, odškrtnutí, hotový den (zlato až po východu
    slunce), vrácení. Mimo obrazovku, při posouvání a pod oknem stojí. Omezený pohyb.
  - [x] c) Panel úrovně, stránka úrovní a okno nové kapitoly na stejném krystalu. Staré obrázky nahrazené,
    `render-crystal.py` kreslí už jen prsteny trofejí.
  - [x] d) Světlý i tmavý režim, iPhone SE a Pro Max, největší písmo, den bez plánu, EN/DE/ES, testy, průvodci.
  - [x] Nalezeno při zkouškách a opraveno: půlky XP („192,5 XP“), probliknutí staré věty, nápis východu slunce dřív než
    obloha, odznak úrovně chybějící po návratu z Trofejí s omezeným pohybem (vznikl by až s novým buildem).
  - [x] Nezávislá kontrola kódu (žádný pád ani uvázlé zlato) a všech jejích 10 připomínek opraveno: zlato se počítá od
    skutečného východu slunce, po selhání kreslení se smyčka zastaví, s omezeným pohybem nic nebliká, dotyk řádku
    s úrovní 44 pt, německá nápověda, úroveň 100 pro čtečku, přísnější testy (kopie s 94 chybami: 93 zachyceno,
    poslední se chová stejně).
  - [ ] e) **Na Petrově iPhonu:** plynulost, zahřívání, baterie (simulátor to neřekne).
  - [ ] f) Rychlost na skutečném Android telefonu; na emulátoru kreslí správně.

### 11.6b Pás dnešních návyků pod krystalem (Petr 2026-12-24)

**Proč:** s více návyky musel sjet dolů, tam odškrtnout, a než se vrátil, efekt krystalu byl pryč. Celý krystal byl
vidět jen u 1.–3. návyku, od šestého vůbec.

**Dohoda** („souhlasím s tebou, pust se do práce“):
- Pořadí odshora: karta s krystalem → **vodorovný pás dnešních návyků** → rychlé akce → zbytek. Kdo si pořadí na Home
  upravil sám, tomu zůstane jeho.
- Dlaždice místo řádků: ikona a jméno, celá dlaždice je tlačítko. Kousek další dlaždice vždy vykukuje.
- Hotový návyk **nezmizí**, ale odsune se na konec pásu, zůstane zelený a jedním ťuknutím se vrátí. Odsune se 1,5 s po
  posledním ťuknutí, aby dlaždice neuskočily pod prstem.
- Po odškrtnutí letí z dlaždice světlo do krystalu a ten zareaguje, až když do něj dorazí.
- Rychlé akce se zmenší, aby se ty dvě řady nepletly. Žádný malý krystal v horní liště, žádné samovolné vracení nahoru.

**Stavba** (hotovo 2026-12-25, vzhled schválený):
- [x] a) Výchozí pořadí sekcí a pravidlo pro uložená rozložení, testy.
- [x] b) Pás: rozměry, pořadí, čekání na prst, přesun, omezený pohyb, čtečka, velké písmo; testy.
- [x] c) Rychlé akce jako jedna nízká lišta.
- [x] d) Světlo do krystalu; krystal reaguje jednou, až dorazí.
- [x] e) Oprava: krystal schovaný za horní lištou svou reakci nepřehraje naprázdno, ale počká na návrat.
- [x] f) Simulátor: malý a velký iPhone, světle a tmavě, 1/2/3/4/10 návyků, omezený pohyb, největší písmo.
  - Velký iPhone hotový: světle i tmavě, 1, 2, 10 a 11 návyků, DE a ES, omezený pohyb, největší písmo (i změna
    za běhu), půlnoc, návrat z Návyků.
  - Malý iPhone hotový: 3, 4 a 11 návyků, světle i tmavě, DE a EN, odškrtnutí, největší písmo, odchod ze záložky během
    přesunu, ťuknutí na stavový řádek. Po malém posunu je vidět krystal i pás najednou. Poslední návyk dne: světlo →
    východ slunce → zlatý krystal. Lišta rychlých akcí měla německy prázdný druhý řádek (popisek o 2 body širší) → opraveno.
  - Android a iPad: viz „Typy zařízení“ níže.
- [x] g) Nezávislá kontrola kódu, opravy, druhá kontrola oprav, průvodce Home.
- [ ] h) **Na Petrově iPhonu:** pocit z pásu a plynulost.
  - 2026-12-25 vzhled schválený („vypadá to nádherně“). K plynulosti a rychlým odškrtnutím po sobě se nevyjádřil.

**Nálezy nezávislé kontroly – 1–10 a 12 opravené 2026-12-25** (1, 4 a 5 ověřené i v simulátoru). Čísla řádků platí pro stav
před opravou; bez jména souboru jde o `src/components/home/HabitStrip.tsx`.
- [x] 1. **Větší, vzácná** (171): odchod na jinou záložku během přesunu (asi 1,5–1,9 s po odškrtnutí) → po návratu
  přesunutá dlaždice na ťuknutí nereaguje. `freezeOnBlur` pohled odpojí a konec animace se nikam nezapíše. Oprava:
  příznak „byl jsem pryč“ (úklid prázdného `useLayoutEffect`); po návratu srovnat všechny dlaždice animacemi délky 0,
  bez představení, i když se pořadí nezměnilo. Stejný příznak pokryje většinu 2 a 3.
- [x] 2. (214–228) Pás se srovná i ve chvíli, kdy je Home schovaný: ztratí se návrat na začátek a změna udělaná
  v Návycích se po návratu přehraje jako přesun. Zmeškaný návrat si pamatovat a udělat ho po návratu bez animace.
- [x] 3. (205) Po hotovém dni zůstanou dlaždice podržené (`held`); přidaný nebo odznačený návyk z Návyků se po návratu
  přehraje. Po návratu `held` zahodit bez představení.
- [x] 4. **Každý iPhone, nové s pásem** (264): ťuknutí na horní okraj displeje už nevyjede Home nahoru, na obrazovce jsou dva
  posuvníky se `scrollsToTop`. Oprava `scrollsToTop={false}` na pásu; totéž starší v `TrophyRoomPage.tsx` 231, 298, 385.
- [x] 5. **Opravit spolu se 4** (`HomePage.tsx` 307–325, 498–501): po tomhle vyjetí nahoru krystal spí a na světlo
  neodpoví. Oprava `onScrollToTop={() => setMoving({ gliding: false })}`.
- [x] 6. iOS (250–252): když na displeji leží jiný prst, `touching` zůstane a dlaždice neodejdou. Sledovat `changedTouches`.
- [x] 7. Android (258–261): po tažení zrušeném systémem zůstane `dragging`. V `onTouchStart` ho shodit.
- [x] 8. Android (281–284): po ubrání návyku zůstane řada odsunutá za koncem. Když je posun větší než zbytek řady, srovnat.
- [x] 9. Android (280, `HomePage.tsx` 648–649): tažení od samého kraje displeje pásem nehne. Záporný okraj patří na obal.
  Na telefonu opraveno; na Android tabletu tažení mimo střední sloupec dál pásem nehne (vědomě, ťuknutí funguje).
- [x] 10. (387–396, `HomePage.tsx` 411–419, `app/(tabs)/index.tsx` 115): rychlé druhé ťuknutí na týž návyk se neuloží, světlo
  ale vyletí. Nejdřív zjistit, jestli se návyk právě neukládá.
- [x] 11. TalkBack může číst dlaždice v pořadí uživatele, ne v tom viditelném. V emulátoru 2026-12-25 potvrzeno, že je
  systém v tomto pořadí předává → se čtečkou se zapisují v pořadí, ve kterém stojí (test). Poslech na telefonu chybí.
- [x] 12. Komentáře, které nesedí: `HabitStrip.tsx` 15–18 a 268, pravidlo 8 v průvodci Home (do opravy 1 neplatí při odchodu
  ze záložky), `habitListLogic.ts` 53–55, `HomeCustomizeSheet.tsx` 7 a 37.

Zbývá h).

**Typy zařízení (2026-12-25):** Android v emulátoru (malý telefon 360 dp, Pixel, tablet na výšku i na šířku): vykreslení;
na Pixelu i tři odškrtnutí rychle po sobě, tažení a ťuknutí na přesunutou dlaždici. iPad 11" v simulátoru: vykreslení,
odškrtnutí a odsun. Skutečný Android ani iPad ne.

### 11.7 Bod 6 – Deník víc jako deník

- [x] Text zápisu patkovým písmem (nový řez Fraunces Regular), karta jen s ikonou druhu a časem.

### 11.8 Bod 7 – průsvitná spodní lišta

- [x] Liquid Glass na iOS 26, jinde plná lišta; obsah pod ní prochází, reklama stojí nad ní.

### 11.9 Drobnosti

- [x] Klepnutí na aktivní záložku zavře detail, jinak vyjede nahoru.
- [x] „Spustit tutoriál znovu“ je klidné potvrzení (ověřeno: nic nemaže).
- [x] Síň trofejí ukazuje počet jen při hledání nebo filtru.
- [x] Hláška milníku: při velkém zápisu jmenovala nižší milník (3 XP zápisy denně) → jmenuje nejvyšší dosažený.

### 11.10 Zbývá před commitem / vydáním

- [ ] Prohlédnout na zařízení: světlý režim, prsteny trofejí, okno nové kapitoly, malý iPhone, Android, klávesnice v oknech, reklama nad lištou.
- [x] Nezávislá kontrola kódu E33b (2026-12-25, tři kontroloři: východ slunce, zvuky a lišta, trofeje a data). Žádný pád,
  zaseknutí ani dvojí XP. Opraveno: trofej za sérii mohla přijít až s další akcí; kontrola trofejí se přidávala k běžící;
  čekající kontrola se při zabití appky ztratila; zápis pokroku mohl trofej znovu zamknout; nedosažený cíl ukazoval 100 %;
  slunce po odznačení svítilo dál; německá věta v deníku se nevešla; odmítnuté ťuknutí v Návycích vibrovalo; zbytek zvuku
  po návratu do appky; zvuková relace iOS; ikona v pilulce lišty; ťuknutí na záložku pod panelem úrovně; dvě němé akce.
  Vědomě ponecháno: selhaný zápis posledního návyku vyčerpá oslavu dne; první sekunda po půlnoci v Návycích.
- [x] **Android: zvuky hrály i v tichém režimu** a zůstával po nich přehrávač, který může převzít tlačítko na sluchátkách.
  Petr 2026-12-25 souhlasil s vlastním modulem → `modules/selfrise-sounds`. Zkušební appka v emulátoru: normální režim
  hraje, vibrace a tichý režim nehrají nic, relace médií nevzniká.
- [ ] Totéž v release buildu pro Android (zvuky jsou tam zabalené v appce, R8) a poslech na skutečném telefonu.
- [x] **Sekání při odškrtávání** (Petr, video 2026-12-24): kontrola trofejí po každém XP ve frontě a se sdíleným čtením;
  jiskry jako jeden obraz; animace mimo strom obrazovky (panely s tlačítky chráněné); číslo „+N XP“ už nepřekresluje
  celou stránku. Simulátor, ostrý režim JavaScriptu: 12 rychlých odškrtnutí = 0–2 vynechané snímky, bez růstu.
- [x] **„0/5“ dvěma písmy** (Návyky, Deník, Cíle; na Domů a v Síni trofejí opravené už 2026-12-25): celé číslo je teď jedním
  písmem, hlídá `oneNumber.test.ts`. Nalezeno 2026-12-29.
- [x] **Barevná čárka při odznačení bonusu**: zbytek po závorce náhrady v recyklovaném pohledu; kotva štítku už nemá
  rozměr 0 × 0. Kolečko vybledne bez odrazu a ve své barvě.
- [ ] Nový vývojový build pro iPhone (část opravy sekání je nativní) a ověření na telefonu.
- [ ] Android: ověřit obdobu nativní části opravy.

### 11.11 Prohlídka celé appky proti krystalu (2026-12-25): 8,3 / 10

*Zdroj: 52 snímků (iPhone 17 Pro Max, světle i tmavě), pět nezávislých kritiků, hlavní nálezy ověřené v kódu.
Pohyb, zvuk a vibrace jen z kódu; Android, malé telefony, DE a ES tentokrát ne.*

**Zásada:** celá appka nemá zářit jako krystal, jinak zanikne. Pracovní obrazovky zůstávají klidné, krystalu se mají
vyrovnat **velké okamžiky**.

| Oblast | Body | | Oblast | Body |
|---|---|---|---|---|
| Krystal, pás návyků, východ slunce | 9–9,5 | | Návyky | 7 |
| Okno nové trofeje | 8,5 | | Deník | 6,5 |
| Nastavení, Nápověda | 8 | | Místnost trofejí | 6,5 |
| Cíle | 7,5 | | Stránka úrovní, psaní do deníku | 5,5 |
| Úvod | 7,5 | | Dokončená měsíční výzva | 5 |

**Nechat být:** Domů nahoře, detail cíle, kalendáře, Nastavení, Nápověda, tiché běžné akce.

**A. Chyby (Petr 2026-12-25: „zapiš plán a pust se do chyb“)**

Vážnější:
- [x] A1 Ťuknutí vedle psacího okna v Deníku smaže rozepsaný text.
- [x] A2 Popis návyku se mimo úpravy nikde neukáže.
- [x] A3 Splněný cíl má pět gratulací, ukáže se vždy ta samá.
- [x] A4 Uložení zápisu nezavibruje, zápis pokroku u cíle slabě nebo vůbec.
- [x] A5 Okno milníku série utne východ slunce; zvuk slunce může předběhnout obraz.
- [x] A6 Procento návyků na Domů počítá nedokončený dnešek.
- [x] A7 Tlačítko „Warm up“ je špatně čitelné.

Drobnosti:
- [x] A8 Domů: štítek „+0 XP“, legenda „Bonus“ bez bonusu, příliš bledé malé texty (i Úrovně a Trofeje).
- [x] A9 Deník: zamrzlá karta píše „chybí 3 zápisy“, limit 200 × 500 znaků, čísla v různé výšce, šev v pásu kalendáře, uříznutá záře plamene.
- [x] A10 Návyky: osmá barva a ikony v neúplných řadách, pozadí detailu.
- [x] A11 Cíle a výzva: kruh ukáže 100 % předčasně, „kg“ u knih, mezery ve formuláři, částka dvakrát, „= 8 books“, ukázková data výzvy.
- [x] A12 Křížek pro zavření odjíždí při posunu (detail návyku, historie, statistiky, úrovně, trofeje).
- [x] A13 Úvod: tmavý kruh za S, hvězdy přes text, barvy prstenů trofejí v závěru.
- [x] A14 Trofeje: dvě písma v jednom čísle, uříznutá cesta věrnosti, medaile letí k tlačítku, které na jiné záložce není.
- [x] A15 Pohyb a zvuk: zvuk kapitoly před obrazem, úroveň bez vibrace a pohyb u cílů při omezeném pohybu, zvuk po přeskočení trofeje.
- [x] A16 Výkon: slunce na oblouku kreslí naplno i v klidu, plamen běží i mimo obrazovku, Domů se hýbe i pod otevřeným oknem.

*Hotovo 2026-12-25, zatím bez commitu. Dva nezávislí kontroloři našli v opravách tři vážnější chyby (křížek na tabletu mimo
střed, XP milníku série před oknem, neuložená úprava zápisu) a drobnosti, všechno opravené. Celá sada testů prošla.
Obrazovky ověřené na simulátoru světle i tmavě; zvuky, vibrace a souběh oken zkusí Petr na telefonu.*

Vědomě ponechané: krystal na Domů pod otevřeným oknem běží dál (zastavení by bylo vidět, jde o vteřiny); zvuk úrovně může
přijít těsně před zvukem kapitoly; stránka úrovní odjede od svého krystalu a úvod končí na Návycích (řeší B1).

**B. Zvednutí (čeká na Petrovo slovo)**
- [x] B1 Krystal tam, kam patří: zrodí se na konci úvodu a čeká na Domů (dnes úvod končí na Návycích); rozzáří se a roztočí při nové
  úrovni; stránka úrovní otevře na živém krystalu a budoucí kapitoly nebudou šedá mlha.
  **Hotovo 2026-12-27, commitnuté 2026-12-28 (`8feadf8`)** (Petr 2026-12-25: „s maximálním úsilím pustit do B1“). Celá sada testů, `tsc` i lint
  prošly, první nezávislá revize našla 9 věcí a všech 9 je opravených.
  - [x] Závěr úvodu: krystal se zrodí, z návyku, cíle, vděčnosti a trofejí do něj vletí světla, vzplane a po posledním
    tlačítku přeletí na své místo na Domů (`EndingCrystal`, `useFarewell`, `crystalHandover`).
  - [x] Nová úroveň: krystal na Domů vzplane a jednou se otočí; dokončí-li tentýž návyk den, jde první zlato. Zlatý krystal
    má teplou záři, ne modrou.
  - [x] Stránka úrovní: nahoře velký živý krystal a řada šesti kapitol, nedosažené mají vlastní nerozsvícené obrázky.
  - [x] Simulátor iPhone 17 Pro Max: let na Domů ve světlém režimu, nový uživatel, vše přeskočeno, „How it all works“,
    omezený pohyb, stránka úrovní a nová kapitola v tmavém režimu, úroveň spolu s dokončeným dnem.
  - [x] **Průvodce** (2026-12-27, půjde ve stejném commitu): Home.md, Tutorial.md, Gamification-UI.md, Design-System.md
    a README krystalu.
  - [x] Opravy z revize vidět na simulátoru: první úroveň nového uživatele vzplane, připomínky se dají posunout. Rychlé
    ťukání po kapitolách hlídá test snímek po snímku (simulátor tak rychle neťukne).
  - [x] Celý úvod od prvního spuštění až na Domů (velký iPhone světle); malý telefon německy s velkým písmem včetně
    letu a stránky úrovní; let v tmavém režimu i při odjeté stránce Domů.
  - [x] Zkouška nových testů schválným rozbitím; přibyly testy letu, fází krystalu pod úvodem a štítku XP. Celá sada: 3 702.
  - [x] Nalezeno 2026-12-27 až na simulátoru a opraveno: v kroku 4 úvodu stál na Domů zmrzlý krystal; při odjeté stránce se
    let změnil v pouhé prolnutí; bílá skvrna kolem krystalu na konci letu; modrý oblak za zlatým krystalem; na bílé kartě
    přebíjely čekající kapitoly ty dosažené (teď z čirého ledu); u odškrtnutí „+62.5 XP“; štítek XP u prvního odškrtnutí
    dne vteřinu říkal „+00 XP“.
  - [x] Třetí kolo (2026-12-28): kritik nad čerstvými snímky dal 8/10 (závěr 8,5, nová úroveň 8,5, nová kapitola 8,5, stránka
    úrovní 8,5 světle a 8 tmavě, **tři kroky úvodu 6,5**), revize kódu bez překážky, jedna důležitá chyba. Opravit:
    - [x] Kroky úvodu: po výběru dlaždice nesmí zmizet otázka ani vybraná dlaždice. Méně místa pro slunce, nižší dlaždice,
      cíl se šesti nápady místo jedenácti (zbytek zůstává v Cílech), karta cíle s ikonou a „5 000“ psané jako na dlaždici.
    - [x] Neviditelný okraj tlačítka na klávesnici polyká ťuknutí na číslo cíle a „Make it yours“.
    - [x] Slunce prosvítá klávesnicí; text v jednořádkových polích sedí nízko; karta vlastního cíle těsně nad tlačítkem.
    - [x] Android: s klávesnicí se pole v úvodu nedá vytáhnout nad tlačítko (z kódu, před vydáním pro Android).
    - [x] Závěr: delší vděčnost vezme slunce; tytéž skutky třikrát (řada kroužků pryč); „See you tomorrow“ nad „Let's do this“.
    - [x] Připomínky: věta opakuje řádky pod sebou; časy podle hodin telefonu (12/24 h), i v Nastavení.
    - [x] Let: bílé tlačítko při odchodu zešedne přes kopec; ať odejde první.
    - [x] Stránka úrovní tmavě: čekající kapitola visí v prázdnu a záře zhasne jedním snímkem (filtr přes celý obraz).
      Zarovnání seznamu; milník ztlumit, když se člověk dívá na jinou kapitolu.
    - [x] Štítek „LEVEL UP“ bliká: pružiny bez zadané hmotnosti dostávají v Reanimated 4 hmotnost 4. Projít celou appku.
    - [x] Návyky: slova pod horní řadou uříznutá v půlce (i Deník, Cíle, Nastavení).
    - [x] Anglické texty jednotně jen s velkým prvním písmenem; kratší názvy cílů ve třech jazycích.
    - [x] Omezený pohyb: krystal na Domů si nechá světlo úvodu; nový tvar krystalu předběhne okno kapitoly o vteřinu.
    - [x] Čtyři zastaralé věty v průvodcích (Home 2×, Tutorial, Notifications); test na opakované najetí seznamu návyků.
    - [x] **Nalezeno cestou na simulátorech a opraveno:**
      - Každý návrat na záložku přehrál celý její nástup znovu (od 2026-12-05). Přepnutí je teď okamžité.
      - Android: hlavní tlačítko stálo pod klávesnicí ve všech formulářích (úvod, návyk, cíl, deník, zápis pokroku),
        o výšku stavového řádku; v kroku vděčnosti celé. Týkalo se nového vzhledu, tedy 7.1.0 před vydáním.
      - Malý telefon: pole, do kterého se psalo, zůstalo pod tlačítkem, když klávesnice přijela později.
      - Kroužek s úrovní zůstal napůl průhledný nad stránkou úrovní (React přepsal konec prolnutí starší hodnotou).
      - Detail cíle: nad ztmavenou stránkou zůstal světlý pruh u hodin. Pruh teď patří stránce (`PageTopBar`) a slova se
        pod ním rozplynou; totéž pod nadpisem obou formulářů, v trofejích, historii a statistikách deníku i v nápovědě.
      - Kurzor v polích úvodu byl na nebi modrý, na Androidu v celé appce tyrkysový.
      - **Série deníku po delší pauze:** tři nebo čtyři výpočty běžely naráz a pomalejší přepsal novější. Po čtyřech a víc
        dnech bez zápisu tak appka někdy ukázala sérii zamrzlou a nabídla záchranu čtyřmi reklamami, kterou pravidla
        neznají (nejvýš tři dny), a potom série zmizela. Výpočty jdou teď po jednom (`inTurn`), konec přijde hned;
        „Start fresh“ se nedá vzít zpátky a odměna za sérii vyplatit dvakrát.
      - Domů: slova pod horní řadou se rozplynou v barvě nebe (`homeSky.ts`), malé slunce v horní řadě je celé.
      - Síň trofejí: hledání zůstalo na Androidu pod klávesnicí a na iPhonu nebylo vidět, co našlo. Řádek vyjede nahoru.
      - Rovné uvozovky a apostrofy v textech všech tří jazyků (61 řádků) nahrazené tištěnými, hlídá test.
      - **Prázdné místo na konci stránek:** formulář návyku nebo cíle zavřený s otevřenou klávesnicí předal svůj posuvník
        (React Native je používá znovu) i s místem pro klávesy, 900 bodů, další otevřené stránce. Ta šla odsunout hluboko
        do prázdna a v Síni trofejí iPhone odvezl hledání za hodiny. Místo pro klávesy si teď každá stránka dělá sama, na
        obou systémech stejně (`useFieldReveal`), pole vyjede jedním pohybem spolu s klávesnicí. Hlídá test.
      - Oba formuláře: řada nápadů končila useknutá ve vzduchu vedle okraje okna, teď odjíždí pod okraj; s otevřenou
        klávesnicí stačí na nápad ťuknout jednou.
      - Políčka s lupou nebo počítadlem (název návyku a cíle, hledání v trofejích a v historii deníku): psaní začalo jen po
        ťuknutí přesně na řádek textu, okraj, lupa ani počítadlo nereagovaly. Teď patří psaní celé políčko (`FieldBox`).
      - Malý telefon: při psaní do karty se otázka úvodu uřízla v půlce pod popisky kroků. Teď se zmenší na jeden řádek.
      - Síň trofejí: počet nálezů ležel při hledání pod křížkem, teď stojí hned vedle nadpisu.
  - [x] Čtvrté kolo (2026-12-28 odpoledne), nezávislý kritik vzhledu: **8,5/10, celek na úrovni TOP 5 %** (závěr úvodu 9,
    nová úroveň 8,5, nová kapitola 8,5, stránka úrovní 9 světle a 8,5 tmavě); jen **tři kroky úvodu 8 = ještě ne**.
    Revize kódu: bez překážky, čtyři nálezy. Všechno opravené:
    - [x] Kroky úvodu: když člověk píše nebo si volbu upravuje, dlaždice ustoupí a karta stojí celá pod otázkou (dřív se
      vybraná bílá dlaždice šedě rozmazala pod okrajem). Karta čtvrtého kroku je široká jako seznam.
    - [x] Stránka úrovní: „← Back to Novice II“ u cizí kapitoly; kdo začíná, má svou kapitolu rozbalenou a šipku správně.
    - [x] Závěr: dlouhá vděčnost končí mezi slovy „…“ a uvozovkou; slunce je i nad otázkou na malém telefonu.
    - [x] Vlasová linka nad tlačítkem formulářů řezala písmena → slova se rozplynou i dole.
    - [x] Android: pole za tlačítkem po složení dlaždic; popis, který roste, vyjede s každým řádkem (i v obou formulářích);
      iPad se skutečnou klávesnicí vyhodil tlačítko ke stropu.
  - [x] Páté a šesté kolo (2026-12-28 večer). Kritik, čtvrtý pohled: 8,7; tři kroky úvodu 8,5 = ano, **formuláře a hledání
    7,5 = ještě ne**. Pátý pohled: **8,8, TOP 5 % ve všech šesti oblastech** (závěr 9, nová úroveň 9, kapitola 9, stránka
    úrovní 9, kroky 8,5, formuláře 8,5). Šestý, závěrečný pohled: **9 z 10, TOP 5 % ano**,
    ve všech šesti oblastech 9. Revize kódu: jeden skutečný nález (hláška o chybě), opravený. Opravené:
    - [x] Klávesnice je světlá nebo tmavá podle appky (dřív podle telefonu), v úvodu vždy tmavá; slunce zajde dřív, než přijede.
    - [x] Slova v jednořádkových polích stojí uprostřed políčka.
    - [x] Okno trofeje otevřené z hledání vyjelo za klávesnicí; historie deníku nechala poslední nálezy pod ní.
    - [x] Malý telefon: otázka úvodu zůstane po výběru na jednom řádku, stránka už neposkakuje; „Kurs beenden“ se vejde.
    - [x] Karta v úvodu jede po stejné křivce jako tlačítko, dřív ji tlačítko cestou přejelo. Dolů jede obojí pomaleji:
      tlačítko padalo rychleji než klávesnice a zapadlo za ni.
    - [x] Nový cíl: místo „— → — kg“ stojí bledě celý příklad („0 / 100 knih, asi 7,8 týdně“; u váhy 85 → 75 kg, ne 100).
      Řádek s týdenním tempem má místo od začátku, dřív první číslicí odsunul psané pole pod tlačítko.
    - [x] Cíle bez termínu: přehled neukazuje „0/0 v plánu“ (viděl by to každý hned po úvodu).
    - [x] **Android, pomalejší telefon:** obsah obou formulářů zůstal po otevření až o 25 bodů níž a psané pole pod
      tlačítkem. Slabina Reanimatedu (`entering` s posunem); všude nahrazeno součástkou `Arrive`, hlídá test celé appky.
    - [x] Android: po tlačítku Zpět šlo pole znovu otevřít až na druhý pokus. iPad: prázdná klávesnice.
    - [x] Historie deníku na malém iPhonu: „November 2026“ na jednom řádku, kalendář při listování neposkočí. Popisy druhů
      cíle se v němčině neusekávají.
    - [x] „Jetzt nicht“ v závěru jednou v asi deseti průchodech nezareagovalo. 38 ťuknutí za sebou prošlo, chyba v kódu
      nenalezena; stalo se to jen na simulátoru hned po startu testovacího nástroje. Příčina **neprokázaná** – všímat si na telefonu.
    - [x] Hláška „nepodařilo se uložit“: spodní lišta pod ní 6 s nebrala ťuknutí (chyba z dnešní výměny `entering`, chytila ji
      revize). Hlídá `problemNote.test.tsx`.
    - [x] Úprava cíle: smazané cílové číslo už neodsune pole pod prsty.
    - Prověřeno a neměněno: při úplně prvním otevření klávesnice po startu se tlačítko rozjede až o čtvrt vteřiny později.
      Kritik tipoval překreslení formuláře; pokus bez něj dopadl skoro stejně, appka stojí celá, než iOS klávesnici načte.
      Každé další otevření: opoždění asi jeden snímek. Změřeno jen na simulátoru.
    - Nápad kritika na doladění: dlaždice v úvodu zhasínat 0,06 s místo 0,12 s (skrz sklo karty chvilku prosvítají slova).
    - Neověřené pohledem: šířka 390–402 bodů (iPhone 17) – na další simulátor nebylo místo na disku, jen spočítané.
  - [x] Druhá nezávislá revize: kód a kritik vzhledu nad čerstvými snímky.
    **Jak to stálo 2026-12-27 večer:** oba kontroloři prošli (vzhled před opravami 7/10: závěr úvodu 6,5, nová úroveň
    8,5, nová kapitola 6,5, stránka úrovní 7,5). Nálezy jsou v kódu opravené, kromě vědomě vynechaných: klouzavý let krystalu
    z okna na Domů, světlo z odznaku do krystalu, slova u kořisti, velké součty. Ověřeno na velkém iPhonu (světlý i tmavý).
    Zbývalo (2026-12-28 hotové, necommitnuté):
    - [x] Malý telefon, krok 4 úvodu: karta zakryla řádek návyku. Příčina: když karta na okamžik zmizí a vrátí se, seznam
      přijde o místo navíc, sjede zpět a znovu už neodjel. Vyvolala to moje úprava kódu za běhu; uživatel by to potkal jen
      při novém načtení návyků po chybě úložiště. Opraveno v `HabitsListView`.
    - [x] Malý telefon, krok vděčnosti: „Jiná otázka“ stojí vedle podtitulku, pole začíná nižší a roste s textem, s klávesnicí
      jde všechno vytáhnout nad tlačítko a slova se pod hlavičkou rozplynou. Neviditelná ikona „Něco jiného“ opravená.
    - [x] Německý závěr i otázka na iPhonu SE se vejdou, i s největším běžným písmem. Uvozovky podle jazyka („…“, «…»).
    - [x] Testy závěru, letu, zrození a otevření Domů; všech 38 schválných rozbití chyceno.
    - [x] Průvodci a README krystalu dorovnané s kódem.
    - [x] Nalezeno cestou: po výběru dlaždice zůstala karta s číslem pod okrajem (stránka teď sama sjede), „Něco jiného“ po
      hotové dlaždici nepřineslo klávesnici, hotová dlaždice nechala klávesnici přes kartu a druhé ťuknutí na dlaždici
      smazalo napsaný text. 12 testů, 16 rozbití chyceno.
    - [x] Nalezeno cestou: při každém dalším startu (bez opony) Domů na okamžik tvrdilo „Nothing planned today“, dokud se
      návyky nepřečetly. Teď do té doby neříká nic (`planKnown`, `isLoading` platí od prvního vykreslení).
    - [x] Celá sada testů (3 980, všechny prošly), pak znovu kritik nad čerstvými snímky.
    - [x] Ukázat Petrovi návrhy B2 (krystal měsíce) a B3 (stránka psaní): `docs/proposals/` – poslané 2026-12-28; B2 schválil, B3 ne.
  - [x] Commit na jeho slovo: 2026-12-28 (`8feadf8`).
  - [ ] Petrův telefon: Nastavení → Restart Tutorial, nová úroveň, stránka úrovní.
  - **Pro příští nativní build** (na Petrovo slovo; dělá se s kontrolou Androidu před vydáním):
    - [ ] Reanimated: po zápisu Reactu znovu poslat hodnoty, které mezitím prošly zkratkou
      (`IOS_SYNCHRONOUSLY_UPDATE_UI_PROPS`). Pár řádků v `performOperations`, potřebuje záplatu knihovny
      (`patch-package`); nemá to ani 4.9.0. Dnes ošetřené jen u odznaku úrovně, kde to bylo vidět.
    - [ ] Android 11+: když stojící klávesnice změní výšku (číselník → písmena, otočení tabletu), systém to appce neřekne a
      tlačítko je do zavření klávesnice o kousek vedle. Z JavaScriptu to nejde, chce to nativní odsazení (window insets).
    - [ ] Android: jednou ze tří startů vývojového buildu hlásilo SQLite „shared object that was already released“
      (`getAverageGratitudesPerDay`, chyba zachycená, vrátí se 0). Emulátor má starý build z 22. 11.; ověřit v novém.
- [x] **B2 Krystal měsíce – Petr schválil 2026-12-28** podle `docs/proposals/b2-mesicni-krystal.jpg`: místo plochého zlatého
  kruhu vlastní fialový krystal, tvar podle hvězd výzvy, hvězdy do něj jedna po druhé vletí a rozsvítí ho. „Your months“
  v Síni trofejí, nedokončené měsíce bez světla. Zlatá zůstává jen hotovému dni. S tím i cíl: nejdřív se doplní pruh,
  pak přijde okno.
  **Stav 2026-12-29: HOTOVO, kritik 9 / 10 = TOP 5 %, commitnuté (`b08d2a8`)** (251 souborů testů, 4 029 testů, 49 schválných rozbití
  chyceno). Čeká Petrova zkouška na telefonu.
  - [x] 1 Ametystová barva živého krystalu (stejný krystal, jiné světlo), pojistka testem (`crystalHue.ts`, vlastnost `hue`).
  - [x] 2 Malé obrázky krystalů měsíce: pět tvarů podle hvězd, rozsvícené i bez světla (světlý a tmavý režim),
    `assets/crystal/month-*.png` ze skriptu `stills.mjs` (režim `month`).
  - [x] 3 Okno splněné výzvy: krystal vyroste bez světla, hvězdy výzvy do něj vletí a rozsvítí ho, s poslední vzplane,
    otočí se a zazní zvuk; teprve pak přibude nová hvězda. Nadpis „December, done“ (`MonthCrystal.tsx`; zrození sdílí
    s úvodem `src/components/crystal/useBirth.ts`).
  - [x] 4 Malý telefon a největší běžné písmo: okno se vejde celé, i se sérií, násobičem a krokem dolů.
  - [x] 5 Síň trofejí, police „Your months“: měsíce se skutečnými výsledky, ťuknutí otevře list měsíce, krystal se v něm
    otáčí prstem (`monthShelf.ts`, `MonthShelf.tsx`).
  - [x] 6 Cíl: nejdřív se doplní pruh a karta zůstane na místě, za 0,85 s přijde okno (`momentOpening.ts`, `useFinishing.ts`).
    Ověřeno na filmu. „Zpět“ do té doby okno odvolá – to hlídá jen test, robot tak rychle neťukne.
  - [x] 7 Omezený pohyb, tři jazyky, malý a velký telefon, světle a tmavě (dokončeno 2026-12-29 v simulátoru).
    - [x] okno trofeje na SE s velkým písmem: tlačítko **končilo pod okrajem** → opraveno (`trophyStage.ts`, test). Na velkém
      telefonu vypadá stejně jako dřív;
    - [x] cíl dokončený zápisem v detailu: okno zakrylo kroužek na 85 % → kroužek teď na změnu odpoví hned a doplní se celý
      (`Ring.tsx`, test); cíl dokončený snížením cílové hodnoty v pořádku;
    - [x] police jen s prvním, běžícím měsícem a list nesplněného měsíce;
    - [x] španělština, omezený pohyb (krystal rovnou svítí, nic neletí). Okno splnění přijde vždy až po nějakém odškrtnutí,
      hned po startu se samo neotvírá;
    - [x] Android: záře se podle zdrojů React Native neořezává (`setClipChildren(false)`, ořez jen mimo `visible`).
      **Naživo neověřeno**, patří do zkoušky Androidu před vydáním;
    - [x] do detailu dokončené výzvy krystal nepatří: ukázalo ho okno a trvalé místo má v Síni trofejí;
    - [ ] texty pro čtečku obrazovky nikdo neposlechl, jen jsou napsané a v testech.
  - [x] 8 Průvodci: Monthly-Challenges („Krystal měsíce“), Achievements, Goals, Design-System („Okno a tlačítko“, „Zpět tahem“),
    Tutorial, Home, `scripts/crystal-float/README.md`.
  - [x] 9 Nezávislý kritik a revize kódu nad snímky z malého i velkého telefonu (2026-12-29).
    - [x] Revize kódu: nic zásadního, tři drobnosti opravené (kroužek z nuly, záložní obrázek bez světla, ťuknutí po zavření).
    - [x] Kritik poprvé 8,3 / 10, „TOP 5 % až po opravě“. Opraveno: letící hvězda byla uříznutá, krystal byl na velkém
      telefonu malý, 5★ vypadal chudší než 4★, nedokončený měsíc nesl název „Erfolg freigeschaltet“, police nelákala
      na další krystal, věta o úrovni prozradila novou hvězdu předem, světlo na zemi bylo růžové.
    - [x] Podruhé **9 / 10, TOP 5 % ano**. Dodělané drobnosti: úlomky sousedních měsíců se nedotýkají, všechny měsíce jsou
      stejně vysoké, španělský název „Cumplidor de metas“.
    - Neposouzené: zvuk, dotek a plynulost na skutečném telefonu, Android.
  - [x] Nalezeno cestou, starší chyba: s velkým písmem na malém iPhonu skončilo tlačítko okna pod okrajem displeje a okno
    nešlo zavřít. Společný rám má teď tlačítko pořád na očích a obsah nad ním se posouvá.
  - [x] Nalezeno cestou, i v hotové B1: na iOS 26 je „zpět“ tah doprava odkudkoli, takže otočení krystalu doprava zavřelo
    stránku úrovní i Síň trofejí. Tam teď „zpět“ začíná do 44 bodů od levého kraje (`BACK_FROM_EDGE` v `app/_layout.tsx`,
    test). Vyzkoušeno oběma směry. `fullScreenGestureEnabled: false` nepoužívat: tah od kraje s ním v simulátoru nevrátil.
  - [x] Nalezeno 2026-12-29: okno, jehož obsah se jednou nevešel, se posouvalo dál, i když krystal ustoupil (rám počítal i místo,
    které si sám přidal; `windowFrame.test.tsx`). Klávesnice po uložení cíle nebo návyku stála ještě chvíli nad stránkou.
    Německy „XP verdient“ s malým písmenem.
  - „Ztracené klepnutí“ v simulátoru nebyla chyba appky: systém ruší jen první dotek po připojení robota (ověřeno záznamem
    dotyků, 13 z 13 dalších došlo).
  - Odchylky od schváleného obrázku, říct Petrovi: 4★ má 6. a 5★ 5. tvar krystalu (4. je štíhlý a vypadal chudší než
    3★; široký vějíř 5. tvaru je nejvyšší cena), police začíná nejnovějším měsícem, pod nadpisem okna je jen název výzvy.
- [x] ~~B3 Psaní do deníku jako čistá stránka~~ – **Petr 2026-12-28: necháme to, co máme teď.** Nestaví se.
- [x] **B4 Trofej se naklání pod prstem a leskne se – Petr schválil 2026-12-28**, styl zůstává. Až po B2.
  **Stav 2026-12-29: HOTOVO, kritik 9 / 10 = TOP 5 %, commitnuté (`49891ea`).**
  Skutečný telefon ani Android nikdo nezkoušel.
  - [x] 1 Mapa plošek prstenu ze stejného skriptu jako prsten (`render-crystal.py`; prsteny zůstaly bajt po bajtu stejné).
  - [x] 2 Světlo jen jako rozdíl proti klidu: v klidu je medaile přesně dnešní (`medalShine.ts`, test ho kreslí).
  - [x] 3 Náklon prstem, zhoupnutí na uvítanou, ve velkém okně pomalé houpání místo bílého pruhu (`TiltMedal.tsx`).
  - [x] 4 Viděno: list epické (světle), legendární (tmavě) a vzácné trofeje, velké okno světle i tmavě, omezený pohyb,
    stažení listu za medaili.
  - [x] 5 Průvodci: Achievements („Trofej v ruce“), Design-System („Náklon v prostoru a světlo přes obrázek“).
  - [x] 6 Nezávislý kritik a revize kódu, plná sada testů (254 souborů, 4 045 testů).
    - Kritik (nejdřív 8,7): na bílé záblesky vypadaly jako díry v prstenu, sklo nebylo vidět a odlesk při plném náklonu
      zmizel → světlý režim má vlastní míru, jiskra menší střed, medaile dostala hranu.
    - Revize kódu: žádný pád ani únik; světlo se zbytečně kreslilo už při příjezdu, výpočet jisker zrychlen, telefon bez
      podpory shaderu nespadne, šikmé stažení listu zase zavírá.
    - Plná sada: pružiny náklonu neměly hmotnost (knihovna doplní 4), medaile za prstem zaostávala.
  - Nalezeno cestou: odkloněná půlka zajížděla za vlastní stín (iOS); mezi slovy názvu trofeje byla úzká mezera.
  - Nápad na později: světlo podle náklonu telefonu (gyroskop) – potřebuje novou knihovnu a build.
- [x] **Červené křížky v kalendáři návyku → šedé kroužky (NE, zůstávají červené):** rozhodne se až na konec nad ukázkou „teď a potom“. Petrova obava:
  nebude to splývat? Ukázka na to musí odpovědět (světlý i tmavý režim, měsíc s mnoha vynechanými dny).
  - [x] Ukázka hotová 2026-12-29 (skutečné obrazovky, 18 vynechaných dnů): prázdný kroužek opravdu **splývá** s dny, které
    teprve přijdou. Doporučení: šedý křížek na šedém poli (`c.textMuted` místo `c.missed` v `dayLook.ts` a v malém týdnu
    `HabitCard.tsx`).
  - [x] Petr 2026-12-29: **zůstávají červené.** U šedých by nebylo vidět, že uživatel den vynechal, vypadalo by to jako by nic.
    (A šedý křížek na šedém poli se plete se značkou pauzy.) Znovu nenavrhovat.
- Další nápady kritiků: přesunuté do 11.12 A (památka na dokončený měsíc je hotová jako police v B2, křížky rozhodnuté).

### 11.12 Co opravdu zbývá (soupis 2026-12-29)

**Schválená stavba je hotová celá:** kapitola 11 a etapy E0–E26, E29, E31–E33. Petr zrušil části dne, čistou stránku psaní (B3)
a šedé křížky.

**A. Návrhy z prohlídky 2026-12-25, které se tehdy do plánu nezapsaly a Petr je neviděl.** Velké čtyři (B1–B4) předložené
byly, tyhle menší ne. Ověřeno v kódu 2026-12-29, že v appce nebyly. Pořadí = doporučení. **N1–N4 Petr schválil
2026-12-29 („Postav to“) a jsou postavené; N5–N10 na jeho slovo čekají.**
- [x] N1 **Návyky: týden a dnešek v jedné kartě**, „Today“ jen jednou. Dnešek je v řádku týdne velký kruh z dílků, za každý
  plánovaný návyk jeden v jeho barvě; vedle jedna věta. Pravidla: @technical-guides:Habits.md
- [x] N2 **Okno splněného cíle:** uzavře se v něm kruh cíle a XP se napočítá. Pravidla: @technical-guides:Goals.md
- [x] N3 **Deník:** po uložení vletí světlo zápisu do svého dílku ze tří, od čtvrtého na bod bonusové cesty; dílek
  i číslo dne se změní přesně s dopadem. Pravidla: @technical-guides:My-Journal.md
- [x] N4 **Cíl na 25 / 50 / 75 %:** světlo přejede po pruhu k zářezu, k tomu znatelnější vibrace. Navíc **každý zápis
  u cíle odpoví hned při ťuknutí** (číslo, pruh, světlo); uložení a XP jdou za ním. Pravidla: @technical-guides:Goals.md

  **Nezávislý kritik** (světlý i tmavý režim, malý a velký telefon, němčina, velké písmo; TOP 5 % = 9 / 10): N1 9,2 · N2 9,1 ·
  N3 9,0 · N4 8,9 s jedinou výhradou, že spodní okraj karty cíle skočil. Okraj teď jede s kartami pod ním (změřeno v záznamu:
  mezera 42 ± 1 px po celou dobu); s touhle opravou dal kritik N4 předem 9,1.

  **Chyby, které se při tom našly a jsou opravené** (většina byla v appce už dřív):
  - Okna hlásila XP podle pravidel, ne podle toho, co se připsalo: s násobičem 2× jen polovinu, u splněného měsíce také.
    Teď je číslo v okně přesně to, co po „Pokračovat“ odletí. Rozpis měsíce má řádek násobiče i milníku.
  - Východ slunce utnulo okno, které přišlo ze stejného ťuknutí (poslední návyk dne dokončil i měsíc). Okna na slunce čekají.
  - Dvě okna za sebou: druhé se otevřelo přes letící XP toho prvního. Počká, až jsou v odznaku. Skok přes víc úrovní má
    jedno oznámení místo několika a okno kapitoly jmenuje úroveň, na které člověk opravdu je (hlásilo 21, odznak 23).
  - Štítek LEVEL UP zakrylo další okno dřív, než šel přečíst; s omezeným pohybem nebyl (ani „−N XP“) vidět nikdy. Kapitola
    bez trofejí pustila XP trofeje, jejíž okno teprve přijde. Klávesnice mohla stát přes tlačítko pozdějšího okna.
  - S omezeným pohybem bliklo číslo cíle 6 → 5 → 6 i s pruhem a fajfka návyku přišla o chvilku později než zbytek karty.
    Teď se všechno změní v jednom snímku; stejně opravené úvodní kroky a všechna rolující čísla.
  - Deník: bonusová cesta ležela přes čáru pod sebou; texty ⭐ 🔥 👑 říkají, co se stalo a co je další; v němčině stejně vysoké
    dlaždice. Po zápisu, jehož světlo dopadlo, zůstane stránka stát (dřív odjela dolů k zápisu).
  - Cíl bez bonusu v okně XP vůbec nejmenoval. „Vzít zpět“ platí celou slíbenou dobu.

  Dvě kola nezávislé kontroly kódu; pořadí oken navíc prošlo 360 náhodnými sledy událostí a natočením v simulátoru, i s omezeným
  pohybem. Na skutečném telefonu N1–N4 zatím nikdo nezkoušel (oddíl C).

  *Známé a vzácné, bylo to i před N1–N4 (součty XP jsou vždy správně):*
  - [x] *(2027-01-01)* Dokončí-li návyk měsíc a jeho vlastních 25 XP zrovna přejde přes úroveň, zazní a vyjede štítek LEVEL UP pod otevřeným
    oknem měsíce. Oprava: počkat se štítkem, až se okno zavře (`reachLevel`).
    **Hotovo, a víc:** stejně čeká i pod tichým oznámením (leželo přesně přes něj) a pod sheetem; oznámení zas počká na štítek.
  - [x] *(2027-01-01)* Dvě trofeje z jednoho ťuknutí, jedna s oknem a druhá jen s tichým oznámením: okno řekne +200, odletí 300 a oznámení
    pak nepošle nic. Oprava: pouštět XP podle čísla trofeje, ne všechna najednou (`releaseHeld`).

  *Nápady, nic rozbitého:* tichá oznámení (běžná trofej, série 14 / 21 / 50 dní) se se zvukem vysunou i během východu slunce;
  mohla by počkat jako okna. A „+25 XP“ za samotné ťuknutí letí přes právě otevírané okno trofeje nebo měsíce z téhož
  ťuknutí; i na ně by okno mohlo počkat.
- [ ] N5 Návyky: barva návyku se při odškrtnutí jednou rozlije od prstu přes kartu (dnes karta jen zesvětlá).
- [ ] N6 Domů, statistika: sloupce při prvním zobrazení vyrostou, dnešní povyroste s odškrtnutím.
- [ ] N7 Domů: plamen série slabě osvítí svou kartu (protějšek ledu na zamrzlé).
- [ ] N8 Domů: nápověda „Slide along the arc…“ zmizí, až si ji člověk vyzkouší; „One small step a day“ pod nadpisem
  a „Pick one small step“ v kartě říkají ráno na jedné obrazovce totéž.
- [ ] N9 Deník: jeden list na den místo hromádky karet; tichá vzpomínka „před měsícem jsi napsal…“ *(v plánu od 2026-12-25)*.
- [ ] N10 Síň trofejí: zamčené epické a legendární jako nerozsvícený krystal *(v plánu od 2026-12-25)*.
- Později, chce novou knihovnu: světlo na trofeji podle náklonu telefonu.
- Deník (6,5) a Návyky (7) měly 2026-12-25 z hlavních záložek nejmíň. N1 a N3 mířily právě sem; celé stránky od té doby nikdo
  znovu nehodnotil.

**B. Potřebuje nový nativní build (na Petrovo slovo):**
- [ ] Vývojový build pro iPhone: nativní část opravy sekání (11.10).
- [ ] Reanimated: znovu poslat přepsané hodnoty (11.11, B1). Klávesnice na Androidu 11+ (tamtéž).
- [ ] Android: hlášení SQLite „already released“ a obdoba opravy sekání; 120 Hz nejdřív změřit na skutečném telefonu.

**C. Zkoušky na skutečných zařízeních (simulátor je neumí):**
- [ ] Petrův iPhone: B1, B2, B4, N1–N4, pás návyků, zvuky a vibrace, plynulost, zahřívání, baterie.
- [ ] Skutečný Android a vydávací build: zvuky, opona, záře krystalu, náklon trofeje, rychlost s 20+ návyky.
- [ ] iPad; čtečka obrazovky poslechem.

**D. Vydání 7.1.0:**
- [ ] Snímky do obchodů a text novinky (EN, DE, ES), kontrola deklarací soukromí, test pádu na iPhonu (`projectplan.md`).
- [ ] Sloučit `design-v2` do hlavní větve, buildy, odeslání; pak předat marketingu a srovnat D1 / D7.
- Až po vydání: povýšení Expa (E30).

---

### 11.13 První spuštění očima nového člověka (2027-01-01)

Nezávislý kritik prošel appku v simulátoru jako někdo, kdo si ji právě stáhl: **7 / 10** (první minuta 4, důvěra 4, návyky 8,
cíle 9, vzhled 9). Jeho zápisky Petr nechal smazat, co z nich plyne, je níž. Petr: „Dokážeš to všechno oprav a napravit?“ – kromě
vysvětlení zlatého krystalu (**krásný grafický bonus, nevysvětlovat**).

- [x] A Otázka na připomínky i cestou přes „How it all works“ (dřív se přeskočila navždy). @technical-guides:Tutorial.md
- [x] B Okna o datech až po úvodu, v klidu na Home; banner až po odpovědi (dřív se načítal pod oknem).
  @technical-guides:Startup-Orchestrator.md, @technical-guides:AdMob.md
- [x] C „100%“ se vejde do dlaždice detailu návyku; hledání v deníku a trofejích neusekává písmena.
- [x] D Cíl z úvodu má stejnou ikonu jako pak v Cílech (kniha místo školní čepice).
- [x] E Panel úrovně: pod ukazatelem čísla téhle úrovně, součet zvlášť, u násobiče důvod. @technical-guides:Gamification-UI.md
- [x] F Karta výzvy říká, co se počítá; warm-up bez hvězd; první výzva jen z návyků a deníku. @technical-guides:Monthly-Challenges.md
- [x] G „Hotovo“ na Home mluví o návycích, ne o celém dni.
- [x] H Texty bez „smart task reminder“, „Saved with an ad“, „you are growing stronger“, „Loyalty journey“.
- [x] I Stránka pravidel začíná krystalem (obrázek šesti tvarů); přibylo kombo trofejí; kratší bonus a hvězdy.
  @technical-guides:Help-Tooltips.md
- [x] J V úvodu pod prvním zápisem „Your words stay on your phone.“
- [x] Ověřeno v simulátoru (čistá instalace, druhý start) a nezávislou revizí startu: otázka nepřijde přes panel úrovně,
  rozdělaný úvod = okna první, stav souhlasu se stahuje už během úvodu.
- [ ] Na Petrovi (konzole AdMob → Privacy & messaging): zapnout „Do not consent“, zúžit seznam partnerů. App Review: napsat
  do poznámek, že se ATT ukáže po úvodu.
- Teď ne (větší nové funkce): připomínka u jednotlivého návyku, počet sklenic u návyku.

---

### 11.14 Druhý kritik prvního spuštění (2027-01-01 večer)

Nový kritik, stejné zadání, čistá instalace, o minulém testu nevěděl: **8 / 10** (minule 7). První minuta 9 (4), důvěra 6 (4),
návyky 9 (8), cíle 7 (9), vzhled 9 (9), úvod 8, Home 6, deník 8, odměny 7. Opravy níž jsou hotové s testy, necommitnuté.

Jasné opravy (ověřené na snímcích nebo v kódu):
- [x] „For you“ radí „Set a new goal“, i když cíl existuje (`recommendationEngine` ho nabízí při méně než 2 aktivních cílech)
- [x] Tempo cíle hned první den: „7 books a week so far / At this pace: Jan 6“ → ukázat až po několika dnech
- [x] Karta výzvy na Home: „Write entries of 33+ characters…“ → věta z detailu „Write entries with a real thought behind them“
- [x] „How it all works“ na konci úvodu: nad otázkou na připomínky věta, že stránka přijde hned po ní
- [x] „Only Read 10 pages left“ se čte jako počet stran
- [x] Deník slibuje +20 XP, s násobičem přijde +50
- [x] Půlka knihy jako milník (1.5, 4.5 books)

K rozhodnutí Petra:
- [x] Cíl na Home (dnes tam není vůbec a v „Customize Home“ nejde zapnout) → jeden nízký řádek pod návyky; noví lidé za něj nemají graf návyků (Petr 2027-01-01)
- [x] Nalezeno cestou: zářez na pruhu cíle zůstal po „Vrátit“ svítit (i v záložce Cíle) → opraveno; ověřeno v simulátoru, čistá instalace i světlý vzhled
- [x] Klidnější první večer (Petr: „rozhodně klidnější“): bonusová cesta, ⭐🔥👑 a sliby bonusu až po 3 dnech v řadě nebo čtvrtém
  zápisu. Výzva zůstává
- Kritik znovu chtěl vysvětlit barvu krystalu – **nevysvětlovat**, Petr rozhodl (11.13). Záloha deníku odložená.

### 11.15 Závěrečné projití celé appky (2027-01-02)
Na požádání Petra: všechny záložky, detaily, formuláře, historie a statistiky, trofeje, úrovně, pravidla a nastavení; velký iPhone
anglicky a německy, světle i tmavě, malý iPhone SE německy a španělsky. K tomu nezávislá revize posledního commitu (žádná vážná chyba).

Nalezeno a opraveno:
- [x] Řádek cíle: zpráva o milníku se na malém telefonu usekla; kroužek „Vrátit“ mizel skokem
- [x] Historie deníku: po napsání zápisu seděla nápověda „Hledat“ nízko (iPhone recykluje políčka)
- [x] „Enero De 2027“ → „Enero de 2027“ v historii deníku i v kalendáři cíle
- [x] List na psaní sliboval +20 XP, i když běžel násobič a přišlo +40
- [x] Španělský popisek v detailu návyku se lámal uprostřed slova („Cumplimien|to“)
- [x] Detail cíle španělsky: „i“ vedle čipu tempa vyčnívalo z karty
- [x] Nápověda v poli názvu nového cíle byla useknutá → kratší otázka
- [x] Statistika návyků: „Nejlepší den: po“ i u týdne s nulou splněných → „–“
- [x] Trofeje německy: jedno jméno místnosti (Trophäenhalle); popis „Blíží se“ se na malém telefonu vejde celý

Nejde ověřit v simulátoru, jen na Petrově telefonu: plynulost, zvuky, haptika. Android v tomhle projití nebyl.

### 11.16 Kámen pro každý měsíc a místnost „Your months“ (ukázka 2027-01-02) – staví se hned, do 7.1.0

**Proč:** police je jeden pás do strany (po 3 letech 36 krystalů, vidět je nejvýš posledních 60 výzev) a tvarů je jen 5,
takže kdo drží 5★, dostává pořád stejný krystal. Ukázka, podklady a návod: `scripts/crystal-float/months/`.

- [x] Popisek z jiného roku je „Dec 2026“ („Dec 26“ vypadalo jako den). Věta vysvětlující tvary se nepřidává (Petr).
- [x] **Kámen podle měsíce:** barva i vlastní výbrus; hvězdy dál určují, jak bohatý krystal je. Únor = dnešní ametyst.
- [x] Živý krystal (okno splněné výzvy, list měsíce) i malé obrázky; světlý i tmavý vzhled, nerozsvícené stavy, záře v barvě
      kamene. Diamantu a opálu obrys na světlém, tečky u tenkých hrotů pryč, granát a rubín víc od sebe.
- [x] Obrázky jako WebP (změřeno: PNG by přidalo asi 6 MB, WebP 1,6 MB; data tvarů asi 0,7 MB).
- [x] **Místnost:** v Síni trofejí posledních 6 měsíců a „všechny“; uvnitř roky pod sebou, mřížka 12 míst, „11 of 12“. Měsíce
      před instalací se nepočítají jako nesplněné. Načítat všechny výzvy, ne posledních 60.
- [x] Pravidlo barev v `technical-guides:Monthly-Challenges.md` přepsat (dnes fialová = měsíc).
- [ ] Krystal roku (skládá se ze splněných měsíců): jen nápad, nejdřív samostatná ukázka.

**Petr 2027-01-02:** postavit hned (ještě před vydáním). Pořadí: plán → náhled → nezávislý kritik a ladění → Petrovo
schválení náhledu → celá stavba → finální výsledek. Cíl: TOP 5 %, laťka je krystal na Home.

**Fáze 1 – náhled (bez zásahu do appky)**
- [x] 1.1 Kameny: diamant a opál čitelné na světlém, granát × rubín od sebe, tečky u tenkých hrotů pryč, každý kámen má
      povahu (ne jen odstín); všech 5 hvězd u všech 12, rozsvícené i nerozsvícené, tmavě i světle
- [x] 1.2 Místnost „Your months“, police v Síni trofejí (posledních 6 + „všechny“), list měsíce; malý i velký telefon
- [x] 1.3 Živý pohyb: krystal se točí a rozsvěcí ve své barvě
- [x] 1.4 Kritik (nezávislý, zápis výhrad do 11.17), úpravy, znovu kritik, dokud nebude aspoň 9 / 10
- [x] 1.5 **Petr schválil náhled 2027-01-02** – bez toho se do appky nesahá

**Fáze 2 – stavba**
- [x] 2.1 Tvary a barvy z `scripts/crystal-float/` do dat appky; společný kód pro úroveň, den i měsíc, Home beze změny
- [x] 2.2 Obrázky (WebP), změřit přírůstek velikosti
- [x] 2.3 Živý krystal: okno splněné výzvy, list měsíce; omezený pohyb; přehřátí programů předem
- [x] 2.4 Police a místnost: EN/DE/ES, čtečka, velké písmo, tablet, prázdný a první měsíc, všechny uložené výzvy
- [x] 2.5 Testy (každý s ověřením rozbitím), průvodci `Monthly-Challenges`, `Achievements`, `Home`
- [x] 2.6 **Velkolepý zrod kamene a gratulace při splnění výzvy (Petr 2027-01-02: „velkolepou animaci … aby měl
      uživatel krásný zrod krystalu a gratulace“).** Dosud: zrod uvnitř malé karty, tabulka XP a tlačítko od první
      vteřiny, gratulace nikde. Nově scéna přes celou obrazovku, jednou za měsíc:
  1. **Setmí se** – celá obrazovka tmavá (v obou režimech, jako u velké trofeje), žádná karta, žádné tlačítko.
  2. **Roste ve tmě** – velký kámen uprostřed, bez světla; pod ním v oblouku hvězdy výzvy.
  3. **Hvězdy ho rozsvěcují** – jedna po druhé, s každou víc barvy kamene v okolí, ťuknutí v ruce.
  4. **Nádech** – okolí potemní, kámen klesne a zhoustne (to už umí `CHARGE_S`).
  5. **Vzplanutí** – prstenec barvy kamene přes celou obrazovku, jiskry v jeho odstínech, otočka, zvuk a náraz.
  6. **Gratulace** – „Congratulations!“, pod tím měsíc a jméno kamene; chvíle klidu jen pro ně.
  7. **Odměna** – kámen vyjede výš, pod něj přijde výzva, hvězdy, XP a tlačítko.
  - Ťuknutí kdekoliv scénu dokončí hned (nikdo nečeká); omezený pohyb = rovnou hotová scéna se zvukem.
  - Jeden krystal, který se jen posune – žádné střihy mezi dvěma; prstenec a jiskry bez překreslování stránky.
  - Kámen se jmenuje až po vzplanutí (jméno by ho prozradilo).
  - **Postaveno a vyladěno** (kritik 7,9 → 8,6 → **9,0, „TOP 5 %: ano“**): zárodek a růst po hvězdách, tma před
    vzplanutím, vlastní zvuk `birth` (3,2 s) a sílící vibrace, druhý prstenec po zemi, odměna jedno po druhém.

**Fáze 3 – dokončení**
- [x] 3.1 Simulátor iPhone SE + Pro Max, Android emulátor, světle i tmavě, EN/DE/ES
- [x] 3.2 Kritik nad hotovou appkou, opravy; nezávislá kontrola kódu (9 nálezů, všechny opravené); všechny testy
  - Ověřeno: iPhone SE (EN, největší písmo, omezený pohyb, předčasné ťuknutí, 1★ a 5★; ES 5★), Pro Max (DE), Android (EN, Zpět)
  - **Neověřeno:** tablet. Na skutečném iPhonu to zkusil Petr (2027-01-02: vypadá dobře a funkčně); skutečný Android ne
- [x] 3.3 Předloženo Petrovi: viděl animaci na webu i na iPhonu („vypadá dobře a funkčně“), commitnuto na jeho slovo 2027-01-02

**Co teď funguje a nesmí se pokazit:** krystal úrovně a zlatý krystal na Home (pixel od pixelu stejné), okno splněné výzvy
(pořadí hvězdy → světlo → zvuk), police a listy uložených měsíců, zahřívání programů při startu.

### 11.17 Kameny a místnost: posudky kritika (2027-01-02)

**První posudek: 8,1 / 10** (kameny 8, místnost 8,5, police 7,5, list 8,5, okno 8, světlý vzhled 7,5). Obava „dlouhý nudný
pás“ vyřešená (3 roky = asi 3 obrazovky). Safír, ametyst, opál a diamant na 5★ výborné. Opravit v náhledu:

- [x] K1 Zelené a modrozelené kameny na 1–2★ vypadají jako kaktus (tupý sloup, dvě zvednuté ruce, stopka)
- [x] K2 Obíhající střípky 4★ na malých obrázcích přesahují k sousedům
- [x] K3 Hvězdy na bílé mají kontrast 1,8 : 1; zhasnuté taky málo
- [x] K4 Běžící měsíc pozná jen barva názvu (lednová červená = chyba); čtečce chybí kámen, hvězdy a stav
- [x] K5 Granát: oranžové části ho kalí, zhasnutý vypadá jako čokoláda
- [x] K6 Měsíční kámen vypadá jako sádra, modré kusy jako cizí; na světlém se plete s diamantem
- [x] K7 Tyrkys 4★ vypadá jako list
- [x] K8 Stejný měsíc a stejné hvězdy za rok = stejný obrázek → proměnit podle roku (pozor na velikost)
- [x] K9 „Full year“ zlatě (zlatá = hotový den) → neutrálně
- [x] K10 Okno prozradí kámen dřív, než se rozsvítí; „Challenge complete“ a „January, done“ říká totéž
- [x] K11 Dotykové plochy „See all“ a Zpět na 44
- [x] K12 Drobnosti: věta u běžícího měsíce, záře opálu v obou vzhledech, zhasnutá semínka na světlém
- [x] K13 **Kámen dorazí:** při první návštěvě místnosti po splnění je místo ještě tmavé, pak se rozsvítí a barva přejede
      po sousedech; jednou, s jednou haptikou, při omezeném pohybu rovnou svítí

**Druhý posudek: 8,8 / 10** (list a okno 9,1, místnost 9). Opraveno: natočení 1–2★ podle kamene, střípky na malém obrázku
4★ úplně pryč (obíhají jen u živého), štítek čtečky u budoucích měsíců, vlna při příchodu kamene jde za krystaly a soused
se rozsvítí ve chvíli, kdy kolem něj projde, 5★ mění po letech odstín velkých předních kusů, měsíční kámen na světlém.

**Třetí posudek: 9,0 / 10**, „dosahuje TOP 5 % a může se ukázat Petrovi“. Dodělané drobnosti: akvamarín 2★, vlna
nerozsvěcí vzdálené a nesplněné měsíce. Do stavby: diamant 5★ se po letech liší jen málo; živý měsíční kámen má na
světlém z některých úhlů tmavší plošky; plynulost jde posoudit až na telefonu.

Řešení, které přejde do appky: 1–2★ tupých kamenů mají vlastní sestavu z jednoho kořene; malý obrázek 4★ je bez
obíhajících střípků; podoba se mění podle roku (druhá strana s prohozenými odstíny, zrcadlení) a opakuje se až po
čtyřech letech. Obrázků je 2× víc: lit 120 + nerozsvícené 240; velikost změřit ve fázi 2.2.

### 11.18 Karta „Your habits“: rok jako dvanáct měsíců (Petr 2027-01-02)

Petr: rok je chaotický a nepřehledný. Kritik dal kalendáři odstínů 3 / 10. Petr schválil návrh z webu: „postav měsíční
sloupce a Year novým uživatelům schovej“. Pravidla: @technical-guides:Home.md → „Statistiky návyků“.

- [x] Pravidla měsíců (`yearlyOverviewLogic.ts`), kreslení (`YearMonths.tsx`), texty EN/DE/ES, testy ověřené rozbitím
- [x] Rok se nabízí od 31 dní dat
- [x] Starý kalendář odstínů, jeho stupně barev a texty pryč; průvodci Home a Habits doplnění
- [x] Kontrola: simulátor iPhone SE (ES, tmavě, největší písmo), prohlížeč (EN/DE/ES, světle i tmavě, 320 bodů). Kritik
      8,5: první ráno měsíce, čtečka, součty s bonusy, rok u „Od…“ – všechno opravené s testy
- [x] Petr: „tohle se mi líbí“, commitnuto na jeho slovo 2027-01-02

## Příloha A – původní zadání (vzkaz z jiného chatu Claude, 2026-10-22)

**ÚKOL:** Posunout vizuální kvalitu a pocit z appky SelfRise na „premium" úroveň. Žádné změny
funkcí ani logiky, jen vzhled a pohyb.

**KONTEXT**
- Appka je živá na iOS i Androidu (Expo/React Native, EN/DE/ES, světlý i tmavý režim, AdMob reklamy).
- Dnes vypadá obecně: systémové písmo, základní paleta, ploché karty s malým zaoblením, animace jen místy.
- Cíl: aby celek působil jako jeden promyšlený svět, plynulý a „hmatatelný", ne jako sada obrazovek.
- Referenční snímky jsou inspirace pro POCIT. Nekopírovat jejich písmo, obrázky ani rozvržení.
- Značka: laskavý průvodce, ne trenér s píšťalkou. Klidné, teplé, odměňující. Logo je krystalové „S" v indigu.

**PRINCIPY**
1. Jeden systém, ne úpravy po obrazovkách. Barvy, mezery, zaoblení, stíny, písmo i časování pohybu žijí na jednom místě jako tokeny. Nic natvrdo.
2. Písmo má povahu. Jeden výrazný font na nadpisy, jeden čistý na text. Hierarchie čitelná na první pohled. Diakritika EN/DE/ES a dlouhá německá slova.
3. Povrchy mají hloubku. Měkké vrstvy, větší zaoblení, jemné přechody, tenké okraje, střídmé stíny. Stejné na iOS i Androidu, žádné nativní „glass", jen gradient, průsvitnost a okraj. Dost místa kolem prvků.
4. Barva je omezená. Malá paleta, výrazný přechod jen pro to hlavní (tlačítko, pokrok, oslava). Světlý i tmavý režim, kontrast WCAG AA.
5. Pohyb dává smysl. Nic neskáče, každá změna stavu animovaná. Postupný náběh (krátké zpoždění, krátká vzdálenost). 150–400 ms, pružiny u věcí, kterých se dotýkáš. Stisk = mírné zmenšení + haptika. Čísla a ukazatele se plynule plní. Oslava jen k opravdovým momentům. Max jeden „hlavní" pohyb na obrazovku.
6. Plynulost je pravidlo. Animovat jen transform a průhlednost, na UI vlákně (Reanimated). Žádný těžký blur v seznamech. Skia jen pro výjimečné prvky. 60 fps i na slabším Androidu.
7. Nic se nesmí rozbít. Snížený pohyb, dynamická velikost písma, místo pro banner, prázdné/načítací/chybové stavy, texty ve všech třech jazycích.
8. Osobní tón. Pozdrav podle denní doby, vlídné texty. Nic nového bez schválení.

**POSTUP:** 1. audit → 2. směr + plán, ČEKAT NA SCHVÁLENÍ → 3. základ (tokeny a fonty,
jen sjednocení) → 4. pilot jedné obrazovky (Petr natočí záznam ze simulátoru) → 5. další
obrazovky po jedné, malý commit, testy zelené.

**ZAKÁZÁNO:** měnit logiku, data, reklamy, analytiku, navigaci nebo funkce. Těžké závislosti
bez zeptání (stačí Reanimated, Skia, gradienty, haptika, případně font a blur). Kopírovat cizí
design, písmo nebo obrázky.

**HOTOVO, KDYŽ:** pilot plynulý, jednotný, jasně posunutý ve světlém i tmavém režimu.
Nejdelší německé texty se vejdou, funguje snížený pohyb. Testy projdou, přiložené před/po.
