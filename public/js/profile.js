/*
 * profile.js — "Profile" page.
 *
 * GET /api/users/me           fresh name and email
 * PUT /api/users/me {name}    rename; the reply carries a new token with the new name
 * PUT /api/users/me/password  change password (needs the current one); ends
 *                             every other session, this one gets a new token
 */
(() => {
  const profileForm = document.getElementById('profile-form');
  const profileAlert = document.getElementById('profile-form-alert');
  const passwordForm = document.getElementById('password-form');
  const passwordAlert = document.getElementById('password-form-alert');

  function clearErrors(form, alertBox) {
    form.querySelectorAll('.is-invalid').forEach((input) => input.classList.remove('is-invalid'));
    alertBox.classList.add('d-none');
  }

  let email = '';

  function fill(user) {
    profileForm.elements.name.value = user.name || '';
    email = user.email || '';
    document.getElementById('profile-email').value = email;
    document.getElementById('password-username').value = email;
    const nameSlot = document.getElementById('user-name');
    if (nameSlot && user.name) nameSlot.textContent = user.name;
  }

  // Show the stored copy at once, then the server's (the name may have been
  // changed in another browser). The server's copy is skipped if the user has
  // already started typing. If that request fails the stored copy stays.
  const stored = Api.getUser() || {};
  fill(stored);
  Api.get('/users/me').then(({ user }) => {
    if (profileForm.elements.name.value === (stored.name || '')) fill(user);
  }, () => {});

  profileForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearErrors(profileForm, profileAlert);
    const name = profileForm.elements.name.value.trim();
    if (!name) {
      profileForm.elements.name.classList.add('is-invalid');
      return;
    }
    const button = profileForm.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const { token, user } = await Api.put('/users/me', { name });
      Api.saveSession(token, user);
      fill(user);
      Ui.toast('Profile saved');
    } catch (error) {
      Ui.showFormErrors(profileForm, error, profileAlert);
    } finally {
      button.disabled = false;
    }
  });

  passwordForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearErrors(passwordForm, passwordAlert);
    const f = passwordForm.elements;
    let valid = true;
    if (!f.current_password.value) {
      f.current_password.classList.add('is-invalid');
      valid = false;
    }
    const newFeedback = f.new_password.parentElement.querySelector('.invalid-feedback');
    if (f.new_password.value.length < 8) {
      newFeedback.textContent = 'Use at least 8 characters.';
      f.new_password.classList.add('is-invalid');
      valid = false;
    } else if (new TextEncoder().encode(f.new_password.value).length > 72) {
      // bcrypt reads only 72 bytes; the server refuses longer passwords too
      newFeedback.textContent = 'The password is too long (maximum 72 bytes).';
      f.new_password.classList.add('is-invalid');
      valid = false;
    } else if (f.confirm_password.value !== f.new_password.value) {
      f.confirm_password.classList.add('is-invalid');
      valid = false;
    }
    if (!valid) return;

    const button = passwordForm.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const { token, user } = await Api.put('/users/me/password', {
        current_password: f.current_password.value,
        new_password: f.new_password.value,
      });
      Api.saveSession(token, user); // the old token no longer works
      passwordForm.reset();
      document.getElementById('password-username').value = email; // reset() cleared it
      Ui.toast('Password changed. Other devices have been logged out.');
    } catch (error) {
      Ui.showFormErrors(passwordForm, error, passwordAlert);
    } finally {
      button.disabled = false;
    }
  });
})();
