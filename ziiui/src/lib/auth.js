import { createClient } from '@supabase/supabase-js';
import '../styles/auth.css';

const env = import.meta.env || {};
const supabaseUrl = String(env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = String(env.VITE_SUPABASE_ANON_KEY || '').trim();
const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey, {
    auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true }
  })
  : null;

export function initAuthUI() {
  const host = document.querySelector('.topbar-actions');
  if (!host || document.getElementById('ziiuiAccountButton')) {return;}

  const accountButton = document.createElement('button');
  accountButton.type = 'button';
  accountButton.className = 'ziiui-account-button';
  accountButton.id = 'ziiuiAccountButton';
  accountButton.textContent = 'Sign in';
  accountButton.setAttribute('aria-haspopup', 'dialog');
  accountButton.setAttribute('aria-controls', 'ziiuiAuthDialog');

  const dialog = document.createElement('dialog');
  dialog.className = 'ziiui-auth-dialog';
  dialog.id = 'ziiuiAuthDialog';
  dialog.setAttribute('aria-labelledby', 'ziiuiAuthTitle');
  dialog.innerHTML = `
    <div class="ziiui-auth-card">
      <button class="ziiui-auth-close" type="button" aria-label="Close sign-in dialog">×</button>
      <p class="ziiui-auth-eyebrow">Your ZiiUI account</p>
      <h2 id="ziiuiAuthTitle">Sign in or create an account</h2>
      <p class="ziiui-auth-copy">Save your account details while keeping the component library open to everyone.</p>
      <div class="ziiui-auth-status" role="status" aria-live="polite"></div>
      <div class="ziiui-auth-session" hidden>
        <p class="ziiui-auth-user"></p>
        <button class="ziiui-auth-signout" type="button">Sign out</button>
      </div>
      <form class="ziiui-auth-form">
        <label class="ziiui-auth-name-label">Name
          <input name="name" autocomplete="name" maxlength="80" required>
        </label>
        <label>Email
          <input name="email" type="email" autocomplete="email" maxlength="254" required>
        </label>
        <label class="ziiui-auth-otp-label" hidden>6-digit email code
          <input name="otp" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" minlength="6" maxlength="6">
        </label>
        <button class="ziiui-auth-submit" type="submit">Send email code</button>
        <button class="ziiui-auth-resend" type="button" hidden>Send a new code</button>
      </form>
      <div class="ziiui-auth-divider"><span>or</span></div>
      <button class="ziiui-auth-google" type="button"><span aria-hidden="true">G</span> Continue with Google</button>
      <p class="ziiui-auth-footnote">Email codes are sent by Supabase. No password is collected here.</p>
    </div>`;

  host.prepend(accountButton);
  document.body.append(dialog);

  const form = dialog.querySelector('.ziiui-auth-form');
  const nameField = form.elements.name;
  const emailField = form.elements.email;
  const otpField = form.elements.otp;
  const nameLabel = dialog.querySelector('.ziiui-auth-name-label');
  const otpLabel = dialog.querySelector('.ziiui-auth-otp-label');
  const submitButton = dialog.querySelector('.ziiui-auth-submit');
  const resendButton = dialog.querySelector('.ziiui-auth-resend');
  const status = dialog.querySelector('.ziiui-auth-status');
  const sessionBox = dialog.querySelector('.ziiui-auth-session');
  const sessionLabel = dialog.querySelector('.ziiui-auth-user');
  const googleButton = dialog.querySelector('.ziiui-auth-google');
  let codeRequested = false;
  let activeUser = null;

  const setStatus = (message, type = '') => {
    status.textContent = message;
    status.dataset.type = type;
  };
  const setBusy = (busy) => {
    [submitButton, resendButton, googleButton].forEach((button) => { button.disabled = busy; });
  };
  const resetEmailFlow = () => {
    codeRequested = false;
    nameLabel.hidden = false;
    otpLabel.hidden = true;
    otpField.required = false;
    otpField.value = '';
    submitButton.textContent = 'Send email code';
    resendButton.hidden = true;
  };
  const showUser = (user) => {
    activeUser = user || null;
    const displayName = user?.user_metadata?.display_name || user?.user_metadata?.full_name || user?.user_metadata?.name;
    const label = displayName || user?.email || 'Signed in';
    accountButton.textContent = user ? (label.length > 22 ? `${label.slice(0, 19)}…` : label) : 'Sign in';
    accountButton.setAttribute('aria-label', user ? `Account: ${label}` : 'Sign in to ZiiUI');
    sessionLabel.textContent = user ? `Signed in as ${label}` : '';
    sessionBox.hidden = !user;
    form.hidden = !!user;
    googleButton.hidden = !!user;
    dialog.querySelector('.ziiui-auth-divider').hidden = !!user;
    if (user) {setStatus('Your account is ready.');}
  };

  accountButton.addEventListener('click', async () => {
    setStatus('');
    if (supabase) {
      const { data, error } = await supabase.auth.getSession();
      if (error) {setStatus(error.message, 'error');}
      showUser(data?.session?.user || activeUser);
    } else {
      setStatus('Login is not configured yet. Add the Supabase URL and anon key to your local environment, then configure Google OAuth in Supabase to enable these providers.', 'error');
    }
    dialog.showModal();
  });

  dialog.querySelector('.ziiui-auth-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {dialog.close();}
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!supabase) {
      setStatus('Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to enable email login.', 'error');
      return;
    }

    setBusy(true);
    try {
      if (!codeRequested) {
        const name = nameField.value.trim();
        const email = emailField.value.trim().toLowerCase();
        if (!name || !email) {setStatus('Enter your name and a valid email address.', 'error');return;}
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: { data: { display_name: name } }
        });
        if (error) {throw error;}
        codeRequested = true;
        nameLabel.hidden = true;
        otpLabel.hidden = false;
        otpField.required = true;
        submitButton.textContent = 'Verify code';
        resendButton.hidden = false;
        setStatus('If this address can sign in, a 6-digit code has been sent. Check your inbox and spam folder.');
        otpField.focus();
      } else {
        const email = emailField.value.trim().toLowerCase();
        const token = otpField.value.trim();
        if (!/^\d{6}$/.test(token)) {setStatus('Enter the 6-digit code from your email.', 'error');return;}
        const { data, error } = await supabase.auth.verifyOtp({ email, token, type: 'email' });
        if (error) {throw error;}
        const name = nameField.value.trim();
        if (name && data.user) {
          const { data: updated, error: updateError } = await supabase.auth.updateUser({ data: { display_name: name } });
          if (updateError) {throw updateError;}
          showUser(updated.user);
        } else {showUser(data.user);}
      }
    } catch (error) {
      setStatus(error?.message || 'Could not complete sign in. Please try again.', 'error');
    } finally {setBusy(false);}
  });

  resendButton.addEventListener('click', async () => {
    if (!supabase) {return;}
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: emailField.value.trim().toLowerCase(),
        options: { data: { display_name: nameField.value.trim() } }
      });
      if (error) {throw error;}
      setStatus('If this address can sign in, a new code has been sent.');
    } catch (error) {setStatus(error?.message || 'Could not send another code.', 'error');}
    finally {setBusy(false);}
  });

  googleButton.addEventListener('click', async () => {
    if (!supabase) {
      setStatus('Configure the Supabase URL and anon key, then enable Google in Supabase Auth.', 'error');
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.href }
      });
      if (error) {throw error;}
    } catch (error) {
      setStatus(error?.message || 'Could not start Google sign in.', 'error');
      setBusy(false);
    }
  });

  dialog.querySelector('.ziiui-auth-signout').addEventListener('click', async () => {
    if (!supabase) {return;}
    setBusy(true);
    const { error } = await supabase.auth.signOut();
    if (error) {setStatus(error.message, 'error');}
    else {showUser(null);resetEmailFlow();setStatus('You have signed out.');}
    setBusy(false);
  });

  if (supabase) {
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {setStatus(error.message, 'error');}
      showUser(data?.session?.user || null);
    });
    supabase.auth.onAuthStateChange((_event, session) => showUser(session?.user || null));
  }
}

