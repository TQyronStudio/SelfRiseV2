# Zvuky SelfRise – jedna rodina: teplá skleněná marimba

Osm zvuků z jednoho nástroje v jedné malé světlé místnosti, stereo, všechny v C dur pentatonice
(C D E G A) – kterékoli dva se smějí překrýt a ladí spolu (např. hotový den + nová úroveň).
Vyrábí je `scripts/synth-sounds.py` (numpy + `afconvert`; hlasitost měří `ffmpeg`), slovník okamžiků je
v `src/constants/feel.ts`, přehrávač v `src/services/feelService.ts`.

| Soubor | Kdy zní | Gesto | Nástupy tónů (ms) | Délka | Hlasitost | Špička |
|---|---|---|---|---|---|---|
| `boost.m4a` | zapnutí násobiče XP | kvinta nahoru | 0, 90 | 1,1 s | −19,0 LUFS | −7,2 dBFS |
| `celebrate.m4a` | okno velké trofeje, okno série deníku | krok a otevřená tercie | 0, 140 | 1,7 s | −18,0 | −6,2 |
| `chapter.m4a` | nová kapitola úrovní (5× za život účtu) | přes oktávu, na konci třpyt | 0, 110, 220 | 2,8 s | −18,0 | −6,0 |
| `birth.m4a` | zrod kamene měsíce: splněná výzva (1× za měsíc) | běh nahoru, na vzplanutí hluboký akord, pak třpyt | 0, 120, 240, 360 | 3,2 s | −17,1 | −5,0 |
| `complete.m4a` | dosažený cíl | akord, který se usadí | 0, 120 | 2,0 s | −18,0 | −4,8 |
| `dayDone.m4a` | hotový den | východ slunce: tři „smýkané“ tóny | 0, 190, 380 | 1,9 s | −20,0 | −9,7 |
| `levelUp.m4a` | nová úroveň | krátký krystalový běh nahoru | 0, 80, 160 | 1,25 s | −18,5 | −7,7 |
| `check.m4a` | odškrtnutí návyku, **jen když si to uživatel zapne** | tiknutí | 0 | 0,24 s | −31,1 (nejhlasitějších 400 ms) | −16,1 |

- Předchozí sada (4 mono tóny) měla stejným měřením −26,7 až −28,3 LUFS, špičku −14 dBFS.
- Přehrávač hraje vše na 0,5 (−6 dB); poměr hlasitostí mezi zvuky je už v souborech.
- **Nástupy tónů a vibrace patří k sobě:** změníš-li `SOUNDS` ve skriptu, změň `SOUND_ONSETS_MS` a vzory
  v `feel.ts` (test hlídá, že klepnutí padne na tón).
- Hlavní tón je v obou kanálech stejný, rozladěný je jen tichý doprovod: s celým rozladěným tónem se
  zvuk na telefonu s jedním reproduktorem částečně vyrušil (změřeno). Sloupec „in mono“ skriptu to hlídá.
- Měření hotových souborů: `python3 scripts/synth-sounds.py --measure`. Poslech na Macu:
  `afplay assets/sounds/chapter.m4a`.
- Zvuky jsou navržené podle čísel (hlasitost, spektrum, obálka), **ne podle sluchu** – rozhodne poslech na telefonu.
- Ztlumený telefon = žádný zvuk (`playsInSilentMode: false`).
