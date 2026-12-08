/* Save first and last names separately while displaying the combined name in applications. */
(() => {
  'use strict';
  const account = typeof user === 'function' ? user() : null;
  if (!account || account.role !== 'student') return;
  const $ = id => document.getElementById(id);
  const form = $('studentProfileForm') || $('universityStepForm');
  if (!form) return;

  const fields = {
    firstName: $('profileFirstName'),
    lastName: $('profileLastName'),
    matriculation: $('profileMatriculation'),
    email: $('profileEmail')
  };
  if (!fields.firstName || !fields.lastName || !fields.matriculation) return;

  // Read separately stored names, with a fallback for older accounts with only name.
  const legacyName = String(account.name || '').trim().replace(/\s+/g, ' ');
  const legacyParts = legacyName.split(' ').filter(Boolean);
  const firstName = String(account.firstName || legacyParts[0] || '').trim();
  const lastName = String(account.lastName || (
    legacyName.startsWith(firstName + ' ') ? legacyName.slice(firstName.length).trim() :
    (!account.firstName ? legacyParts.slice(1).join(' ') : '')
  )).trim();
  fields.firstName.value = firstName;
  fields.lastName.value = lastName;
  fields.matriculation.value = account.number || '';
  if (fields.email) fields.email.value = /.+@.+\..+/.test(account.email || '') ? account.email : '';

  // Personal information is collected once per student, not for every application.
  // Use the student's saved account, never the current application draft, as the source.
  const onApplicationStep = form.id === 'universityStepForm';
  const personalSection = onApplicationStep ? form.querySelector('.cb-profile-fields') : null;
  const profileIsComplete = profile => Boolean(
    String(profile?.firstName || '').trim() &&
    String(profile?.lastName || '').trim() &&
    String(profile?.number || '').trim()
  );
  const setPersonalInfoVisible = visible => {
    if (!personalSection) return;
    personalSection.hidden = !visible;
    for (const field of [fields.firstName, fields.lastName, fields.matriculation]) {
      field.required = visible;
    }
  };
  if (onApplicationStep) {
    if (profileIsComplete(account)) {
      // Returning students can start at university selection immediately.
      // They may edit their information later using the profile link in the header.
      setPersonalInfoVisible(false);
    } else {
      // Ask only when at least one essential account field is still missing.
      setPersonalInfoVisible(true);
    }
  }

  const status = $('studentProfileMessage');
  const save = () => {
    if (!fields.firstName.reportValidity() || !fields.lastName.reportValidity() ||
        !fields.matriculation.reportValidity()) return false;
    if (fields.email && !fields.email.reportValidity()) return false;
    const first = fields.firstName.value.trim().replace(/\s+/g, ' ');
    const last = fields.lastName.value.trim().replace(/\s+/g, ' ');
    const number = fields.matriculation.value.trim();
    if (!first || !last || !number) return false;
    const db = getDB();
    const updated = db.users.find(entry => entry.id === account.id && entry.role === 'student');
    if (!updated) return false;
    updated.firstName = first;
    updated.lastName = last;
    updated.name = `${first} ${last}`;
    updated.number = number;
    if (fields.email?.value.trim()) updated.email = fields.email.value.trim();
    setDB(db);
    const navigation = document.getElementById('signedInName');
    if (navigation) {
      navigation.textContent = updated.lastName;
      navigation.setAttribute('aria-label', 'Open student profile: ' + updated.lastName);
    }
    return true;
  };
  if (onApplicationStep) {
    // Auto-save complete personal details when editing the first application step.
    form.addEventListener('change', () => {
      if (fields.firstName.value.trim() && fields.lastName.value.trim() &&
          fields.matriculation.value.trim() &&
          (!fields.email || fields.email.validity.valid)) save();
    });
  }
  form.addEventListener('submit', event => {
    // A complete, saved profile has already passed this step on an earlier visit.
    // Do not re-validate or overwrite it on another application.
    if (onApplicationStep && profileIsComplete(user())) return;
    if (onApplicationStep) setPersonalInfoVisible(true);
    if (!save()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (status) {
        status.hidden = false;
        status.textContent = 'Enter your first name, last name and matriculation number.';
      }
    } else if (form.id === 'studentProfileForm') {
      event.preventDefault();
      if (status) {
        status.hidden = false;
        status.textContent = 'Student information saved. Your full name will appear on your application.';
      }
    }
  }, true);
})();
