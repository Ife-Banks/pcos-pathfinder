import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SignUpScreen from '@/pages/SignUpScreen';
import { authAPI } from '@/services/authService';
import { toast } from 'sonner';
import { getSignupErrors } from '@/utils/signupErrors';
import apiClient from '@/services/apiClient';
import { AxiosError } from 'axios';

vi.mock('@/services/authService', () => ({ authAPI: { directRegister: vi.fn() } }));
vi.mock('@/context/AuthContext', () => ({ useAuth: () => ({ user: null, accessToken: null }) }));
vi.mock('@/components/Logo', () => ({ Logo: () => null }));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn(), dismiss: vi.fn() } }));

function VerificationDestination() {
  const { state } = useLocation();
  return <div>Verify {state?.email}</div>;
}

function setupForm(confirm = 'ExamplePassword!') {
  render(<MemoryRouter initialEntries={['/signup']}><Routes>
    <Route path="/signup" element={<SignUpScreen />} />
    <Route path="/verify-email" element={<VerificationDestination />} />
  </Routes></MemoryRouter>);
  fireEvent.change(screen.getByLabelText('Full Name'), { target: { value: ' Test Patient ' } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'TEST@example.com' } });
  fireEvent.change(screen.getByLabelText('Password', { exact: true }), { target: { value: 'ExamplePassword!' } });
  fireEvent.change(screen.getByLabelText('Confirm Password'), { target: { value: confirm } });
  fireEvent.click(screen.getByRole('checkbox'));
}

beforeEach(() => { vi.clearAllMocks(); localStorage.clear(); });
afterEach(cleanup);

describe('Signup feedback', () => {
  it('blocks mismatched passwords, focuses confirmation and shows a useful toast', async () => {
    setupForm('DifferentPassword!');
    fireEvent.click(screen.getByRole('button', { name: 'Create Account' }));
    expect(authAPI.directRegister).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByText('Passwords do not match. Enter the same password in both fields.')).toBeVisible());
    expect(toast.error).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ description: expect.stringContaining('Passwords do not match') }));
    await waitFor(() => expect(screen.getByLabelText('Confirm Password')).toHaveFocus());
  });

  it('shows duplicate email feedback inline and in a toast without navigating', async () => {
    vi.mocked(authAPI.directRegister).mockRejectedValueOnce({ response: { status: 400, data: {
      errors: { email: ['An account with this email already exists.'] },
    } } });
    setupForm();
    fireEvent.click(screen.getByRole('button', { name: 'Create Account' }));
    await waitFor(() => expect(screen.getByText(/An account with this email already exists/)).toBeVisible());
    expect(toast.success).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('button', { name: 'Create Account' })).toBeEnabled();
  });

  it('normalizes details and confirms success before opening verification', async () => {
    vi.mocked(authAPI.directRegister).mockResolvedValueOnce({ status: 'success', data: { id: 'test' } });
    setupForm();
    fireEvent.click(screen.getByRole('button', { name: 'Create Account' }));
    expect(await screen.findByText('Verify test@example.com')).toBeVisible();
    expect(authAPI.directRegister).toHaveBeenCalledWith(expect.objectContaining({ full_name: 'Test Patient', email: 'test@example.com', confirm_password: 'ExamplePassword!' }));
    expect(toast.success).toHaveBeenCalledWith('Account created', expect.objectContaining({ description: expect.stringContaining('verification link') }));
  });

  it('keeps entered values after a connection failure and allows retry', async () => {
    vi.mocked(authAPI.directRegister).mockRejectedValueOnce({ code: 'ERR_NETWORK' });
    setupForm();
    fireEvent.click(screen.getByRole('button', { name: 'Create Account' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Check your connection');
    expect(screen.getByLabelText('Email')).toHaveValue('TEST@example.com');
    expect(screen.getByRole('button', { name: 'Create Account' })).toBeEnabled();
  });

  it('prevents duplicate requests while registration is pending', async () => {
    let resolve!: (value: unknown) => void;
    vi.mocked(authAPI.directRegister).mockImplementationOnce(() => new Promise((done) => { resolve = done; }));
    setupForm();
    const form = screen.getByRole('button', { name: 'Create Account' }).closest('form')!;
    fireEvent.submit(form);
    fireEvent.submit(form);
    expect(authAPI.directRegister).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Creating Account...' })).toBeDisabled();
    await act(async () => resolve({ status: 'error', message: 'Please try again.' }));
    expect(toast.success).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Please try again.');
  });
});

describe('Registration error formats', () => {
  it('preserves multiple password rules and plain DRF confirmation errors', () => {
    expect(getSignupErrors({ response: { status: 400, data: {
      password: ['This password is too common.', 'This password is entirely numeric.'],
      confirm_password: ['Passwords do not match.'],
    } } })).toEqual({ password: 'This password is too common. This password is entirely numeric.', confirmPassword: 'Passwords do not match. Enter the same password in both fields.' });
  });
  it('extracts non-field validation errors', () => {
    expect(getSignupErrors({ response: { status: 400, data: { errors: { non_field_errors: ['Please check the supplied details.'] } } } }).general).toBe('Please check the supplied details.');
  });
  it.each([429, 500, 502, 503])('uses friendly messaging for HTTP %s instead of a server page', (status) => {
    const errors = getSignupErrors({ response: { status, data: '<html>Traceback</html>' } });
    expect(errors.general).toMatch(status === 429 ? /Too many attempts/ : /temporarily unavailable/);
    expect(errors.general).not.toContain('html');
  });
  it('explains timeout uncertainty without claiming the account was not created', () => {
    expect(getSignupErrors({ code: 'ECONNABORTED' }).general).toContain('Check your email');
  });
});

it('registration does not send old credentials or redirect on a rejected request', async () => {
  localStorage.setItem('access_token', 'expired-test-token');
  const adapter = vi.fn(async (config) => {
    expect(config.headers.has('Authorization')).toBe(false);
    throw new AxiosError('Rejected', 'ERR_BAD_REQUEST', config, undefined, {
      data: {}, status: 401, statusText: 'Unauthorized', headers: {}, config,
    });
  });
  const expired = vi.fn();
  window.addEventListener('auth-expired', expired);
  try {
    await expect(apiClient.post('/direct/register/', {}, { adapter })).rejects.toMatchObject({ response: { status: 401 } });
    expect(adapter).toHaveBeenCalledTimes(1);
    expect(expired).not.toHaveBeenCalled();
    expect(localStorage.getItem('access_token')).toBe('expired-test-token');
  } finally {
    window.removeEventListener('auth-expired', expired);
  }
});
