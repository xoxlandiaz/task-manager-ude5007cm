/*
 * profile.js — "Profile" page.
 *
 * GET /api/users/me           fresh name and email
 * PUT /api/users/me {name}    rename; the reply carries a new token with the new name
 * PUT /api/users/me/password  change password (needs the current one)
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

  function fill(user) {
    profileForm.elements.name.value = user.name || '';
    document.getElementById('profile-email').value = user.email || '';
    document.getElementById('password-username').value = user.email || '';
  }

  // Show the stored copy at once, then the server's (the name may have been
  // changed in another browser). If that request fails the stored copy stays.
  fill(Api.getUser() || {});
  Api.get('/users/me').then(({ user }) => fill(user), () => {});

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
      document.getElementById('user-name').textContent = user.name;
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
    if (f.new_password.value.length < 8) {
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
      await Api.put('/users/me/password', {
        current_password: f.current_password.value,
        new_password: f.new_password.value,
      });
      passwordForm.reset();
      Ui.toast('Password changed');
    } catch (error) {
      Ui.showFormErrors(passwordForm, error, passwordAlert);
    } finally {
      button.disabled = false;
    }
  });
})();
