import AsyncStorage from '@react-native-async-storage/async-storage';
import { hasCompletedOnboarding, markOnboardingComplete, resetOnboarding } from '../onboarding';
import { slidesForRole, permissionCopyForRole } from '../../screens/onboarding/slides';

describe('onboarding', () => {
  beforeEach(() => AsyncStorage.clear());

  it('is needed once per account, and can be reset', async () => {
    expect(await hasCompletedOnboarding('u1')).toBe(false);
    await markOnboardingComplete('u1');
    expect(await hasCompletedOnboarding('u1')).toBe(true);
    expect(await hasCompletedOnboarding('u2')).toBe(false);

    await resetOnboarding('u1');
    expect(await hasCompletedOnboarding('u1')).toBe(false);
  });

  it('handles a missing account id', async () => {
    expect(await hasCompletedOnboarding(undefined)).toBe(false);
    await markOnboardingComplete(undefined);
    await resetOnboarding(undefined);
  });

  it('gives students and staff their own slides', () => {
    const student = slidesForRole('student');
    const staff = slidesForRole('security');
    expect(slidesForRole(undefined)).toBe(student);
    expect(slidesForRole('admin')).toBe(staff);
    expect(student).not.toBe(staff);

    for (const slides of [student, staff]) {
      expect(slides.length).toBeGreaterThanOrEqual(3);
      expect(new Set(slides.map((s) => s.key)).size).toBe(slides.length);
      slides.forEach((s) => {
        expect(s.title).toBeTruthy();
        expect(s.icon).toBeTruthy();
        expect(s.body.length).toBeGreaterThan(0);
      });
    }
    expect(permissionCopyForRole('student').location).not.toBe(permissionCopyForRole('security').location);
  });
});
