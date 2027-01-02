/**
 * Days of use without a connection: counted on the phone, sent as one number once back online.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  checkConnectionToday,
  dayWith,
  dayWithout,
  NO_OFFLINE_DAYS,
  OFFLINE_DAYS_EVENT,
  OFFLINE_DAYS_KEY,
} from '../offlineDays';

const mockLogEvent = jest.fn((..._args: unknown[]) => Promise.resolve());
jest.mock('../../../hooks/useFirebaseAnalytics', () => ({
  FirebaseAnalytics: {
    logEvent: (...args: unknown[]) => mockLogEvent(...args),
  },
}));
let mockDevelopment = false;
jest.mock('../../../config/diagnosticsMode', () => ({
  isDevelopmentSession: () => mockDevelopment,
}));

const mockFetch = jest.fn();
const realFetch = global.fetch;

const online = () => mockFetch.mockResolvedValue({ status: 204 });
const offline = () =>
  mockFetch.mockRejectedValue(new TypeError('Network request failed'));

/** One opening of the app on `day`, the second try included. */
async function openApp(day: string) {
  jest.setSystemTime(new Date(`${day}T08:00:00`));
  const check = checkConnectionToday();
  await jest.advanceTimersByTimeAsync(30_000);
  await check;
}

beforeEach(async () => {
  jest.useFakeTimers();
  mockDevelopment = false;
  mockLogEvent.mockClear();
  mockFetch.mockReset();
  global.fetch = mockFetch as unknown as typeof fetch;
  await AsyncStorage.removeItem(OFFLINE_DAYS_KEY);
});

afterEach(() => {
  jest.useRealTimers();
  global.fetch = realFetch;
});

describe('the counting', () => {
  it('counts a day once, and takes it back when a later check gets through', () => {
    let state = dayWithout(NO_OFFLINE_DAYS, '2027-01-02');
    state = dayWithout(state, '2027-01-02');
    expect(state).toEqual({ days: 1, last: '2027-01-02' });
    expect(dayWith(state, '2027-01-02').report).toBe(0);
    expect(dayWith(state, '2027-01-03').report).toBe(1);
  });

  it('a day that was online stays online when the signal is lost later', () => {
    const { state } = dayWith(NO_OFFLINE_DAYS, '2027-01-02');
    expect(dayWithout(state, '2027-01-02')).toEqual({
      days: 0,
      last: '2027-01-02',
    });
  });
});

describe('opening the app', () => {
  it('sends the offline days once, on the first day back online', async () => {
    offline();
    await openApp('2027-01-02');
    await openApp('2027-01-02');
    await openApp('2027-01-03');
    await openApp('2027-01-05');
    expect(mockLogEvent).not.toHaveBeenCalled();

    online();
    await openApp('2027-01-06');
    await openApp('2027-01-07');
    expect(mockLogEvent.mock.calls).toEqual([
      [OFFLINE_DAYS_EVENT, { days: 3 }],
    ]);
  });

  it('asks the network once on a day that is known to be online', async () => {
    online();
    await openApp('2027-01-02');
    await openApp('2027-01-02');
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockLogEvent).not.toHaveBeenCalled();
  });

  it('a signal found on the second try is no offline day', async () => {
    mockFetch.mockRejectedValueOnce(new TypeError('Network request failed'));
    mockFetch.mockResolvedValue({ status: 204 });
    await openApp('2027-01-02');
    await openApp('2027-01-03');
    expect(mockLogEvent).not.toHaveBeenCalled();
  });

  it('a login page of a wi-fi network is not the internet', async () => {
    mockFetch.mockResolvedValue({ status: 200 });
    await openApp('2027-01-02');
    online();
    await openApp('2027-01-03');
    expect(mockLogEvent).toHaveBeenCalledWith(OFFLINE_DAYS_EVENT, { days: 1 });
  });

  it('two checks at once count one day', async () => {
    offline();
    jest.setSystemTime(new Date('2027-01-02T08:00:00'));
    const both = Promise.all([checkConnectionToday(), checkConnectionToday()]);
    await jest.advanceTimersByTimeAsync(30_000);
    await both;
    expect(
      JSON.parse((await AsyncStorage.getItem(OFFLINE_DAYS_KEY))!).days
    ).toBe(1);
    expect(mockFetch).toHaveBeenCalledTimes(2); // the try and its second one
  });

  it('survives a broken record', async () => {
    await AsyncStorage.setItem(OFFLINE_DAYS_KEY, '{oops');
    online();
    await openApp('2027-01-02');
    expect(mockLogEvent).not.toHaveBeenCalled();
  });

  it('does nothing in a development session', async () => {
    mockDevelopment = true;
    offline();
    await openApp('2027-01-02');
    expect(mockFetch).not.toHaveBeenCalled();
    expect(await AsyncStorage.getItem(OFFLINE_DAYS_KEY)).toBeNull();
  });
});
