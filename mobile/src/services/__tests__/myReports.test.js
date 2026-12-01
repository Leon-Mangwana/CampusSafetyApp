import AsyncStorage from '@react-native-async-storage/async-storage';
import { addMyReport, clearMyReports, getMyReports, MAX_SAVED_REPORTS } from '../myReports';

describe('myReports', () => {
  beforeEach(() => AsyncStorage.clear());

  it('keeps reports per account, newest first, without duplicates', async () => {
    await addMyReport('u1', { incidentId: 'a', type: 'theft', timestamp: 't1' });
    await addMyReport('u1', { incidentId: 'b', type: 'fire', timestamp: 't2' });
    await addMyReport('u1', { incidentId: 'a', type: 'theft', timestamp: 't1' });
    await addMyReport('u2', { incidentId: 'c', type: 'other', timestamp: 't3' });

    expect((await getMyReports('u1')).map((r) => r.incidentId)).toEqual(['a', 'b']);
    expect((await getMyReports('u2')).map((r) => r.incidentId)).toEqual(['c']);
  });

  it('caps the list and clears it', async () => {
    for (let i = 0; i < MAX_SAVED_REPORTS + 5; i++) {
      await addMyReport('u1', { incidentId: `id${i}`, type: 'theft', timestamp: 't' });
    }
    const list = await getMyReports('u1');
    expect(list).toHaveLength(MAX_SAVED_REPORTS);
    expect(list[0].incidentId).toBe(`id${MAX_SAVED_REPORTS + 4}`);

    await clearMyReports('u1');
    expect(await getMyReports('u1')).toEqual([]);
  });

  it('survives missing ids and corrupt storage', async () => {
    expect(await getMyReports(undefined)).toEqual([]);
    await addMyReport(undefined, { incidentId: 'a' });
    await AsyncStorage.setItem('myReports:u1', '{not json');
    expect(await getMyReports('u1')).toEqual([]);
  });
});
