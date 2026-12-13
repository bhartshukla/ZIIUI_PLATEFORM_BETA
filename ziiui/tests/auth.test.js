import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { auth } = vi.hoisted(() => ({ auth: {
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
  signInWithOtp: vi.fn(),
  verifyOtp: vi.fn(),
  updateUser: vi.fn(),
  signInWithOAuth: vi.fn(),
  signOut: vi.fn()
} }));

vi.mock('@supabase/supabase-js', () => ({ createClient: vi.fn(() => ({ auth })) }));

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co');
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'public-anon-test-key');
  auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
  auth.onAuthStateChange.mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } });
  auth.signInWithOtp.mockResolvedValue({ error: null });
  auth.verifyOtp.mockResolvedValue({ data: { user: { id: 'user-1', email: 'person@example.com', user_metadata: {} } }, error: null });
  auth.updateUser.mockResolvedValue({ data: { user: { id: 'user-1', email: 'person@example.com', user_metadata: { display_name: 'Taylor' } } }, error: null });
  auth.signInWithOAuth.mockResolvedValue({ error: null });
  document.body.innerHTML = '<header><div class="topbar-actions"></div></header>';
});

afterEach(() => {
  vi.unstubAllEnvs();
  document.body.replaceChildren();
});

describe('optional Supabase account UI', () => {
  it('sends and verifies a six-digit email code with the requested display name', async () => {
    const { initAuthUI } = await import('../src/lib/auth.js');
    initAuthUI();
    document.querySelector('#ziiuiAuthDialog').showModal = function showModal() { this.open = true; };
    document.querySelector('#ziiuiAccountButton').click();
    await flush();

    const form = document.querySelector('.ziiui-auth-form');
    form.elements.name.value = 'Taylor';
    form.elements.email.value = 'person@example.com';
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await flush();
    expect(auth.signInWithOtp).toHaveBeenCalledWith({
      email: 'person@example.com', options: { data: { display_name: 'Taylor' } }
    });
    expect(document.querySelector('.ziiui-auth-otp-label').hidden).toBe(false);

    form.elements.otp.value = '123456';
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await flush();
    expect(auth.verifyOtp).toHaveBeenCalledWith({ email: 'person@example.com', token: '123456', type: 'email' });
    expect(auth.updateUser).toHaveBeenCalledWith({ data: { display_name: 'Taylor' } });
    expect(document.querySelector('#ziiuiAccountButton').textContent).toBe('Taylor');
  });

  it('starts Google OAuth with the current page as the redirect URL', async () => {
    const { initAuthUI } = await import('../src/lib/auth.js');
    initAuthUI();
    document.querySelector('#ziiuiAuthDialog').showModal = function showModal() { this.open = true; };
    document.querySelector('#ziiuiAccountButton').click();
    await flush();
    document.querySelector('.ziiui-auth-google').click();
    await flush();
    expect(auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google', options: { redirectTo: window.location.href }
    });
  });
});
