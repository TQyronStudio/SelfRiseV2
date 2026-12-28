/**
 * The "+N XP" chip of a Today card (Home and Habits) — the app's own daily record,
 * refreshed whenever XP moves.
 *
 * It keeps the number to itself on purpose. The XP arrives a moment after the tick,
 * so a page that held it in its own state was rendered whole a second time after
 * every check (measured 2026-12-24: 210 components on Habits, 150 on Home), right
 * while the spark flew.
 */
import React, { memo, useEffect, useRef, useState } from 'react';
import Animated, { FadeIn } from 'react-native-reanimated';

import { useDesign } from '@/src/contexts/ThemeContext';
import { fonts } from '@/src/design/tokens';
import { useI18n } from '@/src/hooks/useI18n';
import { useToday } from '@/src/hooks/useToday';
import { GamificationService } from '@/src/services/gamificationService';
import { addAppEventListener } from '@/src/utils/appEvents';
import { Chip, RollingNumber, chipColors } from '@/src/components/ui';

interface XpTodayChipProps {
  /** `day` = everything earned today (Home), `habits` = habits only (the Habits tab). */
  of: 'day' | 'habits';
  /** When the number rolls in with the page (Home's hero timeline). */
  delay?: number;
  /** "+45 XP" without "today", for a row about today; a screen reader still gets all of it. */
  short?: boolean;
}

export const XpTodayChip = memo(function XpTodayChip({ of, delay, short }: XpTodayChipProps) {
  const { c } = useDesign();
  const { t } = useI18n();
  const today = useToday();
  const [xp, setXp] = useState(0);
  // The day had no XP yet when the page came: the first one rolls at once. Waiting for the
  // page's own turn, it said "+00 XP" for a second.
  const late = useRef(false);

  useEffect(() => {
    let alive = true;
    const load = () =>
      (of === 'day' ? GamificationService.getTodayXP() : GamificationService.getTodayHabitXP()).then(
        value => {
          if (!alive) return;
          if (value <= 0) late.current = true;
          setXp(value);
        }
      );
    void load();
    // The XP is stored a moment after the event: read on the event, and once more
    // shortly after, so a cached read never leaves the chip behind.
    let later: ReturnType<typeof setTimeout> | null = null;
    const sub = addAppEventListener('xpGained', () => {
      void load();
      if (later) clearTimeout(later);
      later = setTimeout(() => void load(), 400);
    });
    return () => {
      alive = false;
      sub.remove();
      if (later) clearTimeout(later);
    };
    // `today`: over midnight the chip kept saying what yesterday had earned.
  }, [of, today]);

  // Nothing earned yet: nothing to show off ("+0 XP" read as a poor result).
  if (xp <= 0) return null;

  const full = t('home.hero.xpToday', { xp });
  const chip = (
    <Chip icon="sparkles" tone="reward">
      <RollingNumber
        text={of === 'day' && !short ? full : `+${xp} XP`}
        variant="caption"
        delay={late.current ? 0 : (delay ?? 0)}
        style={{ color: chipColors(c, 'reward').fg, fontFamily: fonts.semibold }}
      />
    </Chip>
  );
  // Fades in with the first XP of the day instead of popping up.
  return (
    <Animated.View
      entering={FadeIn.duration(260)}
      {...(short ? { accessible: true, accessibilityLabel: full } : null)}
    >
      {chip}
    </Animated.View>
  );
});
