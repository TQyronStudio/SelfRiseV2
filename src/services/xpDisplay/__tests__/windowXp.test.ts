/** The number in a window is what leaves from its button, its level the badge's (windowXp.ts). */
import { keepWindowXp, windowLevel, windowXp } from '../windowXp';

it('is the credited XP the books hold for it', () => {
  const books = jest.fn(() => 670);
  const leave = keepWindowXp(books);
  expect(windowXp('goal', 250, 'g1')).toBe(670);
  expect(books).toHaveBeenCalledWith('goal', 'g1');
  leave();
});

it('is the reward by the rules when nothing is held, or nobody keeps the books', () => {
  const leave = keepWindowXp(() => 0);
  expect(windowXp('streak', 75)).toBe(75);
  leave();
  expect(windowXp('streak', 75)).toBe(75);
});

it('says whole points, as the note of the same gain does', () => {
  const leave = keepWindowXp(() => 37.5);
  expect(windowXp('bonusEntry', 25)).toBe(37);
  leave();
});

it('an XP layer that leaves does not take the books of the next one with it', () => {
  const leave = keepWindowXp(() => 1);
  const leaveNext = keepWindowXp(() => 2);
  leave();
  expect(windowXp('goal', 0)).toBe(2);
  leaveNext();
});

it("names the badge's level once the badge is in the chapter", () => {
  let badge = 20;
  const leave = keepWindowXp(
    () => 0,
    () => badge
  );
  expect(windowLevel(21)).toBe(21); // the XP still wait for the badge
  badge = 23;
  expect(windowLevel(21)).toBe(23);
  leave();
  expect(windowLevel(21)).toBe(21);
});
