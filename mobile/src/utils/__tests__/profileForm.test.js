import { validateProfile, minContactsForRole, contactRowsFor } from '../profileForm';

const contact = (n) => ({ name: `Contact ${String.fromCharCode(64 + n)}`, phone: `077123456${n}` });
const goodForm = {
  fullName: 'Tariro Moyo',
  phone: '+263 77 123 4567',
  contacts: [contact(1), contact(2), contact(3)],
};

describe('profileForm', () => {
  it('requires three contacts for students and none for staff', () => {
    expect(minContactsForRole('student')).toBe(3);
    expect(minContactsForRole(undefined)).toBe(3);
    expect(minContactsForRole('security')).toBe(0);
    expect(minContactsForRole('admin')).toBe(0);
  });

  it('accepts a complete form and returns trimmed values without blank rows', () => {
    const result = validateProfile(
      { ...goodForm, fullName: '  Tariro Moyo ', contacts: [...goodForm.contacts, { name: '', phone: '' }] },
      { minContacts: 3 },
    );
    expect(result.valid).toBe(true);
    expect(result.cleaned.fullName).toBe('Tariro Moyo');
    expect(result.cleaned.emergencyContacts).toHaveLength(3);
  });

  it('reports name and phone problems next to the field', () => {
    const result = validateProfile({ ...goodForm, fullName: '', phone: '12' }, { minContacts: 3 });
    expect(result.valid).toBe(false);
    expect(result.errors.fullName).toMatch(/full name/);
    expect(result.errors.phone).toMatch(/valid phone/);
    expect(validateProfile({ ...goodForm, fullName: 'R2D2' }, { minContacts: 3 }).errors.fullName).toMatch(/letters/);
  });

  it('flags half-filled contact rows and too few contacts', () => {
    const half = validateProfile(
      { ...goodForm, contacts: [contact(1), { name: 'Mum', phone: '' }, { name: '', phone: '0771234567' }] },
      { minContacts: 3 },
    );
    expect(half.valid).toBe(false);
    expect(half.errors.contacts[1].phone).toMatch(/phone number/);
    expect(half.errors.contacts[2].name).toMatch(/name/);
    expect(half.errors.contactsGeneral).toBe('');

    const few = validateProfile({ ...goodForm, contacts: [contact(1), { name: '', phone: '' }] }, { minContacts: 3 });
    expect(few.valid).toBe(false);
    expect(few.errors.contactsGeneral).toMatch(/at least 3/);
  });

  it('lets staff save with no contacts and no phone number', () => {
    const result = validateProfile(
      { fullName: 'Officer One', phone: '', contacts: [{ name: '', phone: '' }] },
      { minContacts: 0 },
    );
    expect(result.valid).toBe(true);
    expect(result.cleaned.emergencyContacts).toEqual([]);
    expect(validateProfile({ ...goodForm, phone: '' }, { minContacts: 3 }).errors.phone).toMatch(/phone number/);
  });

  it('builds form rows from saved contacts', () => {
    expect(contactRowsFor(undefined, 3)).toHaveLength(3);
    expect(contactRowsFor([contact(1)], 0)).toEqual([contact(1)]);
    expect(contactRowsFor([], 0)).toEqual([{ name: '', phone: '' }]);
  });
});
