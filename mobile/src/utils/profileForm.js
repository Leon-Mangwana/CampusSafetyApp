import { isValidName, isValidPhone } from './validators';

// Validation for the Edit Profile form, kept out of the screen so it can be
// tested and so the rules live in one place.

export const MAX_CONTACTS = 5;
const STUDENT_MIN_CONTACTS = 3;

/**
 * Students need three emergency contacts because an SOS relies on them.
 * Security and admin accounts do not send SOS alerts, so contacts are
 * optional for them.
 */
export const minContactsForRole = (role) =>
  (role === 'security' || role === 'admin' ? 0 : STUDENT_MIN_CONTACTS);

const PHONE_HINT = 'Enter a valid phone number, e.g. +263 77 123 4567.';

/**
 * @param {{ fullName: string, phone: string, contacts: Array<{name: string, phone: string}> }} form
 * @param {{ minContacts: number }} options
 * @returns {{
 *   valid: boolean,
 *   errors: { fullName: string, phone: string, contacts: Array<{name: string, phone: string}>, contactsGeneral: string },
 *   cleaned: { fullName: string, phone: string, emergencyContacts: Array<{name: string, phone: string}> },
 * }}
 * Rows left completely empty are ignored; a half-filled row is an error.
 */
export const validateProfile = ({ fullName, phone, contacts }, { minContacts }) => {
  const name = (fullName || '').trim();
  const phoneTrimmed = (phone || '').trim();
  const rows = (contacts || []).map((c) => ({ name: (c?.name || '').trim(), phone: (c?.phone || '').trim() }));

  const errors = { fullName: '', phone: '', contacts: rows.map(() => ({ name: '', phone: '' })), contactsGeneral: '' };

  if (!name) errors.fullName = 'Enter your full name.';
  else if (!isValidName(name)) errors.fullName = 'Use letters, spaces, hyphens and apostrophes only.';

  // Staff accounts created by an administrator may have no phone number.
  if (!phoneTrimmed) {
    if (minContacts > 0) errors.phone = 'Enter your phone number so security can call you back.';
  } else if (!isValidPhone(phoneTrimmed)) {
    errors.phone = PHONE_HINT;
  }

  const filled = [];
  rows.forEach((row, i) => {
    if (!row.name && !row.phone) return;
    if (!row.name) errors.contacts[i].name = 'Enter a name for this contact.';
    if (!row.phone) errors.contacts[i].phone = 'Enter a phone number for this contact.';
    else if (!isValidPhone(row.phone)) errors.contacts[i].phone = PHONE_HINT;
    if (!errors.contacts[i].name && !errors.contacts[i].phone) filled.push(row);
  });

  const rowErrors = errors.contacts.some((c) => c.name || c.phone);
  if (!rowErrors && filled.length < minContacts) {
    errors.contactsGeneral = `Add at least ${minContacts} emergency contacts, each with a name and phone number.`;
  }

  const valid = !errors.fullName && !errors.phone && !rowErrors && !errors.contactsGeneral;
  return { valid, errors, cleaned: { fullName: name, phone: phoneTrimmed, emergencyContacts: filled } };
};

/** Rows for the form: the saved contacts, padded with blanks up to `minContacts`. */
export const contactRowsFor = (saved, minContacts) => {
  const rows = (Array.isArray(saved) ? saved : []).map((c) => ({ name: c?.name || '', phone: c?.phone || '' }));
  while (rows.length < Math.max(minContacts, 1)) rows.push({ name: '', phone: '' });
  return rows;
};
