/** The consent info asked for during the intro serves the form after it; a failure is asked again. */
const mockRequest = jest.fn();
const mockShow = jest.fn(async () => {});
jest.mock('react-native-google-mobile-ads', () => ({
  AdsConsent: {
    requestInfoUpdate: () => mockRequest(),
    loadAndShowConsentFormIfRequired: () => mockShow(),
  },
  AdsConsentStatus: { REQUIRED: 'REQUIRED' },
}));

const required = { isConsentFormAvailable: true, status: 'REQUIRED' };
function load() {
  let mod!: typeof import('../steps/adConsentStep');
  jest.isolateModules(() => {
    mod = require('../steps/adConsentStep');
  });
  return mod;
}

beforeEach(() => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  mockRequest.mockReset().mockResolvedValue(required);
  mockShow.mockClear();
});

it('uses what was fetched during the intro, without asking the network again', async () => {
  const { adConsentStep, fetchConsentInfoEarly } = load();
  fetchConsentInfoEarly();
  fetchConsentInfoEarly();
  await adConsentStep.prepare!();
  expect(mockRequest).toHaveBeenCalledTimes(1);
  await adConsentStep.present();
  expect(mockShow).toHaveBeenCalledTimes(1);
});

it('asks again where the first try failed', async () => {
  const { adConsentStep, fetchConsentInfoEarly } = load();
  mockRequest.mockRejectedValueOnce(new Error('offline'));
  fetchConsentInfoEarly();
  await adConsentStep.prepare!();
  expect(mockRequest).toHaveBeenCalledTimes(2);
  await adConsentStep.present();
  expect(mockShow).toHaveBeenCalledTimes(1);
});

it('asks as ever on every other launch', async () => {
  const { adConsentStep } = load();
  await adConsentStep.prepare!();
  expect(mockRequest).toHaveBeenCalledTimes(1);
});
