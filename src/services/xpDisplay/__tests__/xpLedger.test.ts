/**
 * The XP display ledger (E7): shown + in flight + held = the real total, always.
 */
import { XPSourceType } from '@/src/types/gamification';
import {
  displayedXP,
  expireHeld,
  heldFor,
  HOLD_FALLBACK_MS,
  holdKindOf,
  landFlight,
  ledgerTotal,
  LedgerState,
  receiveGain,
  releaseHeld,
  syncLedger,
} from '../xpLedger';

const habit = {
  amount: 25,
  source: XPSourceType.HABIT_COMPLETION,
  sourceId: 'h1',
};
const trophy = {
  amount: 100,
  source: XPSourceType.ACHIEVEMENT_UNLOCK,
  sourceId: 'first-habit',
};

describe('the books always balance', () => {
  it('through a run of gains, landings, releases, a safety flight and a take-back', () => {
    let real = 1000;
    let s: LedgerState = syncLedger(real);
    const step = (next: LedgerState, delta = 0) => {
      real += delta;
      s = next;
      expect(ledgerTotal(s)).toBe(real);
    };
    step(receiveGain(s, habit, 0, true), 25);
    step(receiveGain(s, trophy, 10, false), 100);
    step(landFlight(s, s.flights[0]!.id));
    step(releaseHeld(s, 'trophy'));
    step(landFlight(s, s.flights[0]!.id));
    step(
      receiveGain(
        s,
        { amount: 250, source: XPSourceType.GOAL_COMPLETION },
        20,
        false
      ),
      250
    );
    step(expireHeld(s, 20 + HOLD_FALLBACK_MS, new Set()));
    step(
      receiveGain(
        s,
        { amount: -25, source: XPSourceType.HABIT_COMPLETION },
        30,
        false
      ),
      -25
    );
    expect(s.flights.every(f => f.amount > 0)).toBe(true);
  });
});

describe('receiveGain()', () => {
  it('flies an ordinary gain from the action, or from the centre', () => {
    expect(receiveGain(syncLedger(0), habit, 0, true).flights[0]?.from).toBe(
      'action'
    );
    expect(receiveGain(syncLedger(0), habit, 0, false).flights[0]?.from).toBe(
      'center'
    );
  });

  it("holds a trophy's XP for its moment", () => {
    const s = receiveGain(syncLedger(0), trophy, 5, true);
    expect(s.flights).toEqual([]);
    expect(s.held).toEqual([
      expect.objectContaining({ amount: 100, kind: 'trophy', at: 5 }),
    ]);
  });

  it('lets XP taken back cancel what is still held for the same thing first', () => {
    const goal = {
      amount: 250,
      source: XPSourceType.GOAL_COMPLETION,
      sourceId: 'g1',
    };
    let s = receiveGain(syncLedger(1000), goal, 0, false);
    s = receiveGain(s, { ...goal, amount: -250 }, 100, false);
    expect(s.held).toEqual([]);
    expect(s.shown).toBe(1000);
    expect(ledgerTotal(s)).toBe(1000);
    // Another goal's held XP stays.
    let t = receiveGain(syncLedger(0), goal, 0, false);
    t = receiveGain(t, { ...goal, sourceId: 'g2', amount: -250 }, 100, false);
    expect(t.held).toHaveLength(1);
  });

  it('lets it cancel what has not set off yet, and leaves alone what is in the air', () => {
    const log = {
      amount: 35,
      source: XPSourceType.GOAL_PROGRESS,
      sourceId: 'g1',
    };
    const undo = { ...log, amount: -35 };
    const s = receiveGain(syncLedger(1000), log, 0, true);
    const waiting = new Set(s.flights.map(f => f.id));
    const undone = receiveGain(s, undo, 100, true, waiting);
    expect(undone.flights).toEqual([]);
    expect(undone.shown).toBe(1000);
    // Its sparks fly already: they land, and the badge gives the XP back.
    const flown = receiveGain(s, undo, 100, true);
    expect(flown.flights).toHaveLength(1);
    expect(flown.shown).toBe(965);
    // The milestone it paid stays paid, and another goal's log is not its business.
    let more = receiveGain(
      s,
      { ...log, amount: 50, source: XPSourceType.GOAL_MILESTONE },
      0,
      false
    );
    more = receiveGain(more, { ...log, sourceId: 'g2' }, 0, true);
    more = receiveGain(
      more,
      undo,
      100,
      true,
      new Set(more.flights.map(f => f.id))
    );
    expect(more.flights.map(f => [f.amount, f.sourceId])).toEqual([
      [50, 'g1'],
      [35, 'g2'],
    ]);
    expect(ledgerTotal(more)).toBe(1085);
  });

  it('sends nothing for XP taken back — the ring only shrinks, never drawn below 0', () => {
    const s = receiveGain(
      syncLedger(10),
      { amount: -25, source: XPSourceType.HABIT_COMPLETION },
      0,
      true
    );
    expect(s.flights).toEqual([]);
    expect(displayedXP(s)).toBe(0);
  });
});

describe('what is held, and how much', () => {
  it('holds trophies, a finished challenge, a finished goal and the journal streak reward', () => {
    expect(holdKindOf(trophy)).toBe('trophy');
    expect(
      holdKindOf({ amount: 1, source: XPSourceType.GOAL_COMPLETION })
    ).toBe('goal');
    expect(
      holdKindOf({ amount: 1, source: XPSourceType.JOURNAL_STREAK_MILESTONE })
    ).toBe('streak');
    expect(
      holdKindOf({
        amount: 1,
        source: XPSourceType.MONTHLY_CHALLENGE,
        metadata: { type: 'monthly_challenge_completion' },
      })
    ).toBe('challenge');
  });

  it('lets a challenge milestone and everyday XP fly at once', () => {
    expect(
      holdKindOf({
        amount: 1,
        source: XPSourceType.MONTHLY_CHALLENGE,
        metadata: { type: 'monthly_challenge_milestone' },
      })
    ).toBeNull();
    expect(holdKindOf(habit)).toBeNull();
    expect(
      holdKindOf({ amount: 1, source: XPSourceType.JOURNAL_ENTRY })
    ).toBeNull();
  });

  it('holds a challenge milestone whose step has finished the month: its window names it', () => {
    expect(
      holdKindOf({
        amount: 150,
        source: XPSourceType.MONTHLY_CHALLENGE,
        metadata: {
          type: 'monthly_challenge_milestone',
          finishesChallenge: true,
        },
      })
    ).toBe('challenge');
  });

  it('keeps a ⭐🔥👑 entry whole for its window: none of it flies as the window opens', () => {
    const gain = {
      amount: 66,
      source: XPSourceType.JOURNAL_BONUS_MILESTONE,
      metadata: { baseXp: 8, milestoneXp: 25 },
    };
    const s = receiveGain(syncLedger(0), gain, 0, true);
    expect(s.flights).toEqual([]);
    expect(heldFor(s, 'bonusEntry')).toBe(66);
  });
});

describe('the log that finishes its goal', () => {
  const log = (amount: number, source: XPSourceType, id = 'g1') => ({
    amount,
    source,
    sourceId: id,
    metadata: { finishesGoal: true },
  });
  const finished = [
    log(70, XPSourceType.GOAL_PROGRESS),
    log(100, XPSourceType.GOAL_MILESTONE),
    { ...log(500, XPSourceType.GOAL_COMPLETION), metadata: undefined },
  ].reduce((s, gain) => receiveGain(s, gain, 0, true), syncLedger(1000));

  it('waits with the reward, and all of it is the number of the window', () => {
    expect(finished.flights).toEqual([]);
    expect(heldFor(finished, 'goal')).toBe(670);
    expect(heldFor(finished, 'trophy')).toBe(0);
    expect(ledgerTotal(finished)).toBe(1670);
    const released = releaseHeld(finished, 'goal');
    expect(heldFor(released, 'goal')).toBe(0);
    expect(released.flights.map(f => f.from)).toEqual(Array(3).fill('moment'));
  });

  it('two goals finished one right after the other: each window sends off its own', () => {
    const both = receiveGain(
      finished,
      log(35, XPSourceType.GOAL_PROGRESS, 'g2'),
      0,
      true
    );
    const first = releaseHeld(both, 'goal', 'g1');
    expect(first.flights.map(f => f.sourceId)).toEqual(['g1', 'g1', 'g1']);
    expect(heldFor(first, 'goal')).toBe(35);
    expect(releaseHeld(first, 'goal', 'g2').held).toEqual([]);
  });

  it('any other log flies at once', () => {
    const plain = {
      ...log(70, XPSourceType.GOAL_PROGRESS),
      metadata: undefined,
    };
    const s = receiveGain(finished, plain, 0, true);
    expect(s.flights.map(f => f.amount)).toEqual([70]);
  });

  it('two goals finished at once: each window counts its own', () => {
    const both = receiveGain(
      finished,
      log(35, XPSourceType.GOAL_PROGRESS, 'g2'),
      0,
      true
    );
    expect(heldFor(both, 'goal', 'g1')).toBe(670);
    expect(heldFor(both, 'goal', 'g2')).toBe(35);
  });

  it('taken back before its window, only the milestone it paid is left', () => {
    let s = finished;
    for (const [amount, source] of [
      [-70, XPSourceType.GOAL_PROGRESS],
      [-500, XPSourceType.GOAL_COMPLETION],
    ] as const) {
      s = receiveGain(s, { amount, source, sourceId: 'g1' }, 10, false);
    }
    expect(heldFor(s, 'goal')).toBe(100);
    expect(s.shown).toBe(1000);
  });
});

describe('releaseHeld() and expireHeld()', () => {
  const held = receiveGain(syncLedger(0), trophy, 1000, false);

  it('two trophy moments: each lets go of every payment of its own, and of nothing else', () => {
    let s = syncLedger(0);
    for (const [amount, sourceId] of [
      [200, 'big'],
      [75, 'trophy_collection:c1'],
      [100, 'small'],
    ] as const) {
      const source = XPSourceType.ACHIEVEMENT_UNLOCK;
      s = receiveGain(s, { amount, source, sourceId }, 0, false);
    }
    const window = ['big', 'trophy_collection:c1'];
    expect(heldFor(s, 'trophy', window)).toBe(275);
    const after = releaseHeld(s, 'trophy', window);
    expect(after.flights.map(f => f.amount)).toEqual([200, 75]);
    expect(heldFor(after, 'trophy', ['small'])).toBe(100);
    // A moment nothing was paid for takes nobody else's.
    expect(releaseHeld(after, 'trophy', [])).toBe(after);
    expect(ledgerTotal(after)).toBe(375);
  });

  it('releases only the moment that was acknowledged, from its button', () => {
    const other = releaseHeld(held, 'goal');
    expect(other.held).toHaveLength(1);
    const released = releaseHeld(held, 'trophy');
    expect(released.held).toEqual([]);
    expect(released.flights[0]).toEqual(
      expect.objectContaining({ amount: 100, from: 'moment' })
    );
  });

  it('never keeps XP forever: no moment within 2 s → it flies from the centre', () => {
    expect(
      expireHeld(held, 1000 + HOLD_FALLBACK_MS - 1, new Set()).held
    ).toHaveLength(1);
    const flown = expireHeld(held, 1000 + HOLD_FALLBACK_MS, new Set());
    expect(flown.held).toEqual([]);
    expect(flown.flights[0]?.from).toBe('center');
  });

  it('keeps waiting while its moment is queued or on screen', () => {
    expect(
      expireHeld(held, 1000 + 10 * HOLD_FALLBACK_MS, new Set(['trophy'])).held
    ).toHaveLength(1);
  });
});
