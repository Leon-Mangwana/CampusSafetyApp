import AsyncStorage from '@react-native-async-storage/async-storage';
import { getReportDraft, saveReportDraft, clearReportDraft } from '../reportDraft';

describe('reportDraft', () => {
  beforeEach(() => AsyncStorage.clear());

  it('saves and restores a draft per account', async () => {
    await saveReportDraft('u1', { type: 'theft', description: 'My bag was taken' });
    expect(await getReportDraft('u1')).toEqual({ type: 'theft', description: 'My bag was taken' });
    expect(await getReportDraft('u2')).toBeNull();
  });

  it('removes the draft when the text is emptied or it is cleared', async () => {
    await saveReportDraft('u1', { type: 'theft', description: 'My bag was taken' });
    await saveReportDraft('u1', { type: 'theft', description: '   ' });
    expect(await getReportDraft('u1')).toBeNull();

    await saveReportDraft('u1', { type: '', description: 'Something happened' });
    await clearReportDraft('u1');
    expect(await getReportDraft('u1')).toBeNull();
  });

  it('survives missing ids and corrupt storage', async () => {
    expect(await getReportDraft(undefined)).toBeNull();
    await saveReportDraft(undefined, { type: 'theft', description: 'x' });
    await AsyncStorage.setItem('reportDraft:u1', '{broken');
    expect(await getReportDraft('u1')).toBeNull();
  });
});
