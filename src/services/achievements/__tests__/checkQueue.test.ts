import { createCheckQueue } from '../checkQueue';

describe('one trophy check for a burst of actions', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const setup = () => {
    const run = jest.fn(async (_source: string, _payload: number) => {});
    return { run, queue: createCheckQueue<string, number>(run, { quietMs: 700, maxWaitMs: 3000 }) };
  };

  test('five quick ticks run one check, with the newest action', async () => {
    const { run, queue } = setup();
    for (let i = 1; i <= 5; i++) {
      queue.push('habit', i);
      await jest.advanceTimersByTimeAsync(300);
    }
    expect(run).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(700);
    expect(run.mock.calls).toEqual([['habit', 5]]);
  });

  test('each source is checked once', async () => {
    const { run, queue } = setup();
    queue.push('habit', 1);
    queue.push('bonus', 2);
    queue.push('habit', 3);
    await jest.advanceTimersByTimeAsync(700);
    expect(run.mock.calls).toEqual([['habit', 3], ['bonus', 2]]);
  });

  test('ticking without a pause never postpones the check past the limit', async () => {
    const { run, queue } = setup();
    for (let i = 0; i < 11; i++) {
      queue.push('habit', i);
      await jest.advanceTimersByTimeAsync(300);
    }
    expect(run).toHaveBeenCalledTimes(1);
  });

  test('runs never overlap; what came meanwhile is checked afterwards', async () => {
    let active = 0;
    let most = 0;
    const seen: number[] = [];
    const queue = createCheckQueue<string, number>(
      async (_s, payload) => {
        most = Math.max(most, ++active);
        await new Promise(resolve => setTimeout(resolve, 2000));
        seen.push(payload);
        active--;
      },
      { quietMs: 700, maxWaitMs: 3000 }
    );
    queue.push('habit', 1);
    await jest.advanceTimersByTimeAsync(1000); // the first run is on
    queue.push('habit', 2);
    await jest.advanceTimersByTimeAsync(6000);
    expect(seen).toEqual([1, 2]);
    expect(most).toBe(1);
  });

  test('leaving the app runs at once what waits, and only once', async () => {
    const { run, queue } = setup();
    queue.flush();
    expect(run).not.toHaveBeenCalled();
    queue.push('habit', 1);
    queue.flush();
    expect(run.mock.calls).toEqual([['habit', 1]]);
    await jest.advanceTimersByTimeAsync(5000);
    expect(run).toHaveBeenCalledTimes(1);
  });

  test('a failed check does not block the next one', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    const run = jest.fn().mockRejectedValueOnce(new Error('db')).mockResolvedValue(undefined);
    const queue = createCheckQueue<string, number>(run, { quietMs: 700, maxWaitMs: 3000 });
    queue.push('habit', 1);
    await jest.advanceTimersByTimeAsync(700);
    queue.push('habit', 2);
    await jest.advanceTimersByTimeAsync(700);
    expect(run).toHaveBeenCalledTimes(2);
    error.mockRestore();
  });
});
