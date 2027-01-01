/**
 * The XP DISPLAY ledger (migration E7, R-10) — pure, tested
 * (__tests__/xpLedger.test.ts).
 *
 * The app credits XP AT ONCE, in storage (GamificationService). The level badge
 * shows a DISPLAYED amount that catches up as the sparks land. This ledger keeps
 * the books of that display, and only of the display:
 *
 *     shown + in flight + held = the real total   (always)
 *
 * - A gain flies at once (from where the action was, or from the centre), or is
 *   HELD for its moment — the XP of a trophy, a finished challenge, a finished
 *   goal, a journal streak reward, a ⭐🔥👑 entry — and flies when the user
 *   acknowledges that moment. All the XP of the action waits, not only the reward:
 *   sparks would set off under the window that is just opening.
 * - Safety: a held gain whose moment is not queued or on screen within 2 s flies
 *   from the centre anyway (e.g. a trophy suppressed during onboarding). Nothing
 *   stays held forever.
 * - Negative XP sends nothing: the shown amount just drops.
 * - At app start and back from the background: shown = real, nothing in the air.
 *
 * It never touches real XP: GamificationService.addXP stays as it is.
 */
import { XPSourceType } from '@/src/types/gamification';

/** The moment a held gain waits for. */
export type HoldKind =
  'trophy' | 'challenge' | 'goal' | 'streak' | 'bonusEntry';

export interface XpGain {
  amount: number;
  source: XPSourceType | string;
  sourceId?: string | undefined;
  metadata?: Record<string, unknown> | undefined;
}

export interface Flight {
  id: number;
  amount: number;
  /** Where it starts: the action's point (if registered), the centre, or the moment's button. */
  from: 'action' | 'center' | 'moment';
  source: XPSourceType | string;
  sourceId?: string | undefined;
}

export interface Held {
  id: number;
  amount: number;
  kind: HoldKind;
  /** When it arrived (ms) — for the 2 s safety. */
  at: number;
  source: XPSourceType | string;
  sourceId?: string | undefined;
}

export interface LedgerState {
  shown: number;
  flights: Flight[];
  held: Held[];
  nextId: number;
}

/** A held gain flies from the centre if its moment has not appeared by then. */
export const HOLD_FALLBACK_MS = 2000;

/** Start (and after the app comes back): the badge shows the real total. */
export function syncLedger(realTotal: number): LedgerState {
  return { shown: Math.max(0, realTotal), flights: [], held: [], nextId: 1 };
}

/** What the badge draws: the shown amount, never below zero. */
export function displayedXP(state: LedgerState): number {
  return Math.max(0, state.shown);
}

/** The real total the ledger accounts for: shown + in flight + held. */
export function ledgerTotal(state: LedgerState): number {
  return (
    state.shown +
    state.flights.reduce((sum, f) => sum + f.amount, 0) +
    state.held.reduce((sum, h) => sum + h.amount, 0)
  );
}

/** Which moment a gain waits for, if any. */
export function holdKindOf(gain: XpGain): HoldKind | null {
  switch (gain.source) {
    case XPSourceType.ACHIEVEMENT_UNLOCK:
      return 'trophy';
    case XPSourceType.GOAL_COMPLETION:
      return 'goal';
    case XPSourceType.GOAL_PROGRESS:
    case XPSourceType.GOAL_MILESTONE:
      // The log that finished its goal (SQLiteGoalStorage says so).
      return gain.metadata?.finishesGoal === true ? 'goal' : null;
    case XPSourceType.JOURNAL_STREAK_MILESTONE:
      return 'streak';
    case XPSourceType.JOURNAL_BONUS_MILESTONE:
      return 'bonusEntry';
    case XPSourceType.MONTHLY_CHALLENGE:
      // Only the finished challenge has a window; a milestone flies at once — unless the same
      // write has finished the month (MonthlyProgressTracker says so): then the window tells it.
      return gain.metadata?.type === 'monthly_challenge_milestone' &&
        gain.metadata.finishesChallenge !== true
        ? null
        : 'challenge';
    default:
      return null;
  }
}

/** Who brought a window's XP: a goal, or every payment of its trophies. */
export type Payers = string | readonly string[];

/** A window's own XP. `payers`: only what these brought; without them all of its kind. */
const ofWindow = (kind: HoldKind, payers?: Payers) => {
  const ids = typeof payers === 'string' ? [payers] : payers;
  return (held: Held) =>
    held.kind === kind &&
    (!ids || (held.sourceId !== undefined && ids.includes(held.sourceId)));
};

/** What leaves from the button of a moment's window as it closes (releaseHeld). */
export function heldFor(
  state: LedgerState,
  kind: HoldKind,
  payers?: Payers
): number {
  return state.held
    .filter(ofWindow(kind, payers))
    .reduce((sum, h) => sum + h.amount, 0);
}

const NONE: ReadonlySet<number> = new Set();

/**
 * A gain arrives (an `xpGained` event). `hasOrigin`: the screen registered where
 * the action happened (xpOriginRegistry) — otherwise the spark starts at the centre.
 * `waiting`: the flights that have not set off yet.
 */
export function receiveGain(
  state: LedgerState,
  gain: XpGain,
  now: number,
  hasOrigin: boolean,
  waiting: ReadonlySet<number> = NONE
): LedgerState {
  if (gain.amount <= 0) {
    // Taken back: no flight. First it cancels XP of the same thing that is still
    // held (a goal completed and un-completed before its window was seen — no
    // dip of the badge, no ghost flight later) or has not set off yet (a log
    // undone before its XP came out); the rest shrinks the ring. Not
    // clamped: a check undone while its spark still flies may take `shown` below
    // zero for a moment — the books balance, the badge draws displayedXP().
    let remaining = -gain.amount;
    const without = <T extends Held | Flight>(
      list: T[],
      unseen: (item: T) => boolean
    ): T[] =>
      list.flatMap(item => {
        const same =
          gain.sourceId !== undefined &&
          item.sourceId === gain.sourceId &&
          item.source === gain.source;
        if (remaining <= 0 || !same || !unseen(item)) return [item];
        const take = Math.min(item.amount, remaining);
        remaining -= take;
        return item.amount > take
          ? [{ ...item, amount: item.amount - take }]
          : [];
      });
    const held = without(state.held, () => true);
    const flights = without(state.flights, flight => waiting.has(flight.id));
    return { ...state, held, flights, shown: state.shown - remaining };
  }
  const kind = holdKindOf(gain);
  const { source, sourceId, amount } = gain;
  const own = { id: state.nextId, amount, source, sourceId };
  return {
    ...state,
    nextId: state.nextId + 1,
    ...(kind
      ? { held: [...state.held, { ...own, kind, at: now }] }
      : {
          flights: [
            ...state.flights,
            { ...own, from: hasOrigin ? 'action' : 'center' },
          ],
        }),
  };
}

/** A spark hit the badge: its XP joins the shown amount. */
export function landFlight(state: LedgerState, flightId: number): LedgerState {
  const flight = state.flights.find(f => f.id === flightId);
  if (!flight) return state;
  return {
    ...state,
    shown: state.shown + flight.amount,
    flights: state.flights.filter(f => f.id !== flightId),
  };
}

/** The user acknowledged a moment: its held XP flies from the moment's button. */
export function releaseHeld(
  state: LedgerState,
  kind: HoldKind,
  payers?: Payers
): LedgerState {
  const releasing = state.held.filter(ofWindow(kind, payers));
  if (releasing.length === 0) return state;
  let { nextId } = state;
  const flights = [
    ...state.flights,
    ...releasing.map(h => ({
      id: nextId++,
      amount: h.amount,
      from: 'moment' as const,
      source: h.source,
      sourceId: h.sourceId,
    })),
  ];
  return {
    ...state,
    flights,
    held: state.held.filter(h => !releasing.includes(h)),
    nextId,
  };
}

/**
 * The safety: a held gain older than HOLD_FALLBACK_MS whose kind of moment is
 * neither queued nor on screen flies from the centre.
 */
export function expireHeld(
  state: LedgerState,
  now: number,
  pendingKinds: ReadonlySet<HoldKind>
): LedgerState {
  const stale = state.held.filter(
    h => now - h.at >= HOLD_FALLBACK_MS && !pendingKinds.has(h.kind)
  );
  if (stale.length === 0) return state;
  let { nextId } = state;
  const flights = [
    ...state.flights,
    ...stale.map(h => ({
      id: nextId++,
      amount: h.amount,
      from: 'center' as const,
      source: h.source,
      sourceId: h.sourceId,
    })),
  ];
  const staleIds = new Set(stale.map(h => h.id));
  return {
    ...state,
    flights,
    held: state.held.filter(h => !staleIds.has(h.id)),
    nextId,
  };
}
