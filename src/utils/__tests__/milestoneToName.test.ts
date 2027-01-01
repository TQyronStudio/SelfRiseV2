/**
 * The milestone a log's note names (milestoneToName): the one the light on the bar runs to.
 */
import { milestoneToName } from '../goalCalculations';

it.each([
  // [paid, waiting for tomorrow's limit, before, after, named]
  ['one crossed', [50], [], 40, 55, 50],
  ['several at once: the highest', [25, 50], [], 10, 60, 50],
  [
    'the highest waits for its XP: it is still the one reached',
    [25, 50],
    [75],
    0,
    75,
    75,
  ],
  ['none crossed', [], [], 55, 60, null],
  ['still over the limit: not again with every log', [], [75], 75, 80, null],
  ['the next day it is paid: reached yesterday', [75], [], 80, 82, null],
  [
    'the log that finishes the goal has its own window',
    [75],
    [],
    60,
    100,
    null,
  ],
  ['and one that overshoots too', [25, 50, 75], [], 0, 140, null],
])('%s', (_what, paid, waiting, before, after, named) => {
  expect(milestoneToName(paid, waiting, before, after)).toBe(named);
});
