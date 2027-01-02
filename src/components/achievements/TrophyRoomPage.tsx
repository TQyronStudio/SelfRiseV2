/**
 * The Trophy Room (migration E19b, from the Design Lab's TrophyRoomConcept,
 * R-22). One room, top to bottom, built around the trophies themselves:
 *   1. The count — ring, unlocked of all (the catalog's length), XP earned, the
 *      four rarities as gems.
 *   2. Recent — the newest medals in a row.
 *   3. Your months — the crystals of the monthly challenges (MonthShelf.tsx).
 *   4. Coming up — the closest trophies already on their way.
 *   5. Collections — themed sets; a tap opens the set's sheet.
 *   6. Loyalty journey — active days on a road of the loyalty trophies.
 *   7. All trophies — the wall: search, category chips, and behind "Filters"
 *      unlocked only, rarity and sorting.
 * A tap on any medal opens its sheet: how to earn it, or when it was earned.
 *
 * Rules: src/services/achievements/trophyRoom.ts (tested); data: useTrophyRoom.
 * - Secret trophies stay hidden until unlocked — name, emblem, description, search.
 * - The wall is a FlatList with no animation per medal; the filters are an
 *   ELEMENT in ListHeaderComponent (a component there would remount on every
 *   keystroke and the search field would lose focus).
 * - Rarity names stay English (technical-guides.md).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useDesign } from '@/src/contexts/ThemeContext';
import { useI18n } from '@/src/hooks/useI18n';
import { fonts, radius, rarity as rarityLook, space } from '@/src/design/tokens';
import { contentColumn } from '@/src/utils/layout';
import { TOP_ROW_HEIGHT, TOP_ROW_OFFSET } from '@/src/components/ui/TopRow';
import {
  AppText,
  BottomSheet,
  PageTopBar,
  PageTopSpace,
  PressableScale,
  ProgressBar,
  Ring,
  Surface,
  FieldBox,
  fieldColors,
  fieldType,
  typeStyle,
} from '@/src/components/ui';
import {
  CollectionState,
  collectionStates,
  comingUp,
  isFiltered,
  isHiddenTrophy,
  loyaltyRoad,
  NO_FILTER,
  RARITIES,
  recentTrophies,
  roomCount,
  TROPHY_CATEGORIES,
  TrophyRarity,
  TrophyState,
  wallTrophies,
  WallFilter,
  WallSort,
  whenUnlocked,
} from '@/src/services/achievements/trophyRoom';
import { hasCrystalRing } from '@/src/components/ui/Crystal';
import { MonthSheet, MonthShelf } from './MonthShelf';
import { TiltMedal } from './TiltMedal';
import { TrophyMedal } from './TrophyMedal';
import { useSearchOnTop } from './useSearchOnTop';
import { useTrophyRoom } from './useTrophyRoom';

const COLUMNS = 4;
const R = 'achievements.room';
/** The loading skeleton waits this long — a fast load shows nothing in between. */
const SKELETON_DELAY_MS = 250;

type T = ReturnType<typeof useI18n>['t'];

/** "Rare", not "RARE" — the rarity's English name in title case. */
const rarityName = (r: TrophyRarity) => rarityLook[r].label.charAt(0) + rarityLook[r].label.slice(1).toLowerCase();

/** When a trophy was unlocked, in words (long for its sheet, short under a medal). */
function whenText(x: TrophyState, t: T, locale: string, short: boolean): string {
  const when = whenUnlocked(x.unlockedOn, new Date());
  const pre = short ? 'short' : 'when';
  switch (when.key) {
    case 'today':
      return t(`${R}.${pre}Today`);
    case 'yesterday':
      return t(`${R}.${pre}Yesterday`);
    case 'days':
      return t(`${R}.${pre}Days`, { count: when.count });
    case 'weeks':
      return t(`${R}.${pre}Weeks`, { count: when.count });
    case 'date': {
      const sameYear = when.date.getFullYear() === new Date().getFullYear();
      const date = new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'short',
        ...(sameYear ? null : { year: 'numeric' }),
      }).format(when.date);
      return short ? date : t(`${R}.whenDate`, { date });
    }
    default:
      return short ? '' : t(`${R}.whenUnknown`);
  }
}

export function TrophyRoomPage({
  topInset,
  bottomInset,
  onClose,
  onOpenMonths,
}: {
  topInset: number;
  bottomInset: number;
  onClose: () => void;
  /** The room with all the months. */
  onOpenMonths: () => void;
}) {
  const { c } = useDesign();
  const { t } = useI18n();
  const locale = t('common.locale');
  const { data, reload } = useTrophyRoom();
  const all = useMemo(() => (data.status === 'ready' ? data.trophies : []), [data]);
  const activeDays = data.status === 'ready' ? data.activeDays : 0;
  const months = data.status === 'ready' ? data.months : [];

  const [filter, setFilter] = useState<WallFilter>(NO_FILTER);
  const [filtersOpen, setFiltersOpen] = useState(false);
  // Ids, not snapshots: a reload while a sheet is open (a trophy just unlocked)
  // must show the fresh state.
  const [sheetId, setSheetId] = useState<string | null>(null);
  const [collectionId, setCollectionId] = useState<string | null>(null);
  const [month, setMonth] = useState<string | null>(null);
  const listRef = useRef<FlatList<TrophyState>>(null);
  const searchRef = useRef<TextInput>(null);
  const search = useSearchOnTop(listRef, TOP_ROW_OFFSET + TOP_ROW_HEIGHT + space.sm);
  const setSheet = useCallback((x: TrophyState) => setSheetId(x.id), []);
  const set = useCallback(<K extends keyof WallFilter>(key: K, value: WallFilter[K]) => {
    setFilter(f => ({ ...f, [key]: value }));
  }, []);

  const nameOf = useCallback(
    (x: TrophyState) => (isHiddenTrophy(x) ? t(`${R}.secret`) : t(x.achievement.nameKey)),
    [t]
  );
  const a11yOf = useCallback(
    (x: TrophyState) =>
      isHiddenTrophy(x)
        ? t(`${R}.a11ySecret`)
        : t(x.unlocked ? `${R}.a11yUnlocked` : `${R}.a11yLocked`, { name: t(x.achievement.nameKey) }),
    [t]
  );

  const count = useMemo(() => roomCount(all), [all]);
  const recent = useMemo(() => recentTrophies(all), [all]);
  const next = useMemo(() => comingUp(all), [all]);
  const sets = useMemo(() => collectionStates(all), [all]);
  const sheet = sheetId ? (all.find(x => x.id === sheetId) ?? null) : null;
  const collection = collectionId ? (sets.find(s => s.set.id === collectionId) ?? null) : null;
  const monthOpen = months.find(item => item.month === month) ?? null;
  const visible = useMemo(
    () => wallTrophies(all, filter, { name: nameOf, text: x => t(x.achievement.descriptionKey), locale }),
    [all, filter, nameOf, t, locale]
  );
  const fmt = useCallback((n: number) => new Intl.NumberFormat(locale).format(n), [locale]);

  const top = (
    <View>
      <PageTopSpace />
      <AppText variant="display" style={{ marginTop: space.sm }}>
        {t('screens.trophyRoom.title')}
      </AppText>
      <AppText variant="body" tone="muted" italic style={{ marginTop: 2 }}>
        {t(`${R}.subline`)}
      </AppText>
    </View>
  );

  const closeButton = <PageTopBar onClose={onClose} label={t('common.close')} topInset={topInset} />;

  if (data.status !== 'ready') {
    return (
      <View style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={[
            contentColumn,
            { paddingTop: topInset, paddingHorizontal: space.xl, paddingBottom: bottomInset + space.xxl },
          ]}
        >
          {top}
          {data.status === 'loading' ? <Skeleton /> : <LoadError onRetry={reload} />}
        </ScrollView>
        {closeButton}
      </View>
    );
  }

  const header = (
    <View>
      {top}

      {/* The count */}
      <Surface style={styles.hero}>
        <View style={styles.heroRow}>
          <Ring fraction={count.total ? count.unlocked / count.total : 0} color={c.reward} />
          <View style={{ flex: 1, marginLeft: space.lg }}>
            <AppText variant="overline" tone="reward">
              {t(`${R}.unlocked`)}
            </AppText>
            <View style={styles.heroCount}>
              <AppText variant="number">{`${count.unlocked}`}</AppText>
              {/* The number's own figures: the headline face has old-style ones. */}
              <AppText variant="title" tone="faint" style={styles.heroTotal}>
                {`/${count.total}`}
              </AppText>
            </View>
            <AppText variant="caption" tone="muted">
              {t(`${R}.xpEarned`, { xp: fmt(count.xp) })}
            </AppText>
          </View>
        </View>
        <View style={styles.gems}>
          {count.byRarity.map(r => (
            <View
              key={r.rarity}
              style={styles.gem}
              accessible
              accessibilityLabel={`${rarityName(r.rarity)}: ${r.have} / ${r.total}`}
            >
              <LinearGradient
                colors={rarityLook[r.rarity].ring}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.gemMark}
              />
              <AppText variant="label" style={{ fontFamily: fonts.semibold, marginTop: 4 }}>
                {`${r.have}/${r.total}`}
              </AppText>
              <AppText variant="caption" tone="muted" numberOfLines={1}>
                {rarityName(r.rarity)}
              </AppText>
            </View>
          ))}
        </View>
      </Surface>

      {/* Recent */}
      <Heading text={t(`${R}.recent`)} />
      {recent.length === 0 ? (
        <AppText variant="body" tone="muted">
          {t(`${R}.recentEmpty`)}
        </AppText>
      ) : (
        <ScrollView
          horizontal
          scrollsToTop={false}
          showsHorizontalScrollIndicator={false}
          style={styles.bleed}
          contentContainerStyle={styles.recentRow}
        >
          {recent.map(x => (
            <PressableScale
              key={x.id}
              pressScale={0.93}
              accessibilityLabel={`${a11yOf(x)}. ${whenText(x, t, locale, false)}`}
              onPress={() => setSheet(x)}
              style={styles.recent}
            >
              <TrophyMedal trophy={x} size={68} />
              <AppText variant="caption" numberOfLines={2} style={styles.medalName}>
                {nameOf(x)}
              </AppText>
              <AppText variant="caption" tone="muted" style={styles.medalDate}>
                {whenText(x, t, locale, true)}
              </AppText>
            </PressableScale>
          ))}
        </ScrollView>
      )}

      {/* Your months — once there has been a challenge */}
      {months.length > 0 && (
        <>
          <Heading
            text={t(`${R}.months`)}
            action={{ label: t(`${R}.monthsAll`), onPress: onOpenMonths }}
          />
          <MonthShelf months={months} onOpen={setMonth} />
        </>
      )}

      {/* Coming up — only when something is on its way */}
      {next.length > 0 && (
        <>
          <Heading text={t(`${R}.comingUp`)} />
          {next.map(x => (
            <PressableScale
              key={x.id}
              pressScale={0.985}
              accessibilityLabel={`${a11yOf(x)}. ${t(`${R}.percent`, { percent: Math.round(x.progress * 100) })}`}
              onPress={() => setSheet(x)}
              style={{ marginBottom: space.sm }}
            >
              <Surface style={styles.nextCard}>
                <TrophyMedal trophy={x} size={48} />
                <View style={{ flex: 1, marginLeft: space.md }}>
                  <AppText variant="bodyStrong" numberOfLines={1}>
                    {nameOf(x)}
                  </AppText>
                  {/* Up to three lines: the description says what to do (trophy audit
                      2026-12-13), cut after one line it hid exactly that; on a small
                      phone the German one needs the third. */}
                  <AppText variant="caption" tone="muted" numberOfLines={3}>
                    {t(x.achievement.descriptionKey)}
                  </AppText>
                  <ProgressBar
                    progress={x.progress}
                    colors={rarityLook[x.rarity].ring}
                    height={6}
                    style={{ marginTop: 6 }}
                  />
                </View>
                <AppText variant="label" tone="muted" style={{ marginLeft: space.md }}>
                  {t(`${R}.percent`, { percent: Math.round(x.progress * 100) })}
                </AppText>
              </Surface>
            </PressableScale>
          ))}
        </>
      )}

      {/* Collections */}
      <Heading text={t(`${R}.collections`)} />
      <ScrollView
        horizontal
        scrollsToTop={false}
        showsHorizontalScrollIndicator={false}
        style={[styles.bleed, styles.collectionsScroll]}
        contentContainerStyle={styles.collections}
      >
        {sets.map(s => (
          <PressableScale
            key={s.set.id}
            pressScale={0.96}
            accessibilityLabel={`${t(s.set.nameKey)}. ${t(`${R}.collectionCount`, { have: s.have, total: s.parts.length })}`}
            onPress={() => setCollectionId(s.set.id)}
          >
            <Surface style={[styles.collection, s.done && { borderColor: rarityLook[s.rarity].glow }]}>
              <View style={styles.collectionHead}>
                <Text style={styles.collectionIcon}>{s.set.icon}</Text>
                {s.done && <Ionicons name="checkmark-circle" size={18} color={c.success} />}
              </View>
              <AppText variant="bodyStrong" numberOfLines={2}>
                {t(s.set.nameKey)}
              </AppText>
              <View style={{ flex: 1 }} />
              <View style={styles.pips}>
                {s.parts.map(part => (
                  <View
                    key={part.id}
                    style={[
                      styles.pip,
                      { backgroundColor: part.unlocked ? rarityLook[s.rarity].glow : c.track },
                    ]}
                  />
                ))}
              </View>
              <AppText variant="caption" tone="muted">
                {t(`${R}.collectionCount`, { have: s.have, total: s.parts.length })}
              </AppText>
            </Surface>
          </PressableScale>
        ))}
      </ScrollView>

      {/* Loyalty journey */}
      <Heading text={t(`${R}.loyalty`)} />
      <LoyaltyRoad trophies={all} activeDays={activeDays} />

      {/* The wall */}
      {/* A count only for a search or filter: beside "23/51 unlocked" a total would read as progress. */}
      <Heading
        text={t(`${R}.wall`)}
        {...(isFiltered(filter) && visible.length > 0
          ? { beside: t(`${R}.shown`, { count: visible.length }) }
          : null)}
      />
      <FieldBox
        fieldRef={searchRef}
        onLayout={search.onRowLayout}
        style={[styles.search, { backgroundColor: c.surface, borderColor: c.border }]}
      >
        <Ionicons name="search" size={18} color={c.textMuted} />
        <TextInput
          ref={searchRef}
          value={filter.query}
          onFocus={search.onFocus}
          onChangeText={q => set('query', q)}
          placeholder={t(`${R}.search`)}
          {...fieldColors(c)}
          returnKeyType="search"
          autoCorrect={false}
          accessibilityLabel={t(`${R}.search`)}
          style={[fieldType('body', c.text), styles.searchInput]}
        />
        {filter.query !== '' && (
          <PressableScale
            hitSlop={6}
            onPress={() => set('query', '')}
            feel={null}
            pressScale={0.9}
            accessibilityLabel={t(`${R}.clearSearch`)}
            style={styles.clearButton}
          >
            <Ionicons name="close-circle" size={18} color={c.textFaint} />
          </PressableScale>
        )}
        <PressableScale
          onPress={() => setFiltersOpen(open => !open)}
          pressScale={0.9}
          accessibilityLabel={t(`${R}.filter`)}
          accessibilityState={{ selected: filtersOpen }}
          style={[styles.filterButton, { backgroundColor: filtersOpen ? c.primarySoft : c.track }]}
        >
          <Ionicons name="options-outline" size={17} color={filtersOpen ? c.primary : c.textMuted} />
        </PressableScale>
      </FieldBox>
      <ScrollView
        horizontal
        scrollsToTop={false}
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={styles.bleed}
        contentContainerStyle={styles.chips}
      >
        <FilterChip
          label={t('achievements.categories.all')}
          on={filter.category === 'all'}
          onPress={() => set('category', 'all')}
        />
        {TROPHY_CATEGORIES.map(key => (
          <FilterChip
            key={key}
            label={t(`achievements.categories.${key}`)}
            on={filter.category === key}
            onPress={() => set('category', key)}
          />
        ))}
      </ScrollView>
      {filtersOpen && (
        <View style={styles.filterPanel}>
          <View style={styles.wrapRow}>
            <FilterChip
              label={t(`${R}.unlockedOnly`)}
              on={filter.unlockedOnly}
              onPress={() => set('unlockedOnly', !filter.unlockedOnly)}
            />
          </View>
          <AppText variant="overline" tone="muted" style={styles.filterTitle}>
            {t(`${R}.rarity`)}
          </AppText>
          <View style={styles.wrapRow}>
            <FilterChip label={t(`${R}.allRarities`)} on={filter.rarity === 'all'} onPress={() => set('rarity', 'all')} />
            {RARITIES.map(r => (
              <FilterChip key={r} label={rarityName(r)} on={filter.rarity === r} onPress={() => set('rarity', r)} />
            ))}
          </View>
          <AppText variant="overline" tone="muted" style={styles.filterTitle}>
            {t(`${R}.sortBy`)}
          </AppText>
          <View style={styles.wrapRow}>
            {(
              [
                ['category', 'sortCategory'],
                ['rarity', 'sortRarity'],
                ['unlock_date', 'sortRecent'],
                ['alphabetical', 'sortName'],
              ] as [WallSort, string][]
            ).map(([key, label]) => (
              <FilterChip key={key} label={t(`${R}.${label}`)} on={filter.sort === key} onPress={() => set('sort', key)} />
            ))}
          </View>
        </View>
      )}
      <View style={{ height: space.md }} />
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        ref={listRef}
        onLayout={search.onListLayout}
        data={visible}
        keyExtractor={x => x.id}
        numColumns={COLUMNS}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <View style={styles.empty}>
            <AppText variant="titleSm" style={{ textAlign: 'center' }}>
              {t(`${R}.noResults`)}
            </AppText>
            <AppText variant="caption" tone="muted" style={{ textAlign: 'center', marginTop: space.xs }}>
              {t(`${R}.noResultsHint`)}
            </AppText>
            {isFiltered(filter) && (
              <PressableScale
                onPress={() => setFilter(f => ({ ...NO_FILTER, sort: f.sort }))}
                accessibilityLabel={t(`${R}.clearFilters`)}
                style={[styles.clearFilters, { borderColor: c.border, backgroundColor: c.surface }]}
              >
                <AppText variant="label" tone="primary" style={{ fontFamily: fonts.semibold }}>
                  {t(`${R}.clearFilters`)}
                </AppText>
              </PressableScale>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <WallCell trophy={item} name={nameOf(item)} label={a11yOf(item)} onPress={setSheet} />
        )}
        initialNumToRender={16}
        maxToRenderPerBatch={16}
        windowSize={7}
        keyboardShouldPersistTaps="handled"
        // A finger on the page puts the keyboard away: its end needs no room for the keys.
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          contentColumn,
          {
            paddingTop: topInset,
            paddingHorizontal: space.xl,
            paddingBottom: bottomInset + space.xxl,
            minHeight: search.minHeight,
          },
        ]}
      />
      {closeButton}

      {sheet && (
        <TrophySheet
          trophy={sheet}
          name={nameOf(sheet)}
          bottomInset={bottomInset}
          onClosed={() => setSheetId(null)}
        />
      )}
      {monthOpen && <MonthSheet item={monthOpen} bottomInset={bottomInset} onClosed={() => setMonth(null)} />}
      {collection && (
        <CollectionSheet
          state={collection}
          nameOf={nameOf}
          bottomInset={bottomInset}
          onClosed={() => setCollectionId(null)}
          onTrophy={setSheet}
        />
      )}
    </View>
  );
}

/** `beside` = right after the text: at the end of its row the close button stands while they search. */
function Heading({
  text,
  beside,
  action,
}: {
  text: string;
  beside?: string;
  /** Leads to the rest of what stands below. */
  action?: { label: string; onPress: () => void };
}) {
  const { c } = useDesign();
  if (action)
    return (
      <View style={styles.heading}>
        <View accessible accessibilityRole="header" style={{ flex: 1 }}>
          <AppText variant="title">{text}</AppText>
        </View>
        <PressableScale
          onPress={action.onPress}
          hitSlop={{ left: space.md, right: space.xl }}
          accessibilityLabel={`${action.label}. ${text}`}
          style={styles.headingAction}
        >
          <AppText variant="label" tone="primary" style={{ fontFamily: fonts.semibold }}>
            {action.label}
          </AppText>
          <Ionicons name="chevron-forward" size={15} color={c.primary} />
        </PressableScale>
      </View>
    );
  return (
    <View style={styles.heading} accessibilityRole="header">
      <AppText variant="title" style={{ flexShrink: 1 }}>
        {text}
      </AppText>
      {beside && (
        <AppText variant="label" tone="muted" style={{ marginLeft: space.md }}>
          {beside}
        </AppText>
      )}
    </View>
  );
}

function FilterChip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const { c } = useDesign();
  return (
    <PressableScale
      hitSlop={{ top: 5, bottom: 5, left: 4, right: 4 }}
      onPress={onPress}
      pressScale={0.94}
      accessibilityLabel={label}
      accessibilityState={{ selected: on }}
      style={[styles.chip, { backgroundColor: on ? c.primary : c.surface, borderColor: on ? c.primary : c.border }]}
    >
      <AppText variant="caption" style={{ color: on ? c.onPrimary : c.text, fontFamily: fonts.semibold }}>
        {label}
      </AppText>
    </PressableScale>
  );
}

const WallCell = React.memo(function WallCell({
  trophy,
  name,
  label,
  onPress,
}: {
  trophy: TrophyState;
  name: string;
  label: string;
  onPress: (x: TrophyState) => void;
}) {
  return (
    <Pressable
      onPress={() => onPress(trophy)}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.cell, pressed && { opacity: 0.6 }]}
    >
      <TrophyMedal trophy={trophy} size={60} />
      <AppText variant="caption" tone={trophy.unlocked ? 'text' : 'muted'} numberOfLines={2} style={styles.medalName}>
        {name}
      </AppText>
    </Pressable>
  );
});

function LoyaltyRoad({ trophies, activeDays }: { trophies: TrophyState[]; activeDays: number }) {
  const { c } = useDesign();
  const { t } = useI18n();
  const road = useMemo(() => loyaltyRoad(trophies, activeDays), [trophies, activeDays]);
  return (
    <Surface>
      <View style={styles.loyaltyHead}>
        <AppText variant="number">{`${activeDays}`}</AppText>
        <AppText variant="label" tone="muted" style={{ marginLeft: space.sm, marginBottom: 8 }}>
          {t(`${R}.activeDays`, { count: activeDays })}
        </AppText>
      </View>
      <AppText variant="caption" tone="muted">
        {road.next
          ? t(`${R}.nextLoyalty`, { count: road.daysToNext, name: t(road.next.trophy.achievement.nameKey) })
          : road.nextHidden
            ? t(`${R}.nextLoyaltySecret`)
            : t(`${R}.loyaltyAllDone`)}
      </AppText>
      <ScrollView
        horizontal
        scrollsToTop={false}
        showsHorizontalScrollIndicator={false}
        // To the card's edges: cut at its padding, the last medal looked broken off.
        style={styles.road}
        contentContainerStyle={styles.roadContent}
      >
        {road.stops.map((stop, i) => (
          <View
            key={stop.trophy.id}
            style={styles.stop}
            accessible
            accessibilityLabel={
              stop.hidden
                ? t(`${R}.a11ySecret`)
                : `${t(stop.reached ? `${R}.a11yUnlocked` : `${R}.a11yLocked`, {
                    name: t(stop.trophy.achievement.nameKey),
                  })}, ${stop.target} ${t(`${R}.activeDays`, { count: stop.target })}`
            }
          >
            {i > 0 && (
              <View style={[styles.stopLine, { backgroundColor: stop.reached ? c.reward : c.track }]} />
            )}
            <TrophyMedal trophy={stop.trophy} size={40} />
            <AppText variant="caption" tone={stop.reached ? 'text' : 'faint'} style={styles.stopLabel}>
              {stop.hidden ? '?' : `${stop.target}`}
            </AppText>
          </View>
        ))}
      </ScrollView>
    </Surface>
  );
}

function RarityChip({ rarity }: { rarity: TrophyRarity }) {
  const { mode } = useDesign();
  const look = rarityLook[rarity];
  return (
    <View style={[styles.rarityChip, { backgroundColor: look.chipBg[mode] }]}>
      <Text style={[typeStyle('caption', look.chipText[mode]), { fontFamily: fonts.bold, letterSpacing: 0.8 }]}>
        {look.label}
      </Text>
    </View>
  );
}

/** The medal in its own sheet: large enough for a finger. */
const HELD = 124;

function TrophySheet({
  trophy,
  name,
  bottomInset,
  onClosed,
}: {
  trophy: TrophyState;
  name: string;
  bottomInset: number;
  onClosed: () => void;
}) {
  const { c } = useDesign();
  const { t } = useI18n();
  const locale = t('common.locale');
  const hidden = isHiddenTrophy(trophy);
  const a = trophy.achievement;
  const percent = Math.round(trophy.progress * 100);
  return (
    <BottomSheet bottomInset={bottomInset} onClosed={onClosed} label={t('common.close')}>
      {() => (
        <View style={styles.sheet}>
          {trophy.unlocked ? (
            <View style={hasCrystalRing(trophy.rarity) && styles.crowned}>
              <TiltMedal rarity={trophy.rarity} size={HELD} sway="once" swayAfter={380} inSheet>
                {lift => <TrophyMedal trophy={trophy} size={HELD} lift={lift} />}
              </TiltMedal>
            </View>
          ) : (
            <TrophyMedal trophy={trophy} size={104} />
          )}
          <AppText variant="title" style={styles.sheetName}>
            {name}
          </AppText>
          <View style={styles.sheetTags}>
            <RarityChip rarity={trophy.rarity} />
            <AppText variant="label" tone="reward" style={{ fontFamily: fonts.semibold }}>
              {`+${a.xpReward} XP`}
            </AppText>
          </View>
          <AppText variant="body" tone="muted" style={styles.sheetText}>
            {hidden ? t(`${R}.secretHint`) : t(a.descriptionKey)}
          </AppText>
          {trophy.unlocked ? (
            <View style={styles.sheetDone}>
              <Ionicons name="checkmark-circle" size={16} color={c.success} />
              <AppText variant="label" style={{ marginLeft: 6 }}>
                {whenText(trophy, t, locale, false)}
              </AppText>
            </View>
          ) : (
            !hidden && (
              <View style={{ alignSelf: 'stretch', marginTop: space.lg }}>
                <View style={styles.sheetProgress}>
                  <AppText variant="label" tone="muted" style={{ flex: 1 }}>
                    {t(`${R}.progress`)}
                  </AppText>
                  <AppText variant="label" tone="muted">
                    {t(`${R}.percent`, { percent })}
                  </AppText>
                </View>
                <ProgressBar
                  progress={trophy.progress}
                  colors={rarityLook[trophy.rarity].ring}
                  height={8}
                  style={{ marginTop: 6 }}
                />
              </View>
            )
          )}
        </View>
      )}
    </BottomSheet>
  );
}

function CollectionSheet({
  state,
  nameOf,
  bottomInset,
  onClosed,
  onTrophy,
}: {
  state: CollectionState;
  nameOf: (x: TrophyState) => string;
  bottomInset: number;
  onClosed: () => void;
  onTrophy: (x: TrophyState) => void;
}) {
  const { c } = useDesign();
  const { t } = useI18n();
  const { set } = state;
  return (
    <BottomSheet bottomInset={bottomInset} onClosed={onClosed} label={t('common.close')}>
      {dismiss => (
        <>
          <View style={styles.collectionSheetHead}>
            <Text style={styles.collectionIcon}>{set.icon}</Text>
            <View style={{ flex: 1, marginLeft: space.md }}>
              <AppText variant="title">{t(set.nameKey)}</AppText>
              <AppText variant="caption" tone="reward">
                {t(state.done ? `${R}.collectionComplete` : `${R}.collectionReward`, { xp: set.bonusXP })}
              </AppText>
            </View>
          </View>
          {state.parts.map(x => (
            <PressableScale
              key={x.id}
              pressScale={0.98}
              accessibilityLabel={nameOf(x)}
              onPress={() => dismiss(() => onTrophy(x))}
              style={[styles.partRow, { borderColor: c.border }]}
            >
              <TrophyMedal trophy={x} size={40} />
              <AppText variant="bodyStrong" numberOfLines={1} style={{ flex: 1, marginLeft: space.md }}>
                {nameOf(x)}
              </AppText>
              <Ionicons
                name={x.unlocked ? 'checkmark-circle' : 'chevron-forward'}
                size={18}
                color={x.unlocked ? c.success : c.textFaint}
              />
            </PressableScale>
          ))}
          <AppText variant="caption" tone="faint" italic style={{ marginTop: space.sm, textAlign: 'center' }}>
            {t(`${R}.collectionNote`)}
          </AppText>
        </>
      )}
    </BottomSheet>
  );
}

/** The quiet skeleton: only when the load takes longer than a blink. */
function Skeleton() {
  const { c } = useDesign();
  const [show, setShow] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setShow(true), SKELETON_DELAY_MS);
    return () => clearTimeout(id);
  }, []);
  if (!show) return null;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Surface style={[styles.hero, { height: 168 }]}>
        <View style={[styles.skeletonBar, { width: '45%', backgroundColor: c.track }]} />
        <View style={[styles.skeletonBar, { width: '70%', marginTop: space.md, backgroundColor: c.track }]} />
      </Surface>
      <View style={[styles.skeletonBar, { width: '30%', marginTop: space.xxl, backgroundColor: c.track }]} />
      <View style={[styles.recentRow, { flexDirection: 'row', paddingHorizontal: 0, marginTop: space.md }]}>
        {[0, 1, 2, 3].map(i => (
          <View key={i} style={{ width: 68, height: 68, borderRadius: 34, backgroundColor: c.track }} />
        ))}
      </View>
    </View>
  );
}

function LoadError({ onRetry }: { onRetry: () => void }) {
  const { c } = useDesign();
  const { t } = useI18n();
  return (
    <Surface style={[styles.hero, { alignItems: 'center' }]}>
      <Ionicons name="cloud-offline-outline" size={28} color={c.textMuted} />
      <AppText variant="bodyStrong" style={{ marginTop: space.sm, textAlign: 'center' }}>
        {t(`${R}.loadError`)}
      </AppText>
      <PressableScale
        onPress={onRetry}
        accessibilityLabel={t(`${R}.retry`)}
        style={[styles.clearFilters, { borderColor: c.border, backgroundColor: c.surface }]}
      >
        <AppText variant="label" tone="primary" style={{ fontFamily: fonts.semibold }}>
          {t(`${R}.retry`)}
        </AppText>
      </PressableScale>
    </Surface>
  );
}

/** How far a card's shadow (12 down, 32 soft) reaches out of the card. */
const SHADOW_ABOVE = space.xl;
const SHADOW_BELOW = space.xxl + space.md;

const styles = StyleSheet.create({
  bleed: {
    marginHorizontal: -space.xl,
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: space.xxl,
    marginBottom: space.md,
  },
  // As tall as a finger, no taller row than the other headings have.
  headingAction: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    marginVertical: -12,
    paddingLeft: space.md,
  },
  hero: {
    marginTop: space.xl,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroCount: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  gems: {
    flexDirection: 'row',
    marginTop: space.lg,
  },
  gem: {
    flex: 1,
    alignItems: 'center',
  },
  gemMark: {
    width: 18,
    height: 18,
    borderRadius: 5,
    transform: [{ rotate: '45deg' }],
  },
  recentRow: {
    paddingHorizontal: space.xl,
    gap: space.md,
  },
  recent: {
    width: 84,
    alignItems: 'center',
  },
  medalName: {
    marginTop: 6,
    textAlign: 'center',
    fontSize: 11,
    lineHeight: 14,
  },
  medalDate: {
    textAlign: 'center',
    fontSize: 10,
    lineHeight: 13,
  },
  nextCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: space.md,
    borderRadius: radius.md + 4,
  },
  // A scroll view clips at its edge: room for the cards' shadow, taken back outside.
  collectionsScroll: {
    marginTop: -SHADOW_ABOVE,
    marginBottom: -SHADOW_BELOW,
  },
  collections: {
    paddingTop: SHADOW_ABOVE,
    paddingBottom: SHADOW_BELOW,
    paddingHorizontal: space.xl,
    gap: space.md,
  },
  collection: {
    width: 148,
    height: 152,
    padding: space.md,
    borderRadius: radius.md + 4,
  },
  collectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: space.xs,
  },
  collectionIcon: {
    fontSize: 26,
    lineHeight: 34,
  },
  pips: {
    flexDirection: 'row',
    gap: 3,
    marginBottom: 4,
  },
  pip: {
    flex: 1,
    height: 5,
    borderRadius: 2.5,
  },
  heroTotal: { fontFamily: fonts.semibold, marginLeft: 1, marginBottom: 3 },
  road: { marginTop: space.md, marginHorizontal: -space.xl },
  roadContent: { paddingHorizontal: space.xl },
  loyaltyHead: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  stop: {
    width: 62,
    alignItems: 'center',
  },
  stopLine: {
    position: 'absolute',
    top: 19,
    left: -11,
    width: 22,
    height: 2,
  },
  stopLabel: {
    marginTop: 4,
    fontSize: 11,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 50,
    paddingLeft: space.lg,
    paddingRight: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    // As tall as its row: a field as tall as its letters cut the dot of a "j" off.
    alignSelf: 'stretch',
    marginLeft: space.sm,
    paddingVertical: 0,
  },
  clearButton: {
    width: 32,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chips: {
    paddingHorizontal: space.xl,
    paddingTop: space.md,
    gap: space.sm,
  },
  chip: {
    paddingHorizontal: space.md,
    height: 34,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterPanel: {
    marginTop: space.md,
  },
  filterTitle: {
    marginTop: space.md,
    marginBottom: space.sm,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  cell: {
    // An exact quarter (not flex): a partial last row stays on the grid above.
    width: `${100 / COLUMNS}%`,
    alignItems: 'center',
    paddingVertical: space.sm,
    paddingHorizontal: space.xs,
  },
  empty: {
    paddingVertical: space.xxxl,
    alignItems: 'center',
  },
  clearFilters: {
    marginTop: space.lg,
    paddingHorizontal: space.lg,
    height: 40,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheet: {
    alignItems: 'center',
  },
  // The shards of a cut ring reach out of the medal, above it the most.
  crowned: {
    marginTop: 22,
    marginBottom: 6,
  },
  sheetName: {
    marginTop: space.md,
    textAlign: 'center',
  },
  sheetTags: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    marginTop: space.sm,
  },
  sheetText: {
    marginTop: space.md,
    textAlign: 'center',
  },
  sheetDone: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: space.lg,
  },
  sheetProgress: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rarityChip: {
    paddingHorizontal: space.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  collectionSheetHead: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: space.md,
  },
  partRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  skeletonBar: {
    height: 14,
    borderRadius: 7,
  },
});
