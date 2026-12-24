import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  isOnline, subscribe, reportReachable, reportUnreachable, checkConnection, resetConnectivityForTests,
} from '../connectivity';
import { getProfile } from '../api';

const jsonResponse = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  headers: { get: () => 'application/json' },
  json: async () => body,
});

describe('connectivity', () => {
  beforeEach(async () => {
    resetConnectivityForTests();
    await AsyncStorage.setItem('userToken', 'stored-token');
    global.fetch = jest.fn();
  });
  afterEach(() => resetConnectivityForTests());

  it('starts online and tells listeners only when the state changes', () => {
    const seen = [];
    const unsubscribe = subscribe((v) => seen.push(v));
    expect(isOnline()).toBe(true);

    reportReachable();
    reportUnreachable();
    reportUnreachable();
    reportReachable();
    expect(seen).toEqual([false, true]);

    unsubscribe();
    reportUnreachable();
    expect(seen).toEqual([false, true]);
  });

  it('follows real API traffic: a network failure is offline, any answer is online', async () => {
    fetch.mockRejectedValue(new TypeError('Network request failed'));
    await expect(getProfile()).rejects.toMatchObject({ code: 'network' });
    expect(isOnline()).toBe(false);

    // A server error still proves the server can be reached.
    fetch.mockResolvedValue(jsonResponse(500, { error: 'boom' }));
    await expect(getProfile()).rejects.toMatchObject({ status: 500 });
    expect(isOnline()).toBe(true);
  });

  it('checks the health endpoint on demand', async () => {
    fetch.mockRejectedValue(new TypeError('Network request failed'));
    expect(await checkConnection()).toBe(false);
    expect(isOnline()).toBe(false);
    expect(fetch.mock.calls[0][0]).toBe('http://test.local/api/health');

    fetch.mockResolvedValue(jsonResponse(200, { status: 'ok' }));
    expect(await checkConnection()).toBe(true);
    expect(isOnline()).toBe(true);
  });
});
