# AdMob Integration Technical Guide

**SelfRise V2 - Advertising System Documentation**

*Last Updated: 2027-01-02*

---

## 🚨 CURRENT STATUS

**Active Ad Unit IDs**: ✅ **Automatic per build type** — no manual step needed

`src/components/ads/AdBanner.tsx` and `src/services/adService.ts` both select the ad unit ID via
`__DEV__`: development builds (`npm start`, `eas build --profile development`) use Google **test**
IDs (always fill, safe to tap without an "invalid traffic" ban risk); release builds (`eas build
--profile preview/production`) automatically use the real **production** IDs. There is **no
"replace test IDs before submission" step** — the switch already happens at build time.

**Pre-submission check is therefore just verification, not editing**: confirm a `preview`/
`production` EAS build actually serves production ad unit IDs (e.g. check AdMob dashboard
impressions on a TestFlight/Internal Testing build), not a code change.

---

## Table of Contents

1. [Overview](#overview)
2. [AdMob Account Structure](#admob-account-structure)
3. [Application IDs](#application-ids)
4. [Ad Unit IDs](#ad-unit-ids)
5. [Banner Placements](#banner-placements)
6. [Rewarded Ads System](#rewarded-ads-system)
7. [Implementation Guidelines](#implementation-guidelines)
8. [Testing](#testing)
9. [Localization](#localization)

---

## Overview

SelfRise V2 integrates Google AdMob for monetization through:
- **Banner Ads**: Display advertising on key screens
- **Rewarded Ads**: User watches ad to restore journal streak (WarmUp system)

**Package**: `react-native-google-mobile-ads`
**Platforms**: iOS + Android
**AdMob Console**: [AdMob Dashboard](https://apps.admob.com/)

---

## AdMob Account Structure

```
📱 SelfRise V2 AdMob Account
│
├─ 🍎 iOS Application
│  ├─ App ID: [iOS_APP_ID]
│  ├─ Banner Ad Unit: [BANNER_UNIT_ID]
│  └─ Rewarded Ad Unit: [REWARDED_UNIT_ID]
│
└─ 🤖 Android Application
   ├─ App ID: [ANDROID_APP_ID]
   ├─ Banner Ad Unit: [BANNER_UNIT_ID]
   └─ Rewarded Ad Unit: [REWARDED_UNIT_ID]
```

**Note**: Ad Unit IDs are cross-platform and can be shared between iOS and Android.

---

## Application IDs

### Production IDs

| Platform | App ID | Bundle/Package ID | Status |
|----------|--------|-------------------|--------|
| **iOS** | `ca-app-pub-2983534520735805~8056003193` | `com.petrturek.selfrise` | ✅ Active |
| **Android** | `ca-app-pub-2983534520735805~5721661502` | `com.petrturek.selfrise` | ✅ Active |

### Test IDs (For Development)

| Platform | Test App ID |
|----------|-------------|
| **iOS** | `ca-app-pub-3940256099942544~1458002511` |
| **Android** | `ca-app-pub-3940256099942544~3347511713` |

**Configuration Location**: `app.json` → `expo.plugins`

The bundle/package ID changed on 2026-01-17 (it was `com.turage.SelfRiseV2`), five days after the ad units were made. In the
AdMob console both apps must be linked to the store listing of `com.petrturek.selfrise`.

---

## Ad Unit IDs

### Banner Ad Units

**Purpose**: Standard banner advertising displayed across multiple screens

| Environment | Platform | Ad Unit ID | Size | Status |
|-------------|----------|-----------|------|--------|
| **Production** | iOS | `ca-app-pub-2983534520735805/2803676517` | 320x50 (Standard) | ✅ Active in release builds (`!__DEV__`) |
| **Production** | Android | `ca-app-pub-2983534520735805/1782416491` | 320x50 (Standard) | ✅ Active in release builds (`!__DEV__`) |
| **Test** | iOS | `ca-app-pub-3940256099942544/2934735716` | 320x50 | ✅ Active in dev builds (`__DEV__`) only |
| **Test** | Android | `ca-app-pub-3940256099942544/6300978111` | 320x50 | ✅ Active in dev builds (`__DEV__`) only |

**Supported Banner Sizes**:
- **Standard** (320x50) - Default for most screens
- **Large** (320x100) - Optional for prominent placements
- **Medium Rectangle** (300x250) - Optional for content-rich screens

---

### Rewarded Ad Units

**Purpose**: User watches full ad to restore journal streak (WarmUp system)

| Environment | Platform | Ad Unit ID | Reward | Status |
|-------------|----------|-----------|--------|--------|
| **Production** | iOS | `ca-app-pub-2983534520735805/2719065972` | 1 Streak Restore | ✅ Active in release builds (`!__DEV__`) |
| **Production** | Android | `ca-app-pub-2983534520735805/5557832361` | 1 Streak Restore | ✅ Active in release builds (`!__DEV__`) |
| **Test** | iOS | `ca-app-pub-3940256099942544/1712485313` | 1 Streak Restore | ✅ Active in dev builds (`__DEV__`) only |
| **Test** | Android | `ca-app-pub-3940256099942544/5224354917` | 1 Streak Restore | ✅ Active in dev builds (`__DEV__`) only |

**Reward Logic**: See [WarmUp System Documentation](#rewarded-ads-system)

---

## Banner Placements

### Active Banner Locations

| Screen | Location | Banner Size | Visibility | Status |
|--------|----------|-------------|------------|--------|
| **Home Screen** | Bottom (above tab bar) | 320x50 | Always | ✅ Production |
| **Habits Screen** | Bottom (above tab bar) | 320x50 | Always | ✅ Production |
| **Journal Screen** | Bottom (above tab bar) | 320x50 | Always | ✅ Production |
| **Goals Screen** | Bottom (above tab bar) | 320x50 | Always | ✅ Production |
| **Settings Screen** | Bottom (above tab bar) | 320x50 | Always | ✅ Production |
| **Trophy Room** | Bottom | 320x50 | Always | ✅ Production |
| **Journal History** | Bottom | 320x50 | Always | ✅ Production |
| **Journal Statistics** | Bottom | 320x50 | Always | ✅ Production |
| **Goal Detail** | Bottom | 320x50 | Always | ✅ Production |

**Design Guidelines**:
- ✅ **Safe Area**: All banners respect safe area insets
- ✅ **Non-Intrusive**: Banners don't block primary content or CTAs
- ✅ **Theme-Aware**: Banner container adapts to Light/Dark theme
- ✅ **Minimal Spacing**: Only 4px vertical padding to preserve screen space
- ✅ **Fixed Positioning**: Banner stays at bottom, content scrolls above
- ❌ **No Overlap**: ScrollView has 80px bottom padding to prevent content overlap

**Component**: `src/components/ads/AdBanner.tsx`

**Implementation Status**: ✅ Banner component created and integrated into all major screens (ad unit ID auto-switches by build type — see [Current Status](#-current-status))

---

### Banner Placement Rules

All banners follow the same consistent pattern:
- **Position**: Fixed at bottom using absolute positioning
- **Display**: Visible, EXCEPT while a sheet or a composer is open (see below), during the first-day guide,
  in marketing demo mode and while the banner waits for a retry
- **Content Padding**: ScrollView/FlatList has 60-80px paddingBottom to prevent content overlap
- **Container Style**: Background matches theme (colors.backgroundSecondary)

#### Screen-Specific Notes:

1. **Tab Screens** (Home, Habits, Journal, Goals, Settings):
   - Banner appears above the tab navigation
   - SafeAreaView with edges={['bottom']} ensures proper spacing

2. **Modal Screens** (Journal History, Journal Stats, Goal Detail, Trophy Room):
   - Banner appears at absolute bottom of screen
   - Content scrolls above the banner

### 🚨 No banner under a sheet or composer (release audit 7.1.0)

**Rule:** while any bottom sheet (`BottomSheet` in `src/components/ui/sheets.tsx` — every action sheet,
confirm sheet, the journal composer, notification settings…), the habit / goal composer or the level panel
(`LevelPanel` — its dim covers the banner's room, 2026-12-23) is open, the
banner is NOT drawn. The sheet takes the banner's room back and sits at the bottom edge.

**Why:** the sheets' buttons (Save, Create, Delete) sat ~15 pt above the ad. AdMob's placement policy
forbids ads right next to interactive elements because of accidental clicks
(https://support.google.com/admob/answer/6275345) — the account can be limited for it.

**How:** `src/components/ads/bannerGate.ts`
- `useHoldBannerOff()` — a sheet/composer calls it while mounted; counted, so stacked sheets stay correct.
- `useBannerHeldOff()` — `AdBanner` returns `null` while any sheet holds it off (unmounted, never
  hidden with opacity — hiding an ad is a policy breach of its own).
- `insetWithoutBanner(bottomInset)` — hosts pass a `bottomInset` that INCLUDES `AD_BANNER_ROOM` (60);
  the sheet subtracts it, so on stack screens only the safe-area part remains.
- On the five tabs the tab bar floats over the page: the banner's strip stands at `bottom: bar` (never 0,
  it would be covered by the bar) and both numbers come from `useTabPageInsets()`
  (`technical-guides:Design-System.md`, "Spodní lišta nad obsahem").

```tsx
// ✅ CORRECT – a new kind of bottom panel
function MyPanel({ bottomInset }) {
  useHoldBannerOff();
  const inset = insetWithoutBanner(bottomInset);
  …
}
// ❌ WRONG – the panel's buttons end up right above the ad
function MyPanel({ bottomInset }) { … paddingBottom: bottomInset … }
```

**Not before the consent is known (2027-01-01):** `AdBanner` also waits for `useAdsAllowed()`
(`src/services/adsAllowed.ts`). Until then it used to request its first ad while the consent window was still up.
`finalizeAdsAndDiagnostics()` sets it after `mobileAds().initialize()` from `AdsConsent.getConsentInfo().canRequestAds`
(true outside the EEA and after any answer, a refusal included; an unreadable state counts as true), and the
Privacy Settings form sets it again. `false` = a form is due and could not be shown: no banner until the next start asks.
Tests: `adsAllowedBanner.test.tsx`, `adConsentService.test.ts`. Rewarded ads are only ever started by the user.

Prefer `BottomSheet` for any new panel — it does this already. Test:
`src/components/ads/__tests__/bannerGate.test.ts` (also checks that `BottomSheet`, both composers and
`AdBanner` stay wired).

The journal tab additionally hides the banner while the keyboard is visible (`app/(tabs)/journal.tsx`).
The problem note keeps its "Try again" button `space.xl` above the banner (`ProblemNote.tsx`).

---

## Rewarded Ads System

### WarmUp System Integration

**User Flow** (from migration E11c, 2026-11-25 – no window, the rescue sits on the card):
```
User misses a day of journal entries → the streak freezes
   ↓
Home's streak card turns icy: one snowflake per missed day (max 3),
"Warm up (0/2)" and a quiet "Start fresh"
   ↓
User taps "Warm up" → one rewarded ad plays
   ↓
Full view: ONE missed day is paid (snowflake → sun); the shared streak refreshes
at once (Home and the Journal show the same state)
   ↓
Last day paid → the flame cracks the ice and catches (no success window)
```
Ad closed early / no ad available / ad error → a calm note above the tab bar
(`ProblemNote`) with "Try again"; the streak stays frozen and safe.

**Technical Implementation**:
- **UI**: `src/components/home/JournalStreakCard.tsx` (`WarmUpControls`)
- **Logic**: `src/hooks/useStreakWarmUp.ts` (shared with the Journal from E12; tested)
- **Service**: `src/services/adService.ts`
- **Storage**: `SQLiteGratitudeStorage.applySingleWarmUpPayment()` (1 ad = 1 day, table `warm_up_payments`)
- **Reward**: 1 missed day paid per fully watched ad

**XP Integration**:
- Watching ad does **NOT** award XP (prevents abuse)
- Streak restoration is the only reward
- User still needs to complete 3 entries today to maintain streak

---

### Rewarded Ad Flow

```typescript
// useStreakWarmUp().watchAd() — one ad at a time (a ref guard)
const ad = await adService.showRewardedAd();
if (!ad.rewarded) { showProblem({ message, retry }); return; }   // nothing paid
const payment = await actions.applySingleWarmUpPayment();          // 1 day
if (payment.isFullyWarmed) await finish(); // verify; a leftover day is fixed quietly
else await actions.refreshStats();         // shared state: the Journal sees it too
```

**Error Handling**:
- Ad failed to load → Show retry option
- Ad dismissed early → No reward, allow retry
- Network offline → Graceful fallback message

**Localization**: All error messages and UI text support EN/DE/ES

**Implementation Status**: ✅ Rewarded ads fully implemented (ad unit ID auto-switches by build type — see [Current Status](#-current-status))
- `src/services/adService.ts` - Rewarded ad service with preloading
- `src/components/home/JournalStreakCard.tsx` + `src/hooks/useStreakWarmUp.ts` - Integration point
- Translation keys added for all ad-related errors (EN/DE/ES)

---

## Implementation Guidelines

### Package Installation

```bash
npm install react-native-google-mobile-ads
```

### 🔒 VERZE JE ZAMČENÁ NA `16.0.2` — NEUPGRADOVAT BEZ OVĚŘENÍ

V `package.json` je verze **bez stříšky** (`"16.0.2"`, ne `"^16.0.2"`). To je záměr.

**Proč**: novější verze táhnou `play-services-ads`, který Google zkompiloval novějším
Kotlinem, než jaký má Expo SDK 55 (**2.1.20**). Android build pak spadne na:

```
> Task :react-native-google-mobile-ads:compileReleaseKotlin FAILED
e: play-services-ads-XX-api.jar!/META-INF/....kotlin_module
   Module was compiled with an incompatible version of Kotlin.
   The binary version of its metadata is 2.3.0, expected version is 2.1.0.
```

**Ověřená tabulka** (Kotlin metadata v .aar, měřeno 2026-07-30):

| verze lib | play-services-ads | Kotlin metadata | s Expo 55 (Kotlin 2.1.20) |
|---|---|---|---|
| 16.0.1 | 24.6.0 | 2.1.0 | ✅ |
| **16.0.2** ← používáme | **24.6.0** | **2.1.0** | ✅ **nejnovější kompatibilní** |
| 16.0.3 | 24.9.0 | 2.2.0 | ❌ |
| 16.1.0–16.3.4 | 25.0.0 | 2.2.0 | ❌ |
| 16.4.0 (`latest`) | 25.4.0 | 2.3.0 | ❌ |

**iOS to nikdy neodhalí** — Kotlin se používá jen na Androidu. iOS build projde i s rozbitou verzí.

#### Než verzi zvýšíš, ověř metadata:

```bash
V=25.4.0   # cílová verze play-services-ads
curl -sS "https://dl.google.com/android/maven2/com/google/android/gms/play-services-ads/$V/play-services-ads-$V.aar" -o a.aar
unzip -qo a.aar && unzip -qo classes.jar -d cls
# první int = počet, další inty = verze metadat (big-endian)
node -e 'const fs=require("fs");const d="cls/META-INF";
 const v=new Set(fs.readdirSync(d).filter(f=>f.endsWith(".kotlin_module")).map(f=>{
   const b=fs.readFileSync(d+"/"+f);const n=b.readInt32BE(0);
   return Array.from({length:Math.min(n,3)},(_,i)=>b.readInt32BE(4+i*4)).join(".");}));
 console.log([...v].join(", "));'
```

Musí vyjít **≤ verze Kotlinu projektu** (viz log buildu: `[ExpoRootProject] kotlin: …`).

#### ⚠️ NEŘEŠIT to zvýšením Kotlinu přes `expo-build-properties`

Nabízí se `android.kotlinVersion`, ale **rozbije to KSP**: mapa v
`expo-modules-core/android/ExpoModulesCorePlugin.gradle` mapuje Kotlin → KSP jen do
`2.0.21` a jinak spadne na nekompatibilní fallback. KSP používají `expo-image` a
`@react-native-async-storage/async-storage` → rozbily by se. `expo-build-properties`
navíc verzi KSP nastavit **neumí**.

**Správné dlouhodobé řešení**: počkat, až Expo SDK zvýší Kotlin (SDK 56+), pak lze
odemknout na novější verzi — ale vždy nejdřív ověřit metadata výše uvedeným skriptem.

### Configuration (`app.json`)

```json
{
  "expo": {
    "plugins": [
      [
        "react-native-google-mobile-ads",
        {
          "androidAppId": "[ANDROID_APP_ID]",
          "iosAppId": "[IOS_APP_ID]"
        }
      ]
    ],
    "android": {
      "permissions": [
        "ACCESS_NETWORK_STATE",
        "INTERNET"
      ]
    }
  }
}
```

### AdBanner Component (actual implementation)

```typescript
// src/components/ads/AdBanner.tsx
// Ad unit ID auto-switches by build type — no manual editing before release.
const BANNER_AD_UNIT_IDS = __DEV__
  ? { ios: 'ca-app-pub-3940256099942544/2934735716', android: 'ca-app-pub-3940256099942544/6300978111' }
  : { ios: 'ca-app-pub-2983534520735805/2803676517', android: 'ca-app-pub-2983534520735805/1782416491' };

const bannerAdUnitId = adUnitId || (Platform.OS === 'ios' ? BANNER_AD_UNIT_IDS.ios : BANNER_AD_UNIT_IDS.android);
```

Also hides itself (`return null`) during the tutorial, in marketing demo mode, and while a failed
load waits for a retry or rests — see the component for the full guard. Until an ad has come the strip has no height
(`styles.closed`; the ad loads inside it), so a retry without a signal does not blink an empty strip over the page.

### Banner retry (since 2026-10-29, resting since 2027-01-02)

Logic: `src/components/ads/useBannerRetry.ts` (tests: `src/components/ads/__tests__/useBannerRetry.test.ts`).

| Failure | What happens |
|---|---|
| an error that can pass, 1st | hidden, new load after **10 s** |
| an error that can pass, 2nd | hidden, new load after another **20 s** |
| an error that can pass, 3rd and every later one | **rests**: new load when the user comes back to the app or the screen, and every **5 min** while they stay |
| any other code | hidden for good (until the screen unmounts) |
| successful load | retry budget starts over (a later refresh failure gets 2 retries again) |

- **Can pass** = `no-fill`, `mediation-no-fill`, `network-error`, `timeout`, `internal-error`, `server-error`.
- ❌ **Giving up for good after the 3rd failure** (until 2027-01-02): a tab never unmounts, so half a minute without a signal
  meant no ad on that tab until the app was killed.
- 🚨 **Android names the BANNER's codes differently**: `googleMobileAds/error-code-no-fill` (`errorCodeToMap`; only full-screen
  ads have the plain names), and **without a network it reports `error-code-internal-error`**, not a network error (seen on the
  emulator in airplane mode, 2027-01-02). `getBannerErrorCode()` strips the prefix. Until then no Android banner was ever
  retried: the first failure was the last. A test with made-up codes does not catch this — use the names the library sends.
- **Coming back asks at once, but at least 1 min after the last failure of any banner** (shared by all screens): walking
  through five tabs without a signal is not five requests. A loaded ad clears it.
- **Codes are strings, not numbers.** The library reports `googleMobileAds/no-fill`,
  `googleMobileAds/network-error`, … — the SDK's numeric codes differ per platform (no fill = 3
  on Android, 1 on iOS), so never compare numbers.
- **Retry = remount.** A new `key` on `<BannerAd>` makes it request a fresh ad.
- **Hidden = `return null`**, so no empty strip while waiting.
- **Timers stop when the screen loses focus** (`useIsFocused`), not only on unmount: tab screens
  stay mounted when the user switches tabs. On return the pending retry is scheduled again with
  its full delay. Unmount cancels it too.
- **The first three failures in a row are logged** to Firebase as `ad_banner_failed { code, attempt, will_retry }`
  (a resting banner's later ones are not: a day without a signal would queue an event every five minutes) —
  see @technical-guides:Analytics.md. "No ad came at all" = events with `will_retry = 0`.

### AdService (Rewarded Ads, actual implementation)

```typescript
// src/services/adService.ts
// Same __DEV__ switch pattern as AdBanner.
const REWARDED_AD_UNIT_IDS = __DEV__
  ? { ios: 'ca-app-pub-3940256099942544/1712485313', android: 'ca-app-pub-3940256099942544/5224354917' }
  : { ios: 'ca-app-pub-2983534520735805/2719065972', android: 'ca-app-pub-2983534520735805/5557832361' };

class AdService {
  private rewardedAd: RewardedAd | null = null;

  async preloadRewardedAd(): Promise<boolean> { /* creates + loads ad for getRewardedAdUnitId() */ }
  async showRewardedAd(): Promise<AdResult> { /* preloads if needed, then shows and resolves { rewarded } */ }
}

export const adService = new AdService();
```

---

## Testing

### Development Testing Strategy

1. **Use Test IDs** during development (see [Ad Unit IDs](#ad-unit-ids))
2. **Test Ad Loading**:
   - Fast network
   - Slow network (3G simulation)
   - Offline mode
3. **Test Ad Display**:
   - Light theme
   - Dark theme
   - Different screen sizes (iPhone SE, Pro Max, iPad)
4. **Test Rewarded Flow**:
   - Complete ad → Verify reward
   - Dismiss ad early → Verify no reward
   - Ad fails to load → Verify error handling

### Pre-Production Checklist

- [ ] Verify a `preview`/`production` EAS build actually serves production ad unit IDs (AdMob
      dashboard shows impressions from that build) — this is a **verification** step; the code
      already auto-switches via `__DEV__`, there is nothing to edit
- [ ] Test on iOS physical device
- [ ] Test on Android physical device
- [ ] Verify AdMob dashboard shows impressions
- [ ] Verify no console errors/warnings
- [ ] Test all 3 languages (EN/DE/ES)
- [ ] Test Light + Dark theme compatibility
- [ ] Android release (R8, since 7.0.2): the UMP keep rule
      (`-keep class com.google.android.gms.internal.consent_sdk.** { *; }`) stays in `app.json` —
      never remove it (@technical-guides:Android-Release-Build.md)
- [ ] Test devices: Android emulators are AdMob test devices automatically; a physical tester phone
      must be added in AdMob → Settings → Test devices (Advertising ID), or the tester must not
      click ads — repeated real-ad views/clicks from one device risk "invalid traffic"
- [ ] Rewarded ad on a clean install needs a frozen journal streak: 3 entries today → device date
      +2 days → kill and reopen the app → Home → journal streak card (1 missed day = 1 ad)

---

## Localization

All AdMob-related UI text is fully localized (EN/DE/ES):

### Translation Keys

```typescript
// src/locales/en/index.ts
ads: {
  banner: {
    loading: 'Loading ad...',
    failed: 'Ad failed to load',
  },
  rewarded: {
    title: 'Restore Your Streak',
    description: 'Watch a short ad to restore your journal streak',
    buttonWatch: 'Watch Ad',
    buttonCancel: 'Not Now',
    loading: 'Loading ad...',
    playing: 'Ad is playing...',
    success: 'Streak Restored!',
    failed: 'Failed to load ad. Please try again.',
    dismissed: 'Ad was dismissed. No reward earned.',
  }
}
```

**Files**:
- English: `src/locales/en/index.ts`
- German: `src/locales/de/index.ts`
- Spanish: `src/locales/es/index.ts`

**Usage**:
```typescript
const { t } = useI18n();
<Text>{t('ads.rewarded.title')}</Text>
```

---

## Security & Privacy

### Data Collection

AdMob collects:
- Device information (model, OS version)
- Ad interaction data (views, clicks)
- Location (if user grants permission)

**Privacy Policy**: Must disclose AdMob data collection in app privacy policy

### GDPR Compliance (EU Users)

- Implement consent form before showing ads (if required by region)
- Use AdMob's User Messaging Platform (UMP) for consent management
- See: [AdMob GDPR Guide](https://support.google.com/admob/answer/10113207)

**In-app entry points (since 2026-10-10, Settings → Privacy):**
- **Privacy Policy** — opens https://tqyronstudio.github.io/privacy.html in the in-app
  browser (`PRIVACY_POLICY_URL`, `src/constants/legal.ts`). Required in-app by Apple
  5.1.1(i) and Google Play, not only in the store listing.
- **Privacy Settings** — re-opens the UMP form (`showPrivacyOptionsForm()`), so users
  can change their consent later, as Google requires and the Privacy Policy promises.
  Shown **only** when `isPrivacyOptionsRequired()` is true (EEA/UK etc.); elsewhere
  the form would not open. Checked after `awaitConsentComplete()`, because consent
  info is only fresh after the startup consent step — on a first launch that is after the intro.

**Consent mode** (UMP → Firebase Analytics) is **off** in the AdMob console (Petr's
decision 2026-10-10): analytics runs on legitimate interest per the Privacy Policy.
See @technical-guides:Analytics.md before changing it.

---

## Troubleshooting

### Common Issues

**Banner not showing**:
- Check App ID is correct in `app.json`
- Check Ad Unit ID is correct
- Verify network connection
- Check AdMob account status (not suspended)

**Rewarded ad not loading**:
- Check Ad Unit ID is correct
- Verify account has rewarded ads enabled
- Test with test Ad Unit ID first
- Check console for errors

**Low fill rate**:
- Normal for new apps (AdMob learns over time)
- Check AdMob dashboard for available ad inventory
- Consider enabling mediation partners

---

## Performance Considerations

### Banner Ads
- **Memory**: ~5-10MB per banner
- **Network**: ~100-500KB per ad load
- **Refresh**: Auto-refresh every 60s (configurable)

### Rewarded Ads
- **Memory**: ~10-20MB per ad
- **Network**: ~1-3MB per ad load
- **Preloading**: Load ad before user needs it (improves UX)

**Optimization**:
- Lazy load banners (only when screen visible)
- Preload rewarded ads on app launch
- Cache ads when possible

---

## Future Enhancements

### Planned Features
- [ ] Interstitial ads (optional, evaluate UX impact)
- [ ] Ad mediation (increase fill rate and revenue)
- [ ] A/B testing different banner placements
- [ ] Premium subscription (remove ads option)

### Not Planned
- ❌ Video ads in main screens (too intrusive)
- ❌ Banners in Journal entry screen (UX priority)
- ❌ Ads during level-up celebrations (UX priority)

---

## Related Documentation

- **WarmUp System Logic**: @technical-guides:My-Journal.md
- **Gamification System**: @technical-guides:Gamification-Core.md
- **Theme System**: @technical-guides.md (Theme & Color System section)
- **Localization Guidelines**: @technical-guides.md (i18n Guidelines section)

---

*This document is the single source of truth for all AdMob integration in SelfRise V2. Update this file when making changes to ad placements, IDs, or implementation.*
